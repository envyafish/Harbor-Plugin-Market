const UA = "Harbor/1.6.0 (bangumi plugin; https://github.com/envyafish/Harbor)";
const API = "https://api.bgm.tv/v0/search/subjects";
const PAGE_SIZE = 20;
const HOME_SIZE = 12;
const YEAR_COUNT = 8;
const SORTS = [
  { id: "rank", label: "排名" },
  { id: "score", label: "评分" },
];
const VIEWS = ["poster", "list"];

let airtimeId = "";
let sortId = "rank";
let sortOrder = "desc";
let query = "";
let page = 1;
let total = 0;
let rows = [];
let status = "loading";
let errorText = "";
let requestGen = 0;

function pad(month) {
  return String(month).padStart(2, "0");
}

function years() {
  const newest = new Date().getFullYear() + 1;
  const list = [];
  for (let index = 0; index < YEAR_COUNT; index += 1) list.push(newest - index);
  return list;
}

function parseAirtime(id) {
  const match = /^y(\d{4})-(all|[1-9]|1[0-2])$/.exec(id);
  if (!match) return null;
  const year = Number(match[1]);
  if (!years().includes(year)) return null;
  return {
    id: match[0],
    year,
    month: match[2] === "all" ? 0 : Number(match[2]),
  };
}

function airRange(year, month) {
  if (!month) return { start: year + "-01-01", end: year + 1 + "-01-01" };
  const endMonth = month === 12 ? 1 : month + 1;
  const endYear = month === 12 ? year + 1 : year;
  return {
    start: year + "-" + pad(month) + "-01",
    end: endYear + "-" + pad(endMonth) + "-01",
  };
}

function activeAirtime() {
  return parseAirtime(airtimeId) || parseAirtime("y" + new Date().getFullYear() + "-all");
}

function yearGroups() {
  return years().map((year) => ({
    id: "y" + year,
    label: year + "年",
    filters: [{ id: "y" + year + "-all", label: "全年", section: "月份" }].concat(
      Array.from({ length: 12 }, (_, index) => ({
        id: "y" + year + "-" + (index + 1),
        label: index + 1 + "月",
        section: "月份",
      })),
    ),
  }));
}

function normalizeTitle(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\s:：·・.。,，!！?？'"“”\-—]/g, "");
}

function matchScore(name, wanted) {
  if (!name || !wanted) return 0;
  if (name === wanted) return 3;
  if (name.startsWith(wanted) || wanted.startsWith(name)) return 2;
  return 0;
}

function httpsUrl(url) {
  try {
    const parsed = new URL(String(url || ""));
    return parsed.protocol === "https:" ? parsed.href : "";
  } catch {
    return "";
  }
}

function posterOf(subject) {
  const images = subject && subject.images ? subject.images : {};
  return httpsUrl(images.large || images.common || subject.image);
}

function titleOf(subject) {
  const cn = subject && typeof subject.name_cn === "string" ? subject.name_cn.trim() : "";
  const original = subject && typeof subject.name === "string" ? subject.name.trim() : "";
  return cn || original;
}

function yearOf(date) {
  const year = Number(String(date || "").slice(0, 4));
  return year >= 1888 && year <= 2100 ? year : 0;
}

function ratingOf(subject) {
  const score = Number(subject && subject.rating && subject.rating.score);
  if (!Number.isFinite(score) || score <= 0) return "";
  return (Math.round(score * 10) / 10).toFixed(1);
}

function badgeOf(subject) {
  const rank = Number(subject && subject.rating && subject.rating.rank);
  if (!Number.isInteger(rank) || rank <= 0) return "";
  const text = "#" + rank;
  return text.length <= 8 ? text : "";
}

function libraryKind(subject) {
  const platform = subject && typeof subject.platform === "string" ? subject.platform : "";
  return platform.includes("剧场版") ? "Movie" : "Series";
}

async function readJson(url) {
  const text = await harbor.call("httpGet", {
    url,
    headers: { "User-Agent": UA, Accept: "application/json" },
  });
  return JSON.parse(text);
}

async function postJson(url, body) {
  const text = await harbor.call("httpPost", {
    url,
    headers: {
      "User-Agent": UA,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  return JSON.parse(text);
}

function searchBody(airtime, keyword) {
  const range = airRange(airtime.year, airtime.month);
  const filter = {
    type: [2],
    air_date: [">=" + range.start, "<" + range.end],
    nsfw: false,
  };
  if (!keyword) filter.rank = [">0"];
  return {
    keyword: keyword || "",
    sort: sortId === "score" ? "score" : "rank",
    filter,
  };
}

async function searchSubjects(airtime, keyword, offset, limit) {
  const data = await postJson(
    API + "?limit=" + limit + "&offset=" + offset,
    searchBody(airtime, keyword),
  );
  const items = data && Array.isArray(data.data) ? data.data : [];
  const count = Number(data && data.total);
  return {
    items,
    total: Number.isFinite(count) && count >= 0 ? count : items.length,
  };
}

function pageWindow(count, pageNumber, ascending) {
  const pageSafe = Math.max(1, pageNumber);
  if (!ascending) return { offset: (pageSafe - 1) * PAGE_SIZE, limit: PAGE_SIZE, reverse: false };
  const end = Math.max(0, count - (pageSafe - 1) * PAGE_SIZE);
  const start = Math.max(0, end - PAGE_SIZE);
  return { offset: start, limit: Math.max(0, end - start), reverse: true };
}

async function mapPool(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      out[index] = await fn(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return out;
}

async function findInLibrary(subject) {
  const title = titleOf(subject);
  const wanted = normalizeTitle(title);
  if (wanted.length < 2) return "";
  try {
    const result = await harbor.call("getItems", {
      searchTerm: title,
      includeItemTypes: libraryKind(subject),
      recursive: true,
      limit: 8,
    });
    const items = result && Array.isArray(result.items) ? result.items : [];
    let best = null;
    let bestScore = 0;
    const original = normalizeTitle(subject.name);
    for (const item of items) {
      const score = Math.max(
        matchScore(normalizeTitle(item.name), wanted),
        matchScore(normalizeTitle(item.originalTitle), wanted),
        matchScore(normalizeTitle(item.name), original),
        matchScore(normalizeTitle(item.originalTitle), original),
      );
      if (score > bestScore) {
        best = item;
        bestScore = score;
      }
    }
    return best && best.id ? String(best.id) : "";
  } catch {
    return "";
  }
}

function cardFromSubject(subject, libraryId) {
  const id = subject && subject.id ? String(subject.id) : "";
  const title = titleOf(subject);
  if (!/^\d+$/.test(id) || !title) return null;
  return {
    id,
    title: title.slice(0, 80),
    poster: posterOf(subject),
    libraryItemId: libraryId || "",
    open: libraryId ? "library" : "plugin",
    rating: ratingOf(subject),
    year: yearOf(subject.date),
    badge: badgeOf(subject),
    playable: false,
  };
}

function publish() {
  const airtime = activeAirtime();
  airtimeId = airtime.id;
  harbor.setLibrary({
    groups: yearGroups(),
    activeFilterId: airtime.id,
    sorts: SORTS,
    activeSortId: sortId,
    sortOrder,
    searchable: true,
    query,
    views: VIEWS,
    page,
    pageSize: PAGE_SIZE,
    total,
    hasMore: page * PAGE_SIZE < total,
    items: rows,
    status: status === "ready" ? "ready" : status,
    error: errorText,
  });
}

async function loadList() {
  const gen = ++requestGen;
  const airtime = activeAirtime();
  airtimeId = airtime.id;
  rows = [];
  status = "loading";
  errorText = "";
  publish();
  try {
    const keyword = query.trim().slice(0, 80);
    const ascending = sortOrder === "asc";
    let window = pageWindow(0, page, false);
    if (ascending) {
      const head = await searchSubjects(airtime, keyword, 0, 1);
      if (gen !== requestGen) return;
      total = head.total;
      window = pageWindow(total, page, true);
    }
    const data = window.limit
      ? await searchSubjects(airtime, keyword, window.offset, window.limit)
      : { items: [], total: total };
    if (gen !== requestGen) return;
    if (!ascending) total = data.total;
    const subjects = window.reverse ? data.items.slice().reverse() : data.items;
    const matched = await mapPool(subjects, 4, (subject) => findInLibrary(subject));
    if (gen !== requestGen) return;
    rows = subjects.flatMap((subject, index) => {
      const card = cardFromSubject(subject, matched[index]);
      return card ? [card] : [];
    });
    status = "ready";
    errorText = "";
  } catch (error) {
    if (gen !== requestGen) return;
    rows = [];
    total = 0;
    status = "error";
    errorText = error instanceof Error && error.message ? error.message : "没有取到排行";
  }
  if (gen === requestGen) publish();
}

async function publishHome() {
  try {
    const year = new Date().getFullYear();
    const data = await searchSubjects({ year, month: 0 }, "", 0, HOME_SIZE);
    harbor.setHome({
      title: year + "年",
      items: data.items.flatMap((subject) => {
        const card = cardFromSubject(subject, "");
        if (!card) return [];
        return [{
          id: card.id,
          title: card.title,
          poster: card.poster,
          rating: card.rating,
          year: card.year,
          badge: card.badge,
          open: "plugin",
          playable: false,
        }];
      }),
    });
  } catch {
    // 首页这一行失败时保留上一次的内容。
  }
}

function textValue(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function genresOf(subject) {
  const tags = subject && Array.isArray(subject.tags) ? subject.tags : [];
  const names = tags
    .map((tag) => (tag && typeof tag.name === "string" ? tag.name.trim() : ""))
    .filter((name) => name && !/^\d{4}/.test(name) && !/\d{4}年\d{1,2}月/.test(name));
  return names.slice(0, 8);
}

harbor.handle("getDetail", async (args) => {
  const id = args && args.id ? String(args.id) : "";
  if (!/^\d+$/.test(id)) throw new Error("缺少条目");
  const subject = await readJson("https://api.bgm.tv/v0/subjects/" + id);
  if (!subject || !subject.id) throw new Error("没有这条详情");
  const [episodes, persons] = await Promise.all([
    readJson("https://api.bgm.tv/v0/episodes?subject_id=" + id + "&limit=100").catch(() => null),
    readJson("https://api.bgm.tv/v0/subjects/" + id + "/persons").catch(() => []),
  ]);
  const title = titleOf(subject) || "未命名";
  const original = textValue(subject.name, 120);
  const episodeRows = episodes && Array.isArray(episodes.data) ? episodes.data : [];
  const staff = Array.isArray(persons) ? persons : [];
  const count = Number(subject.total_episodes || subject.eps);
  return {
    title,
    originalTitle: original && original !== title ? original : "",
    year: yearOf(subject.date),
    overview: textValue(subject.summary, 2000),
    poster: posterOf(subject),
    rating: ratingOf(subject),
    genres: genresOf(subject),
    episodes: Number.isFinite(count) && count > 0 ? count + "集" : "",
    episodeList: episodeRows.slice(0, 200).flatMap((episode) => {
      const episodeId = episode && episode.id ? String(episode.id) : "";
      if (!/^\d+$/.test(episodeId)) return [];
      const index = Number(episode.ep || episode.sort);
      return [{
        id: episodeId,
        title: textValue(episode.name_cn, 80) || textValue(episode.name, 80),
        overview: textValue(episode.airdate, 40),
        index: Number.isInteger(index) && index > 0 ? index : 0,
        playable: false,
      }];
    }),
    releaseDate: textValue(subject.date, 40),
    credits: staff.slice(0, 20).flatMap((person) => {
      const name = textValue(person && person.name, 80);
      if (!name) return [];
      const images = person.images || {};
      return [{
        name,
        role: textValue(person.relation, 80),
        poster: httpsUrl(images.medium || images.grid || images.large),
      }];
    }),
    url: "https://bangumi.tv/subject/" + id,
    playable: false,
  };
});

harbor.handle("getPlayInfo", async () => {
  throw new Error("番组计划没有提供播放地址");
});

harbor.handle("search", async (payload) => {
  const keyword = payload && typeof payload.query === "string" ? payload.query.trim().slice(0, 80) : "";
  if (keyword.length < 2) return { items: [] };
  const airtime = activeAirtime();
  const range = airRange(airtime.year, airtime.month);
  const data = await postJson(API + "?limit=16&offset=0", {
    keyword,
    sort: "rank",
    filter: {
      type: [2],
      air_date: [">=" + range.start, "<" + range.end],
      nsfw: false,
    },
  });
  const items = data && Array.isArray(data.data) ? data.data : [];
  return {
    items: items.flatMap((subject) => {
      const card = cardFromSubject(subject, "");
      if (!card) return [];
      return [{
        id: card.id,
        title: card.title,
        poster: card.poster,
        rating: card.rating,
        year: card.year,
        open: "plugin",
        playable: false,
      }];
    }),
  };
});

const subscribeForm = {
  description: "按 MoviePilot 的订阅参数提交。剧集可以指定季、开始集和总集数，剧场版不带这些。",
  fields: [{ id: "season", type: "text", label: "季", placeholder: "1", value: "1" }],
};

harbor.register({
  sidebar: { label: "当季新番", icon: "tv" },
  page: { title: "当季新番" },
  search: { title: "当季新番" },
  detailActions: [
    { id: "subscribe", label: "订阅", scope: "plugin", dynamic: true, form: subscribeForm },
  ],
  cardMenu: [
    { id: "bangumi", label: "在 Bangumi 打开" },
    { id: "subscribe", label: "订阅", scope: "plugin", dynamic: true, form: subscribeForm },
  ],
});

harbor.on("cardMenu", (payload) => {
  if (payload && payload.actionId === "subscribe") {
    void subscribe(payload);
    return;
  }
  const id = payload && payload.item ? String(payload.item.id || "") : "";
  if (!/^\d+$/.test(id)) return;
  void harbor.call("openUrl", { url: "https://bangumi.tv/subject/" + id });
});

harbor.on("detailAction", (payload) => {
  if (payload && payload.actionId === "subscribe") void subscribe(payload);
});

harbor.on("filter", (payload) => {
  const id = payload && typeof payload.id === "string" ? payload.id : "";
  const next = parseAirtime(id);
  if (!next) return;
  const nextQuery = payload && typeof payload.query === "string" ? payload.query.trim().slice(0, 80) : "";
  const nextSort = payload && typeof payload.sortId === "string" && SORTS.some((item) => item.id === payload.sortId)
    ? payload.sortId
    : sortId;
  const nextOrder = payload && payload.order === "asc" ? "asc" : "desc";
  const nextPage = payload && typeof payload.page === "number"
    ? Math.max(1, Math.min(500, Math.floor(payload.page)))
    : 1;
  if (next.id !== airtimeId) {
    airtimeId = next.id;
    query = "";
    sortId = nextSort;
    sortOrder = nextOrder;
    page = 1;
    void loadList();
    return;
  }
  if (nextQuery === query && nextSort === sortId && nextOrder === sortOrder && nextPage === page && status !== "error") return;
  query = nextQuery;
  sortId = nextSort;
  sortOrder = nextOrder;
  page = nextPage;
  void loadList();
});

harbor.on("show", (payload) => {
  if (!payload || payload.slot !== "page") return;
  void loadList();
});


const QUALITY = {
  all: "",
  bluray_raw: "Blu-?Ray.+VC-?1|Blu-?Ray.+AVC|UHD.+blu-?ray.+HEVC|MiniBD",
  remux: "Remux",
  bluray: "Blu-?Ray",
  uhd: "UHD|UltraHD",
  webdl: "WEB-?DL|WEB-?RIP",
  hdtv: "HDTV",
  h265: "[Hx].?265|HEVC",
  h264: "[Hx].?264|AVC",
};
const RESOLUTION = {
  all: "",
  "4k": "4K|2160p|x2160",
  "1080p": "1080[pi]|x1080",
  "720p": "720[pi]|x720",
};
const EFFECT = {
  all: "",
  dv: "Dolby[\\s.]+Vision|DOVI|[\\s.]+DV[\\s.]+",
  atmos: "Dolby[\\s.]*\\+?Atmos|Atmos",
  hdr: "[\\s.]+HDR[\\s.]+|HDR10|HDR10\\+",
  sdr: "[\\s.]+SDR[\\s.]+",
};

function clip(value, max) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function formText(values, id) {
  const value = values && values[id];
  return typeof value === "string" ? value.trim() : "";
}

function wholeNumber(values, id, fallback, min, max) {
  const text = formText(values, id);
  if (!text) return fallback;
  if (!/^\d{1,4}$/.test(text)) return -1;
  const number = Number(text);
  return number >= min && number <= max ? number : -1;
}

function searchInterval(value) {
  if (!value) return 0;
  if (!/^\d{1,4}$/.test(value)) return -1;
  const hours = Number(value);
  return hours >= 1 && hours <= 8760 ? hours : -1;
}

function siteIds(value) {
  if (!value) return [];
  const ids = [];
  for (const part of value.split(/[,，\s]+/)) {
    if (!part) continue;
    if (!/^\d{1,9}$/.test(part) || Number(part) <= 0) return null;
    const id = Number(part);
    if (!ids.includes(id)) ids.push(id);
    if (ids.length === 32) break;
  }
  return ids;
}

function nameList(value) {
  const names = [];
  for (const part of value.split(/[,，]/)) {
    const name = clip(part, 40);
    if (name && !names.includes(name)) names.push(name);
    if (names.length === 16) break;
  }
  return names;
}

let subscribeOrigin = "";
let subscribeKey = "";
let formMaps = { sites: {}, groups: {}, downloaders: {}, episodes: {} };

async function loadMp() {
  const values = await harbor.call("sharedGet");
  subscribeOrigin =
    values && typeof values.moviepilotOrigin === "string" ? values.moviepilotOrigin.trim() : "";
  subscribeKey =
    values && typeof values.moviepilotKey === "string" ? values.moviepilotKey.trim() : "";
}

function listed(payload) {
  let data = payload;
  if (data && typeof data === "object" && !Array.isArray(data) && Object.prototype.hasOwnProperty.call(data, "data")) {
    data = data.data;
  }
  if (typeof data === "string") {
    try {
      data = JSON.parse(data);
    } catch {
      return [];
    }
  }
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  if (Array.isArray(data.results)) return data.results;
  if (Array.isArray(data.episode_groups)) return data.episode_groups;
  const values = Object.values(data);
  if (values.length && values.every((value) => Array.isArray(value))) return values.flat();
  if (values.length && values.every((value) => value && typeof value === "object" && !Array.isArray(value))) {
    return Object.keys(data).map((key) => {
      const value = data[key];
      const name = typeof value.name === "string" && value.name.trim() ? value.name.trim() : key;
      return Object.assign({}, value, { name: name });
    });
  }
  return [];
}

function rememberChoice(map, prefix, rawId, label, real) {
  const text = clip(label, 24);
  if (!text) return null;
  let id = String(rawId == null ? "" : rawId);
  if (!/^[a-zA-Z0-9_-]{1,32}$/.test(id) || Object.prototype.hasOwnProperty.call(map, id)) {
    id = prefix + Object.keys(map).length;
  }
  if (!/^[a-zA-Z0-9_-]{1,32}$/.test(id) || Object.prototype.hasOwnProperty.call(map, id)) return null;
  map[id] = real;
  return { id: id, label: text };
}

function takeOptions(entries, prefix, map) {
  const options = [];
  for (const entry of entries) {
    const option = rememberChoice(map, prefix, entry.id, entry.label, entry.real);
    if (!option) continue;
    options.push(option);
    if (options.length === 200) break;
  }
  return options;
}

async function mpGet(path) {
  const origin = subscribeOrigin.trim().replace(/\/$/, "");
  const key = subscribeKey.trim();
  if (!origin || !key) return null;
  const text = await Promise.race([
    harbor.call("httpGet", { url: origin + path, headers: { "X-API-KEY": key } }),
    new Promise((resolve) => setTimeout(() => resolve(null), 8000)),
  ]);
  if (typeof text !== "string" || !text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function readSites(payload) {
  const entries = [];
  for (const site of listed(payload)) {
    if (!site || typeof site !== "object") continue;
    if (site.is_active === false) continue;
    const name = typeof site.name === "string" ? site.name.trim() : "";
    if (!name || !/^\d{1,9}$/.test(String(site.id)) || Number(site.id) <= 0) continue;
    entries.push({ id: String(site.id), label: name, real: Number(site.id) });
  }
  return takeOptions(entries, "s", formMaps.sites);
}

function readGroups(payload) {
  const entries = [];
  for (const group of listed(payload)) {
    const name = typeof group === "string"
      ? group.trim()
      : group && typeof group.name === "string"
        ? group.name.trim()
        : "";
    if (!name) continue;
    entries.push({ id: "g" + entries.length, label: name, real: name });
  }
  return takeOptions(entries, "g", formMaps.groups);
}

function readDownloaders(payload) {
  const entries = [];
  for (const item of listed(payload)) {
    if (!item || typeof item !== "object") continue;
    if (item.enabled === false) continue;
    const name = typeof item.name === "string" ? item.name.trim() : "";
    if (!name) continue;
    entries.push({ id: "d" + entries.length, label: name, real: name });
  }
  return takeOptions(entries, "d", formMaps.downloaders);
}

function checksField(id, label, options) {
  return {
    id: id,
    type: "checks",
    label: label,
    description: "不选则沿用 MoviePilot 默认",
    value: [],
    options: options,
  };
}

function defaultSelect(id, label, description, options) {
  return {
    id: id,
    type: "select",
    label: label,
    description: description,
    value: "none",
    options: [{ id: "none", label: "默认" }].concat(options),
  };
}

function qualityFields() {
  return [
    {
      id: "quality",
      type: "select",
      label: "质量",
      value: "all",
      options: [
        { id: "all", label: "全部" },
        { id: "bluray_raw", label: "蓝光原盘" },
        { id: "remux", label: "Remux" },
        { id: "bluray", label: "BluRay" },
        { id: "uhd", label: "UHD" },
        { id: "webdl", label: "WEB-DL" },
        { id: "hdtv", label: "HDTV" },
        { id: "h265", label: "H265" },
        { id: "h264", label: "H264" },
      ],
    },
    {
      id: "resolution",
      type: "select",
      label: "分辨率",
      value: "all",
      options: [
        { id: "all", label: "全部" },
        { id: "4k", label: "4K" },
        { id: "1080p", label: "1080p" },
        { id: "720p", label: "720p" },
      ],
    },
    {
      id: "effect",
      type: "select",
      label: "特效",
      value: "all",
      options: [
        { id: "all", label: "全部" },
        { id: "dv", label: "杜比视界" },
        { id: "atmos", label: "杜比全景声" },
        { id: "hdr", label: "HDR" },
        { id: "sdr", label: "SDR" },
      ],
    },
  ];
}

async function buildSubscribeForm(target) {
  formMaps = { sites: {}, groups: {}, downloaders: {}, episodes: {} };
  const tv = !!(target && target.kind === "tv");
  await loadMp();
  const origin = subscribeOrigin.trim();
  const key = subscribeKey.trim();
  let sites = [];
  let groups = [];
  let downloaders = [];
  if (origin && key) {
    const jobs = await Promise.all([
      mpGet("/api/v1/site/").catch(() => null),
      mpGet("/api/v1/system/setting/UserFilterRuleGroups").catch(() => null),
      mpGet("/api/v1/system/setting/Downloaders").catch(() => null),
    ]);
    sites = readSites(jobs[0]);
    groups = readGroups(jobs[1]);
    downloaders = readDownloaders(jobs[2]);
  }
  const fields = [];
  if (tv) {
    fields.push({ id: "season", type: "text", label: "季", placeholder: "1", value: "1", description: "0 是特别篇" });
  }
  fields.push(
    { id: "keyword", type: "text", label: "搜索词", placeholder: "可留空", value: "" },
    { id: "include", type: "text", label: "包含", placeholder: "可留空", value: "" },
    { id: "exclude", type: "text", label: "排除", placeholder: "可留空", value: "" },
  );
  for (const field of qualityFields()) fields.push(field);
  fields.push({ id: "best_version", type: "toggle", label: "洗版", value: false });
  if (tv) {
    fields.push({ id: "best_version_full", type: "toggle", label: "全集洗版", value: false, description: "只接受覆盖整季的资源" });
    fields.push({ id: "start_episode", type: "text", label: "开始集", placeholder: "留空表示从第 1 集", value: "", description: "0 到 2000" });
    fields.push({ id: "total_episode", type: "text", label: "总集数", placeholder: "留空表示按节目集数", value: "", description: "0 到 2000" });
  }
  fields.push(
    { id: "search_imdbid", type: "toggle", label: "用 IMDb 搜索", value: false },
    { id: "search_interval", type: "text", label: "搜索间隔", placeholder: "小时，留空跟随系统", value: "", description: "1 到 8760" },
    { id: "custom_words", type: "textarea", label: "识别词", placeholder: "可留空", value: "" },
    { id: "save_path", type: "text", label: "保存目录", placeholder: "可留空", value: "" },
  );
  if (downloaders.length) {
    fields.push(defaultSelect("downloader", "下载器", "默认使用 MoviePilot 的下载器", downloaders));
  } else {
    fields.push({ id: "downloader", type: "text", label: "下载器", placeholder: "可留空", value: "" });
  }
  fields.push(sites.length ? checksField("sites", "站点", sites) : { id: "sites", type: "text", label: "站点", placeholder: "1,2,3", value: "" });
  fields.push(groups.length ? checksField("filter_groups", "过滤规则组", groups) : { id: "filter_groups", type: "text", label: "过滤规则组", placeholder: "名称，逗号分隔", value: "" });
  if (tv) {
    fields.push({ id: "episode_group", type: "text", label: "剧集组", placeholder: "可留空", value: "" });
  }
  fields.push({ id: "media_category", type: "text", label: "媒体类别", placeholder: "可留空", value: "" });
  const missing = [];
  if (!origin || !key) {
    missing.push("先在公共参数里填写 moviepilotOrigin 和 moviepilotKey，站点、规则组才会列出来。");
  } else {
    const names = [];
    if (!sites.length) names.push("站点");
    if (!downloaders.length) names.push("下载器");
    if (!groups.length) names.push("过滤规则组");
    if (names.length) missing.push(names.join("、") + "没有从 MoviePilot 读到，可以手填。");
  }
  return {
    description: (tv
      ? "提交剧集订阅。可以指定季、开始集、总集数和剧集组。打开全集洗版时会同时打开洗版。"
      : "提交电影订阅。不包含季、集数和剧集组。") + (missing.length ? missing.join("") : ""),
    notice: tv
      ? "留空的站点、下载器、目录、规则组、剧集组和类别沿用 MoviePilot 默认。搜索间隔留空则跟随系统。"
      : "留空的站点、下载器、目录、规则组和类别沿用 MoviePilot 默认。搜索间隔留空则跟随系统。",
    fields: fields,
  };
}

function chosenSites(values) {
  const raw = values && values.sites;
  if (Array.isArray(raw)) {
    const ids = [];
    for (const key of raw) {
      if (typeof key !== "string") continue;
      const mapped = formMaps.sites[key];
      const number = typeof mapped === "number" ? mapped : /^\d{1,9}$/.test(key) ? Number(key) : 0;
      if (number > 0 && !ids.includes(number)) ids.push(number);
      if (ids.length === 200) break;
    }
    return ids;
  }
  return siteIds(typeof raw === "string" ? raw : "");
}

function chosenGroups(values) {
  const raw = values && values.filter_groups;
  if (Array.isArray(raw)) {
    const names = [];
    for (const key of raw) {
      if (typeof key !== "string") continue;
      const name = clip(typeof formMaps.groups[key] === "string" ? formMaps.groups[key] : "", 40);
      if (name && !names.includes(name)) names.push(name);
      if (names.length === 200) break;
    }
    return names;
  }
  return nameList(formText(values, "filter_groups"));
}

function mappedText(values, field, map) {
  const text = formText(values, field);
  if (!text || text === "none") return "";
  if (map && Object.prototype.hasOwnProperty.call(map, text)) {
    const value = map[text];
    return typeof value === "string" ? value.trim() : "";
  }
  return text;
}

function fillSubscribeOptions(body, target, values) {
  const full = values && values.best_version_full === true ? 1 : 0;
  body.best_version = values && values.best_version === true ? 1 : full;
  body.best_version_full = full;
  body.search_imdbid = values && values.search_imdbid === true ? 1 : 0;
  if (target.kind === "tv") {
    body.season = wholeNumber(values, "season", 1, 0, 100);
    const start = wholeNumber(values, "start_episode", 0, 0, 2000);
    const total = wholeNumber(values, "total_episode", 0, 0, 2000);
    if (start > 0) body.start_episode = start;
    if (total > 0) body.total_episode = total;
  }
  const textFields = [
    ["keyword", "keyword"],
    ["include", "include"],
    ["exclude", "exclude"],
    ["custom_words", "custom_words"],
    ["save_path", "save_path"],
    ["media_category", "media_category"],
  ];
  for (const [field, key] of textFields) {
    const text = formText(values, field);
    if (text) body[key] = text;
  }
  const quality = QUALITY[formText(values, "quality")] || "";
  const resolution = RESOLUTION[formText(values, "resolution")] || "";
  const effect = EFFECT[formText(values, "effect")] || "";
  if (quality) body.quality = quality;
  if (resolution) body.resolution = resolution;
  if (effect) body.effect = effect;
  const downloader = mappedText(values, "downloader", formMaps.downloaders);
  if (downloader) body.downloader = downloader;
  if (target.kind === "tv") {
    const episode = formText(values, "episode_group");
    if (episode) body.episode_group = episode;
  }
  const hours = searchInterval(formText(values, "search_interval"));
  if (hours > 0) body.search_interval = hours;
  const sites = chosenSites(values);
  if (sites && sites.length) body.sites = sites;
  const groups = chosenGroups(values);
  if (groups.length) body.filter_groups = groups;
  return body;
}

function subscribeDone(kind, body) {
  const mode = body.best_version_full === 1 ? "全集洗版订阅" : body.best_version === 1 ? "洗版订阅" : "订阅";
  if (kind !== "tv") return "已提交" + mode;
  let text = "已提交" + mode + "，第 " + body.season + " 季";
  if (body.start_episode) text += "，从第 " + body.start_episode + " 集";
  return text;
}

async function subscribe(payload) {
  try {
    if (!payload || !payload.item) return;
    const item = payload.item;
    const target = await subscribeTarget(item);
    const name = item.name ? String(item.name).trim() : target && target.name ? target.name : "";
    if (!target || !name) {
      await harbor.call("notify", { message: "没有可订阅的条目", level: "error" });
      return;
    }
    await loadMp();
    const origin = subscribeOrigin.trim().replace(/\/$/, "");
    const key = subscribeKey.trim();
    if (!origin || !key) {
      await harbor.call("notify", {
        message: "先在公共参数里填写 moviepilotOrigin 和 moviepilotKey",
        level: "error",
      });
      return;
    }
    const values = payload.values && typeof payload.values === "object" ? payload.values : {};
    const hours = searchInterval(formText(values, "search_interval"));
    if (hours < 0) {
      await harbor.call("notify", { message: "搜索间隔要是 1 到 8760 的小时数", level: "error" });
      return;
    }
    if (target.kind === "tv") {
      const season = wholeNumber(values, "season", 1, 0, 100);
      const start = wholeNumber(values, "start_episode", 0, 0, 2000);
      const total = wholeNumber(values, "total_episode", 0, 0, 2000);
      if (season < 0 || start < 0 || total < 0) {
        await harbor.call("notify", { message: "季要是 0 到 100，开始集和总集数要是 0 到 2000", level: "error" });
        return;
      }
    }
    if (chosenSites(values) == null) {
      await harbor.call("notify", { message: "站点 ID 需要是数字", level: "error" });
      return;
    }
    const body = subscribeBody(item, target, name, values);
    const text = await harbor.call("httpPost", {
      url: origin + "/api/v1/subscribe/",
      headers: { "X-API-KEY": key, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    let result = null;
    try {
      result = JSON.parse(text);
    } catch {
      result = null;
    }
    if (!result || result.success === false) {
      const message = result && result.message ? String(result.message) : "订阅没有成功";
      await harbor.call("notify", { message: message.slice(0, 80), level: "error" });
      return;
    }
    await harbor.call("notify", { message: subscribeDone(target.kind, body).slice(0, 80), level: "success" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "订阅没有成功";
    await harbor.call("notify", { message: String(message).slice(0, 80), level: "error" });
  }
}

async function subscribeTarget(item) {
  const id = item && item.id ? String(item.id) : "";
  if (!/^\d+$/.test(id)) return null;
  const subject = await readJson("https://api.bgm.tv/v0/subjects/" + id);
  const kind = libraryKind(subject) === "Movie" ? "movie" : "tv";
  return { kind, id, name: titleOf(subject) };
}

function subscribeBody(item, target, name, values) {
  const body = {
    name,
    year: item.year ? String(item.year) : "",
    type: target.kind === "tv" ? "电视剧" : "电影",
    bangumiid: Number(target.id),
    media_source: "bangumi",
    media_id: target.id,
  };
  return fillSubscribeOptions(body, target, values);
}

harbor.handle("getActionForm", async (args) => {
  if (!args || args.actionId !== "subscribe") return { fields: [] };
  const item = args.item && typeof args.item === "object" ? args.item : {};
  return buildSubscribeForm(await subscribeTarget(item));
});

publish();
void publishHome();
