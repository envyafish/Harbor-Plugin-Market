"use strict";

const CONFIG = {"id":"51chigua","title":"51吃瓜","icon":"clapperboard","categories":[{"id":"wpcz","title":"今日吃瓜"},{"id":"xsxy","title":"学生校园"},{"id":"whhl","title":"网红黑料"},{"id":"rdsj","title":"热门大瓜"},{"id":"mrdg","title":"吃瓜榜单"},{"id":"bkdg","title":"必看大瓜"},{"id":"cbdj","title":"AI成人短剧"},{"id":"ysyl","title":"成人视频"},{"id":"mrds","title":"每日大赛"},{"id":"lldd","title":"伦理道德"},{"id":"gcjq","title":"国产视频"},{"id":"thjx","title":"探花精选"},{"id":"whhj","title":"网黄合集"},{"id":"snsn","title":"骚男骚女"},{"id":"whmx","title":"明星爆料"},{"id":"hwcg","title":"海外吃瓜"},{"id":"rrcg","title":"人人吃瓜"},{"id":"ldcg","title":"领导干部"},{"id":"jpll","title":"软萌甜妹"},{"id":"sjb","title":"竞技吃瓜"},{"id":"qubk","title":"吃瓜看戏"},{"id":"dcbq","title":"擦边撩骚"},{"id":"zzs","title":"性爱技巧"},{"id":"cgxw","title":"吃瓜新闻"},{"id":"yczq","title":"原创博主"},{"id":"51djc","title":"51剧场"},{"id":"51hd","title":"往期活动"}],"placeholder":"data:image/png;base64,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"};

const COVER_ECB_KEY = "525202f9149e061d";
const COVER_CBC_KEY = "f5d965df75336270";
const COVER_CBC_IV = "97b60394abc2fbe1";
function textBytes(text) {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i += 1) out[i] = text.charCodeAt(i) & 0xff;
  return out;
}

const AES = (() => {
  const mul = (a, b) => {
    let r = 0;
    for (let i = 0; i < 8; i += 1) {
      if (b & 1) r ^= a;
      const hi = a & 0x80;
      a = (a << 1) & 0xff;
      if (hi) a ^= 0x1b;
      b >>= 1;
    }
    return r;
  };
  const xtime = (a) => ((a << 1) ^ (a & 0x80 ? 0x1b : 0)) & 0xff;
  const sbox = new Uint8Array(256);
  const inv = new Uint8Array(256);
  for (let i = 0; i < 256; i += 1) {
    let v = 0;
    if (i !== 0) {
      for (let j = 1; j < 256; j += 1) {
        if (mul(i, j) === 1) {
          v = j;
          break;
        }
      }
    }
    let rot = v;
    let sum = v;
    for (let k = 0; k < 4; k += 1) {
      rot = ((rot << 1) | (rot >> 7)) & 0xff;
      sum ^= rot;
    }
    sbox[i] = sum ^ 0x63;
    inv[sum ^ 0x63] = i;
  }
  const m9 = new Uint8Array(256);
  const m11 = new Uint8Array(256);
  const m13 = new Uint8Array(256);
  const m14 = new Uint8Array(256);
  for (let i = 0; i < 256; i += 1) {
    const x2 = xtime(i);
    const x4 = xtime(x2);
    const x8 = xtime(x4);
    m9[i] = x8 ^ i;
    m11[i] = x8 ^ x2 ^ i;
    m13[i] = x8 ^ x4 ^ i;
    m14[i] = x8 ^ x4 ^ x2;
  }
  const rcon = [0x00, 0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36];
  const expand = (key) => {
    const w = new Uint8Array(176);
    w.set(key.subarray(0, 16), 0);
    for (let i = 16, r = 1; i < 176; i += 4) {
      let t0 = w[i - 4];
      let t1 = w[i - 3];
      let t2 = w[i - 2];
      let t3 = w[i - 1];
      if (i % 16 === 0) {
        const tmp = t0;
        t0 = sbox[t1] ^ rcon[r++];
        t1 = sbox[t2];
        t2 = sbox[t3];
        t3 = sbox[tmp];
      }
      w[i] = w[i - 16] ^ t0;
      w[i + 1] = w[i - 15] ^ t1;
      w[i + 2] = w[i - 14] ^ t2;
      w[i + 3] = w[i - 13] ^ t3;
    }
    return w;
  };
  const decryptBlock = (src, off, dst, dstOff, rk) => {
    const s = new Uint8Array(16);
    for (let i = 0; i < 16; i += 1) s[i] = src[off + i] ^ rk[160 + i];
    for (let round = 9; round >= 1; round -= 1) {
      let t = s[13];
      s[13] = s[9];
      s[9] = s[5];
      s[5] = s[1];
      s[1] = t;
      t = s[2];
      s[2] = s[10];
      s[10] = t;
      t = s[6];
      s[6] = s[14];
      s[14] = t;
      t = s[3];
      s[3] = s[7];
      s[7] = s[11];
      s[11] = s[15];
      s[15] = t;
      const base = round * 16;
      for (let i = 0; i < 16; i += 1) s[i] = inv[s[i]] ^ rk[base + i];
      for (let c = 0; c < 16; c += 4) {
        const a0 = s[c];
        const a1 = s[c + 1];
        const a2 = s[c + 2];
        const a3 = s[c + 3];
        s[c] = m14[a0] ^ m11[a1] ^ m13[a2] ^ m9[a3];
        s[c + 1] = m9[a0] ^ m14[a1] ^ m11[a2] ^ m13[a3];
        s[c + 2] = m13[a0] ^ m9[a1] ^ m14[a2] ^ m11[a3];
        s[c + 3] = m11[a0] ^ m13[a1] ^ m9[a2] ^ m14[a3];
      }
    }
    let t = s[13];
    s[13] = s[9];
    s[9] = s[5];
    s[5] = s[1];
    s[1] = t;
    t = s[2];
    s[2] = s[10];
    s[10] = t;
    t = s[6];
    s[6] = s[14];
    s[14] = t;
    t = s[3];
    s[3] = s[7];
    s[7] = s[11];
    s[11] = s[15];
    s[15] = t;
    for (let i = 0; i < 16; i += 1) dst[dstOff + i] = inv[s[i]] ^ rk[i];
  };
  return { expand, decryptBlock };
})();

const ECB_RK = AES.expand(textBytes(COVER_ECB_KEY));
const CBC_RK = AES.expand(textBytes(COVER_CBC_KEY));
const CBC_IV_BYTES = textBytes(COVER_CBC_IV);

function unpadPkcs7(out) {
  if (!out || out.length === 0) return out;
  const pad = out[out.length - 1];
  if (pad < 1 || pad > 16 || pad > out.length) return out;
  for (let i = out.length - pad; i < out.length; i += 1) {
    if (out[i] !== pad) return out;
  }
  return out.subarray(0, out.length - pad);
}

function aesEcbDecrypt(encrypted) {
  if (!encrypted || encrypted.length < 16) return null;
  const len = encrypted.length - (encrypted.length % 16);
  if (len <= 0) return null;
  const out = new Uint8Array(len);
  for (let off = 0; off < len; off += 16) {
    AES.decryptBlock(encrypted, off, out, off, ECB_RK);
  }
  return unpadPkcs7(out);
}

function aesCbcDecrypt(encrypted) {
  if (!encrypted || encrypted.length < 16) return null;
  let src = encrypted;
  if (
    src.length > 16 &&
    src[0] === 0x53 &&
    src[1] === 0x61 &&
    src[2] === 0x6c &&
    src[3] === 0x74 &&
    src[4] === 0x65 &&
    src[5] === 0x64 &&
    src[6] === 0x5f &&
    src[7] === 0x5f
  ) {
    src = src.subarray(16);
  }
  const len = src.length - (src.length % 16);
  if (len <= 0) return null;
  let prev = CBC_IV_BYTES;
  const out = new Uint8Array(len);
  for (let off = 0; off < len; off += 16) {
    AES.decryptBlock(src, off, out, off, CBC_RK);
    for (let i = 0; i < 16; i += 1) out[off + i] ^= prev[i];
    prev = src.subarray(off, off + 16);
  }
  return unpadPkcs7(out);
}

function imageType(bytes) {
  if (!bytes || bytes.length < 12) return "";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return "image/png";
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "image/jpeg";
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return "image/gif";
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
    return "image/webp";
  }
  return "";
}


function decryptCover(bytes) {
  const ecb = aesEcbDecrypt(bytes);
  return imageType(ecb) ? ecb : aesCbcDecrypt(bytes);
}

function MAKE_ADAPTER({ id, json, request, absolute, webUrl, clean, endpoint, urlWith }) {
  const list = (value) => Array.isArray(value) ? value : [];
  const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36";
  const providerPage = (base, filter, query, page, timeout, provider = id) => {
    const action = query ? "search" : filter ? "browse" : "home";
    const params = query ? { page, q: query } : filter ? { page, category: filter } : { page };
    return json(urlWith(base, "/api/v1/providers/" + provider + "/" + action, params), { timeout });
  };
  const providerDetail = (base, raw, timeout, provider = id) =>
    json(urlWith(base, "/api/v1/providers/" + provider + "/items/" + encodeURIComponent(raw)), { timeout });

  const entities = (text) => String(text || "").replace(/&(?:#(\d+)|#x([0-9a-f]+)|(amp|quot|apos|lt|gt|nbsp));/gi, (match, dec, hex, named) => {
    const value = dec ? Number(dec) : hex ? parseInt(hex, 16) : 0;
    if (dec || hex) return value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : match;
    return { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " }[named.toLowerCase()] || match;
  });
  const strip = (text, length) => clean(entities(String(text || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " "), length);
  const attr = (tag, key) => entities(new RegExp("\\s" + key + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')", "i").exec(tag || "")?.slice(1).find((value) => value !== undefined));
  function meta(html, key) {
    const tags = html.match(/<meta\b[^>]*>/gi) || [];
    return attr(tags.find((tag) => [attr(tag, "property"), attr(tag, "name")].includes(key)), "content");
  }
  function htmlRequest(url, timeout) {
    const headers = { "User-Agent": ua, Referer: new URL(url).origin + "/", Accept: "text/html,application/xhtml+xml,*/*;q=0.8" };
    return request(url, { timeout, headers });
  }
  function htmlPages(html, page, size, items) {
    const numbers = [page];
    const navigation = html.match(/<(?:nav|ul|div)[^>]+(?:class|id)=["'][^"']*(?:pagination|page-navigator|page-nav)[^"']*["'][^>]*>[\s\S]*?<\/(?:nav|ul|div)>/gi) || [];
    const links = navigation.length ? navigation.join("") : html;
    const matchPage = /href=["'][^"']*(?:\/page\/|[?&](?:amp;)?page=|\/(?:category|search)\/[^/"']+\/)(\d+)\/?(?=["'#&])/gi;
    for (const match of links.matchAll(matchPage)) numbers.push(Number(match[1]));
    const maxPage = Math.max(...numbers);
    const hasMore = items.length > 0 && (maxPage > page || /rel=["']next["']/i.test(html) || (navigation.length === 0 && maxPage === page && items.length >= size));
    return { items, page, pageCount: maxPage, hasMore, provisional: maxPage <= page + 1 };
  }

  function blogAdapter() {
    const primary = id === "51chigua" ? "https://51cg1.com" : "https://hl365.com";
    const secondary = id === "51chigua" ? "https://chigua.com" : "https://hlbdy1.com";
    async function direct(path, timeout) {
      const requests = [primary, secondary].map(async (site) => {
        const html = await htmlRequest(site + path, timeout);
        if (/Just a moment\.\.\.|<title>403/i.test(html)) throw new Error("源站拒绝访问");
        if (!/<h1\b|post-card|暂无|未找到/i.test(html) || (site === secondary && !/post-card|post-title|暂无|未找到/.test(html))) {
          throw new Error("源站未返回目录内容");
        }
        return { html, site };
      });
      return Promise.any(requests).catch(() => { throw new Error("源站直连暂时不可用"); });
    }

    return {
      async page(base, filter, query, page, timeout) {
        try {
          const response = await providerPage(base, filter, query, page, Math.min(3200, timeout));
          if (response.items?.length || query) return response;
        } catch (error) {
          if (error.status && error.status < 500 && error.status !== 404) throw error;
        }
        const path = query ? "/action/search_by?q=" + encodeURIComponent(query) + "&sort=&page=" + page :
          filter ? "/category/" + encodeURIComponent(filter) + "/" + (page > 1 ? page + "/" : "") :
            page > 1 ? "/page/" + page + "/" : "/";
        const { html, site } = await direct(path, Math.min(4500, timeout));
        const items = [];
        for (const match of html.matchAll(/<a\b[^>]*href=["'][^"']*\/archives\/(\d+)(?:\.html|\/)?["'][^>]*>([\s\S]*?)<\/a>/gi)) {
          const block = match[2];
          if (!/post-card/i.test(block)) continue;
          const img = /<img\b[^>]+>/i.exec(block)?.[0];
          const heading = /<h[1-4]\b[^>]*>([\s\S]*?)<\/h[1-4]>/i.exec(block)?.[1];
          const title = strip(heading || attr(img, "alt") || attr(match[0].split(">")[0], "title"), 120);
          if (!title) continue;
          const background = /<div\b[^>]+(?:x|z)-bg-loader-url=[^>]+>/i.exec(block)?.[0];
          const input = attr(background, "x-bg-loader-url") || attr(background, "z-bg-loader-url") ||
            attr(img, "z-image-loader-url") || attr(img, "x-image-loader-url") || attr(img, "data-src") || attr(img, "src");
          items.push({ id: match[1], title, posterUrl: absolute(input, site) });
        }
        if (!items.length && !query && page === 1) throw new Error("源站页面没有可识别的条目");
        return htmlPages(html, page, 12, items);
      },
      async detail(base, raw, timeout) {
        try {
          return await providerDetail(base, raw, Math.min(3200, timeout));
        } catch (error) {
          if (error.status && error.status < 500 && error.status !== 404) throw error;
        }
        if (!/^\d{1,20}$/.test(raw)) throw new Error("文章编号无效");
        const path = "/archives/" + raw + (id === "51chigua" ? "/" : ".html");
        const { html, site } = await direct(path, Math.min(4800, timeout));
        const title = strip(meta(html, "og:title") || /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1], 120);
        const sources = new Map();
        for (const match of html.matchAll(/<div\b[^>]*class=["'][^"']*dplayer[^"']*["'][^>]*>/gi)) {
          try {
            const config = JSON.parse(attr(match[0], "data-config"));
            const url = absolute(config.video?.url || config.video_h265?.url, site);
            if (url) sources.set(url, attr(match[0], "data-video_title"));
          } catch {}
        }
        return {
          title, description: meta(html, "description") || meta(html, "og:description"),
          posterUrl: absolute(meta(html, "og:image"), site),
          seasons: [{ title: "视频", episodes: [...sources].map(([url, title], index) => ({
            title: title || "视频 " + (index + 1), streamUrl: url, customHeaders: { Referer: site + path, "User-Agent": ua },
          })) }],
        };
      },
    };
  }

  function mirrorCatalog() {
    const jable = id === "jable";
    const site = jable ? "https://jable01.com" : "https://huangguo02.net";
    const domestic = id === "lissav-domestic";
    const region = domestic ? "domestic" : "asian";
    const anchor = jable
      ? /<a\b[^>]*href=["'](?:https?:\/\/[^/]+)?\/videos\/([a-z0-9-]+)\/["'][^>]*>([\s\S]*?)<\/a>/gi
      : /<a\b[^>]*href=["']\/(?:asian|domestic)\/zh-CN\/video\/cid\/([^"'/?#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    const parseCards = (html) => {
      const seen = new Set();
      const rows = [];
      for (const match of html.matchAll(anchor)) {
        const key = match[1].toLowerCase();
        const img = /<img\b[^>]+>/i.exec(match[2])?.[0];
        if (!img || seen.has(key)) continue;
        seen.add(key);
        const input = attr(img, "data-src") || attr(img, "src");
        rows.push({ id: key, title: attr(img, "alt") || key.toUpperCase(), posterUrl: absolute(input, site) });
      }
      return rows;
    };
    return {
      async page(base, filter, query, page, timeout) {
        if ((query && (!jable || query === "." || query === "..")) || (!query && filter && !["latest", "featured", "asian", "domestic", "recent", "hot-today", "hot-week", "hot-weekly", "hot-month", "new-releases"].includes(filter))) {
          return providerPage(base, filter, query, page, timeout);
        }
        if (jable) {
          const hot = !query && /^hot-/.test(filter);
          const params = hot ? {
            mode: "async", function: "get_block", block_id: "list_videos_common_videos_list",
            from: page, sort_by: filter === "hot-today" ? "video_viewed_today" : "video_viewed_week",
          } : {};
          const section = query ? "/search/" + encodeURIComponent(query) + "/" : "/latest-updates/";
          const route = hot ? "/hot/" : section + (page > 1 ? page + "/" : "");
          try {
            const html = await htmlRequest(urlWith(site, route, params), Math.min(6000, timeout));
            const items = parseCards(html);
            if (items.length) {
              const max = Math.max(page, ...[...html.matchAll(/(?:from(?:_videos)?[:=])(\d+)/g)].map((match) => Number(match[1])));
              return { items, page, pageCount: max, hasMore: max > page || (max === 1 && items.length === 24), provisional: max <= page + 1 };
            }
          } catch {}
        } else {
          const section = { featured: "hot/today", "hot-today": "hot/today", "hot-week": "hot/week", "hot-month": "hot/month", recent: "recent", "new-releases": "new-releases" }[filter] || "hot/today";
          const selectedRegion = filter === "domestic" ? "domestic" : region;
          const route = "/" + selectedRegion + "/zh-CN/videos/" + section + (page > 1 ? "/page/" + page : "");
          try {
            const html = await htmlRequest(site + route, Math.min(4000, timeout));
            const items = parseCards(html);
            if (items.length || page > 1) return htmlPages(html, page, 24, items);
          } catch {}
        }
        return providerPage(base, filter, query, page, timeout);
      },
      detail: providerDetail,
    };
  }

  function biliAdapter() {
    const api = "https://api.bilibili.com";
    const headers = { Referer: "https://www.bilibili.com/", "User-Agent": ua };
    let tickets;
    let keyExpires = 0;
    const encode = (value) => encodeURIComponent(String(value));
    async function sign(params, timeout) {
      if (!tickets || Date.now() > keyExpires) {
        const { data } = await json(api + "/x/web-interface/nav", { headers, timeout });
        const name = (url) => new URL(url).pathname.split("/").pop().split(".")[0];
        const seed = name(data.wbi_img.img_url) + name(data.wbi_img.sub_url);
        const table = [46,47,18,2,53,8,23,32,15,50,10,31,58,3,45,35,27,43,5,49,33,9,42,19,29,28,14,39,12,38,41,13];
        tickets = table.map((index) => seed[index]).join("");
        keyExpires = Date.now() + 3600000;
      }
      const values = { ...params, wts: Math.floor(Date.now() / 1000) };
      const query = Object.keys(values).sort().map((key) => encode(key) + "=" + encode(String(values[key]).replace(/[!'()*]/g, ""))).join("&");
      return query + "&w_rid=" + md5(query + tickets);
    }
    async function bili(path, params, timeout, signed = false) {
      const url = signed ? api + path + "?" + await sign(params, timeout) : urlWith(api, path, params);
      const result = await json(url, { headers, timeout });
      if (result.code !== 0) throw new Error(clean(result.message, 100) || "哔哩哔哩请求失败");
      return result.data;
    }
    function biliCover(input) {
      const url = webUrl(input, api);
      if (!url) return "";
      if (url.protocol === "http:" && /(^|\.)hdslb\.com$/i.test(url.hostname)) {
        url.protocol = "https:";
      }
      return url.href;
    }
    function items(data) {
      return list(data).filter((row) => /^BV[0-9a-z]+$/i.test(row.bvid || "")).map((row) => ({
        id: row.bvid, title: strip(row.title, 120), posterUrl: biliCover(row.pic), description: row.desc,
      }));
    }
    return {
      async page(base, filter, query, page, timeout) {
        if (query) {
          const data = await bili("/x/web-interface/wbi/search/type", { search_type: "video", keyword: query, page }, timeout, true);
          return { items: items(data.result), page, pageCount: Number(data.numPages), total: Number(data.numResults), pageSize: Number(data.pagesize) || 20 };
        }
        if (filter.startsWith("rank-")) {
          const data = await bili("/x/web-interface/ranking/v2", { rid: filter.slice(5), type: "all" }, timeout);
          const rows = items(data.list);
          return { items: page === 1 ? rows : [], page, pageCount: 1, total: rows.length, pageSize: rows.length };
        }
        const data = await bili("/x/web-interface/popular", { ps: 24, pn: page }, timeout);
        return { items: items(data.list), page, hasMore: data.no_more !== true, provisional: true, pageSize: 24 };
      },
      async detail(base, raw, timeout) {
        const data = await bili("/x/web-interface/view", { bvid: raw }, timeout);
        return {
          title: data.title, description: data.desc, posterUrl: biliCover(data.pic),
          seasons: [{ title: "分P", episodes: list(data.pages).map((page) => ({
            title: page.part, episodeNumber: page.page, cid: page.cid,
          })) }],
        };
      },
      async play(base, raw, data, episode, timeout) {
        if (!episode?.cid) throw new Error("没有可播放的分P");
        const result = await bili("/x/player/playurl", { bvid: raw, cid: episode.cid, qn: 64, fnval: 1, platform: "html5" }, timeout);
        const url = result.durl?.[0]?.url;
        if (!url || result.durl.length !== 1) throw new Error("哔哩哔哩未提供完整单文件播放地址");
        const relay = urlWith(base, "/api/v1/stream/bili/relay", { u: url, ref: "www" });
        return { url: relay.length <= 2000 ? relay : url, headers };
      },
    };
  }

  function huangguoAdapter() {
    const seeds = ["https://huangguoai.com", "https://ae97.wysqmxmna.cc", "https://d837.pkkeywzc.cc", "https://d2f1636icqru0f.cloudfront.net"];
    let site = seeds[0];
    const recent = new Map();
    function remember(rows) {
      for (const row of rows) recent.set(String(row.id), row);
      while (recent.size > 350) recent.delete(recent.keys().next().value);
    }
    async function catalog(path, options, parse) {
      try {
        return await parse(site + path, options);
      } catch {
        const winning = await Promise.any(seeds.filter((seed) => seed !== site).map(async (seed) => ({
          data: await parse(seed + path, options), seed,
        }))).catch(() => { throw new Error("黄果短剧目录线路暂时不可用"); });
        site = winning.seed;
        return winning.data;
      }
    }
    return {
      async page(base, filter, query, page, timeout) {
        if (!filter && !query) {
          return catalog("/api/videos?page=" + page + "&size=24", { timeout: Math.min(4000, timeout) }, async (url, options) => {
            const response = await json(url, options);
            const { items, pagination } = response.data || {};
            if (!Array.isArray(items)) throw new Error("黄果目录格式异常");
            const rows = items.map((item) => ({ ...item, posterUrl: absolute(item.cover, url), remark: item.episode_count ? item.episode_count + "集" : "" }));
            remember(rows);
            return { items: rows, page, pageSize: 24, total: pagination?.total, pageCount: pagination?.pages };
          });
        }
        const path = query ? "/search/?keyword=" + encodeURIComponent(query) + "&page=" + page : "/" + filter + "/?page=" + page;
        return catalog(path, Math.min(4000, timeout), async (url, limit) => {
          const html = await htmlRequest(url, limit);
          const items = [];
          for (const match of html.matchAll(/<a\b[^>]*href=["'][^"']*\/detail\/(\d+)\/?["'][^>]*>([\s\S]*?)<\/a>/gi)) {
            const img = /<img\b[^>]+>/i.exec(match[2])?.[0];
            const text = /<h[1-5][^>]*>([\s\S]*?)<\/h[1-5]>/i.exec(match[2])?.[1];
            const title = strip(text || attr(img, "alt") || attr(match[0].split(">")[0], "title"), 120);
            if (!title) continue;
            const source = attr(img, "data-src") || attr(img, "data-lazy-src") || attr(img, "src");
            items.push({ id: match[1], title, posterUrl: absolute(source, url) });
          }
          remember(items);
          return htmlPages(html, page, 12, items);
        });
      },
      async detail(base, raw, timeout) {
        if (!/^\d{1,20}$/.test(raw)) throw new Error("短剧编号无效");
        const cached = recent.get(raw);
        return catalog("/detail/" + raw + "/", Math.min(3500, timeout), async (url, limit) => {
          const html = await htmlRequest(url, limit);
          const title = strip(/<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1] || cached?.title || meta(html, "og:title"), 120);
          const numbers = new Set([...html.matchAll(/data-ep-id=["'](\d+)["']/gi)].map((match) => Number(match[1])));
          const count = Number(cached?.episode_count || cached?.total_episodes || 0);
          if (!numbers.size && Number.isSafeInteger(count) && count > 0) {
            for (let n = 1; n <= count; n++) numbers.add(n);
          }
          if (!numbers.size) throw new Error("黄果详情没有返回分集");
          return {
            title, description: cached?.description || meta(html, "og:description"),
            posterUrl: cached?.posterUrl || absolute(meta(html, "og:image"), url),
            seasons: [{ title: "正片", episodes: [...numbers].sort((a, b) => a - b).map((n) => ({ episodeNumber: n, title: "第" + n + "集" })) }],
          };
        });
      },
      async play(base, raw, data, episode, timeout) {
        const result = await json(urlWith(base, "/api/v1/huangguo/playback", { detail_id: raw, ep: episode?.episodeNumber || 1 }), { timeout });
        return { url: result.url, headers: result.headers };
      },
    };
  }

  function missavAdapter() {
    const cache = new Map();
    async function mirrorDetail(base, raw, timeout) {
      const value = await json(urlWith(base, "/api/v1/missav/detail", { code: raw }), { timeout });
      if (!value.ok) throw new Error(value.error || "MissAV 没有返回详情");
      const mirror = webUrl(value.video_url);
      const path = mirror?.pathname.match(/^\/jmpres\/surrit\.com(\/[a-f0-9-]{36}\/(?:\d+p\/video|playlist)\.m3u8)$/i)?.[1];
      const online = path ? urlWith(base, "/api/v1/subtitles/master.m3u8", {
        video: "https://surrit.com" + path,
        duration: Number(value.duration) > 0 ? value.duration : 7200,
      }) : value.master_url;
      return {
        title: entities(value.title || value.video_code || raw),
          description: entities(value.description), posterUrl: value.cover_url,
        playback: { url: online || value.video_url },
      };
    }
    return {
      async page(base, filter, query, page, timeout) {
        if (query || filter.startsWith("official-")) {
          return providerPage(base, filter.replace(/^official-/, ""), query, page, timeout, "missav-official");
        }
        const ranking = filter || "javdb";
        const params = ranking.startsWith("year-") ? { ranking: "javdbYear", year: ranking.slice(5) } : { ranking };
        const key = JSON.stringify([base, params]);
        if (!cache.has(key)) {
          const data = await json(urlWith(base, "/api/v1/missav/rankings", params), { timeout });
          const codes = [...new Set(list(data.codes).map((code) => String(code).trim().toLowerCase()).filter(Boolean))];
          cache.set(key, codes);
        }
        const codes = cache.get(key);
        const pageSize = codes.length || 1;
        return {
          items: codes.slice((page - 1) * pageSize, page * pageSize).map((code) => ({
            id: code, title: code.toUpperCase(),
            posterUrl: urlWith(base, "/api/v1/missav/cover", { url: "https://fourhoi.com/" + encodeURIComponent(code) + "/cover-t.jpg" }),
          })),
          page, total: codes.length, pageCount: Math.ceil(codes.length / pageSize), pageSize,
        };
      },
      async detail(base, raw, timeout) {
        try {
          return await mirrorDetail(base, raw, Math.min(5000, timeout));
        } catch {
          return providerDetail(base, raw, Math.min(5000, timeout), "missav-official");
        }
      },
    };
  }

  if (CONFIG.resolveHost) return {
    page: providerPage,
    detail: providerDetail,
    async play(base, raw, data, episode, timeout) {
      const url = episode?.mediaUrl || episode?.streamUrl || episode?.videoUrl;
      const match = webUrl(url,base)?.pathname.match(/^\/api\/v1\/stream\/([\w.-]+)(?:\/playlist\.m3u8)?$/);
      if (match) {
        try {
          const info = await json(base + "/api/v1/playback/" + match[1], {timeout: Math.min(timeout,4800)});
          const direct = webUrl(info.videoUrl);
          if (direct?.protocol === "https:" && direct.href.length <= 2000 &&
              (direct.hostname === CONFIG.resolveHost || direct.hostname.endsWith("."+CONFIG.resolveHost))) {
            return {url:direct.href, headers:info.headers || episode.customHeaders, live:CONFIG.live};
          }
        } catch {}
      }
      return {url, headers:episode?.customHeaders, live:CONFIG.live};
    },
  };
  if (id === "bilibili") return biliAdapter();
  if (id === "huangguo") return huangguoAdapter();
  if (id === "missav") return missavAdapter();
  if (id === "missav-official") return {
    page: providerPage,
    detail: providerDetail,
    play(base, raw, data, episode) {
      const source = webUrl(episode?.rawStreamUrl);
      if (source?.hostname === "surrit.com" && /^\/[a-f0-9-]{36}\/(?:playlist|\d+p\/video)\.m3u8$/i.test(source.pathname)) {
        source.protocol = "https:";
        source.hostname = "c.surrit.com";
        return {
          url: source.href,
          headers: { "User-Agent": ua, ...episode.customHeaders, Referer: "https://missav.ai/" },
        };
      }
      return { url: episode?.mediaUrl || episode?.streamUrl, headers: episode?.customHeaders };
    },
  };
  if (id === "51chigua" || id === "hlbdy") return blogAdapter();
  if (["jable", "lissav", "lissav-domestic"].includes(id)) return mirrorCatalog();
  if (id === "badnews") return {
    page: providerPage,
    detail: providerDetail,
    play(base, raw, data, episode) {
      const target = webUrl(episode?.rawStreamUrl);
      return target?.hostname === "video.twimg.com" ? {
        url: target.href, headers: { Referer: "https://x.com/", "User-Agent": ua },
      } : { url: episode?.mediaUrl || episode?.streamUrl, headers: episode?.customHeaders };
    },
  };
  return { page: providerPage, detail: providerDetail };
}


(() => {
  "use strict";

  const { id, title, icon, categories, placeholder } = CONFIG;
  const ROUTES = [
    { id: "auto", label: "内网优先" },
    { id: "lan", label: "仅内网" },
    { id: "domain", label: "仅域名" },
  ];
  const settings = { lan: "", domain: "", route: "auto" };
  const state = { filter: "home", query: "", page: 1, group: "g0", ticket: 0 };
  const entries = new Map();
  const aliases = new Map();
  const pageCache = new Map();
  let activeRows = new Map();
  let aliasWriteQueued = false;
  const detailCache = new Map();
  const coverCache = new Map();
  let storageWrite = Promise.resolve();
  let connectedOrigin = "";
  let shown = false;

  const clean = (x, length) => String(x ?? "").replace(/[\x00-\x1F\x7F]/g, " ").trim().slice(0, length);
  const positive = (x) => Number.isSafeInteger(Number(x)) && Number(x) > 0 ? Number(x) : 0;
  const list = (value) => Array.isArray(value) ? value : [];

  function webUrl(input, base) {
    if (!input) return null;
    try {
      const url = new URL(String(input), base);
      return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url : null;
    } catch {
      return null;
    }
  }

  function origin(input) {
    const url = webUrl(input);
    return url?.pathname === "/" && !url.search && !url.hash ? url.origin : "";
  }

  function absolute(input, base) {
    return webUrl(input, base)?.href || "";
  }

  function urlWith(base, path, params) {
    const url = new URL(path, base);
    for (const [key, value] of Object.entries(params || {})) url.searchParams.set(key, String(value));
    return url.href;
  }

  function endpoint(base, method, params) {
    return urlWith(base, "/api/v1/providers/" + id + "/" + method, params);
  }

  async function request(url, options = {}) {
    const response = await harbor.call("httpGet", {
      url,
      headers: options.headers,
      responseType: options.binary ? "base64" : "text",
      includeHeaders: true,
      timeoutMs: options.timeout || 10000,
    });
    if (response.status < 200 || response.status >= 300) {
      let detail = "";
      if (!options.binary) {
        try {
          const body = JSON.parse(response.body);
          detail = clean(body.detail || body.error, 120);
        } catch {}
      }
      const error = new Error(detail || "HTTP " + response.status);
      error.status = response.status;
      throw error;
    }
    return response.body;
  }

  async function json(url, options) {
    const text = await request(url, options);
    try {
      return JSON.parse(text);
    } catch {
      throw new Error("服务返回的内容不是 JSON");
    }
  }

  function origins() {
    if (settings.route === "lan") return settings.lan ? [settings.lan] : [];
    if (settings.route === "domain") return [settings.domain].filter(Boolean);
    return [...new Set([settings.lan, settings.domain].filter(Boolean))];
  }

  async function withOrigin(operation) {
    const selected = origins();
    if (!selected.length) {
      const field = settings.route === "lan" ? "内网地址" : settings.route === "domain" ? "域名地址" : "内网或域名地址";
      throw new Error("请在插件设置中填写并保存" + field);
    }
    let lastError;
    for (const [index, base] of selected.entries()) {
      const timeout = selected.length === 1 ? 12000 : index === 0 ? 7400 : 6000;
      try {
        const result = await operation(base, timeout);
        return { base, result };
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError;
  }

  function localUrl(input, base) {
    const url = webUrl(input, base);
    if (!url) return "";
    const knownOrigin = [settings.lan, settings.domain].includes(url.origin);
    if (knownOrigin || /^\/api\/v1\/(?:providers\/[^/]+\/cover|image-proxy|missav\/cover|huangguo\/cover|playback\/|stream\/|subtitles\/)/.test(url.pathname)) {
      return base + url.pathname + url.search;
    }
    return url.href;
  }

  function playbackUrl(input, base) {
    const address = localUrl(input, base);
    if (!CONFIG.absoluteHls || !address) return address;
    const url = new URL(address);
    if (url.origin !== base) return address;
    const stream = /^\/api\/v1\/stream\/([\w.-]+)(?:\/playlist\.m3u8)?$/.exec(url.pathname);
    // This Happy Capy route resolves relative HLS references before sending the playlist.
    return stream ? base + "/api/v1/playback/" + stream[1] + "/playlist.m3u8" : address;
  }

  function originalPage(raw) {
    const base = CONFIG.originalPage;
    if (!base || !/^\w[\w.-]{0,119}$/.test(raw)) return undefined;
    if (id === "lissav-domestic") {
      return base + (/^[\da-f]{16}$/i.test(raw) ? "vid/" : "cid/") + encodeURIComponent(raw);
    }
    return base + encodeURIComponent(raw);
  }

  function hash(value) {
    let a = 2166136261;
    let b = 2654435761;
    for (let index = 0; index < value.length; index++) {
      a = Math.imul(a ^ value.charCodeAt(index), 16777619);
      b = Math.imul(b ^ value.charCodeAt(index), 1597334677);
    }
    return (a >>> 0).toString(36) + "-" + (b >>> 0).toString(36);
  }

  function itemId(raw) {
    if (/^[A-Za-z0-9.-]{1,64}$/.test(raw)) return raw;
    const encoded = btoa(String.fromCharCode(...new TextEncoder().encode(raw))).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
    if (encoded.length <= 62) return "r_" + encoded;
    const key = "h_" + hash(raw);
    if (!aliases.has(key) && !activeRows.has(key)) {
      aliases.set(key, raw);
      if (aliases.size > 60) aliases.delete(aliases.keys().next().value);
      if (!aliasWriteQueued) {
        aliasWriteQueued = true;
        Promise.resolve().then(() => { aliasWriteQueued = false; return persist(); }).catch(() => {});
      }
    }
    return key;
  }

  function originalId(key) {
    if (key.startsWith("r_")) {
      const token = key.slice(2).replace(/-/g, "+").replace(/_/g, "/");
      return new TextDecoder().decode(Uint8Array.from(atob(token), (x) => x.charCodeAt(0)));
    }
    if (key.startsWith("h_")) {
      const raw = activeRows.get(key)?.id ?? entries.get(key)?.id ?? aliases.get(key);
      if (!raw) throw new Error("请从列表重新打开这条内容");
      return String(raw);
    }
    return key;
  }

  function persist() {
    const value = { ...settings, aliases: [...aliases] };
    while (JSON.stringify(value).length > 31000 && value.aliases.length) value.aliases.shift();
    storageWrite = storageWrite.catch(() => {}).then(() => harbor.call("storageSet", { value }));
    return storageWrite;
  }

  const adapter = MAKE_ADAPTER({
    id, json, request, webUrl, absolute, clean, endpoint, urlWith,
  });

  function coverUrl(input, base) {
    const url = localUrl(input, base);
    if (!url) return "";
    if (CONFIG.directCover && url.startsWith("https://") && url.length <= 500) return url;
    if (CONFIG.providerCover && new URL(url).origin !== base) {
      return endpoint(base, "cover", { url });
    }
    if (input && (id === "mrds" || id === "phb" || id === "huangguo") && !url.includes("/cover?")) {
      const path = id === "huangguo" ? "/api/v1/huangguo/cover" : "/api/v1/providers/" + id + "/cover";
      return urlWith(base, path, { url });
    }
    return url;
  }

  function mediaType(bytes) {
    const ascii = String.fromCharCode(...bytes.subarray(0, 16));
    if (bytes[0] === 255 && bytes[1] === 216) return "image/jpeg";
    if (ascii.slice(1, 4) === "PNG") return "image/png";
    if (ascii.startsWith("GIF8")) return "image/gif";
    if (ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP") return "image/webp";
    if (ascii.slice(4, 12) === "ftypavif") return "image/avif";
    return "";
  }

  async function inlineImage(bytes, type) {
    if (bytes.length <= 285000 && type !== "image/avif") {
      let value = "";
      for (let offset = 0; offset < bytes.length; offset += 8192) value += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
      return "data:" + type + ";base64," + btoa(value);
    }
    const bitmap = await createImageBitmap(new Blob([bytes], { type }));
    try {
      for (const size of [520, 360, 240]) {
        const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
        const canvas = new OffscreenCanvas(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)));
        canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const blob = await canvas.convertToBlob({ type: "image/jpeg", quality: 0.83 });
        if (blob.size <= 285000) return inlineImage(new Uint8Array(await blob.arrayBuffer()), blob.type);
      }
      return "";
    } finally {
      bitmap.close();
    }
  }

  function poster(input, base) {
    const url = coverUrl(input, base);
    if (!url) return placeholder;
    return needsImageBytes(url) ? coverCache.get(url) || placeholder : url;
  }

  function needsImageBytes(url) {
    return url.length > 500 ||
      (["huangdou", "ptt", "missav", "missav-official", "51chigua", "hlbdy"].includes(id) && !url.includes("/api/v1/providers/"));
  }

  async function fillPoster(input, base, timeout = 4500, active = () => true) {
    const url = coverUrl(input, base);
    if (!url || !needsImageBytes(url) || coverCache.has(url)) return;
    const source = webUrl(url);
    if (!source) return;
    const backend = source.origin === base;
    const missav = id === "missav" || id === "missav-official";
    const original = backend && missav ? webUrl(source.searchParams.get("url")) : source;
    const candidates = [
      ...(missav && original && /^\/[a-z0-9._-]+\/cover-[nt]\.jpg$/i.test(original.pathname) ? (() => {
        const padded = original.pathname.replace(/-(\d+)\//, (_, n) => "-" + n.padStart(3, "0") + "/");
        return [...new Set([padded, original.pathname])].map((path) => "https://imgcdn10.vcwinford.cc" + path);
      })() : []),
      url,
      ...(["51chigua", "hlbdy"].includes(id) ? [urlWith(base, "/api/v1/providers/" + id + "/cover", { url })] : []),
    ];
    for (const target of candidates) {
      if (!active()) return;
      try {
        const referer = new URL(target).origin + "/";
        const data = await request(target, { binary: true, headers: { Referer: referer }, timeout });
        let bytes = Uint8Array.from(atob(data), (x) => x.charCodeAt(0));
        if (missav && bytes.length === 23111) continue;
        if (!mediaType(bytes) && typeof decryptCover === "function") bytes = decryptCover(bytes) || bytes;
        const type = mediaType(bytes);
        if (!type) continue;
        const result = await inlineImage(bytes, type);
        if (result && active()) {
          coverCache.set(url, result);
          if (coverCache.size > Math.max(80, activeRows.size + 24)) coverCache.delete(coverCache.keys().next().value);
          return;
        }
      } catch {}
    }
    if (!backend && source.protocol === "https:" && !["huangdou","ptt","missav","missav-official","51chigua","hlbdy"].includes(id)) {
      coverCache.set(url, url.length <= 500 ? url : placeholder);
    }
    if (coverCache.size > Math.max(80, activeRows.size + 24)) coverCache.delete(coverCache.keys().next().value);
  }

  const filters = [
    { id: "home", label: CONFIG.homeLabel || "首页", category: "" },
    ...categories.map((category, index) => ({ id: "f" + index, label: clean(category.title, 24), category: category.id })),
  ];

  function card(row, base) {
    return {
      id: itemId(String(row.id)),
      title: clean(row.title, 80),
      poster: poster(row.posterUrl, base),
      backdrop: row.backdrop && row.backdrop !== row.posterUrl ? poster(row.backdrop, base) : undefined,
      badge: clean(row.remark, 8),
      open: "plugin",
      playable: row.playable !== false,
    };
  }

  function groups(page, pages, provisional) {
    const display = page ? "第" + page + "页" + (!provisional && pages ? "/" + pages : "") : "";
    const result = [];
    for (let offset = 0; offset < filters.length; offset += 24) {
      result.push({
        id: "g" + offset,
        label: offset ? "分类 " + offset + "–" + Math.min(filters.length-1,offset+23) : display || "分类",
        filters: filters.slice(offset, offset + 24).map(({ id, label }) => ({ id, label })),
      });
    }
    return result;
  }

  function publish({ status, error, rows = [], base, pageSize = 0, pages, more = false, total, provisional }) {
    harbor.setLibrary({
      groups: groups(status === "ready" ? state.page : 0, pages, provisional),
      activeFilterId: state.filter,
      activeFilterIds: state.filter ? [state.filter] : [],
      activeGroupId: state.group,
      items: rows.map((row) => card(row, base)),
      status, error,
      action: status === "error" ? "settings" : undefined,
      sourceSwitcher: { activeId: settings.route, options: ROUTES },
      searchable: true, query: state.query, views: ["poster", "thumb", "list"],
      page: state.page, pageSize, total: total || 0,
      hasMore: more,
    });
  }

  function fieldValues() {
    harbor.setSettings({
      description: "请填写自己的 Happy Capy 内网地址和反代地址后保存。只配置一个入口也可以使用，两个都配置时默认优先使用内网。",
      notice: connectedOrigin ? "最近一次后端入口 " + connectedOrigin : "域名和内网地址可在列表顶部切换。",
      fields: [
        { id: "lan", label: "内网地址", type: "origin", value: settings.lan },
        { id: "domain", label: "域名地址", type: "origin", value: settings.domain },
        { id: "route", label: "连接方式", type: "select", options: ROUTES, value: settings.route },
        { id: "jump", label: "跳至页码", type: "text", value: "", placeholder: "例如 501", description: "直接输入来源页码。已知总页数时，也可在列表下方跳转。" },
      ],
    });
  }

  function normalizeRows(data) {
    const seen = new Set();
    return list(data.items).filter((row) => {
      const key = String(row?.id ?? "");
      if (!key || !clean(row.title, 80) || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  async function sourcePage(base, filter, query, page, timeout) {
    const cacheKey = JSON.stringify([base, filter, query, page]);
    const cachedPage = pageCache.get(cacheKey);
    if (cachedPage && cachedPage.expires > Date.now()) return cachedPage;
    const payload = await adapter.page(base, filter, query, page, timeout);
    if (!Array.isArray(payload?.items)) throw new Error("来源未返回目录");
    const data = { ...payload, items: normalizeRows(payload) };
    if (data.items.length) {
      data.expires = Date.now() + (CONFIG.live ? 30000 : 180000);
      pageCache.set(cacheKey, data);
      if (pageCache.size > 16) pageCache.delete(pageCache.keys().next().value);
    }
    return data;
  }

  async function catalog(base, filter, query, page, timeout, probe = true) {
    const data = await sourcePage(base, filter, query, page, timeout);
    const first = page === 1 ? data : pageCache.get(JSON.stringify([base, filter, query, 1]));
    const sameRows = (a, b) => a.length === b.length && a.every((r,i) => r.id === b[i].id);
    if (page > 1 && first && data.items.length && sameRows(data.items, first.items)) {
      throw new Error("该来源未返回不同的第 " + page + " 页");
    }
    // Several sources report only the featured list on page one.
    if (probe && page === 1 && CONFIG.providerCover && data.items.length &&
        !data.hasMore && positive(data.pageCount) <= 1 && !data.checked) {
      try {
        const next = await sourcePage(base, filter, query, 2, Math.min(timeout,4500));
        data.hasMore = !!next.items.length && !sameRows(next.items, data.items);
        if (data.hasMore) {
          data.pageCount = Math.max(2, positive(next.pageCount));
          data.total = next.total;
          data.provisional = data.pageCount <= 3 && next.hasMore !== false;
        }
        data.checked = true;
      } catch {
        data.hasMore = true;
        data.provisional = true;
      }
    }
    // One Harbor page per source page, including large and partial pages.
    const rows = data.items;
    const size = positive(data.pageSize) || positive(first?.pageSize) || first?.items.length || rows.length || 1;
    const reported = positive(data.total) || positive(first?.total);
    const established = first && !first.provisional && positive(first.pageCount) > 2 ? positive(first.pageCount) : 0;
    let pages = positive(data.pageCount) || established || Math.ceil(reported / size);
    if (established && pages <= page + 1 && page < established && data.hasMore !== false) pages = established;
    const more = rows.length > 0 && (data.hasMore ?? (pages > page));
    const provisional = data.provisional === true ||
      (more && pages <= page + 1 && !established && (CONFIG.providerCover || !reported) && data.hasMore !== false);
    // Harbor derives the numeric pager from total/pageSize. If only a reliable
    // page count exists, provide its equivalent span, never a rolling estimate.
    let total = 0;
    if (!provisional && pages >= page) {
      total = Math.ceil(reported / size) === pages ? reported : pages * size;
      if (!Number.isSafeInteger(total)) total = 0;
    }
    return { rows, base, pageSize: size, total, pages, provisional, more };
  }

  async function enrich(rows, base, changed, active = () => true) {
    const pending = rows.filter((row) => row.posterUrl);
    await Promise.all(Array.from({ length: Math.min(4, pending.length) }, async () => {
      while (pending.length && active()) {
        const row = pending.shift();
        if (id === "xanimu" && webUrl(row.posterUrl)?.hostname === "img.icons8.com") {
          try {
            const full = await detail(base, String(row.id), 4500);
            if (full.posterUrl && active()) {
              row.posterUrl = full.posterUrl;
              changed();
            }
          } catch {}
        }
        const before = poster(row.posterUrl, base);
        await fillPoster(row.posterUrl, base, 4500, active);
        if (before !== poster(row.posterUrl, base)) changed();
      }
    }));
  }

  function remember(rows, base) {
    for (const row of rows) entries.set(itemId(String(row.id)), { ...row, base });
    while (entries.size > 360) entries.delete(entries.keys().next().value);
  }

  async function load() {
    const ticket = ++state.ticket;
    const { filter, query, page } = state;
    const category = filters.find((x) => x.id === filter)?.category || "";
    publish({ status: "loading" });
    try {
      const { base, result } = await withOrigin((address, timeout) => catalog(address, category, query, page, timeout));
      if (ticket !== state.ticket) return;
      connectedOrigin = base;
      remember(result.rows, base);
      activeRows = new Map(result.rows.map(row => [itemId(String(row.id)), row]));
      const update = () => {
        if (ticket === state.ticket) publish({ status: "ready", ...result });
      };
      update();
      let timer;
      await enrich(result.rows, base, () => {
        if (timer) return;
        timer = setTimeout(() => { timer = null; update(); }, 100);
      }, () => ticket === state.ticket);
    } catch (error) {
      if (ticket === state.ticket) publish({ status: "error", error: clean(error.message, 200) || "目录读取失败" });
    }
  }

  function go(page) {
    state.page = page;
    if (shown) void load();
  }

  async function detail(base, raw, timeout) {
    const key = base + "\n" + raw;
    const cached = detailCache.get(key);
    if (cached && cached.expires > Date.now()) return cached.data;
    const data = await adapter.detail(base, raw, timeout);
    if (!data?.title) throw new Error("来源未返回详情");
    detailCache.set(key, { data, expires: Date.now() + (CONFIG.live ? 5000 : 90000) });
    if (detailCache.size > 24) detailCache.delete(detailCache.keys().next().value);
    return data;
  }

  function episodes(data) {
    return list(data.seasons).flatMap((season, seasonIndex) => list(season.episodes).map((episode, index) => ({
      ...episode, season: clean(season.title, 16),
      number: positive(episode.episodeNumber) || index + 1,
      selector: String(seasonIndex + 1) + "-" + String(index + 1),
    })));
  }

  function playbackHeaders(input) {
    const permitted = /^(user-agent|referer|origin|cookie|authorization)$/i;
    return Object.fromEntries(Object.entries(input || {}).filter(([name, value]) =>
      permitted.test(name) && typeof value === "string" && value.length <= 4096 && !/[\r\n]/.test(value)));
  }

  harbor.handle("getDetail", async ({ id: key }) => {
    await initialized;
    const raw = originalId(key);
    const { base, result } = await withOrigin((address, timeout) => detail(address, raw, timeout));
    const input = result.posterUrl || entries.get(key)?.posterUrl;
    if (input && poster(input, base) === placeholder) {
      await Promise.race([fillPoster(input, base, 1800), new Promise((resolve) => setTimeout(resolve, 1500))]);
    }
    const queue = episodes(result);
    return {
      title: clean(result.title, 120),
      overview: clean(result.description, 2000),
      poster: poster(input, base),
      url: originalPage(raw),
      playable: queue.length > 0 || !!result.playback,
      episodes: queue.length > 1 ? "共" + queue.length + "集" : "",
      episodeList: queue.length > 1 ? queue.map((episode) => ({
        id: key + "_e" + episode.selector, title: clean(episode.title, 80),
        index: episode.number <= 9999 ? episode.number : undefined, season: episode.season,
      })) : [],
    };
  });

  harbor.handle("getPlayInfo", async ({ id: key }) => {
    await initialized;
    const match = /^(.*)_e(\d+-\d+)$/.exec(key);
    const raw = originalId(match ? match[1] : key);
    const { base, result } = await withOrigin(async (address, timeout) => {
      const data = await detail(address, raw, timeout);
      const queue = episodes(data);
      const episode = match ? queue.find((row) => row.selector === match[2]) : queue[0];
      return adapter.play ? adapter.play(address, raw, data, episode, timeout) : {
        url: episode?.mediaUrl || episode?.streamUrl || episode?.videoUrl || data.playback?.url,
        headers: episode?.customHeaders || episode?.headers || data.playback?.headers,
        live: CONFIG.live || episode?.live || data.playback?.live,
      };
    });
    const url = playbackUrl(result?.url, base);
    if (!url) throw new Error("来源未提供播放地址");
    if (url.length > 2000) throw new Error("播放链接超出 Harbor 的 2000 字符上限");
    return { url, headers: playbackHeaders(result.headers), live: result.live === true };
  });

  harbor.handle("search", async ({ query }) => {
    await initialized;
    const { base, result } = await withOrigin((address, timeout) => catalog(address, "", clean(query, 100), 1, timeout, false));
    const rows = result.rows.slice(0, 16);
    remember(rows, base);
    await Promise.race([enrich(rows, base, () => {}), new Promise((resolve) => setTimeout(resolve, 1200))]);
    return { items: rows.map((row) => card(row, base)) };
  });

  harbor.on("show", async ({ slot }) => {
    await initialized;
    if (slot === "settings") fieldValues();
    if (slot === "page") {
      shown = true;
      void load();
    }
  });
  // Harbor 1.7.4 sends the complete list state for every navigation action.
  harbor.on("filter", (payload = {}) => {
    const { id: clicked, ids, groupId, query, page, reason } = payload;
    const valid = key => filters.some(f => f.id === key);
    const selected = Array.isArray(ids) ? ids.find(valid) || "" :
      valid(clicked) ? clicked : state.filter;
    const pos = filters.findIndex(f => f.id === selected);
    if (pos >= 0) state.group = "g" + (pos - pos % 24);
    else if (groups().some(g => g.id === groupId)) state.group = groupId;
    state.filter = selected;
    if (typeof query === "string") state.query = clean(query, 100);
    else if (!reason && !page) state.query = "";
    go(!reason || reason === "page" ? positive(page) || 1 : 1);
  });
  // Older clients dispatch separate list events.
  harbor.on("page", ({ page }) => { if (positive(page)) go(positive(page)); });
  harbor.on("search", ({ query }) => {
    state.query = clean(query, 100);
    go(1);
  });
  harbor.on("source", async ({ id: next }) => {
    await initialized;
    if (!ROUTES.some((route) => route.id === next)) return;
    settings.route = next;
    pageCache.clear(); detailCache.clear();
    void persist();
    void load();
  });
  harbor.on("settings", async ({ values }) => {
    await initialized;
    const previous = origins().join("\n");
    settings.lan = origin(values.lan);
    settings.domain = origin(values.domain);
    if (ROUTES.some((route) => route.id === values.route)) settings.route = values.route;
    if (origins().join("\n") !== previous) {
      state.ticket++;
      pageCache.clear(); detailCache.clear();
    }
    await persist();
    fieldValues();
    go(positive(values.jump) || state.page);
  });

  if (CONFIG.originalPage) {
    harbor.on("cardMenu", async ({ actionId, item }) => {
      if (actionId !== "web-play" || !item?.id) return;
      try {
        await initialized;
        const url = originalPage(originalId(item.id));
        if (!url) throw new Error("这条内容没有可用的网页地址");
        await harbor.call("openUrl", { url });
      } catch (error) {
        await harbor.call("notify", { level: "error", message: clean(error.message, 80) || "无法打开网页" });
      }
    });
  }
  harbor.register({
    sidebar: { label: title, icon }, page: { title },
    settings: { title: "Happy Capy 地址与翻页" }, search: { title },
    ...(CONFIG.originalPage ? { cardMenu: [{ id: "web-play", label: "网页播放", scope: "plugin" }] } : {}),
  });
  const initialized = (async () => {
    try {
      const saved = await harbor.call("storageGet");
      if (saved) {
        settings.lan = origin(saved.lan);
        settings.domain = origin(saved.domain);
        if (ROUTES.some((route) => route.id === saved.route)) settings.route = saved.route;
        for (const [key, raw] of list(saved.aliases)) aliases.set(key, raw);
      }
    } catch {}
    fieldValues();
  })();
})();
