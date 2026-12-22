// 服务器按类型名匹配，中文、繁体和英文的写法都要列上。
const MOODS = [
  { id: "light", label: "轻松一下", genres: ["喜剧", "喜劇", "Comedy"] },
  { id: "warm", label: "暖心治愈", genres: ["家庭", "Family", "动画", "動畫", "Animation"] },
  { id: "love", label: "谈个恋爱", genres: ["爱情", "愛情", "Romance"] },
  { id: "cry", label: "认真感动", genres: ["剧情", "劇情", "Drama"] },
  {
    id: "rush",
    label: "热血刺激",
    genres: ["动作", "動作", "Action", "冒险", "冒險", "Adventure", "Action & Adventure", "动作冒险"],
  },
  { id: "brain", label: "烧脑悬疑", genres: ["悬疑", "懸疑", "Mystery", "犯罪", "Crime"] },
  {
    id: "space",
    label: "脑洞大开",
    genres: ["科幻", "Science Fiction", "奇幻", "Fantasy", "Sci-Fi & Fantasy", "Sci-Fi"],
  },
  { id: "scare", label: "吓自己", genres: ["恐怖", "Horror", "惊悚", "驚悚", "Thriller"] },
  { id: "real", label: "长点见识", genres: ["纪录", "纪录片", "紀錄", "紀錄片", "Documentary", "历史", "歷史", "History"] },
];

const THIS_YEAR = new Date().getFullYear();
const ERAS = [
  { id: "new", label: "近三年", from: THIS_YEAR - 2, to: THIS_YEAR },
  { id: "tens", label: "2010 年代", from: 2010, to: 2019 },
  { id: "zeros", label: "2000 年代", from: 2000, to: 2009 },
  { id: "old", label: "八九十年代", from: 1980, to: 1999 },
];

const RATINGS = [
  { id: "r7", label: "7 分以上", min: 7 },
  { id: "r8", label: "8 分以上", min: 8 },
];

// 只用在电影上，剧集的片长各家服务器算法不一样。
const LENGTHS = [
  { id: "short", label: "90 分钟内", from: 1, to: 90 },
  { id: "normal", label: "90 分钟到两小时", from: 90, to: 120 },
  { id: "long", label: "两小时以上", from: 120, to: Infinity },
];

const KINDS = [
  { id: "movie", label: "电影", type: "Movie" },
  { id: "tv", label: "剧集", type: "Series" },
];

const DRAW_LIMIT = 50;
const MAX_RECENT = 60;
const MAX_BLOCKED = 300;
const MAX_HISTORY = 20;
const DEFAULT_COUNT = 3;

let kindId = "movie";
let choice = { mood: "", era: "", rating: "", length: "", seen: "unseen" };
// Harbor 1.7.10 起才给片长，没见过片长就不显示这一组。
let knowsLength = false;
let status = "loading";
let errorText = "";
let batches = [];
let batchIndex = -1;
let drawSeq = 0;
let homeSeq = 0;

// 能抽电影或剧集的媒体库。Harbor 1.7.10 之前不给类型，那时全部列出来。
const LIBRARY_KINDS = { movies: ["movie"], tvshows: ["tv"], mixed: ["movie", "tv"], "": ["movie", "tv"] };
const MAX_LIBRARIES = 31;
let libraries = [];

let saved = { count: DEFAULT_COUNT, library: "", blocked: [], recent: [], daily: { day: "", ids: [] } };

function idList(value, max) {
  if (!Array.isArray(value)) return [];
  return value.filter((id) => typeof id === "string" && /^[\w.-]{1,80}$/.test(id)).slice(-max);
}

function countOf(value) {
  const count = Math.round(Number(value));
  return count >= 1 && count <= 10 ? count : DEFAULT_COUNT;
}

const ready = (async () => {
  try {
    const stored = await harbor.call("storageGet");
    if (stored && typeof stored === "object") {
      const daily = stored.daily && typeof stored.daily === "object" ? stored.daily : {};
      saved = {
        count: countOf(stored.count),
        library: idList([stored.library], 1)[0] || "",
        blocked: idList(stored.blocked, MAX_BLOCKED),
        recent: idList(stored.recent, MAX_RECENT),
        daily: { day: typeof daily.day === "string" ? daily.day : "", ids: idList(daily.ids, 10) },
      };
    }
  } catch {
    // 读不到就用默认值。
  }
})();

async function loadLibraries() {
  try {
    const views = await harbor.call("getViews");
    libraries = (Array.isArray(views) ? views : [])
      .filter((view) => view && view.id && view.name && LIBRARY_KINDS[view.collectionType || ""])
      .slice(0, MAX_LIBRARIES);
  } catch {
    // 读不到就留着上一次的列表。
  }
}

/** 换了服务器，或者库被删了，就当作全部媒体库。 */
function currentLibrary() {
  return libraries.find((view) => view.id === saved.library);
}

function kindsHere() {
  const library = currentLibrary();
  const ids = LIBRARY_KINDS[(library && library.collectionType) || ""];
  return KINDS.filter((kind) => ids.includes(kind.id));
}

function keepKind() {
  const kinds = kindsHere();
  if (!kinds.some((kind) => kind.id === kindId)) kindId = kinds[0].id;
}

function librarySwitcher() {
  if (libraries.length < 2) return undefined;
  const library = currentLibrary();
  return {
    activeId: library ? "lib-" + libraries.indexOf(library) : "all",
    options: [
      { id: "all", label: "全部媒体库" },
      ...libraries.map((view, index) => ({ id: "lib-" + index, label: view.name })),
    ],
  };
}

async function save() {
  try {
    await harbor.call("storageSet", { value: saved });
  } catch {
    // 存不上只影响下次打开，不打断这次。
  }
}

function shuffle(list) {
  const next = list.slice();
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function hasGenre(item, genres) {
  const have = (Array.isArray(item.genres) ? item.genres : []).map((name) => String(name).toLowerCase());
  return genres.some((name) => have.includes(name.toLowerCase()));
}

function minutesOf(item) {
  const seconds = Number(item.runtimeSec);
  return seconds > 0 ? Math.max(1, Math.round(seconds / 60)) : 0;
}

function lengthOf(kind, picked) {
  return kind.type === "Movie" ? LENGTHS.find((entry) => entry.id === picked.length) : undefined;
}

function queryFrom(kind, picked) {
  const era = ERAS.find((entry) => entry.id === picked.era);
  const rating = RATINGS.find((entry) => entry.id === picked.rating);
  const query = {
    includeItemTypes: kind.type,
    recursive: true,
    sortBy: "Random",
    limit: DRAW_LIMIT,
    filters: picked.seen === "seen" ? "IsPlayed" : "IsUnplayed",
  };
  const library = currentLibrary();
  if (library) query.parentId = library.id;
  if (era) {
    const years = [];
    for (let year = era.from; year <= era.to; year += 1) years.push(year);
    query.years = years.join(",");
  }
  if (rating) query.minCommunityRating = rating.min;
  return query;
}

async function fetchPool(query) {
  const result = await harbor.call("getItems", query);
  return result && Array.isArray(result.items) ? result.items : [];
}

/** 服务器没认某个条件时，这里再筛一遍，不让不合条件的混进来。 */
function fits(item, kind, picked, mood) {
  if (!item || !item.id || item.type !== kind.type) return false;
  if (Boolean(item.played) !== (picked.seen === "seen")) return false;
  const era = ERAS.find((entry) => entry.id === picked.era);
  if (era && !(item.year >= era.from && item.year <= era.to)) return false;
  const rating = RATINGS.find((entry) => entry.id === picked.rating);
  if (rating && !(Number(item.communityRating) >= rating.min)) return false;
  const length = lengthOf(kind, picked);
  if (length) {
    const minutes = minutesOf(item);
    // 正好 90 分钟算前一档，正好两小时算中间一档。
    if (!(minutes >= length.from && minutes <= length.to)) return false;
    if (length.from > 1 && minutes === length.from) return false;
  }
  if (mood && !hasGenre(item, mood.genres)) return false;
  return true;
}

async function candidates(kind, picked, wanted) {
  const query = queryFrom(kind, picked);
  const mood = MOODS.find((entry) => entry.id === picked.mood);
  const found = new Map();
  const collect = (items) => {
    for (const item of items) {
      if (item && item.type === "Movie" && minutesOf(item) > 0) knowsLength = true;
      if (fits(item, kind, picked, mood) && !saved.blocked.includes(item.id)) found.set(item.id, item);
    }
  };
  // 服务器不能按片长查，选了片长就多抽几次。抽到的不满一页，说明已经全在这里了。
  const rounds = lengthOf(kind, picked) ? 4 : 1;
  const gather = async (request) => {
    for (let round = 0; round < rounds && found.size < wanted; round += 1) {
      const items = await fetchPool(request);
      collect(items);
      if (items.length < DRAW_LIMIT) return;
    }
  };
  if (!mood) {
    await gather(query);
    return [...found.values()];
  }
  // Emby 用竖线分隔多个类型，飞牛用逗号。
  for (const separator of ["|", ","]) {
    await gather({ ...query, genres: mood.genres.join(separator) });
    if (found.size >= wanted) return [...found.values()];
  }
  // 两种都没凑够时，多抽几次自己挑。
  for (let round = 0; round < 3 && found.size < wanted; round += 1) {
    collect(await fetchPool(query));
  }
  return [...found.values()];
}

/** 先挑最近没抽到过的，不够再用抽到过的补。 */
function pickFrom(pool, count, avoid) {
  const mixed = shuffle(pool);
  const fresh = mixed.filter((item) => !avoid.includes(item.id));
  const again = mixed.filter((item) => avoid.includes(item.id));
  return fresh.concat(again).slice(0, count);
}

function remember(items) {
  const ids = items.map((item) => item.id);
  saved.recent = saved.recent.filter((id) => !ids.includes(id)).concat(ids).slice(-MAX_RECENT);
}

function cardOf(item) {
  const rating = Number(item.communityRating);
  const genres = Array.isArray(item.genres) ? item.genres.slice(0, 3).join(" / ") : "";
  const minutes = item.type === "Movie" ? minutesOf(item) : 0;
  return {
    id: item.id,
    title: item.name || "未命名",
    subtitle: [minutes ? minutes + " 分钟" : "", genres, item.overview || ""].filter(Boolean).join(" · ").slice(0, 80),
    poster: "",
    libraryItemId: item.id,
    open: "library",
    rating: rating > 0 ? String(Math.round(rating * 10) / 10) : "",
    year: item.year || 0,
    playable: false,
  };
}

function groupOf(kind) {
  const chip = (entry, section) => ({ id: kind.id + "-" + entry.id, label: entry.label, section });
  const actions = [{ id: "again", label: "换一批" }];
  if (batchIndex > 0) actions.push({ id: "back", label: "上一批" });
  return {
    id: kind.id,
    label: kind.label,
    pick: "section",
    filters: [
      ...actions.map((entry) => chip(entry, "手气")),
      ...MOODS.map((entry) => chip(entry, "心情")),
      ...(kind.type === "Movie" && knowsLength ? LENGTHS.map((entry) => chip(entry, "片长")) : []),
      ...RATINGS.map((entry) => chip(entry, "评分")),
      ...ERAS.map((entry) => chip(entry, "年代")),
      chip({ id: "unseen", label: "没看过" }, "看过没"),
      chip({ id: "seen", label: "想重温" }, "看过没"),
    ],
  };
}

function publish() {
  const length = kindId === "movie" ? choice.length : "";
  const active = [choice.mood, length, choice.rating, choice.era, choice.seen]
    .filter(Boolean)
    .map((id) => kindId + "-" + id);
  harbor.setLibrary({
    groups: kindsHere().map(groupOf),
    sourceSwitcher: librarySwitcher(),
    activeGroupId: kindId,
    activeFilterId: active[active.length - 1] || "",
    activeFilterIds: active,
    views: ["poster", "thumb", "list"],
    items: (batches[batchIndex] || []).map(cardOf),
    status,
    error: errorText,
  });
}

function messageOf(error) {
  const text = error && typeof error.message === "string" ? error.message : "";
  return text ? "没有读到媒体库：" + text : "没有读到媒体库，先确认已经连接服务器";
}

async function draw(fresh) {
  const seq = ++drawSeq;
  if (fresh) {
    batches = [];
    batchIndex = -1;
  }
  status = "loading";
  errorText = "";
  publish();
  await ready;
  if (libraries.length === 0) await loadLibraries();
  if (seq !== drawSeq) return;
  keepKind();
  const kind = KINDS.find((entry) => entry.id === kindId) || KINDS[0];
  try {
    const pool = await candidates(kind, choice, saved.count);
    if (seq !== drawSeq) return;
    const picked = pickFrom(pool, saved.count, saved.recent);
    batches = batches.slice(0, batchIndex + 1).concat([picked]).slice(-MAX_HISTORY);
    batchIndex = batches.length - 1;
    remember(picked);
    status = "ready";
    void save();
  } catch (error) {
    if (seq !== drawSeq) return;
    status = "error";
    errorText = messageOf(error);
  }
  publish();
}

function dayOf(date) {
  return date.getFullYear() + "-" + (date.getMonth() + 1) + "-" + date.getDate();
}

/** 首页同一天一直是这几部，过了零点再换。 */
async function refreshHome() {
  const seq = ++homeSeq;
  await ready;
  const today = dayOf(new Date());
  try {
    let items = [];
    if (saved.daily.day === today && saved.daily.ids.length > 0) {
      const byId = new Map(
        (await fetchPool({ ids: saved.daily.ids.join(","), limit: saved.daily.ids.length })).map((item) => [
          item.id,
          item,
        ]),
      );
      items = saved.daily.ids.map((id) => byId.get(id)).filter(Boolean);
    }
    if (items.length === 0) {
      if (libraries.length === 0) await loadLibraries();
      const first = kindsHere()[0];
      const base = { mood: "", era: "", rating: "r7", seen: "unseen" };
      let pool = await candidates(first, base, saved.count);
      if (pool.length < saved.count) pool = await candidates(first, { ...base, rating: "" }, saved.count);
      items = pickFrom(pool, saved.count, saved.recent);
      if (seq !== homeSeq) return;
      if (items.length > 0) {
        saved.daily = { day: today, ids: items.map((item) => item.id) };
        remember(items);
        void save();
      }
    }
    if (seq !== homeSeq) return;
    const cards = items.filter((item) => !saved.blocked.includes(item.id)).map(cardOf);
    harbor.setHome(cards.length > 0 ? [{ title: "今晚看什么", items: cards }] : []);
  } catch {
    // 还没连上服务器时先空着，下一次 home 再试。
  }
}

async function replaceCard(id, block) {
  await ready;
  if (block && !saved.blocked.includes(id)) {
    saved.blocked = saved.blocked.concat(id).slice(-MAX_BLOCKED);
    void save();
    void harbor.call("notify", { message: "以后不再推荐这部" }).catch(() => {});
    if (saved.daily.ids.includes(id)) void refreshHome();
  }
  const batch = batches[batchIndex];
  if (!batch || !batch.some((item) => item.id === id)) return;
  const seq = drawSeq;
  const kind = KINDS.find((entry) => entry.id === kindId) || KINDS[0];
  let next = null;
  try {
    const shown = batch.map((item) => item.id);
    const pool = (await candidates(kind, choice, batch.length + 1)).filter((item) => !shown.includes(item.id));
    next = pickFrom(pool, 1, saved.recent)[0] || null;
  } catch {
    // 换不到时，不再推荐的那部仍然要拿掉。
  }
  // 等待期间换过一批，这次替换就不算了。
  if (seq !== drawSeq || batches[batchIndex] !== batch) return;
  if (!next && !block) {
    void harbor.call("notify", { message: "没有别的可以换了", level: "error" }).catch(() => {});
    return;
  }
  batches[batchIndex] = batch.flatMap((item) => (item.id === id ? (next ? [next] : []) : [item]));
  if (next) {
    remember([next]);
    void save();
  }
  publish();
}

function settingsForm() {
  const blocked = saved.blocked.length;
  return {
    description: "从自己的媒体库里抽影片，不访问外部网站。首页的推荐每天换一次。在插件页右上角可以只选一个媒体库，首页也跟着变。",
    notice: blocked > 0 ? "有 " + blocked + " 部设成了不再推荐。" : "",
    fields: [
      { id: "count", type: "slider", label: "每次抽几部", min: 1, max: 10, step: 1, value: saved.count },
      ...(blocked > 0
        ? [
            {
              id: "restore",
              type: "toggle",
              label: "恢复不再推荐的影片",
              description: "打开后清空这份名单，然后自动关上",
              value: false,
            },
          ]
        : []),
    ],
  };
}

harbor.handle("getDetail", async ({ id }) => {
  const item = await harbor.call("getItem", { id });
  return {
    title: item.name,
    originalTitle: item.originalTitle || "",
    year: item.year,
    overview: item.overview || "",
    rating: item.communityRating ? String(Math.round(item.communityRating * 10) / 10) : "",
    genres: item.genres || [],
    playable: false,
  };
});

harbor.on("show", async (payload) => {
  const slot = payload && payload.slot;
  if (slot === "settings") {
    await ready;
    harbor.setSettings(settingsForm());
    return;
  }
  if (slot !== "page") return;
  // 回到这一页时留着刚才抽到的，从详情返回还能接着挑。
  if (batchIndex >= 0) publish();
  else void draw(true);
  // 媒体库可能刚增减过，更新一下右上角的名单。
  await ready;
  const before = currentLibrary();
  await loadLibraries();
  if (before && !currentLibrary()) void draw(true);
  else publish();
});

harbor.on("source", async (payload) => {
  if (!payload || typeof payload.id !== "string") return;
  const picked = payload.id === "all" ? null : libraries[Number(payload.id.slice(4))];
  if (picked === undefined) return;
  await ready;
  saved.library = picked ? picked.id : "";
  // 首页今天的推荐也跟着换成这个库的。
  saved.daily = { day: "", ids: [] };
  void save();
  keepKind();
  await draw(true);
  void refreshHome();
});

harbor.on("filter", (payload) => {
  if (!payload) return;
  const nextKind = KINDS.some((entry) => entry.id === payload.groupId) ? payload.groupId : kindId;
  if (nextKind !== kindId) {
    kindId = nextKind;
    void draw(true);
    return;
  }
  // 失败后点「重试」。
  if (payload.reason === "page") {
    void draw(false);
    return;
  }
  const ids = (Array.isArray(payload.ids) ? payload.ids : [])
    .filter((id) => typeof id === "string" && id.startsWith(kindId + "-"))
    .map((id) => id.slice(kindId.length + 1));
  if (ids.includes("back")) {
    drawSeq += 1;
    if (batchIndex > 0) batchIndex -= 1;
    status = "ready";
    errorText = "";
    publish();
    return;
  }
  if (ids.includes("again")) {
    void draw(false);
    return;
  }
  const pick = (list) => (list.find((entry) => ids.includes(entry.id)) || { id: "" }).id;
  choice = {
    mood: pick(MOODS),
    era: pick(ERAS),
    rating: pick(RATINGS),
    // 剧集没有片长这一组，切回电影时还用原来选的。
    length: kindId === "movie" ? pick(LENGTHS) : choice.length,
    seen: ids.includes("seen") ? "seen" : "unseen",
  };
  void draw(true);
});

harbor.on("cardMenu", (payload) => {
  if (!payload || !payload.item || !payload.item.id) return;
  if (payload.actionId === "swap") void replaceCard(payload.item.id, false);
  if (payload.actionId === "block") void replaceCard(payload.item.id, true);
});

harbor.on("settings", async (payload) => {
  const values = payload && payload.values;
  if (!values) return;
  await ready;
  saved.count = countOf(values.count);
  if (values.restore === true) saved.blocked = [];
  await save();
  harbor.setSettings(settingsForm());
});

harbor.on("home", () => {
  void refreshHome();
});

harbor.register({
  sidebar: { label: "今晚看什么", icon: "popcorn" },
  page: { title: "今晚看什么" },
  settings: { title: "今晚看什么" },
  cardMenu: [
    { id: "swap", label: "换掉这部", scope: "plugin" },
    { id: "block", label: "不再推荐", scope: "plugin" },
  ],
});

void refreshHome();
