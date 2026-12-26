const PLUGIN_ID = "navidrome";
const PAGE_SIZE = 40;
const SEARCH_LIMIT = 16;
const COVER_SIZE = 500;
const NEED_SETTINGS = "请先填写服务器地址和账号";

const GROUPS = [
  {
    id: "album",
    label: "专辑",
    filters: [
      { id: "album-newest", label: "最近添加" },
      { id: "album-frequent", label: "最常播放" },
      { id: "album-random", label: "随机" },
      { id: "album-starred", label: "收藏" },
    ],
  },
  {
    id: "song",
    label: "歌曲",
    filters: [
      { id: "song-random", label: "随机" },
      { id: "song-starred", label: "收藏" },
    ],
  },
  {
    id: "artist",
    label: "歌手",
    filters: [
      { id: "artist-all", label: "全部" },
      { id: "artist-starred", label: "收藏" },
    ],
  },
  { id: "playlist", label: "歌单", filters: [{ id: "playlist-all", label: "全部" }] },
];

let config = { origin: "", user: "", password: "", salt: "" };
let token = "";
let requestSeq = 0;
let state = {
  groupId: "album",
  filterId: "album-newest",
  query: "",
  page: 1,
  items: [],
  total: 0,
  hasMore: false,
  status: "loading",
  error: "",
};
/** Whole lists the server cannot page. Kept only while the user turns pages. */
let wholeList = { key: "", items: [] };

// ---------- MD5 ----------

const MD5_SHIFT = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
const MD5_TABLE = Array.from({ length: 64 }, (_, i) =>
  Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296),
);

function md5(text) {
  const input = new TextEncoder().encode(text);
  const size = (((input.length + 8) >> 6) + 1) * 64;
  const bytes = new Uint8Array(size);
  bytes.set(input);
  bytes[input.length] = 0x80;
  const data = new DataView(bytes.buffer);
  data.setUint32(size - 8, (input.length * 8) >>> 0, true);
  data.setUint32(size - 4, Math.floor(input.length / 536870912), true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;
  for (let offset = 0; offset < size; offset += 64) {
    let a = a0;
    let b = b0;
    let c = c0;
    let d = d0;
    for (let i = 0; i < 64; i++) {
      const round = i >> 4;
      let f;
      let g;
      if (round === 0) {
        f = (b & c) | (~b & d);
        g = i;
      } else if (round === 1) {
        f = (d & b) | (~d & c);
        g = (5 * i + 1) % 16;
      } else if (round === 2) {
        f = b ^ c ^ d;
        g = (3 * i + 5) % 16;
      } else {
        f = c ^ (b | ~d);
        g = (7 * i) % 16;
      }
      const sum = (a + f + MD5_TABLE[i] + data.getUint32(offset + g * 4, true)) >>> 0;
      const shift = MD5_SHIFT[round * 4 + (i % 4)];
      a = d;
      d = c;
      c = b;
      b = (b + ((sum << shift) | (sum >>> (32 - shift)))) >>> 0;
    }
    a0 = (a0 + a) >>> 0;
    b0 = (b0 + b) >>> 0;
    c0 = (c0 + c) >>> 0;
    d0 = (d0 + d) >>> 0;
  }
  const out = new DataView(new ArrayBuffer(16));
  [a0, b0, c0, d0].forEach((word, i) => out.setUint32(i * 4, word, true));
  let hex = "";
  for (let i = 0; i < 16; i++) hex += out.getUint8(i).toString(16).padStart(2, "0");
  return hex;
}

// ---------- 服务器 ----------

function applyConfig(value) {
  const source = value && typeof value === "object" ? value : {};
  const text = (key) => (typeof source[key] === "string" ? source[key] : "");
  config = {
    origin: text("origin").trim().replace(/\/+$/, ""),
    user: text("user").trim(),
    password: text("password"),
    salt: text("salt"),
  };
  // The password itself is never sent. The server gets this signature instead.
  token = md5(config.password + config.salt);
}

function configured() {
  return Boolean(config.origin && config.user && config.password && config.salt);
}

function newSalt() {
  const letters = "abcdefghijklmnopqrstuvwxyz0123456789";
  let salt = "";
  for (let i = 0; i < 16; i++) salt += letters[Math.floor(Math.random() * letters.length)];
  return salt;
}

/** The signature stays the same until the password changes, so cached covers stay valid. */
function serverUrl(method, params) {
  const query = new URLSearchParams({
    u: config.user,
    t: token,
    s: config.salt,
    v: "1.16.1",
    c: "Harbor",
  });
  for (const [key, value] of Object.entries(params || {})) query.set(key, String(value));
  return `${config.origin}/rest/${method}.view?${query}`;
}

async function request(method, params) {
  if (!configured()) throw new Error(NEED_SETTINGS);
  let response;
  try {
    response = await harbor.call("httpGet", {
      url: serverUrl(method, { ...params, f: "json" }),
      includeHeaders: true,
    });
  } catch (error) {
    if (error && error.message === "响应过大") throw error;
    throw new Error("连接不上服务器");
  }
  let data;
  try {
    data = JSON.parse(response.body)["subsonic-response"];
  } catch {
    data = null;
  }
  if (!data) throw new Error(`服务器没有返回音乐数据（${response.status}）`);
  if (data.status !== "ok") {
    const failure = data.error || {};
    if (failure.code === 40) throw new Error("用户名或密码错误");
    if (failure.code === 41) throw new Error("服务器不支持令牌登录");
    throw new Error(failure.message || "服务器拒绝了请求");
  }
  return data;
}

// ---------- 转成 Harbor 的格式 ----------

function list(value) {
  return Array.isArray(value) ? value : [];
}

function clip(value, max) {
  return String(value == null ? "" : value).trim().slice(0, max);
}

function prefixed(prefix, id) {
  return id ? `${prefix}-${id}` : "";
}

/** `tr-abc.2` is the second time song `abc` appears in a playlist. */
function serverId(id) {
  const text = String(id || "");
  const raw = text.slice(3);
  return text.startsWith("tr-") ? raw.replace(/\.\d+$/, "") : raw;
}

function cover(source) {
  return source && source.coverArt
    ? serverUrl("getCoverArt", { id: source.coverArt, size: COVER_SIZE })
    : "";
}

function songFields(song) {
  return {
    artist: clip(song.artist, 120),
    artistId: prefixed("ar", song.artistId),
    album: clip(song.album, 120),
    albumId: prefixed("al", song.albumId),
    duration: song.duration || undefined,
    poster: cover(song),
  };
}

function songCard(song) {
  return {
    ...songFields(song),
    id: prefixed("tr", song.id),
    kind: "track",
    title: clip(song.title, 80),
    subtitle: clip(song.artist, 80),
    open: "plugin",
  };
}

function albumCard(album) {
  return {
    id: prefixed("al", album.id),
    kind: "album",
    title: clip(album.name, 80),
    subtitle: clip(album.artist, 80),
    year: album.year || 0,
    poster: cover(album),
    open: "plugin",
  };
}

function artistCard(artist) {
  return {
    id: prefixed("ar", artist.id),
    kind: "artist",
    title: clip(artist.name, 80),
    subtitle: artist.albumCount ? `${artist.albumCount} 张专辑` : "",
    poster: cover(artist),
    open: "plugin",
  };
}

function playlistCard(playlist) {
  return {
    id: prefixed("pl", playlist.id),
    kind: "playlist",
    title: clip(playlist.name, 80),
    subtitle: playlist.songCount ? `${playlist.songCount} 首` : "",
    poster: cover(playlist),
    open: "plugin",
  };
}

const CARD = { album: albumCard, song: songCard, artist: artistCard, playlist: playlistCard };

function tracks(songs, inAlbum) {
  const seen = new Map();
  return songs.map((song) => {
    const count = (seen.get(song.id) || 0) + 1;
    seen.set(song.id, count);
    return {
      ...songFields(song),
      id: prefixed("tr", song.id) + (count > 1 ? `.${count}` : ""),
      title: clip(song.title, 120),
      index: inAlbum ? song.track : undefined,
      disc: inAlbum ? song.discNumber : undefined,
    };
  });
}

function plainText(html) {
  return String(html || "")
    .replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim();
}

// ---------- 列表 ----------

function publish() {
  harbor.setLibrary({
    groups: GROUPS,
    activeGroupId: state.groupId,
    activeFilterId: state.filterId,
    items: state.items,
    status: state.status,
    error: state.error,
    ...(state.error === NEED_SETTINGS || state.error === "用户名或密码错误"
      ? { action: "settings" }
      : {}),
    searchable: true,
    searchScope: "group",
    query: state.query,
    views: ["poster", "list"],
    page: state.page,
    pageSize: PAGE_SIZE,
    total: state.total,
    hasMore: state.hasMore,
  });
}

/** Lists the server returns in one piece. */
async function fetchWhole(groupId, filterId) {
  if (filterId.endsWith("-starred")) {
    return list(((await request("getStarred2")).starred2 || {})[groupId]);
  }
  if (groupId === "artist") {
    const { artists } = await request("getArtists");
    return list(artists && artists.index).flatMap((entry) => list(entry.artist));
  }
  const { playlists } = await request("getPlaylists");
  return list(playlists && playlists.playlist);
}

function serverPage(items, page) {
  return { items: items.slice(0, PAGE_SIZE), total: 0, hasMore: items.length > PAGE_SIZE, page };
}

async function fetchPage({ groupId, filterId, query, page }, turningPage) {
  const offset = (page - 1) * PAGE_SIZE;
  const starred = filterId.endsWith("-starred");

  if (query && !starred && groupId !== "playlist") {
    const params = { query, songCount: 0, albumCount: 0, artistCount: 0 };
    params[`${groupId}Count`] = PAGE_SIZE + 1;
    params[`${groupId}Offset`] = offset;
    const { searchResult3 } = await request("search3", params);
    return serverPage(list((searchResult3 || {})[groupId]), page);
  }
  if (groupId === "album" && !starred) {
    const type = filterId.slice("album-".length);
    // Every random request is a new draw, so there is no second page to turn to.
    const random = type === "random";
    const { albumList2 } = await request("getAlbumList2", {
      type,
      size: random ? PAGE_SIZE : PAGE_SIZE + 1,
      offset: random ? 0 : offset,
    });
    return serverPage(list(albumList2 && albumList2.album), random ? 1 : page);
  }
  if (groupId === "song" && !starred) {
    const { randomSongs } = await request("getRandomSongs", { size: PAGE_SIZE });
    return serverPage(list(randomSongs && randomSongs.song), 1);
  }

  if (!turningPage || wholeList.key !== filterId) {
    wholeList = { key: filterId, items: await fetchWhole(groupId, filterId) };
  }
  const word = query.toLowerCase();
  const matched = word
    ? wholeList.items.filter((item) =>
        [item.title, item.name, item.artist].some((text) =>
          String(text || "").toLowerCase().includes(word),
        ),
      )
    : wholeList.items;
  return {
    items: matched.slice(offset, offset + PAGE_SIZE),
    total: matched.length,
    hasMore: matched.length > offset + PAGE_SIZE,
    page,
  };
}

async function load(next, turningPage) {
  const seq = ++requestSeq;
  const sameList = next.groupId === state.groupId;
  state = {
    ...state,
    ...next,
    items: sameList ? state.items : [],
    status: "loading",
    error: "",
  };
  if (configured()) publish();
  try {
    const result = await fetchPage(next, turningPage);
    if (seq !== requestSeq) return;
    state = {
      ...state,
      ...result,
      items: result.items.map(CARD[next.groupId]),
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
    description: "填写 Navidrome 的地址和账号。地址只写到端口，例如 http://192.168.1.10:4533。",
    notice: notice || "",
    fields: [
      {
        id: "origin",
        type: "origin",
        label: "服务器地址",
        placeholder: "http://192.168.1.10:4533",
        value: config.origin,
      },
      { id: "user", type: "text", label: "用户名", value: config.user },
      { id: "password", type: "password", label: "密码", value: config.password },
    ],
  });
}

// ---------- 接口 ----------


async function artistSongs(albums) {
  const songs = [];
  for (let i = 0; i < albums.length && songs.length < 2000; i += 4) {
    const pages = await Promise.all(
      albums.slice(i, i + 4).map((album) => request("getAlbum", { id: album.id }).catch(() => null)),
    );
    for (const page of pages) {
      if (!page) continue;
      songs.push(...list(page.album && page.album.song));
    }
  }
  return tracks(songs.slice(0, 2000), false);
}

harbor.handle("getDetail", async ({ id }) => {
  const kind = String(id).slice(0, 3);
  const raw = serverId(id);
  if (kind === "ar-") {
    const [{ artist }, info] = await Promise.all([
      request("getArtist", { id: raw }),
      request("getArtistInfo2", { id: raw }).catch(() => ({})),
    ]);
    const albums = list(artist.album);
    return {
      type: "artist",
      title: clip(artist.name, 120),
      overview: plainText((info.artistInfo2 || {}).biography).slice(0, 2000),
      poster: cover(artist),
      albums: albums.map(albumCard),
      tracks: await artistSongs(albums),
    };
  }
  if (kind === "pl-") {
    const { playlist } = await request("getPlaylist", { id: raw });
    return {
      type: "playlist",
      title: clip(playlist.name, 120),
      overview: clip(playlist.comment, 2000),
      poster: cover(playlist),
      tracks: tracks(list(playlist.entry), false),
    };
  }
  let albumId = raw;
  if (kind === "tr-") {
    const { song } = await request("getSong", { id: raw });
    if (!song.albumId) throw new Error("没有这首歌的专辑");
    albumId = song.albumId;
  }
  const { album } = await request("getAlbum", { id: albumId });
  return {
    type: "album",
    title: clip(album.name, 120),
    artist: clip(album.artist, 120),
    artistId: prefixed("ar", album.artistId),
    year: album.year || 0,
    genres: album.genre ? [clip(album.genre, 24)] : [],
    poster: cover(album),
    tracks: tracks(list(album.song), true),
  };
});

harbor.handle("getPlayInfo", async ({ id }) => {
  if (!configured()) throw new Error(NEED_SETTINGS);
  if (!String(id).startsWith("tr-")) throw new Error("没有播放地址");
  return { type: "audio", url: serverUrl("stream", { id: serverId(id), format: "raw" }) };
});

// ---------- 歌词 ----------

const LYRIC_LINES = 500;

function isChinese(lang) {
  const value = String(lang || "").trim().toLowerCase();
  return ["zh", "zho", "chi", "cmn"].includes(value) || value.startsWith("zh-") || value.startsWith("zh_");
}

/** Milliseconds on the server become seconds here. Null means the line has no time. */
function lyricStart(start, offset) {
  if (typeof start !== "number" || !Number.isFinite(start)) return null;
  const seconds = (start + (typeof offset === "number" ? offset : 0)) / 1000;
  return seconds >= 0 && seconds <= 86400 ? seconds : null;
}

/** Word cues of one line. Left out unless they join back into the line text. */
function lyricWords(cueLine, index, main, text) {
  const cue = list(cueLine).find((row) => row && row.index === index);
  if (!cue || !Array.isArray(cue.cue)) return undefined;
  const words = cue.cue
    .map((part) => ({ text: String(part.value == null ? "" : part.value), start: lyricStart(part.start, main.offset) }))
    .filter((part) => part.text.trim());
  if (!words.length || words.some((part) => part.start == null)) return undefined;
  const joined = words
    .map((part, order) => ({ ...part, order }))
    .sort((a, b) => a.start - b.start || a.order - b.order)
    .map((part) => part.text)
    .join("");
  return joined === text ? words.map((part) => ({ text: part.text, start: part.start })) : undefined;
}

function structuredLines(entries) {
  const all = list(entries);
  const main = all.find((entry) => entry && entry.kind === "main") || all[0];
  if (!main) return [];
  // Servers that leave out `kind` still send the translation after the original.
  const others = all.filter(
    (entry) => entry && entry !== main && (entry.kind === "translation" || entry.kind == null),
  );
  const translation = others.find((entry) => isChinese(entry.lang)) || others[0];
  const mainTimed = main.synced !== false;
  const translationTimed = Boolean(translation) && translation.synced !== false;
  return list(main.line)
    .map((line, index) => {
      const text = clip(line.value, 200);
      const start = mainTimed ? lyricStart(line.start, main.offset) : null;
      const item = { text };
      if (start != null) item.start = start;
      if (translation && text) {
        let hit;
        if (start != null && translationTimed) {
          hit = list(translation.line).find((row) => {
            const other = lyricStart(row.start, translation.offset);
            return other != null && Math.abs(other - start) <= 0.05;
          });
        } else if (start == null && !mainTimed && !translationTimed) {
          hit = list(translation.line)[index];
        }
        const translated = hit ? clip(hit.value, 200) : "";
        if (translated) item.translation = translated;
      }
      const words = start != null ? lyricWords(main.cueLine, index, main, text) : undefined;
      if (words) item.words = words;
      return item;
    })
    .filter((line) => line.text)
    .slice(0, LYRIC_LINES);
}

harbor.handle("getLyrics", async ({ id }) => {
  const songId = serverId(id);
  try {
    const body = await request("getLyricsBySongId", { id: songId, enhanced: true });
    const lines = structuredLines(body.lyricsList && body.lyricsList.structuredLyrics);
    if (lines.length) return { lines };
  } catch {
    // Older servers do not know this call. The plain lyrics below may still work.
  }
  try {
    const { song } = await request("getSong", { id: songId });
    const body = await request("getLyrics", {
      artist: (song && song.artist) || "",
      title: (song && song.title) || "",
    });
    const value = body.lyrics && body.lyrics.value;
    const lines = String(value || "")
      .split(/\r?\n/)
      .map((text) => ({ text: clip(text, 200) }))
      .filter((line) => line.text)
      .slice(0, LYRIC_LINES);
    return { lines };
  } catch {
    return { lines: [] };
  }
});

harbor.handle("search", async ({ query }) => {
  if (!configured()) return { items: [] };
  const { searchResult3 } = await request("search3", {
    query,
    songCount: SEARCH_LIMIT,
    albumCount: SEARCH_LIMIT,
    artistCount: SEARCH_LIMIT,
  });
  const found = searchResult3 || {};
  const parts = [
    { places: 8, items: list(found.song).map(songCard) },
    { places: 5, items: list(found.album).map(albumCard) },
    { places: 3, items: list(found.artist).map(artistCard) },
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
  return { items: parts.flatMap((part) => part.items.slice(0, part.places)) };
});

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
  const changed = values.password !== config.password || !config.salt;
  applyConfig({ ...values, salt: changed ? newSalt() : config.salt });
  await harbor.call("storageSet", { value: config });
  if (!configured()) {
    publishSettings(NEED_SETTINGS);
    return reload();
  }
  try {
    await request("ping");
    publishSettings("已连接");
  } catch (error) {
    publishSettings(error.message);
  }
  state = { ...state, page: 1 };
  return reload();
});

harbor.on("playback", async (payload) => {
  if (!payload || payload.pluginId !== PLUGIN_ID || !payload.item || !configured()) return;
  const id = String(payload.item.id || "");
  const finished = payload.phase === "end" && payload.finished === true;
  if (!id.startsWith("tr-") || (payload.phase !== "start" && !finished)) return;
  try {
    await request("scrobble", { id: serverId(id), submission: finished, time: Date.now() });
  } catch {
    // Playing goes on even when the server misses a report.
  }
});

harbor.register({
  sidebar: { label: "Navidrome", icon: "music" },
  page: { title: "Navidrome" },
  settings: { title: "Navidrome" },
  search: { title: "Navidrome" },
});

(async () => {
  applyConfig(await harbor.call("storageGet").catch(() => null));
  publishSettings("");
  await reload();
})();
