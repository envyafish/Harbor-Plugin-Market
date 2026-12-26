// 飞牛音乐（fnOS Music）直连插件，Harbor 1.7.15+
//
// 接口事实来自开源客户端 kuilei0926/FeiNiuMusic、MaYunFei/mygo-music-feiniu 和
// qianlipp/fn-music-bridge：服务在 <NAS>/music/api/v1 下，返回 {code, msg, data}，
// 登录后用 Cookie: music-token=<userToken> 认证。官方客户端直连时不带 authx 签名。

const PLUGIN_ID = "feiniu-music";
const API = "/music/api/v1";
const PAGE_SIZE = 40;
const SEARCH_LIMIT = 16;
const COVER_SIZE = 500;
const MAX_TRACKS = 2000;
const LYRIC_LINES = 500;
const NEED_SETTINGS = "请先填写飞牛 NAS 地址和飞牛音乐账号密码";
const LOGIN_EXPIRED = "登录已失效，请在设置里重新保存账号密码";

const GROUPS = [
  {
    id: "album",
    label: "专辑",
    filters: [
      { id: "album-all", label: "全部专辑" },
      { id: "album-recent", label: "最近添加" },
    ],
  },
  {
    id: "song",
    label: "歌曲",
    filters: [
      { id: "song-all", label: "全部歌曲" },
      { id: "song-recent", label: "最近添加" },
      { id: "song-played", label: "最近播放" },
      { id: "song-liked", label: "我喜欢的" },
    ],
  },
  { id: "artist", label: "歌手", filters: [{ id: "artist-all", label: "全部歌手" }] },
  { id: "playlist", label: "歌单", filters: [{ id: "playlist-all", label: "全部歌单" }] },
];

let config = { origin: "", user: "", password: "", accessCode: "", deviceId: "" };
let token = "";
let accountName = "";
let loginPromise = null;
let requestSeq = 0;
let state = {
  groupId: "album",
  filterId: "album-all",
  query: "",
  page: 1,
  items: [],
  total: 0,
  hasMore: false,
  status: "loading",
  error: "",
};
/** Lists fetched in one piece (recently played, liked, local search). Kept while turning pages. */
let wholeList = { key: "", items: [] };

// ---------- 工具 ----------

function list(value) {
  return Array.isArray(value) ? value : [];
}

function str(value) {
  return value === undefined || value === null ? "" : String(value);
}

function clip(value, max) {
  return str(value).trim().slice(0, max);
}

function safeId(value) {
  return str(value).replace(/[^\w.-]/g, "_");
}

function prefixed(prefix, guid) {
  const id = safeId(guid);
  return id ? prefix + "-" + id : "";
}

/** tr-<guid>.2 is the second time a song appears in a playlist. */
function serverId(id) {
  const text = str(id);
  const raw = text.slice(3);
  return text.startsWith("tr-") ? raw.replace(/\.\d+$/, "") : raw;
}

function utf8Bytes(text) {
  return new TextEncoder().encode(text);
}

function base64Utf8(text) {
  const bytes = utf8Bytes(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

// ---------- SHA-256 ----------

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function rotr(value, bits) {
  return (value >>> bits) | (value << (32 - bits));
}

function sha256Hex(text) {
  const bytes = utf8Bytes(text);
  const bitLength = bytes.length * 8;
  const size = (((bytes.length + 9 + 63) >> 6) << 6);
  const buffer = new Uint8Array(size);
  buffer.set(bytes);
  buffer[bytes.length] = 0x80;
  const view = new DataView(buffer.buffer);
  view.setUint32(size - 8, Math.floor(bitLength / 0x100000000));
  view.setUint32(size - 4, bitLength >>> 0);

  const hash = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Uint32Array(64);
  for (let offset = 0; offset < size; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = hash;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    hash[0] = (hash[0] + a) >>> 0;
    hash[1] = (hash[1] + b) >>> 0;
    hash[2] = (hash[2] + c) >>> 0;
    hash[3] = (hash[3] + d) >>> 0;
    hash[4] = (hash[4] + e) >>> 0;
    hash[5] = (hash[5] + f) >>> 0;
    hash[6] = (hash[6] + g) >>> 0;
    hash[7] = (hash[7] + h) >>> 0;
  }
  return hash.map((value) => value.toString(16).padStart(8, "0")).join("");
}

// ---------- 配置与登录 ----------

function normalizeOrigin(value) {
  let origin = str(value).trim().replace(/\/+$/, "");
  origin = origin.replace(/\/music(\/api(\/v1)?)?$/i, "");
  return origin.replace(/\/+$/, "");
}

function randomHex32() {
  let out = "";
  for (let i = 0; i < 32; i++) out += Math.floor(Math.random() * 16).toString(16);
  return out;
}

function applyConfig(value) {
  const source = value && typeof value === "object" ? value : {};
  const text = (key) => (typeof source[key] === "string" ? source[key] : "");
  config = {
    origin: normalizeOrigin(text("origin")),
    user: text("user").trim(),
    password: text("password"),
    accessCode: text("accessCode").trim(),
    deviceId: /^[0-9a-f]{32}$/i.test(text("deviceId")) ? text("deviceId") : randomHex32(),
  };
  token = text("token");
  accountName = text("accountName");
}

function configured() {
  return Boolean(config.origin && config.user && config.password);
}

async function saveConfig() {
  await harbor
    .call("storageSet", { value: { ...config, token, accountName } })
    .catch(() => null);
}

function accessHeaders() {
  if (!config.accessCode) return {};
  return { "x-access-code": base64Utf8(config.accessCode), "x-access-source": "app" };
}

function authHeaders() {
  const headers = { ...accessHeaders() };
  if (token) headers.Cookie = "music-token=" + token;
  return headers;
}

/** Harbor fetches covers itself, so it needs the same cookie and access code. */
async function applyImageHeaders() {
  let host = "";
  try {
    host = new URL(config.origin).hostname;
  } catch {
    host = "";
  }
  const headers = authHeaders();
  const rules = token && host ? [{ hosts: [host], headers }] : [];
  try {
    await harbor.call("setImageHeaders", { rules });
  } catch {
    // Older Harbor has no setImageHeaders. Lists still work without covers.
  }
}

async function login() {
  if (!configured()) throw new Error(NEED_SETTINGS);
  if (loginPromise) return loginPromise;
  loginPromise = (async () => {
    let response;
    try {
      response = await harbor.call("httpPost", {
        url: config.origin + API + "/user/password-login",
        headers: { "Content-Type": "application/json", ...accessHeaders() },
        body: JSON.stringify({
          username: config.user,
          password: sha256Hex(config.password),
          deviceId: config.deviceId,
        }),
        includeHeaders: true,
      });
    } catch (error) {
      if (error && error.message === "响应过大") throw error;
      throw new Error("连接不上飞牛 NAS，请检查地址");
    }
    let payload = null;
    try {
      payload = JSON.parse(response.body);
    } catch {
      payload = null;
    }
    if (!payload || typeof payload !== "object") {
      throw new Error("飞牛没有返回登录数据（HTTP " + response.status + "），请确认地址是飞牛 NAS");
    }
    const code = Number(payload.code);
    if (code !== 0) {
      if (code === 120001) throw new Error("用户名或密码错误");
      throw new Error(str(payload.msg) || "登录失败（" + code + "）");
    }
    const data = payload.data || {};
    const next = str(data.userToken);
    if (!next) throw new Error("飞牛登录成功但没有返回令牌");
    token = next;
    accountName = str(data.user && data.user.name) || config.user;
    await saveConfig();
    await applyImageHeaders();
  })().finally(() => {
    loginPromise = null;
  });
  return loginPromise;
}

function apiUrl(path, query) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query || {})) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return config.origin + API + path + (qs ? "?" + qs : "");
}

function expired(status, payload) {
  if (status === 401) return true;
  if (!payload) return false;
  const code = Number(payload.code);
  return code === 401 || /invalid token|token.*(expired|invalid)|未登录|登录.*(失效|过期)/i.test(str(payload.msg));
}

async function api(path, options = {}, retried = false) {
  if (!configured()) throw new Error(NEED_SETTINGS);
  if (!token) await login();
  const usedToken = token;
  const method = options.method || "GET";
  const args = {
    url: apiUrl(path, options.query),
    headers: { ...authHeaders() },
    includeHeaders: true,
  };
  if (method === "POST") {
    args.headers["Content-Type"] = "application/json";
    args.body = JSON.stringify(options.body || {});
  }
  let response;
  try {
    response = await harbor.call(method === "POST" ? "httpPost" : "httpGet", args);
  } catch (error) {
    if (error && error.message === "响应过大") throw error;
    throw new Error("连接不上飞牛音乐");
  }
  let payload = null;
  try {
    payload = JSON.parse(response.body);
  } catch {
    payload = null;
  }
  if (expired(response.status, payload)) {
    if (retried) throw new Error(LOGIN_EXPIRED);
    if (token === usedToken) {
      token = "";
      await login();
    }
    return api(path, options, true);
  }
  if (!payload || typeof payload !== "object") {
    throw new Error("飞牛音乐返回的不是数据（HTTP " + response.status + "）");
  }
  const code = Number(payload.code);
  if (code !== 0) {
    if (code === 120001) throw new Error("用户名或密码错误");
    throw new Error(str(payload.msg) || "飞牛音乐返回错误（" + code + "）");
  }
  return payload.data;
}

function pageOf(data) {
  const body = data && typeof data === "object" ? data : {};
  return { list: list(body.list), total: Number(body.total) || 0 };
}

// ---------- 转成 Harbor 的格式 ----------

function coverUrl(coverId) {
  const id = str(coverId);
  if (!id || !config.origin) return "";
  return config.origin + API + "/static/cover?coverId=" + encodeURIComponent(id) + "&size=" + COVER_SIZE;
}

function yearOf(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) return 0;
  if (number >= 1888 && number <= 2100) return number;
  const ms = number > 1e12 ? number : number > 1e9 ? number * 1000 : 0;
  if (!ms) return 0;
  const year = new Date(ms).getFullYear();
  return year >= 1888 && year <= 2100 ? year : 0;
}

function artistsOf(track) {
  return list(track && track.artists).filter((artist) => artist && typeof artist === "object");
}

function artistNames(track) {
  return artistsOf(track).map((artist) => str(artist.name)).filter(Boolean).join(" / ");
}

function deleted(track) {
  return Boolean(
    track.isAudioFileDeleted || track.audioFileDeleted || track.audio_file_deleted || String(track.accessStatus) === "3",
  );
}

/** Feiniu sends duration in milliseconds. */
function seconds(track) {
  const ms = Number(track.duration) || Number(track.audioSpec && track.audioSpec.duration) || 0;
  const value = Math.round(ms / 100) / 10;
  return value > 0 && value <= 86400 ? value : undefined;
}

function songFields(track) {
  const album = track.album && typeof track.album === "object" ? track.album : {};
  const artists = artistsOf(track);
  const fields = {
    artist: clip(artistNames(track), 120),
    artistId: artists.length ? prefixed("ar", artists[0].guid) : "",
    album: clip(album.name, 120),
    albumId: prefixed("al", album.guid),
    duration: seconds(track),
    poster: coverUrl(track.coverId || album.coverId),
  };
  if (deleted(track)) fields.playable = false;
  return fields;
}

function songCard(track) {
  return {
    ...songFields(track),
    id: prefixed("tr", track.guid),
    kind: "track",
    title: clip(track.title, 80) || "未知歌曲",
    subtitle: clip(artistNames(track), 80),
  };
}

function albumCard(album) {
  const artists = list(album.artists).map((artist) => str(artist && artist.name)).filter(Boolean).join(" / ");
  return {
    id: prefixed("al", album.guid),
    kind: "album",
    title: clip(album.name, 80) || "未知专辑",
    subtitle: clip(artists, 80) || (album.trackCount ? album.trackCount + " 首" : ""),
    year: yearOf(album.releaseDate),
    poster: coverUrl(album.coverId),
  };
}

function artistCard(artist) {
  const parts = [];
  if (artist.albumCount) parts.push(artist.albumCount + " 张专辑");
  if (artist.trackCount) parts.push(artist.trackCount + " 首");
  return {
    id: prefixed("ar", artist.guid),
    kind: "artist",
    title: clip(artist.name, 80) || "未知歌手",
    subtitle: parts.join(" · "),
    poster: coverUrl(artist.coverId),
  };
}

function playlistCard(playlist) {
  return {
    id: prefixed("pl", playlist.guid),
    kind: "playlist",
    title: clip(playlist.name, 80) || "未命名歌单",
    subtitle: playlist.trackCount ? playlist.trackCount + " 首" : "",
    poster: coverUrl(playlist.coverId),
  };
}

const CARD = { album: albumCard, song: songCard, artist: artistCard, playlist: playlistCard };

function validGuid(item) {
  return item && typeof item === "object" && str(item.guid);
}

function tracks(songs, inAlbum) {
  const seen = new Map();
  const used = new Set();
  const out = [];
  for (const song of list(songs)) {
    if (!validGuid(song) || out.length >= MAX_TRACKS) continue;
    const base = prefixed("tr", song.guid);
    const count = (seen.get(base) || 0) + 1;
    seen.set(base, count);
    const id = count > 1 ? base + "." + count : base;
    if (used.has(id)) continue;
    used.add(id);
    const item = { ...songFields(song), id, title: clip(song.title, 120) || "未知歌曲" };
    if (inAlbum) {
      const index = Number(song.trackNo);
      const disc = Number(song.discNo);
      if (index >= 1 && index <= 9999) item.index = index;
      if (disc >= 1 && disc <= 99) item.disc = disc;
    }
    out.push(item);
  }
  return out;
}

function uniqueCards(items, card) {
  const seen = new Set();
  const out = [];
  for (const item of list(items)) {
    if (!validGuid(item)) continue;
    const value = card(item);
    if (!value.id || seen.has(value.id)) continue;
    seen.add(value.id);
    out.push(value);
  }
  return out;
}

// ---------- 列表 ----------

function publish() {
  const view = {
    groups: GROUPS,
    activeGroupId: state.groupId,
    activeFilterId: state.filterId,
    items: state.items,
    status: state.status,
    error: state.error,
    searchable: true,
    searchScope: "group",
    query: state.query,
    views: ["poster", "list"],
    page: state.page,
    pageSize: PAGE_SIZE,
    total: state.total,
    hasMore: state.hasMore,
  };
  if (state.status === "error" && /设置|密码|登录|地址/.test(state.error)) view.action = "settings";
  harbor.setLibrary(view);
}

function paged(page, size) {
  return { page, size };
}

/** Server-paged lists. Returns raw items plus paging. */
async function fetchServerPage(filterId, page) {
  const query = paged(page, PAGE_SIZE);
  let path = "";
  if (filterId === "album-all") path = "/album/list";
  else if (filterId === "album-recent") {
    path = "/album/list";
    query.sort = "newTrackAddedAt,desc";
  } else if (filterId === "song-all") path = "/track/list";
  else if (filterId === "song-recent") {
    path = "/track/list";
    query.sort = "createdAt,desc";
  } else if (filterId === "artist-all") path = "/artist/list";
  else if (filterId === "playlist-all") path = "/playlist/list";
  const data = pageOf(await api(path, { query }));
  const total = data.total;
  return {
    items: data.list,
    total,
    hasMore: total ? page * PAGE_SIZE < total : data.list.length >= PAGE_SIZE,
    page,
  };
}

async function fetchWhole(filterId) {
  if (filterId === "song-played") {
    return pageOf(await api("/play-history/list", { query: { page: 1, size: 100 } })).list;
  }
  if (filterId === "song-liked") {
    return pageOf(await api("/favorite-track/list", { query: { page: 1, size: -1, sort: "favoriteAt,desc" } })).list;
  }
  return [];
}

const SEARCH_PATH = {
  album: "/search/album",
  song: "/search/track",
  artist: "/search/artist",
  playlist: "/search/playlist",
};

function localMatch(item, word) {
  const texts = [item.title, item.name, item.album && item.album.name, artistNames(item)];
  return texts.some((text) => str(text).toLowerCase().includes(word));
}

function sliceLocal(items, page) {
  const offset = (page - 1) * PAGE_SIZE;
  return {
    items: items.slice(offset, offset + PAGE_SIZE),
    total: items.length,
    hasMore: items.length > offset + PAGE_SIZE,
    page,
  };
}

async function fetchPage({ groupId, filterId, query, page }, turningPage) {
  const local = filterId === "song-played" || filterId === "song-liked";
  if (local) {
    const key = filterId;
    if (!turningPage || wholeList.key !== key) wholeList = { key, items: await fetchWhole(filterId) };
    const word = query.toLowerCase();
    return sliceLocal(word ? wholeList.items.filter((item) => localMatch(item, word)) : wholeList.items, page);
  }
  if (query) {
    const data = pageOf(await api(SEARCH_PATH[groupId], { query: { q: query, page, size: PAGE_SIZE } }));
    return {
      items: data.list,
      total: data.total,
      hasMore: data.total ? page * PAGE_SIZE < data.total : data.list.length >= PAGE_SIZE,
      page,
    };
  }
  return fetchServerPage(filterId, page);
}

async function load(next, turningPage) {
  const seq = ++requestSeq;
  const sameList = next.groupId === state.groupId;
  state = { ...state, ...next, items: sameList ? state.items : [], status: "loading", error: "" };
  if (configured()) publish();
  try {
    if (!configured()) throw new Error(NEED_SETTINGS);
    const result = await fetchPage(next, turningPage);
    if (seq !== requestSeq) return;
    state = {
      ...state,
      ...result,
      items: uniqueCards(result.items, CARD[next.groupId]),
      status: "ready",
    };
  } catch (error) {
    if (seq !== requestSeq) return;
    state = { ...state, items: [], total: 0, hasMore: false, status: "error", error: error.message };
  }
  publish();
}

function reload() {
  const { groupId, filterId, query, page } = state;
  return load({ groupId, filterId, query, page }, false);
}

// ---------- 设置 ----------

function publishSettings(notice) {
  harbor.setSettings({
    description:
      "填写飞牛 NAS 地址和飞牛音乐账号。地址只写到端口，例如 http://192.168.50.198:5666。账号需要在飞牛音乐里设置过密码。远程访问安全码只在飞牛开启了远程访问安全码时填写。",
    notice: notice || "",
    fields: [
      { id: "origin", type: "origin", label: "NAS 地址", placeholder: "http://192.168.50.198:5666", value: config.origin },
      { id: "user", type: "text", label: "用户名", value: config.user },
      { id: "password", type: "password", label: "密码", value: config.password },
      { id: "accessCode", type: "password", label: "远程访问安全码", value: config.accessCode },
    ],
  });
}

// ---------- 详情 ----------

async function allPages(path, query, size, limit) {
  const out = [];
  for (let page = 1; out.length < limit; page++) {
    const data = pageOf(await api(path, { query: { ...query, page, size } }));
    out.push(...data.list);
    if (!data.list.length) break;
    // A server may cap the page size below what was asked, so a short page only ends the list when total is unknown.
    if (data.total ? out.length >= data.total : data.list.length < size) break;
  }
  return out.slice(0, limit);
}

async function optional(promise) {
  try {
    return await promise;
  } catch (error) {
    if (error && (error.message === NEED_SETTINGS || error.message === LOGIN_EXPIRED || error.message === "用户名或密码错误")) {
      throw error;
    }
    return null;
  }
}

function unwrap(data, key) {
  if (!data || typeof data !== "object") return null;
  if (data[key] && typeof data[key] === "object") return data[key];
  return data.guid || data.name ? data : null;
}

harbor.handle("getDetail", async ({ id }) => {
  const text = str(id);
  const kind = text.slice(0, 3);
  const guid = serverId(text);

  if (kind === "ar-") {
    const [detail, albums, songs] = await Promise.all([
      optional(api("/artist/detail", { query: { guid } })),
      optional(allPages("/album/artist-detail/list", { artistGUID: guid }, 100, 500)),
      optional(allPages("/track/artist-detail/list", { artistGUID: guid, sort: "createdAt,desc" }, 300, MAX_TRACKS)),
    ]);
    const artist = unwrap(detail, "artist");
    const songList = list(songs);
    if (!artist && !songList.length && !list(albums).length) throw new Error("找不到这位歌手");
    const named = songList.flatMap(artistsOf).find((entry) => safeId(entry.guid) === guid);
    return {
      type: "artist",
      title: clip((artist && artist.name) || (named && named.name), 120) || "未知歌手",
      overview: clip(artist && (artist.description || artist.introduction || artist.bio), 2000),
      poster: coverUrl((artist && artist.coverId) || (named && named.coverId)),
      albums: uniqueCards(albums, albumCard).slice(0, 500),
      tracks: tracks(songList, false),
    };
  }

  if (kind === "pl-") {
    const [detail, songs] = await Promise.all([
      optional(api("/playlist/detail", { query: { guid } })),
      allPages("/track/playlist-detail/list", { playlistGUID: guid }, 500, MAX_TRACKS),
    ]);
    const playlist = unwrap(detail, "playlist");
    if (!playlist && !songs.length) throw new Error("找不到这个歌单");
    return {
      type: "playlist",
      title: clip(playlist && playlist.name, 120) || "未命名歌单",
      poster: coverUrl((playlist && playlist.coverId) || (songs[0] && songs[0].coverId)),
      tracks: tracks(songs, false),
    };
  }

  let albumGuid = guid;
  let songMeta = null;
  if (kind === "tr-") {
    songMeta = unwrap(await api("/track/metadata", { query: { guid } }), "track");
    albumGuid = str(songMeta && songMeta.album && songMeta.album.guid);
    if (!albumGuid) throw new Error("没有这首歌的专辑");
  }
  const [detail, songs] = await Promise.all([
    optional(api("/album/detail", { query: { guid: albumGuid } })),
    allPages("/track/album-detail/list", { albumGUID: albumGuid, sort: "discNo,asc" }, 500, MAX_TRACKS),
  ]);
  const album = unwrap(detail, "album") || (songs[0] && songs[0].album) || null;
  if (!album && !songs.length) throw new Error("找不到这张专辑");
  let artists = list(album && album.artists).filter((artist) => artist && artist.name);
  if (!artists.length) {
    const seen = new Set();
    for (const song of songs) {
      for (const artist of artistsOf(song)) {
        const key = str(artist.guid) || str(artist.name);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        artists.push(artist);
      }
    }
  }
  const result = {
    type: "album",
    title: clip(album && album.name, 120) || "未知专辑",
    artist: clip(artists.map((artist) => str(artist.name)).filter(Boolean).join(" / "), 120),
    year: yearOf(album && album.releaseDate),
    poster: coverUrl((album && album.coverId) || (songs[0] && songs[0].coverId)),
    tracks: tracks(songs, true),
  };
  if (artists.length && artists[0].guid) result.artistId = prefixed("ar", artists[0].guid);
  return result;
});

// ---------- 播放 ----------

harbor.handle("getPlayInfo", async ({ id }) => {
  if (!configured()) throw new Error(NEED_SETTINGS);
  if (!str(id).startsWith("tr-")) throw new Error("没有播放地址");
  if (!token) await login();
  const guid = serverId(id);
  return {
    type: "audio",
    url: config.origin + API + "/track/stream?guid=" + encodeURIComponent(guid),
    headers: authHeaders(),
  };
});

harbor.on("playback", async (payload) => {
  if (!payload || payload.pluginId !== PLUGIN_ID || !payload.item || !configured()) return;
  const id = str(payload.item.id);
  if (!id.startsWith("tr-") || payload.phase !== "start") return;
  try {
    await api("/event/report", {
      method: "POST",
      body: { events: [{ eventType: "track_play", occurredAt: Date.now(), payload: { trackGUID: serverId(id) } }] },
    });
  } catch {
    // Playing goes on even when the server misses a report.
  }
});

// ---------- 歌词 ----------

const TIME_TAG = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
const WORD_TAG = /<(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?>/g;

function tagSeconds(m) {
  const frac = m[3] ? Number("0." + m[3]) : 0;
  const value = Number(m[1]) * 60 + Number(m[2]) + frac;
  return value >= 0 && value <= 86400 ? Math.round(value * 1000) / 1000 : null;
}


/** Enhanced LRC: [00:01.00]<00:01.00>今<00:01.20>晚. Words kept only if they join back into the text. */
function splitWords(body) {
  const tags = [...body.matchAll(WORD_TAG)];
  if (!tags.length) return { text: body.trim(), words: undefined };
  const words = [];
  for (let i = 0; i < tags.length; i++) {
    const start = tags[i].index + tags[i][0].length;
    const end = i + 1 < tags.length ? tags[i + 1].index : body.length;
    const piece = body.slice(start, end);
    const at = tagSeconds(tags[i]);
    if (!piece) continue;
    words.push({ text: piece, start: at });
  }
  const lead = body.slice(0, tags[0].index);
  if (lead && words.length) words[0] = { ...words[0], text: lead + words[0].text };
  const text = body.replace(WORD_TAG, "").trim();
  if (!words.length || words.some((word) => word.start == null || !word.text.trim())) return { text, words: undefined };
  const joined = words.map((word) => word.text).join("").trim();
  if (joined !== text) return { text, words: undefined };
  // Trim the outer spaces the line text lost.
  const trimmed = words.map((word) => ({ ...word }));
  trimmed[0].text = trimmed[0].text.replace(/^\s+/, "");
  trimmed[trimmed.length - 1].text = trimmed[trimmed.length - 1].text.replace(/\s+$/, "");
  return { text, words: trimmed.filter((word) => word.text) };
}

function parseLrc(content) {
  const rows = [];
  let timed = false;
  let offsetMs = 0;
  const offsetTag = /\[offset:\s*([+-]?\d+)\s*\]/i.exec(content);
  if (offsetTag) offsetMs = Number(offsetTag[1]) || 0;
  for (const raw of str(content).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (/^\[(ti|ar|al|by|offset|re|ve|length):/i.test(line)) continue;
    const tags = [...line.matchAll(TIME_TAG)];
    const body = line.replace(TIME_TAG, "");
    const { text, words } = splitWords(body);
    if (!text || /^(\/\*|\/\/|<!)/.test(text)) continue;
    if (!tags.length) {
      rows.push({ text, start: null });
      continue;
    }
    timed = true;
    // Word-timed lines carry several tags with text between them: only the first starts the line.
    let between = 0;
    for (let i = 0; i < tags.length - 1; i++) {
      if (line.slice(tags[i].index + tags[i][0].length, tags[i + 1].index).trim()) between++;
    }
    const starts = between > 0 ? [tags[0]] : tags;
    for (const tag of starts) {
      let start = tagSeconds(tag);
      if (start != null && offsetMs) {
        start = Math.round((start + offsetMs / 1000) * 1000) / 1000;
        if (start < 0 || start > 86400) start = null;
      }
      rows.push({ text, start, words: starts.length === 1 ? words : undefined, order: rows.length });
    }
  }
  if (!timed) {
    return rows.map((row) => ({ text: clip(row.text, 200) })).filter((row) => row.text).slice(0, LYRIC_LINES);
  }
  const sorted = rows
    .filter((row) => row.start != null)
    .map((row, order) => ({ ...row, order }))
    .sort((a, b) => a.start - b.start || a.order - b.order);

  const out = [];
  for (const row of sorted) {
    const previous = out.length ? out[out.length - 1] : null;
    if (previous && Math.abs(previous.start - row.start) < 0.0005) {
      if (previous.text === row.text) continue;
      if (!previous.translation) {
        previous.translation = row.text;
        continue;
      }
    }
    out.push({ ...row });
  }
  return out
    .map((row) => {
      const item = { text: clip(row.text, 200), start: row.start };
      if (row.translation && clip(row.translation, 200) !== item.text) item.translation = clip(row.translation, 200);
      if (row.words && row.words.length && row.words.map((w) => w.text).join("") === item.text && item.text.length <= 200) {
        item.words = row.words.map((w) => ({ text: w.text, start: w.start }));
      }
      return item;
    })
    .filter((row) => row.text)
    .slice(0, LYRIC_LINES);
}

harbor.handle("getLyrics", async ({ id }) => {
  try {
    if (!str(id).startsWith("tr-") || !configured()) return { lines: [] };
    const data = await api("/lyric/list", { query: { trackGUID: serverId(id) } });
    const lyrics = list(data && data.list).filter((item) => item && str(item.content).trim());
    if (!lyrics.length) return { lines: [] };
    const preferred = str(data.preferred);
    const main = lyrics.find((item) => str(item.guid) === preferred) || lyrics[0];
    return { lines: parseLrc(str(main.content)) };
  } catch {
    return { lines: [] };
  }
});

// ---------- 搜索 ----------

harbor.handle("search", async ({ query }) => {
  const q = clip(query, 100);
  if (!configured() || !q) return { items: [] };
  const ask = (path, size) =>
    optional(api(path, { query: { q, page: 1, size } })).then((data) => pageOf(data).list);
  const [songs, albums, artists, playlists] = await Promise.all([
    ask("/search/track", SEARCH_LIMIT),
    ask("/search/album", SEARCH_LIMIT),
    ask("/search/artist", SEARCH_LIMIT),
    ask("/search/playlist", SEARCH_LIMIT),
  ]);
  const parts = [
    { places: 7, items: uniqueCards(songs, songCard) },
    { places: 4, items: uniqueCards(albums, albumCard) },
    { places: 3, items: uniqueCards(artists, artistCard) },
    { places: 2, items: uniqueCards(playlists, playlistCard) },
  ];
  let spare = 0;
  for (const part of parts) {
    const used = Math.min(part.places, part.items.length);
    spare += part.places - used;
    part.places = used;
  }
  for (const part of parts) {
    const extra = Math.min(spare, part.items.length - part.places);
    part.places += extra;
    spare -= extra;
  }
  return { items: parts.flatMap((part) => part.items.slice(0, part.places)).slice(0, SEARCH_LIMIT) };
});

// ---------- 事件 ----------

harbor.on("show", (payload) => {
  const slot = payload && payload.slot;
  if (slot === "settings") {
    publishSettings("");
    return;
  }
  if (slot !== "page") return;
  if (state.status === "error") return reload();
  publish();
});

harbor.on("filter", (payload) => {
  if (!payload) return;
  const group = GROUPS.find((entry) => entry.id === payload.groupId) || GROUPS[0];
  const selected = list(payload.ids).find((id) => group.filters.some((entry) => entry.id === id));
  return load(
    {
      groupId: group.id,
      filterId: selected || group.filters[0].id,
      query: clip(payload.query, 100),
      page: payload.page > 1 ? payload.page : 1,
    },
    payload.reason === "page" && state.status !== "error",
  );
});

harbor.on("settings", async (payload) => {
  const values = payload && payload.values;
  if (!values) return;
  const before = { ...config, token };
  applyConfig({ ...values, deviceId: config.deviceId });
  const same =
    before.origin === config.origin &&
    before.user === config.user &&
    before.password === config.password &&
    before.accessCode === config.accessCode;
  token = same ? before.token : "";
  if (!same) accountName = "";
  await saveConfig();
  if (!configured()) {
    token = "";
    await applyImageHeaders();
    publishSettings(NEED_SETTINGS);
    return reload();
  }
  try {
    if (!token) await login();
    else {
      await api("/track/list", { query: { page: 1, size: 1 } });
    }
    publishSettings("已登录" + (accountName ? "：" + accountName : ""));
  } catch (error) {
    publishSettings(error.message);
  }
  state = { ...state, page: 1 };
  return reload();
});

harbor.register({
  sidebar: { label: "飞牛音乐", icon: "music" },
  page: { title: "飞牛音乐" },
  settings: { title: "飞牛音乐" },
  search: { title: "飞牛音乐" },
});

(async () => {
  applyConfig(await harbor.call("storageGet").catch(() => null));
  await saveConfig();
  await applyImageHeaders();
  publishSettings("");
  await reload();
})();
