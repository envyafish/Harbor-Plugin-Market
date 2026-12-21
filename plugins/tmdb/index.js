const API = "https://api.themoviedb.org/3";
const PAGE_SIZE = 20;
const HOME_EACH = 8;

const GROUPS = [
  {
    id: "movie",
    label: "电影",
    filters: [
      { id: "movie-hot", label: "热门", section: "榜单" },
      { id: "movie-top", label: "高分", section: "榜单" },
      { id: "movie-now", label: "上映中", section: "榜单" },
      { id: "movie-soon", label: "即将上映", section: "榜单" },
    ],
  },
  {
    id: "tv",
    label: "剧集",
    filters: [
      { id: "tv-hot", label: "热门", section: "榜单" },
      { id: "tv-top", label: "高分", section: "榜单" },
      { id: "tv-air", label: "播出中", section: "榜单" },
      { id: "tv-today", label: "今日", section: "榜单" },
    ],
  },
];

const SORTS = [
  { id: "popular", label: "热度" },
  { id: "rating", label: "评分" },
  { id: "date", label: "日期" },
];

const LISTS = {
  "movie-hot": ["/movie/popular", "movie"],
  "movie-top": ["/movie/top_rated", "movie"],
  "movie-now": ["/movie/now_playing", "movie"],
  "movie-soon": ["/movie/upcoming", "movie"],
  "tv-hot": ["/tv/popular", "tv"],
  "tv-top": ["/tv/top_rated", "tv"],
  "tv-air": ["/tv/on_the_air", "tv"],
  "tv-today": ["/tv/airing_today", "tv"],
};

let apiKey = "";
let language = "zh-CN";
let subscribeOrigin = "";
let subscribeKey = "";
let filterId = "movie-hot";
let groupId = "movie";
let query = "";
let sortId = "popular";
let sortOrder = "desc";
let page = 1;
let total = 0;
let totalPages = 0;
let rows = [];
let status = "loading";
let errorText = "";
let errorAction = "";
let requestGen = 0;
let configReady = null;

function clip(value, max) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function listKind() {
  return groupId === "tv" ? "tv" : "movie";
}

function imageUrl(path, size) {
  return typeof path === "string" && path.startsWith("/")
    ? "https://image.tmdb.org/t/p/" + size + path
    : "";
}

function yearOf(date) {
  const year = Number(String(date || "").slice(0, 4));
  return year >= 1888 && year <= 2100 ? year : 0;
}

function ratingOf(value) {
  const rating = Number(value);
  if (!Number.isFinite(rating) || rating <= 0) return "";
  return (Math.round(rating * 10) / 10).toFixed(1);
}

function runtimeOf(minutes) {
  const value = Number(minutes);
  if (!Number.isFinite(value) || value <= 0) return "";
  return Math.round(value) + "分钟";
}

function namesOf(items, key, max) {
  const names = [];
  for (const item of Array.isArray(items) ? items : []) {
    const name = clip(item && item[key], 24);
    if (!name || names.includes(name)) continue;
    names.push(name);
    if (names.length === max) break;
  }
  return names;
}

async function ensureConfig() {
  if (!configReady) {
    configReady = harbor.call("storageGet").then((saved) => {
      const stored = saved && typeof saved === "object" ? saved : {};
      apiKey = typeof stored.key === "string" ? stored.key.trim() : "";
      language = stored.language === "en-US" ? "en-US" : "zh-CN";
      subscribeOrigin = typeof stored.subscribeOrigin === "string" ? stored.subscribeOrigin.trim() : "";
      subscribeKey = typeof stored.subscribeKey === "string" ? stored.subscribeKey.trim() : "";
    });
  }
  await configReady;
}

function publishSettings() {
  harbor.setSettings({
    description: "在 TMDB 账号设置里复制 API Key，或 API Read Access Token。电影和剧集按媒体库浏览，可以搜索、翻页、看分季分集。标成在看的剧，最近两周播出过新集时，侧栏会显示条数。订阅发到下面填写的 MoviePilot。这里没有播放地址。",
    notice: !apiKey
      ? "还没有 API Key"
      : !subscribeOrigin || !subscribeKey
        ? "还没有 MoviePilot 地址或 API Key"
        : "",
    fields: [
      {
        id: "key",
        type: "text",
        label: "API Key",
        placeholder: "API Key 或 Access Token",
        value: apiKey,
        description: "只保存在这台电脑上",
      },
      {
        id: "language",
        type: "select",
        label: "语言",
        value: language,
        options: [
          { id: "zh-CN", label: "简体中文" },
          { id: "en-US", label: "English" },
        ],
      },
      {
        id: "subscribeOrigin",
        type: "origin",
        label: "订阅地址",
        placeholder: "http://192.168.1.10:3001",
        value: subscribeOrigin,
        description: "MoviePilot 的地址，只写协议、主机和端口",
      },
      {
        id: "subscribeKey",
        type: "text",
        label: "订阅密钥",
        placeholder: "设置里的 API_TOKEN",
        value: subscribeKey,
        description: "请求头 X-API-KEY",
      },
    ],
  });
}

function requestAuth(url) {
  const token = apiKey.split(".");
  if (token.length === 3 && apiKey.length > 40) {
    return { url: url.toString(), headers: { Authorization: "Bearer " + apiKey } };
  }
  url.searchParams.set("api_key", apiKey);
  return { url: url.toString(), headers: {} };
}

async function getJson(path, params) {
  const url = new URL(API + path);
  url.searchParams.set("language", language);
  for (const [name, value] of Object.entries(params || {})) {
    if (value != null && value !== "") url.searchParams.set(name, String(value));
  }
  const auth = requestAuth(url);
  const response = await harbor.call("httpGet", {
    url: auth.url,
    headers: auth.headers,
    includeHeaders: true,
  });
  if (response.status === 401) throw new Error("API Key 无效");
  if (!response || response.status < 200 || response.status >= 300) {
    throw new Error("TMDB 没有返回数据");
  }
  return JSON.parse(response.body);
}

const LANGUAGE_BADGE = {
  zh: "国语",
  en: "英语",
  ja: "日语",
  ko: "韩语",
  fr: "法语",
  de: "德语",
  es: "西语",
  th: "泰语",
  hi: "印地语",
};

function badgesOf(item, media) {
  const badges = [media === "movie" ? "电影" : "剧集"];
  const code = String((item && item.original_language) || "").slice(0, 2).toLowerCase();
  const language = LANGUAGE_BADGE[code] || (code ? code.toUpperCase() : "");
  if (language && !badges.includes(language)) badges.push(language);
  return badges;
}

function cardFrom(item, kind) {
  const media = kind === "tv" || kind === "movie" ? kind : item && item.media_type;
  if (media !== "movie" && media !== "tv") return null;
  const rawId = Number(item && item.id);
  if (!Number.isInteger(rawId) || rawId <= 0) return null;
  const title = clip(media === "movie" ? item.title : item.name, 80);
  if (!title) return null;
  const overview = clip(item.overview, 80);
  const date = media === "movie" ? item.release_date : item.first_air_date;
  return {
    id: (media === "movie" ? "m" : "t") + rawId,
    title,
    subtitle: overview && overview !== title ? overview : "",
    poster: imageUrl(item.poster_path, "w500"),
    backdrop: imageUrl(item.backdrop_path, "w780"),
    open: "plugin",
    rating: ratingOf(item.vote_average),
    year: yearOf(date),
    badge: badgesOf(item, media),
    playable: false,
  };
}

const libraryCache = new Map();

function normalizeTitle(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\(\d{4}\)$/g, "")
    .replace(/[\s:：·・.。,，!！?？'"“”\-—]/g, "");
}

function matchScore(name, wanted) {
  if (!name || !wanted) return 0;
  if (name === wanted) return 3;
  if (name.startsWith(wanted) || wanted.startsWith(name)) return 2;
  if (name.includes(wanted) || wanted.includes(name)) return 1;
  return 0;
}

function libraryItems(result) {
  return result && Array.isArray(result.items) ? result.items : [];
}

function validLibraryId(id) {
  const value = String(id || "");
  return /^[\w.-]{1,80}$/.test(value) ? value : "";
}

async function findLibraryId(card) {
  const key = card && card.id ? String(card.id) : "";
  if (!key) return "";
  if (libraryCache.has(key)) return libraryCache.get(key);
  const parsed = /^([mt])(\d{1,12})$/.exec(key);
  if (!parsed) return "";
  const kind = parsed[1] === "t" ? "Series" : "Movie";
  let found = "";
  try {
    const byProvider = await harbor.call("getItems", {
      anyProviderIdEquals: "Tmdb." + parsed[2],
      includeItemTypes: kind,
      recursive: true,
      limit: 1,
    });
    found = validLibraryId(libraryItems(byProvider)[0] && libraryItems(byProvider)[0].id);
  } catch {}
  if (!found && card.title) {
    try {
      const result = await harbor.call("getItems", {
        searchTerm: card.title,
        includeItemTypes: kind,
        recursive: true,
        limit: 8,
      });
      const wanted = normalizeTitle(card.title);
      const year = Number(card.year) || 0;
      let best = null;
      let bestScore = 0;
      for (const item of libraryItems(result)) {
        const score = Math.max(
          matchScore(normalizeTitle(item.name), wanted),
          matchScore(normalizeTitle(item.originalTitle), wanted),
        );
        if (score < 2) continue;
        const itemYear = Number(item.year) || 0;
        if (year && itemYear && Math.abs(year - itemYear) > 1) continue;
        if (score > bestScore) {
          best = item;
          bestScore = score;
        }
      }
      found = validLibraryId(best && best.id);
    } catch {}
  }
  libraryCache.set(key, found);
  if (libraryCache.size > 400) libraryCache.delete(libraryCache.keys().next().value);
  return found;
}

function withLibrary(card, libraryId) {
  if (!card || !libraryId) return card;
  const badges = Array.isArray(card.badge) ? card.badge.slice() : card.badge ? [String(card.badge)] : [];
  if (!badges.includes("在库")) badges.push("在库");
  return {
    ...card,
    libraryItemId: libraryId,
    open: "library",
    badge: badges.slice(0, 4),
  };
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

async function markLibrary(cards) {
  return mapPool(cards, 4, async (card) => withLibrary(card, await findLibraryId(card)));
}

function pageUrl(kind, id) {
  return "https://www.themoviedb.org/" + (kind === "tv" ? "tv/" : "movie/") + id;
}

function publish() {
  harbor.setLibrary({
    groups: GROUPS,
    activeFilterId: LISTS[filterId] ? filterId : "movie-hot",
    items: rows,
    status,
    error: errorText,
    ...(errorAction ? { action: errorAction } : {}),
    searchable: true,
    query,
    sorts: SORTS,
    activeSortId: sortId,
    sortOrder,
    views: ["poster", "thumb", "list"],
    page,
    pageSize: PAGE_SIZE,
    total,
    hasMore: page < totalPages,
  });
}

function showError(message, openSettings) {
  rows = [];
  total = 0;
  totalPages = 0;
  status = "error";
  errorText = clip(message, 200) || "没有取到 TMDB";
  errorAction = openSettings ? "settings" : "";
  publish();
}

function sortField(kind) {
  if (sortId === "rating") return "vote_average";
  if (sortId === "date") return kind === "tv" ? "first_air_date" : "primary_release_date";
  return "popularity";
}

function dateShift(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}

function usesCuratedList() {
  if (query.trim() || sortOrder !== "desc") return false;
  return sortId === "popular";
}

function discoverParams(kind) {
  const params = {
    sort_by: sortField(kind) + "." + sortOrder,
    page,
    include_adult: false,
  };
  if (sortId === "rating") params["vote_count.gte"] = kind === "tv" ? 50 : 100;
  if (filterId === "movie-top" || filterId === "tv-top") params["vote_count.gte"] = kind === "tv" ? 50 : 200;
  if (filterId === "movie-now") {
    params["primary_release_date.gte"] = dateShift(-45);
    params["primary_release_date.lte"] = dateShift(7);
  }
  if (filterId === "movie-soon") {
    params["primary_release_date.gte"] = dateShift(1);
    params["primary_release_date.lte"] = dateShift(180);
  }
  if (filterId === "tv-air") params.with_status = "0";
  if (filterId === "tv-today") {
    params["air_date.gte"] = dateShift(0);
    params["air_date.lte"] = dateShift(0);
  }
  return params;
}

function sortValue(item, kind) {
  if (sortId === "rating") return Number(item.vote_average) || 0;
  if (sortId === "date") return Date.parse(kind === "tv" ? item.first_air_date : item.release_date) || 0;
  return Number(item.popularity) || 0;
}

async function loadList() {
  const gen = ++requestGen;
  await ensureConfig();
  if (gen !== requestGen) return;
  if (!apiKey) {
    showError("先填写 TMDB API Key", true);
    return;
  }
  rows = [];
  total = 0;
  totalPages = 0;
  status = "loading";
  errorText = "";
  errorAction = "";
  publish();
  try {
    const keyword = query.trim();
    const kind = listKind();
    const listed = LISTS[filterId] || LISTS["movie-hot"];
    const data = keyword
      ? await getJson(kind === "tv" ? "/search/tv" : "/search/movie", {
          query: keyword,
          page,
          include_adult: false,
        })
      : usesCuratedList()
        ? await getJson(listed[0], { page, include_adult: false })
        : await getJson(kind === "tv" ? "/discover/tv" : "/discover/movie", discoverParams(kind));
    if (gen !== requestGen) return;
    const results = data && Array.isArray(data.results) ? data.results : [];
    if (keyword) {
      const factor = sortOrder === "asc" ? 1 : -1;
      results.sort((a, b) => (sortValue(a, kind) - sortValue(b, kind)) * factor);
    }
    rows = results.flatMap((item) => {
      const card = cardFrom(item, keyword ? kind : listed[1]);
      return card ? [card] : [];
    });
    const pages = Number(data && data.total_pages);
    const count = Number(data && data.total_results);
    totalPages = Number.isFinite(pages) && pages > 0 ? Math.min(500, Math.floor(pages)) : 0;
    total = Number.isFinite(count) && count > 0 ? Math.floor(count) : rows.length;
    if (page > totalPages && totalPages > 0) page = totalPages;
    status = "ready";
    errorText = "";
    errorAction = "";
  } catch (error) {
    if (gen !== requestGen) return;
    const invalid = error instanceof Error && error.message === "API Key 无效";
    showError(error instanceof Error && error.message ? error.message : "没有取到 TMDB", invalid);
    return;
  }
  if (gen !== requestGen) return;
  publish();
  const matched = await markLibrary(rows);
  if (gen !== requestGen) return;
  rows = matched;
  publish();
}

async function publishHome() {
  await ensureConfig();
  if (!apiKey) return;
  try {
    const [movies, shows] = await Promise.all([
      getJson("/movie/popular", { page: 1 }),
      getJson("/tv/popular", { page: 1 }),
    ]);
    const items = await markLibrary([]
      .concat((movies.results || []).slice(0, HOME_EACH).map((item) => cardFrom(item, "movie")))
      .concat((shows.results || []).slice(0, HOME_EACH).map((item) => cardFrom(item, "tv")))
      .filter(Boolean));
    harbor.setHome({ title: "TMDB 热门", items });
  } catch {
    // 首页这一行失败时保留上一次的内容。
  }
}

async function publishCalendar() {
  await ensureConfig();
  if (!apiKey) {
    harbor.setCalendar([]);
    return;
  }
  try {
    const data = await getJson("/tv/on_the_air", { page: 1 });
    const shows = (data.results || []).slice(0, 8);
    const details = await Promise.all(
      shows.map((show) => getJson("/tv/" + show.id).catch(() => null)),
    );
    const items = [];
    for (let index = 0; index < shows.length; index += 1) {
      const next = details[index] && details[index].next_episode_to_air;
      const title = clip(shows[index].name, 80);
      const when = next && /^\d{4}-\d{2}-\d{2}/.test(String(next.air_date || "")) ? String(next.air_date).slice(0, 10) : "";
      if (!title || !when) continue;
      const episode = Number(next.episode_number);
      const label = Number.isInteger(episode) && episode > 0 ? "第" + episode + "集" : "下一集";
      items.push({
        id: "t" + shows[index].id,
        title,
        text: clip(label + (next.name ? " " + next.name : ""), 80),
        when,
      });
    }
    harbor.setCalendar(items);
  } catch {
    // 即将更新失败时保留上一次的名单。
  }
}

function dateStamp(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}

async function publishAlerts() {
  await ensureConfig();
  if (!apiKey) {
    harbor.setAlerts([]);
    return;
  }
  try {
    const saved = await harbor.call("favorites");
    const items = saved && Array.isArray(saved.items) ? saved.items : [];
    const watching = items
      .filter((item) => item && item.status === "watching" && /^t\d{1,12}$/.test(String(item.id || "")))
      .slice(0, 8);
    if (!watching.length) {
      harbor.setAlerts([]);
      return;
    }
    const details = await Promise.all(
      watching.map((item) => getJson("/tv/" + String(item.id).slice(1)).catch(() => null)),
    );
    const today = new Date();
    const todayStamp = dateStamp(today);
    const earliestDate = new Date(today.getTime());
    earliestDate.setDate(earliestDate.getDate() - 14);
    const earliest = dateStamp(earliestDate);
    const alerts = [];
    for (let index = 0; index < watching.length; index += 1) {
      const last = details[index] && details[index].last_episode_to_air;
      const aired = last && /^\d{4}-\d{2}-\d{2}/.test(String(last.air_date || ""))
        ? String(last.air_date).slice(0, 10)
        : "";
      if (!aired || aired > todayStamp || aired < earliest) continue;
      const title = clip(watching[index].title || details[index].name, 80);
      if (!title) continue;
      const episode = Number(last.episode_number);
      const season = Number(last.season_number);
      const label = Number.isInteger(episode) && episode > 0
        ? (Number.isInteger(season) && season > 0 ? "第" + season + "季第" + episode + "集" : "第" + episode + "集")
        : "新集";
      alerts.push({
        id: String(watching[index].id),
        title,
        text: clip("更新至" + label, 80),
      });
    }
    harbor.setAlerts(alerts);
  } catch {
    // 追更失败时保留上一次的提醒。
  }
}

function personCredit(person, role) {
  const name = clip(person && person.name, 80);
  if (!name) return null;
  return {
    name,
    role: clip(role, 80) || "演职员",
    poster: imageUrl(person.profile_path, "w185"),
  };
}

function creditsOf(credits, creators) {
  const people = [];
  const seen = new Set();
  function push(person, role) {
    const credit = personCredit(person, role);
    if (!credit || seen.has(credit.name + "\0" + credit.role)) return;
    seen.add(credit.name + "\0" + credit.role);
    people.push(credit);
  }
  const crew = credits && Array.isArray(credits.crew) ? credits.crew : [];
  for (const person of crew) {
    if (person && person.job === "Director") push(person, "导演");
  }
  for (const person of Array.isArray(creators) ? creators : []) push(person, "主创");
  const cast = credits && Array.isArray(credits.cast) ? credits.cast : [];
  for (const person of cast) push(person, person.character || "演员");
  return people.slice(0, 20);
}

function seasonLabel(season) {
  const number = Number(season && season.season_number);
  if (!Number.isInteger(number) || number < 0) return "";
  return number === 0 ? "特别篇" : "第" + number + "季";
}

async function episodesOf(showId, seasons) {
  const usable = (Array.isArray(seasons) ? seasons : [])
    .filter((season) => Number(season && season.episode_count) > 0 && seasonLabel(season))
    .sort((a, b) => Number(a.season_number) - Number(b.season_number));
  if (!usable.length) return [];
  const details = await Promise.all(
    usable.map((season) =>
      getJson("/tv/" + showId + "/season/" + season.season_number).catch(() => null),
    ),
  );
  const episodes = [];
  for (let index = 0; index < usable.length; index += 1) {
    const label = seasonLabel(usable[index]);
    const rows = details[index] && Array.isArray(details[index].episodes) ? details[index].episodes : [];
    for (const episode of rows) {
      const episodeNumber = Number(episode && episode.episode_number);
      const seasonNumber = Number(usable[index].season_number);
      if (!Number.isInteger(episodeNumber) || episodeNumber < 1) continue;
      if (!Number.isInteger(seasonNumber) || seasonNumber < 0) continue;
      episodes.push({
        id: "t" + showId + "-s" + seasonNumber + "e" + episodeNumber,
        title: clip(episode.name, 80),
        overview: clip(episode.overview, 280),
        poster: imageUrl(episode.still_path, "w300"),
        index: episodeNumber,
        season: label,
        playable: false,
      });
    }
  }
  return episodes;
}

function detailFrom(kind, item, episodeList) {
  const title = clip(kind === "tv" ? item.name : item.title, 120);
  if (!title) throw new Error("TMDB 没有返回标题");
  const original = clip(kind === "tv" ? item.original_name : item.original_title, 120);
  const seasons = Number(item.number_of_seasons);
  const episodeCount = Number(item.number_of_episodes);
  const runtimes = Array.isArray(item.episode_run_time) ? item.episode_run_time : [];
  return {
    title,
    originalTitle: original && original !== title ? original : "",
    year: yearOf(kind === "tv" ? item.first_air_date : item.release_date),
    overview: clip(item.overview, 2000),
    poster: imageUrl(item.poster_path, "w500"),
    rating: ratingOf(item.vote_average),
    genres: namesOf(item.genres, "name", 8),
    runtime: runtimeOf(kind === "tv" ? runtimes[0] : item.runtime),
    episodes:
      kind === "tv" && seasons > 1
        ? seasons + "季"
        : kind === "tv" && episodeCount > 0
          ? episodeCount + "集"
          : "",
    episodeList: episodeList || [],
    photos: (item.images && Array.isArray(item.images.backdrops) ? item.images.backdrops : [])
      .slice(0, 24)
      .flatMap((image) => {
        const url = imageUrl(image && image.file_path, "w780");
        return url ? [{ url, caption: "" }] : [];
      }),
    regions: namesOf(item.production_countries, "name", 6),
    languages: namesOf(item.spoken_languages, "name", 6),
    releaseDate: clip(kind === "tv" ? item.first_air_date : item.release_date, 40),
    credits: creditsOf(item.credits, item.created_by),
    url: pageUrl(kind, item.id),
    playable: false,
  };
}

harbor.handle("getDetail", async (args) => {
  await ensureConfig();
  if (!apiKey) throw new Error("先填写 TMDB API Key");
  const id = args && args.id ? String(args.id) : "";
  const movie = /^m(\d{1,12})$/.exec(id);
  const show = /^t(\d{1,12})$/.exec(id);
  if (!movie && !show) throw new Error("没有这条详情");
  if (movie) {
    const item = await getJson("/movie/" + movie[1], { append_to_response: "credits,images" });
    return detailFrom("movie", item, []);
  }
  const item = await getJson("/tv/" + show[1], { append_to_response: "credits,images" });
  const episodeList = await episodesOf(show[1], item.seasons);
  return detailFrom("tv", item, episodeList);
});

harbor.handle("getPlayInfo", async () => {
  throw new Error("TMDB 没有播放地址");
});

harbor.handle("search", async (payload) => {
  await ensureConfig();
  const keyword = payload && typeof payload.query === "string" ? payload.query.trim().slice(0, 80) : "";
  if (!apiKey || keyword.length < 2) return { items: [] };
  const data = await getJson("/search/multi", { query: keyword, page: 1, include_adult: false });
  const items = [];
  for (const item of data && Array.isArray(data.results) ? data.results : []) {
    const card = cardFrom(item);
    if (!card) continue;
    items.push(card);
    if (items.length === 16) break;
  }
  return { items: await markLibrary(items) };
});

const QUALITY = {
  all: "",
  bluray_raw: "Blu-?Ray.+VC-?1|Blu-?Ray.+AVC|UHD.+blu-?ray.+HEVC|miniBD",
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

const subscribeForm = {
  description: "按 MoviePilot 的订阅参数提交。剧集可以指定季、开始集和总集数，电影不带这些。打开全集洗版时会同时打开洗版。",
  notice: "选「全部」时不限制质量、分辨率和特效。站点填数字 ID，用逗号分隔。留空的站点、下载器、目录、规则组、剧集组和类别沿用 MoviePilot 默认。搜索间隔留空则跟随系统。",
  fields: [
    { id: "season", type: "text", label: "季", placeholder: "1", value: "1", description: "0 是特别篇。电影不提交季号" },
    { id: "keyword", type: "text", label: "搜索词", placeholder: "可留空", value: "" },
    { id: "include", type: "text", label: "包含", placeholder: "可留空", value: "" },
    { id: "exclude", type: "text", label: "排除", placeholder: "可留空", value: "" },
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
    { id: "best_version", type: "toggle", label: "洗版", value: false },
    { id: "best_version_full", type: "toggle", label: "全集洗版", value: false, description: "只接受覆盖整季的资源" },
    { id: "start_episode", type: "text", label: "开始集", placeholder: "留空表示从第 1 集", value: "", description: "0 到 2000" },
    { id: "total_episode", type: "text", label: "总集数", placeholder: "留空表示按节目集数", value: "", description: "0 到 2000" },
    { id: "search_imdbid", type: "toggle", label: "用 IMDb 搜索", value: false },
    { id: "search_interval", type: "text", label: "搜索间隔", placeholder: "小时，留空跟随系统", value: "", description: "1 到 8760" },
    { id: "custom_words", type: "textarea", label: "识别词", placeholder: "可留空", value: "" },
    { id: "save_path", type: "text", label: "保存目录", placeholder: "可留空", value: "" },
    { id: "downloader", type: "text", label: "下载器", placeholder: "可留空", value: "" },
    { id: "sites", type: "text", label: "站点", placeholder: "1,2,3", value: "" },
    { id: "filter_groups", type: "text", label: "过滤规则组", placeholder: "名称，逗号分隔", value: "" },
    { id: "episode_group", type: "text", label: "剧集组", placeholder: "可留空", value: "" },
    { id: "media_category", type: "text", label: "媒体类别", placeholder: "可留空", value: "" },
  ],
};

harbor.register({
  sidebar: { label: "TMDB", icon: "film" },
  page: { title: "TMDB" },
  settings: { title: "TMDB" },
  search: { title: "TMDB" },
  detailActions: [
    { id: "subscribe", label: "订阅", scope: "plugin", dynamic: true, form: subscribeForm },
  ],
  cardMenu: [
    { id: "open", label: "在 TMDB 打开", scope: "plugin" },
    { id: "subscribe", label: "订阅", scope: "plugin", dynamic: true, form: subscribeForm },
  ],
});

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

function tmdbTarget(item) {
  const id = item && item.id ? String(item.id) : "";
  const movie = /^m(\d{1,12})$/.exec(id);
  if (movie) return { kind: "movie", id: movie[1] };
  const show = /^t(\d{1,12})/.exec(id);
  if (show) return { kind: "tv", id: show[1] };
  return null;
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

let formMaps = { sites: {}, groups: {}, downloaders: {}, episodes: {} };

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

function readEpisodes(payload) {
  const entries = [];
  for (const group of listed(payload)) {
    if (!group || typeof group !== "object") continue;
    const id = typeof group.id === "string" ? group.id.trim() : "";
    const name = typeof group.name === "string" ? group.name.trim() : "";
    if (!id || !name) continue;
    entries.push({ id: id, label: name, real: id });
  }
  return takeOptions(entries, "e", formMaps.episodes);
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
  await ensureConfig();
  const origin = subscribeOrigin.trim();
  const key = subscribeKey.trim();
  let sites = [];
  let groups = [];
  let downloaders = [];
  let episodes = [];
  if (origin && key) {
    const jobs = await Promise.all([
      mpGet("/api/v1/site/").catch(() => null),
      mpGet("/api/v1/system/setting/UserFilterRuleGroups").catch(() => null),
      mpGet("/api/v1/system/setting/Downloaders").catch(() => null),
      tv ? mpGet("/api/v1/media/groups/" + target.id).catch(() => null) : Promise.resolve(null),
    ]);
    sites = readSites(jobs[0]);
    groups = readGroups(jobs[1]);
    downloaders = readDownloaders(jobs[2]);
    episodes = tv ? readEpisodes(jobs[3]) : [];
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
    fields.push(episodes.length
      ? defaultSelect("episode_group", "剧集组", "默认按 TMDB 的播出顺序", episodes)
      : { id: "episode_group", type: "text", label: "剧集组", placeholder: "可留空", value: "" });
  }
  fields.push({ id: "media_category", type: "text", label: "媒体类别", placeholder: "可留空", value: "" });
  const missing = [];
  if (!origin || !key) {
    missing.push("先在设置里保存 MoviePilot 地址和 API Key，站点、规则组和剧集组才会列出来。");
  } else {
    const names = [];
    if (!sites.length) names.push("站点");
    if (!downloaders.length) names.push("下载器");
    if (!groups.length) names.push("过滤规则组");
    if (tv && !episodes.length) names.push("剧集组");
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

harbor.handle("getActionForm", async (args) => {
  if (!args || args.actionId !== "subscribe") return { fields: [] };
  const item = args.item && typeof args.item === "object" ? args.item : {};
  return buildSubscribeForm(tmdbTarget(item));
});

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

function subscribeBody(item, target, values) {
  const full = values && values.best_version_full === true ? 1 : 0;
  const body = {
    name: clip(item.name, 120),
    type: target.kind === "tv" ? "电视剧" : "电影",
    tmdbid: Number(target.id),
    media_source: "themoviedb",
    media_id: target.id,
    best_version: values && values.best_version === true ? 1 : full,
    best_version_full: full,
    search_imdbid: values && values.search_imdbid === true ? 1 : 0,
  };
  if (item.year) body.year = String(item.year);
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
    const episode = mappedText(values, "episode_group", formMaps.episodes);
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
    const target = tmdbTarget(item);
    const name = item.name ? String(item.name).trim() : "";
    if (!target || !name) {
      await harbor.call("notify", { message: "没有可订阅的条目", level: "error" });
      return;
    }
    await ensureConfig();
    const origin = subscribeOrigin.trim().replace(/\/$/, "");
    const key = subscribeKey.trim();
    if (!origin || !key) {
      await harbor.call("notify", {
        message: "先在设置里填写订阅地址和 API Key，并保存",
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
    const body = subscribeBody(item, target, values);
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

harbor.on("cardMenu", (payload) => {
  if (payload && payload.actionId === "subscribe") {
    void subscribe(payload);
    return;
  }
  const id = payload && payload.item ? String(payload.item.id || "") : "";
  const movie = /^m(\d{1,12})$/.exec(id);
  const show = /^t(\d{1,12})$/.exec(id);
  if (!movie && !show) return;
  void harbor.call("openUrl", { url: pageUrl(show ? "tv" : "movie", (movie || show)[1]) });
});

harbor.on("detailAction", (payload) => {
  if (payload && payload.actionId === "subscribe") void subscribe(payload);
});

harbor.on("settings", async (payload) => {
  const values = payload && payload.values ? payload.values : {};
  const nextKey = typeof values.key === "string" ? values.key.trim() : "";
  const nextLanguage = values.language === "en-US" ? "en-US" : "zh-CN";
  const nextOrigin = typeof values.subscribeOrigin === "string" ? values.subscribeOrigin.trim() : "";
  const nextSubscribeKey = typeof values.subscribeKey === "string" ? values.subscribeKey.trim() : "";
  const mediaChanged = nextKey !== apiKey || nextLanguage !== language;
  apiKey = nextKey;
  language = nextLanguage;
  subscribeOrigin = nextOrigin;
  subscribeKey = nextSubscribeKey;
  await harbor.call("storageSet", {
    value: { key: apiKey, language, subscribeOrigin, subscribeKey },
  });
  configReady = Promise.resolve();
  publishSettings();
  if (!mediaChanged) return;
  page = 1;
  void loadList();
  void publishHome();
  void publishCalendar();
  void publishAlerts();
});

harbor.on("filter", (payload) => {
  const id = payload && typeof payload.id === "string" ? payload.id : "";
  if (!LISTS[id]) return;
  const nextGroup = payload && payload.groupId === "tv" ? "tv" : payload && payload.groupId === "movie" ? "movie" : id.startsWith("tv-") ? "tv" : "movie";
  const nextQuery = payload && typeof payload.query === "string" ? payload.query.trim().slice(0, 80) : "";
  const nextSort = payload && typeof payload.sortId === "string" && SORTS.some((item) => item.id === payload.sortId)
    ? payload.sortId
    : sortId;
  const nextOrder = payload && payload.order === "asc" ? "asc" : "desc";
  const nextPage = payload && typeof payload.page === "number"
    ? Math.max(1, Math.min(500, Math.floor(payload.page)))
    : 1;
  if (
    id === filterId &&
    nextGroup === groupId &&
    nextQuery === query &&
    nextSort === sortId &&
    nextOrder === sortOrder &&
    nextPage === page &&
    status !== "error"
  ) return;
  const sameSearch = Boolean(query.trim()) &&
    nextQuery === query &&
    nextPage === page &&
    nextGroup === groupId &&
    nextSort === sortId &&
    nextOrder === sortOrder &&
    status !== "error";
  filterId = id;
  groupId = nextGroup;
  query = nextQuery;
  sortId = nextSort;
  sortOrder = nextOrder;
  page = nextPage;
  if (sameSearch) {
    publish();
    return;
  }
  void loadList();
});

harbor.on("show", (payload) => {
  if (!payload || payload.slot !== "page") return;
  void loadList();
});

harbor.on("home", () => {
  void publishHome();
  void publishCalendar();
  void publishAlerts();
});

publishSettings();
void (async () => {
  await ensureConfig();
  publishSettings();
  if (!apiKey) showError("先填写 TMDB API Key", true);
  else void loadList();
  void publishHome();
  void publishCalendar();
  void publishAlerts();
})();
