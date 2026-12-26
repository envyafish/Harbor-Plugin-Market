const PLUGIN_ID = "netease";
const PAGE_SIZE = 30;
const SEARCH_LIMIT = 16;
const LYRIC_LINES = 500;
const MAX_TRACKS = 2000;
const QR_POLL_MS = 2500;
const QR_MAX_MS = 120000;
const WEAPI_ORIGIN = "https://music.163.com/weapi";
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const QUALITIES = [
  { id: "standard", label: "标准（128k）" },
  { id: "higher", label: "较高（192k）" },
  { id: "exhigh", label: "极高（320k）" },
  { id: "lossless", label: "无损（FLAC）" },
  { id: "hires", label: "Hi-Res" },
];

const GROUPS = [
  {
    id: "mine",
    label: "我的",
    filters: [
      { id: "mine-recommend", label: "每日推荐" },
      { id: "mine-playlist", label: "我的歌单" },
      { id: "mine-album", label: "收藏专辑" },
      { id: "mine-artist", label: "收藏歌手" },
      { id: "mine-qr", label: "扫码登录" },
    ],
  },
  {
    id: "playlist",
    label: "歌单",
    filters: [
      { id: "playlist-recommend", label: "推荐歌单" },
      { id: "playlist-hot", label: "热门歌单" },
      { id: "playlist-hq", label: "精品歌单" },
    ],
  },
  {
    id: "album",
    label: "专辑",
    filters: [{ id: "album-new", label: "新碟上架" }],
  },
  {
    id: "artist",
    label: "歌手",
    filters: [{ id: "artist-top", label: "热门歌手" }],
  },
];

let config = {
  musicU: "",
  csrf: "",
  nmtid: "",
  quality: "exhigh",
  userId: 0,
  nickname: "",
};

let requestSeq = 0;
let hqLastTime = 0;
let qrState = {
  active: false,
  unikey: "",
  poster: "",
  statusText: "",
  badge: "扫码登录",
  timer: null,
  startedAt: 0,
  token: 0,
};

let state = {
  groupId: "playlist",
  filterId: "playlist-hot",
  query: "",
  page: 1,
  items: [],
  total: 0,
  hasMore: false,
  status: "loading",
  error: "",
};

// ---------- AES-128-CBC + RSA-1024 (weapi) ----------

const UTF8_ENC = new TextEncoder();
const PRESET_KEY = UTF8_ENC.encode("0CoJUm6Qyw8W8jud");
const AES_IV = UTF8_ENC.encode("0102030405060708");
const RSA_PUBKEY = 0x10001n;
const RSA_MODULUS = BigInt(
  "0x00e0b509f6259df8642dbc35662901477df22677ec152b5ff68ace615bb7b725152b3ab17a876aea8a5aa76d2e417629ec4ee341f56135fccf695280104e0312ecbda92557c93870114af6c9d05c4f7f0c3685b7a46bee255932575cce10b424d813cfe4875d3e82047b97ddef52741d546b8e289dc6935b3ece0462db0a22b8e7",
);
const BASE62 = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

const AES_SBOX = new Uint8Array([
  0x63, 0x7c, 0x77, 0x7b, 0xf2, 0x6b, 0x6f, 0xc5, 0x30, 0x01, 0x67, 0x2b, 0xfe, 0xd7, 0xab, 0x76,
  0xca, 0x82, 0xc9, 0x7d, 0xfa, 0x59, 0x47, 0xf0, 0xad, 0xd4, 0xa2, 0xaf, 0x9c, 0xa4, 0x72, 0xc0,
  0xb7, 0xfd, 0x93, 0x26, 0x36, 0x3f, 0xf7, 0xcc, 0x34, 0xa5, 0xe5, 0xf1, 0x71, 0xd8, 0x31, 0x15,
  0x04, 0xc7, 0x23, 0xc3, 0x18, 0x96, 0x05, 0x9a, 0x07, 0x12, 0x80, 0xe2, 0xeb, 0x27, 0xb2, 0x75,
  0x09, 0x83, 0x2c, 0x1a, 0x1b, 0x6e, 0x5a, 0xa0, 0x52, 0x3b, 0xd6, 0xb3, 0x29, 0xe3, 0x2f, 0x84,
  0x53, 0xd1, 0x00, 0xed, 0x20, 0xfc, 0xb1, 0x5b, 0x6a, 0xcb, 0xbe, 0x39, 0x4a, 0x4c, 0x58, 0xcf,
  0xd0, 0xef, 0xaa, 0xfb, 0x43, 0x4d, 0x33, 0x85, 0x45, 0xf9, 0x02, 0x7f, 0x50, 0x3c, 0x9f, 0xa8,
  0x51, 0xa3, 0x40, 0x8f, 0x92, 0x9d, 0x38, 0xf5, 0xbc, 0xb6, 0xda, 0x21, 0x10, 0xff, 0xf3, 0xd2,
  0xcd, 0x0c, 0x13, 0xec, 0x5f, 0x97, 0x44, 0x17, 0xc4, 0xa7, 0x7e, 0x3d, 0x64, 0x5d, 0x19, 0x73,
  0x60, 0x81, 0x4f, 0xdc, 0x22, 0x2a, 0x90, 0x88, 0x46, 0xee, 0xb8, 0x14, 0xde, 0x5e, 0x0b, 0xdb,
  0xe0, 0x32, 0x3a, 0x0a, 0x49, 0x06, 0x24, 0x5c, 0xc2, 0xd3, 0xac, 0x62, 0x91, 0x95, 0xe4, 0x79,
  0xe7, 0xc8, 0x37, 0x6d, 0x8d, 0xd5, 0x4e, 0xa9, 0x6c, 0x56, 0xf4, 0xea, 0x65, 0x7a, 0xae, 0x08,
  0xba, 0x78, 0x25, 0x2e, 0x1c, 0xa6, 0xb4, 0xc6, 0xe8, 0xdd, 0x74, 0x1f, 0x4b, 0xbd, 0x8b, 0x8a,
  0x70, 0x3e, 0xb5, 0x66, 0x48, 0x03, 0xf6, 0x0e, 0x61, 0x35, 0x57, 0xb9, 0x86, 0xc1, 0x1d, 0x9e,
  0xe1, 0xf8, 0x98, 0x11, 0x69, 0xd9, 0x8e, 0x94, 0x9b, 0x1e, 0x87, 0xe9, 0xce, 0x55, 0x28, 0xdf,
  0x8c, 0xa1, 0x89, 0x0d, 0xbf, 0xe6, 0x42, 0x68, 0x41, 0x99, 0x2d, 0x0f, 0xb0, 0x54, 0xbb, 0x16,
]);

const AES_RCON = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36];

function xtime(a) {
  return ((a << 1) ^ (a & 0x80 ? 0x1b : 0)) & 0xff;
}

function aesExpandKey(key) {
  const w = new Uint8Array(176);
  w.set(key);
  for (let i = 16; i < 176; i += 4) {
    let t0 = w[i - 4];
    let t1 = w[i - 3];
    let t2 = w[i - 2];
    let t3 = w[i - 1];
    if (i % 16 === 0) {
      const tmp = t0;
      t0 = AES_SBOX[t1] ^ AES_RCON[i / 16 - 1];
      t1 = AES_SBOX[t2];
      t2 = AES_SBOX[t3];
      t3 = AES_SBOX[tmp];
    }
    w[i] = w[i - 16] ^ t0;
    w[i + 1] = w[i - 15] ^ t1;
    w[i + 2] = w[i - 14] ^ t2;
    w[i + 3] = w[i - 13] ^ t3;
  }
  return w;
}

function aesEncryptBlock(block, rk) {
  const s = new Uint8Array(16);
  for (let i = 0; i < 16; i++) s[i] = block[i] ^ rk[i];
  for (let round = 1; round <= 10; round++) {
    for (let i = 0; i < 16; i++) s[i] = AES_SBOX[s[i]];
    let t = s[1];
    s[1] = s[5];
    s[5] = s[9];
    s[9] = s[13];
    s[13] = t;
    t = s[2];
    s[2] = s[10];
    s[10] = t;
    t = s[6];
    s[6] = s[14];
    s[14] = t;
    t = s[15];
    s[15] = s[11];
    s[11] = s[7];
    s[7] = s[3];
    s[3] = t;
    if (round < 10) {
      for (let c = 0; c < 4; c++) {
        const idx = c * 4;
        const a0 = s[idx];
        const a1 = s[idx + 1];
        const a2 = s[idx + 2];
        const a3 = s[idx + 3];
        const u = a0 ^ a1 ^ a2 ^ a3;
        s[idx] = a0 ^ u ^ xtime(a0 ^ a1);
        s[idx + 1] = a1 ^ u ^ xtime(a1 ^ a2);
        s[idx + 2] = a2 ^ u ^ xtime(a2 ^ a3);
        s[idx + 3] = a3 ^ u ^ xtime(a3 ^ a0);
      }
    }
    const base = round * 16;
    for (let i = 0; i < 16; i++) s[i] ^= rk[base + i];
  }
  return s;
}

function bytesToBase64(bytes) {
  let out = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    out += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(out);
}

function aes128CbcBase64(text, keyBytes) {
  const plain = UTF8_ENC.encode(text);
  const pad = 16 - (plain.length % 16);
  const padded = new Uint8Array(plain.length + pad);
  padded.set(plain);
  padded.fill(pad, plain.length);
  const rk = aesExpandKey(keyBytes);
  const out = new Uint8Array(padded.length);
  let prev = AES_IV;
  const block = new Uint8Array(16);
  for (let offset = 0; offset < padded.length; offset += 16) {
    for (let i = 0; i < 16; i++) block[i] = padded[offset + i] ^ prev[i];
    const enc = aesEncryptBlock(block, rk);
    out.set(enc, offset);
    prev = enc;
  }
  return bytesToBase64(out);
}

function modPow(base, exp, mod) {
  let result = 1n;
  let b = base % mod;
  let e = exp;
  while (e > 0n) {
    if (e & 1n) result = (result * b) % mod;
    e >>= 1n;
    b = (b * b) % mod;
  }
  return result;
}

function rsaEncryptHex(secretKey) {
  let hex = "";
  for (let i = secretKey.length - 1; i >= 0; i--) {
    hex += secretKey.charCodeAt(i).toString(16).padStart(2, "0");
  }
  const m = BigInt("0x" + hex);
  return modPow(m, RSA_PUBKEY, RSA_MODULUS).toString(16).padStart(256, "0");
}

function randomSecretKey() {
  let key = "";
  for (let i = 0; i < 16; i++) key += BASE62[Math.floor(Math.random() * BASE62.length)];
  return key;
}

function weapiEncrypt(payload, secretKey) {
  const secret = secretKey || randomSecretKey();
  const text = JSON.stringify(payload);
  const step1 = aes128CbcBase64(text, PRESET_KEY);
  const params = aes128CbcBase64(step1, UTF8_ENC.encode(secret));
  const encSecKey = rsaEncryptHex(secret);
  return { params, encSecKey };
}

// ---------- Pure-JS QR Code (Versions 1..10, ECC Level M) + PNG Encoder ----------

const QR_SPECS = [
  null,
  [1, 26, 10, 1, 16, 0, 0, []],
  [2, 44, 16, 1, 28, 0, 0, [6, 18]],
  [3, 70, 26, 1, 44, 0, 0, [6, 22]],
  [4, 100, 18, 2, 32, 0, 0, [6, 26]],
  [5, 134, 24, 2, 43, 0, 0, [6, 30]],
  [6, 172, 16, 4, 27, 0, 0, [6, 34]],
  [7, 196, 18, 4, 31, 0, 0, [6, 22, 38]],
  [8, 242, 22, 2, 38, 2, 39, [6, 24, 42]],
  [9, 292, 22, 3, 36, 2, 37, [6, 26, 46]],
  [10, 346, 26, 4, 43, 1, 44, [6, 28, 50]],
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGenerator(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data, ecLen) {
  const gen = rsGenerator(ecLen);
  const rem = new Uint8Array(ecLen);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    for (let j = 0; j < ecLen - 1; j++) rem[j] = rem[j + 1] ^ gfMul(gen[j + 1], factor);
    rem[ecLen - 1] = gfMul(gen[ecLen], factor);
  }
  return rem;
}

function qrSelectSpec(byteLen) {
  for (let ver = 1; ver <= 10; ver++) {
    const spec = QR_SPECS[ver];
    const dataCap = spec[3] * spec[4] + spec[5] * spec[6];
    const headerBits = 4 + (ver < 10 ? 8 : 16);
    if (headerBits + byteLen * 8 <= dataCap * 8) return spec;
  }
  throw new Error("二维码内容过长");
}

function qrBuildCodewords(bytes, spec) {
  const [ver, , ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data] = spec;
  const dataCap = g1Blocks * g1Data + g2Blocks * g2Data;
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, ver < 10 ? 8 : 16);
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
  const maxBits = dataCap * 8;
  const termLen = Math.min(4, maxBits - bits.length);
  for (let i = 0; i < termLen; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    data.push(b);
  }
  let padToggle = 0;
  while (data.length < dataCap) {
    data.push(padToggle++ % 2 === 0 ? 0xec : 0x11);
  }
  const blocks = [];
  const ecs = [];
  let offset = 0;
  for (let i = 0; i < g1Blocks; i++) {
    const blk = data.slice(offset, offset + g1Data);
    offset += g1Data;
    blocks.push(blk);
    ecs.push(rsEncode(blk, ecPerBlock));
  }
  for (let i = 0; i < g2Blocks; i++) {
    const blk = data.slice(offset, offset + g2Data);
    offset += g2Data;
    blocks.push(blk);
    ecs.push(rsEncode(blk, ecPerBlock));
  }
  const out = [];
  const maxDataLen = Math.max(g1Data, g2Data);
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of blocks) {
      if (i < blk.length) out.push(blk[i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const ec of ecs) out.push(ec[i]);
  }
  return out;
}

function qrFormatBits(mask) {
  const data = (0b00 << 3) | mask;
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function qrVersionBits(ver) {
  let rem = ver << 12;
  for (let i = 17; i >= 12; i--) {
    if ((rem >> i) & 1) rem ^= 0x1f25 << (i - 12);
  }
  return (ver << 12) | rem;
}

function qrMaskBit(mask, r, c) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function qrPenalty(grid, size) {
  let score = 0;
  for (let r = 0; r < size; r++) {
    let runColor = grid[r][0];
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (grid[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = grid[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }
  for (let c = 0; c < size; c++) {
    let runColor = grid[0][c];
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (grid[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = grid[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
    }
  }
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) if (grid[r][c]) dark++;
  }
  const pct = (dark * 100) / (size * size);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

function generateQrMatrix(text) {
  const bytes = UTF8_ENC.encode(text);
  const spec = qrSelectSpec(bytes.length);
  const ver = spec[0];
  const alignCenters = spec[7];
  const size = 17 + 4 * ver;
  const codewords = qrBuildCodewords(bytes, spec);

  const base = Array.from({ length: size }, () => new Uint8Array(size));
  const reserved = Array.from({ length: size }, () => new Uint8Array(size));
  const setFunc = (r, c, dark) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    base[r][c] = dark ? 1 : 0;
    reserved[r][c] = 1;
  };

  const drawFinder = (top, left) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(r, c, inOuter && (onBorder || inInner));
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  for (const r of alignCenters) {
    for (const c of alignCenters) {
      if ((r < 9 && c < 9) || (r < 9 && c > size - 10) || (r > size - 10 && c < 9)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          setFunc(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }
    }
  }

  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  setFunc(4 * ver + 9, 8, true);

  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      reserved[8][i] = 1;
      reserved[i][8] = 1;
    }
  }
  for (let i = size - 8; i < size; i++) reserved[8][i] = 1;
  for (let i = size - 7; i < size; i++) reserved[i][8] = 1;

  if (ver >= 7) {
    const vbits = qrVersionBits(ver);
    for (let i = 0; i < 18; i++) {
      const bit = (vbits >> i) & 1;
      const a = Math.floor(i / 3);
      const b = i % 3;
      setFunc(a, size - 11 + b, bit === 1);
      setFunc(size - 11 + b, a, bit === 1);
    }
  }

  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let upward = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col = 5;
    for (let step = 0; step < size; step++) {
      const row = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (reserved[row][c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        base[row][c] = bit;
      }
    }
    upward = !upward;
  }

  const writeFormat = (grid, mask) => {
    const fbits = qrFormatBits(mask);
    const bit = (k) => (fbits >> k) & 1;
    const tlCols = [0, 1, 2, 3, 4, 5, 7, 8];
    for (let i = 0; i < 8; i++) grid[8][tlCols[i]] = bit(14 - i);
    const tlRows = [7, 5, 4, 3, 2, 1, 0];
    for (let i = 0; i < 7; i++) grid[tlRows[i]][8] = bit(6 - i);
    for (let i = 0; i < 7; i++) grid[size - 1 - i][8] = bit(14 - i);
    for (let i = 0; i < 8; i++) grid[8][size - 8 + i] = bit(7 - i);
  };

  let bestGrid = null;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const grid = base.map((row) => new Uint8Array(row));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!reserved[r][c] && qrMaskBit(mask, r, c)) grid[r][c] ^= 1;
      }
    }
    writeFormat(grid, mask);
    const score = qrPenalty(grid, size);
    if (score < bestScore) {
      bestScore = score;
      bestGrid = grid;
    }
  }
  return bestGrid;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function adler32(bytes) {
  let s1 = 1;
  let s2 = 0;
  for (let i = 0; i < bytes.length; i++) {
    s1 = (s1 + bytes[i]) % 65521;
    s2 = (s2 + s1) % 65521;
  }
  return ((s2 << 16) | s1) >>> 0;
}

function pngChunk(type, data) {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)), false);
  return out;
}

function zlibStore(raw) {
  const blocks = [];
  const maxBlock = 65535;
  for (let offset = 0; offset < raw.length; offset += maxBlock) {
    const len = Math.min(maxBlock, raw.length - offset);
    const isFinal = offset + len >= raw.length ? 1 : 0;
    const hdr = new Uint8Array(5);
    hdr[0] = isFinal;
    hdr[1] = len & 0xff;
    hdr[2] = (len >> 8) & 0xff;
    const nlen = len ^ 0xffff;
    hdr[3] = nlen & 0xff;
    hdr[4] = (nlen >> 8) & 0xff;
    blocks.push(hdr, raw.subarray(offset, offset + len));
  }
  const totalLen = 2 + blocks.reduce((acc, b) => acc + b.length, 0) + 4;
  const out = new Uint8Array(totalLen);
  out[0] = 0x78;
  out[1] = 0x01;
  let pos = 2;
  for (const b of blocks) {
    out.set(b, pos);
    pos += b.length;
  }
  new DataView(out.buffer).setUint32(pos, adler32(raw), false);
  return out;
}

function encodeQrPngDataUrl(text, scale = 6, margin = 4) {
  const grid = generateQrMatrix(text);
  const modules = grid.length;
  const totalModules = modules + margin * 2;
  const imgSize = totalModules * scale;
  const rowBytes = Math.ceil(imgSize / 8);
  const raw = new Uint8Array(imgSize * (1 + rowBytes));
  for (let y = 0; y < imgSize; y++) {
    const rowStart = y * (1 + rowBytes);
    raw[rowStart] = 0;
    const mr = Math.floor(y / scale) - margin;
    for (let x = 0; x < imgSize; x++) {
      const mc = Math.floor(x / scale) - margin;
      const dark = mr >= 0 && mr < modules && mc >= 0 && mc < modules && grid[mr][mc] === 1;
      if (!dark) {
        raw[rowStart + 1 + (x >> 3)] |= 1 << (7 - (x & 7));
      }
    }
  }
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, imgSize, false);
  ihdrView.setUint32(4, imgSize, false);
  ihdr[8] = 1;
  ihdr[9] = 0;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const chunks = [
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", zlibStore(raw)),
    pngChunk("IEND", new Uint8Array(0)),
  ];
  const png = new Uint8Array(chunks.reduce((acc, c) => acc + c.length, 0));
  let pos = 0;
  for (const c of chunks) {
    png.set(c, pos);
    pos += c.length;
  }
  return "data:image/png;base64," + bytesToBase64(png);
}

// ---------- Cookie & Config ----------

function list(value) {
  return Array.isArray(value) ? value : [];
}

function clip(value, max) {
  return String(value == null ? "" : value).trim().slice(0, max);
}

function httpsUrl(url) {
  const s = String(url || "").trim();
  if (!s) return "";
  return s.startsWith("http://") ? "https://" + s.slice(7) : s;
}

function coverUrl(url, size = 500) {
  const s = httpsUrl(url);
  if (!s) return "";
  return s.includes("?") ? s : s + "?param=" + size + "y" + size;
}

function parseCookieInput(raw) {
  const text = String(raw || "").trim();
  if (!text) return { musicU: "", csrf: "", nmtid: "" };
  const map = {};
  if (!text.includes("=") && !text.includes(";")) {
    return { musicU: text, csrf: "", nmtid: "" };
  }
  for (const part of text.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k && v) map[k] = v;
  }
  return {
    musicU: map.MUSIC_U || "",
    csrf: map.__csrf || "",
    nmtid: map.NMTID || "",
  };
}

function extractSetCookies(headers, fallbackCookieStr) {
  const pairs = [];
  const rawList = headers && headers["set-cookie"];
  if (Array.isArray(rawList)) {
    for (const line of rawList) {
      const first = String(line || "").split(";")[0].trim();
      if (first) pairs.push(first);
    }
  } else if (typeof rawList === "string" && rawList) {
    pairs.push(rawList.split(";")[0].trim());
  }
  if (typeof fallbackCookieStr === "string" && fallbackCookieStr) {
    pairs.push(fallbackCookieStr);
  }
  return parseCookieInput(pairs.join("; "));
}

function formatCookieForSettings() {
  const parts = [];
  if (config.musicU) parts.push("MUSIC_U=" + config.musicU);
  if (config.csrf) parts.push("__csrf=" + config.csrf);
  return parts.join("; ");
}

function buildCookieHeader() {
  const parts = ["os=pc", "appver=2.9.7", "__remember_me=true"];
  if (config.nmtid) parts.push("NMTID=" + config.nmtid);
  if (config.musicU) parts.push("MUSIC_U=" + config.musicU);
  if (config.csrf) parts.push("__csrf=" + config.csrf);
  return parts.join("; ");
}

function isLoggedIn() {
  return Boolean(config.musicU);
}

function applyConfig(saved) {
  const src = saved && typeof saved === "object" ? saved : {};
  const validQuality = QUALITIES.some((q) => q.id === src.quality) ? src.quality : "exhigh";
  config = {
    musicU: typeof src.musicU === "string" ? src.musicU.trim() : "",
    csrf: typeof src.csrf === "string" ? src.csrf.trim() : "",
    nmtid: typeof src.nmtid === "string" ? src.nmtid.trim() : "",
    quality: validQuality,
    userId: typeof src.userId === "number" && Number.isFinite(src.userId) ? src.userId : 0,
    nickname: typeof src.nickname === "string" ? src.nickname.trim() : "",
  };
}

async function saveConfig() {
  await harbor.call("storageSet", { value: config });
}


const QR_API_ORIGIN = "https://interface.music.163.com/api";
const QR_UA = UA + " NeteaseMusicDesktop/3.0.18";

/** Desktop QR login (type 3). Plain form body, not weapi. Returns any business code. */
async function qrApiCall(path, params) {
  let res;
  try {
    res = await harbor.call("httpPost", {
      url: QR_API_ORIGIN + path,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Referer: "https://music.163.com/",
        "User-Agent": QR_UA,
        Cookie: buildCookieHeader(),
      },
      body: new URLSearchParams(params).toString(),
      includeHeaders: true,
      timeoutMs: 15000,
    });
  } catch (error) {
    if (error && error.message === "响应过大") throw error;
    throw new Error("连接网易云音乐失败，请检查网络");
  }
  const setParsed = extractSetCookies(res.headers);
  if (setParsed.nmtid && !config.nmtid) {
    config.nmtid = setParsed.nmtid;
  }
  let parsed;
  try {
    parsed = JSON.parse(res.body);
  } catch {
    throw new Error("网易云返回了无法解析的数据（" + res.status + "）");
  }
  return { data: parsed || {}, headers: res.headers || {}, status: res.status };
}

function qrFailureText(code, msg, fallback) {
  const reason = clip(msg || "", 80) || fallback;
  return "网易云扫码登录失败（" + code + "）：" + reason;
}

function isQrRiskCode(code) {
  return code === -462 || code === -460 || code === 8810 || code === 8821;
}

// ---------- Network (weapi) ----------

async function weapiCall(path, data = {}, options = {}) {
  const csrf = config.csrf || "";
  const url = WEAPI_ORIGIN + path + (csrf ? "?csrf_token=" + encodeURIComponent(csrf) : "");
  const encrypted = weapiEncrypt({ ...data, csrf_token: csrf });
  const body = new URLSearchParams(encrypted).toString();
  let res;
  try {
    res = await harbor.call("httpPost", {
      url,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Referer: "https://music.163.com/",
        "User-Agent": UA,
        Cookie: buildCookieHeader(),
      },
      body,
      includeHeaders: true,
      timeoutMs: options.timeoutMs || 15000,
    });
  } catch (error) {
    if (error && error.message === "响应过大") throw error;
    throw new Error("连接网易云音乐失败，请检查网络");
  }
  const setParsed = extractSetCookies(res.headers);
  if (setParsed.nmtid && !config.nmtid) {
    config.nmtid = setParsed.nmtid;
  }
  let parsed;
  try {
    parsed = JSON.parse(res.body);
  } catch {
    throw new Error("网易云返回了无法解析的数据（" + res.status + "）");
  }
  if (!options.allowAnyCode && parsed && parsed.code !== 200) {
    if (parsed.code === 301) throw new Error("请先登录网易云音乐账号");
    if (parsed.code === -460) throw new Error("网易云触发了风控限制，请登录后重试");
    throw new Error(parsed.message || parsed.msg || "网易云接口返回错误（" + parsed.code + "）");
  }
  return { data: parsed, headers: res.headers || {}, status: res.status };
}

async function verifyAccount() {
  if (!isLoggedIn()) {
    config.userId = 0;
    config.nickname = "";
    return { ok: false, message: "未登录" };
  }
  const { data } = await weapiCall("/w/nuser/account/get", {}, { allowAnyCode: true });
  const profile = data && data.profile;
  const account = data && data.account;
  if (profile && profile.userId) {
    config.userId = Number(profile.userId) || 0;
    config.nickname = clip(profile.nickname || "网易云用户", 40);
    await saveConfig();
    return { ok: true, userId: config.userId, nickname: config.nickname };
  }
  if (account && account.id && !account.anonimousUser) {
    config.userId = Number(account.id) || 0;
    config.nickname = clip(account.userName || "网易云用户", 40);
    await saveConfig();
    return { ok: true, userId: config.userId, nickname: config.nickname };
  }
  config.userId = 0;
  config.nickname = "";
  return { ok: false, message: "Cookie 无效或已过期，请重新填写或扫码登录" };
}

// ---------- Data Mappers ----------

function prefixed(prefix, id) {
  return id != null && String(id) !== "" ? prefix + "-" + id : "";
}

function numericId(id) {
  const text = String(id || "");
  const raw = text.slice(3);
  return text.startsWith("tr-") ? raw.replace(/\.\d+$/, "") : raw;
}

function joinArtists(arr) {
  return list(arr)
    .map((a) => a && a.name)
    .filter(Boolean)
    .join(" / ");
}

function durationSec(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  const sec = Math.round(n / 1000);
  return sec > 0 && sec <= 86400 ? sec : undefined;
}

function yearFromMs(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  const y = new Date(n).getUTCFullYear();
  return y >= 1888 && y <= 2100 ? y : undefined;
}

function songFields(song, fallbackAlbum) {
  const artists = song.ar || song.artists || [];
  const album = song.al || song.album || fallbackAlbum || {};
  const firstArtist = artists[0] || {};
  return {
    artist: clip(joinArtists(artists), 120),
    artistId: prefixed("ar", firstArtist.id),
    album: clip(album.name || "", 120),
    albumId: prefixed("al", album.id),
    duration: durationSec(song.dt || song.duration),
    poster: coverUrl(album.picUrl || song.picUrl || ""),
  };
}

function songCard(song) {
  const fields = songFields(song);
  return {
    id: prefixed("tr", song.id),
    title: clip(song.name || "未命名歌曲", 120),
    kind: "track",
    subtitle: fields.artist,
    ...fields,
    open: "plugin",
  };
}

function trackEntry(song, id, index, fallbackAlbum) {
  const fields = songFields(song, fallbackAlbum);
  const disc = Number(song.cd);
  return {
    id,
    title: clip(song.name || "未命名歌曲", 120),
    artist: fields.artist,
    artistId: fields.artistId,
    album: fields.album,
    albumId: fields.albumId,
    poster: fields.poster,
    index: index >= 1 && index <= 9999 ? index : undefined,
    disc: Number.isInteger(disc) && disc >= 1 && disc <= 99 ? disc : undefined,
    duration: fields.duration,
  };
}

function playlistCard(pl) {
  const creator = pl.creator && pl.creator.nickname ? pl.creator.nickname : "";
  const count = Number(pl.trackCount || 0);
  const subtitle = creator || (count > 0 ? count + " 首" : "");
  return {
    id: prefixed("pl", pl.id),
    title: clip(pl.name || "未命名歌单", 120),
    kind: "playlist",
    subtitle: clip(subtitle, 80),
    poster: coverUrl(pl.coverImgUrl || pl.picUrl || ""),
    open: "plugin",
  };
}

function albumCard(al) {
  const artistName = (al.artist && al.artist.name) || joinArtists(al.artists) || "";
  return {
    id: prefixed("al", al.id),
    title: clip(al.name || "未命名专辑", 120),
    kind: "album",
    subtitle: clip(artistName, 80),
    year: yearFromMs(al.publishTime),
    poster: coverUrl(al.picUrl || al.blurPicUrl || ""),
    open: "plugin",
  };
}

function artistCard(ar) {
  const count = Number(ar.albumSize || 0);
  return {
    id: prefixed("ar", ar.id),
    title: clip(ar.name || "未知歌手", 120),
    kind: "artist",
    subtitle: count > 0 ? count + " 张专辑" : "",
    poster: coverUrl(ar.picUrl || ar.img1v1Url || ""),
    open: "plugin",
  };
}

function uniqueTrackList(songs, fallbackAlbum) {
  const seen = new Map();
  const out = [];
  for (let i = 0; i < Math.min(songs.length, MAX_TRACKS); i++) {
    const song = songs[i];
    if (!song || song.id == null) continue;
    const base = prefixed("tr", song.id);
    const n = (seen.get(base) || 0) + 1;
    seen.set(base, n);
    out.push(trackEntry(song, n === 1 ? base : base + "." + n, i + 1, fallbackAlbum));
  }
  return out;
}

// ---------- QR Login Flow ----------

function stopQrPoll() {
  if (qrState.timer != null) {
    clearTimeout(qrState.timer);
    qrState.timer = null;
  }
  qrState.active = false;
  qrState.token++;
}

function qrCardItem() {
  return {
    id: "qr-login",
    kind: "album",
    title: "打开网易云音乐 App 扫码登录",
    subtitle: qrState.statusText || "等待扫码",
    poster: qrState.poster,
    badge: qrState.badge || "扫码登录",
    open: "plugin",
  };
}

function publishQrView() {
  state = {
    ...state,
    items: qrState.poster ? [qrCardItem()] : [],
    total: qrState.poster ? 1 : 0,
    hasMore: false,
    status: "ready",
    error: "",
  };
  publish();
}

async function startQrLogin(targetFilterAfterLogin) {
  stopQrPoll();
  const myToken = ++qrState.token;
  qrState.active = true;
  qrState.startedAt = Date.now();
  qrState.badge = "扫码登录";
  qrState.statusText = "正在生成二维码…";

  const created = await qrApiCall("/login/qrcode/unikey", { type: "3" });
  if (myToken !== qrState.token) return;
  const data = created.data;
  if (!data || data.code !== 200 || !data.unikey) {
    const code = data && data.code != null ? data.code : created.status;
    const msg = (data && (data.message || data.msg)) || "";
    throw new Error(
      qrFailureText(
        code,
        msg ? msg + "。请更换网络，或改用插件设置粘贴网页版 MUSIC_U Cookie 登录" : "",
        "请更换网络，或改用插件设置粘贴网页版 MUSIC_U Cookie 登录",
      ),
    );
  }
  const unikey = data.unikey;

  const qrUrl = "https://music.163.com/login?codekey=" + unikey;
  qrState.unikey = unikey;
  qrState.poster = encodeQrPngDataUrl(qrUrl, 6, 5);
  qrState.statusText = "等待扫码（打开网易云音乐 App 扫一扫）";
  qrState.badge = "扫码登录";
  publishQrView();

  const poll = async () => {
    if (!qrState.active || myToken !== qrState.token) return;
    if (Date.now() - qrState.startedAt >= QR_MAX_MS) {
      stopQrPoll();
      qrState.statusText = "二维码已超时，请重新点击「扫码登录」刷新";
      qrState.badge = "已过期";
      publishQrView();
      return;
    }
    try {
      const res = await qrApiCall("/login/qrcode/client/login", { key: unikey, type: "3" });
      if (!qrState.active || myToken !== qrState.token) return;
      const code = res.data && res.data.code;
      if (code === 800) {
        stopQrPoll();
        qrState.statusText = "二维码已过期，请重新点击「扫码登录」刷新";
        qrState.badge = "已过期";
        publishQrView();
        return;
      }
      if (code === 802) {
        const who = res.data && res.data.nickname ? "（" + res.data.nickname + "）" : "";
        qrState.statusText = "已扫码" + who + "，请在手机上确认登录";
        qrState.badge = "待确认";
        publishQrView();
      } else if (code === 803) {
        stopQrPoll();
        const extracted = extractSetCookies(res.headers, res.data && res.data.cookie);
        if (!extracted.musicU) {
          qrState.statusText = "登录成功但未拿到凭据，请改用设置里粘贴 Cookie";
          qrState.badge = "异常";
          publishQrView();
          return;
        }
        config.musicU = extracted.musicU;
        if (extracted.csrf) config.csrf = extracted.csrf;
        if (extracted.nmtid) config.nmtid = extracted.nmtid;
        await saveConfig();
        const check = await verifyAccount().catch(() => ({ ok: false, nickname: "" }));
        const name = check.ok ? check.nickname : "网易云用户";
        publishSettings("已登录：" + name);
        harbor.call("notify", { message: "网易云登录成功：" + name, level: "success" }).catch(() => {});
        const nextFilter =
          targetFilterAfterLogin && targetFilterAfterLogin !== "mine-qr"
            ? targetFilterAfterLogin
            : "mine-recommend";
        await load({ groupId: "mine", filterId: nextFilter, query: "", page: 1 }, false);
        return;
      } else if (code !== 801) {
        stopQrPoll();
        const msg = (res.data && (res.data.message || res.data.msg)) || "";
        const shown = code == null ? "未知" : code;
        if (isQrRiskCode(code)) {
          qrState.statusText =
            "网易云触发风控（" + shown + "）：" +
            (clip(msg, 60) ? clip(msg, 60) + "。请更换网络或改用设置里粘贴 Cookie 登录" : "请更换网络或改用设置里粘贴 Cookie 登录");
          qrState.badge = "需验证";
        } else {
          qrState.statusText =
            "扫码登录失败（" + shown + "）：" + (clip(msg, 80) || "请重新点击「扫码登录」，或改用设置里粘贴 Cookie 登录");
          qrState.badge = "失败";
        }
        publishQrView();
        harbor.call("notify", { message: clip(qrState.statusText, 80), level: "error" }).catch(() => {});
        return;
      }
    } catch {
      // Keep polling on transient network errors until timeout or switch.
    }
    if (qrState.active && myToken === qrState.token) {
      qrState.timer = setTimeout(poll, QR_POLL_MS);
    }
  };

  qrState.timer = setTimeout(poll, QR_POLL_MS);
}

// ---------- Page & Library ----------

function publish() {
  harbor.setLibrary({
    groups: GROUPS,
    activeGroupId: state.groupId,
    activeFilterId: state.filterId,
    items: state.items,
    status: state.status,
    error: state.error,
    searchable: true,
    query: state.query,
    views: ["poster", "list"],
    page: state.page,
    pageSize: PAGE_SIZE,
    total: state.total,
    hasMore: state.hasMore,
  });
}

function publishSettings(notice) {
  const statusLine = isLoggedIn()
    ? "当前账号：" + (config.nickname || "已登录") + (config.userId ? "（UID " + config.userId + "）" : "")
    : "当前未登录，可在此粘贴 Cookie 或在「我的 → 扫码登录」中扫码";
  harbor.setSettings({
    description:
      "直连网易云音乐官方接口。支持在下方填写 MUSIC_U Cookie，或直接在插件页「我的 → 扫码登录」扫码。" +
      statusLine,
    notice: clip(notice || "", 200),
    fields: [
      {
        id: "cookie",
        type: "textarea",
        label: "Cookie",
        placeholder: "粘贴 MUSIC_U=... 或完整 Cookie，留空保存可退出登录",
        description: "支持直接粘贴 MUSIC_U 的值，或从浏览器复制的整段 Cookie（自动提取 MUSIC_U 与 __csrf）",
        value: formatCookieForSettings(),
      },
      {
        id: "quality",
        type: "select",
        label: "默认音质",
        description: "高音质与无损需要对应的网易云会员权限",
        value: config.quality,
        options: QUALITIES,
      },
    ],
  });
}

async function fetchSearchPage(groupId, query, page) {
  const offset = (page - 1) * PAGE_SIZE;
  const typeMap = { album: 10, artist: 100, playlist: 1000, mine: 1 };
  const type = typeMap[groupId] || 1;
  const { data } = await weapiCall("/cloudsearch/pc", {
    s: query,
    type,
    limit: PAGE_SIZE,
    offset,
    total: true,
  });
  const result = (data && data.result) || {};
  if (type === 10) {
    const items = list(result.albums).map(albumCard);
    const total = Number(result.albumCount || 0);
    return { items, total, hasMore: offset + items.length < total };
  }
  if (type === 100) {
    const items = list(result.artists).map(artistCard);
    const total = Number(result.artistCount || 0);
    return { items, total, hasMore: offset + items.length < total };
  }
  if (type === 1000) {
    const items = list(result.playlists).map(playlistCard);
    const total = Number(result.playlistCount || 0);
    return { items, total, hasMore: offset + items.length < total };
  }
  const items = list(result.songs).map(songCard);
  const total = Number(result.songCount || 0);
  return { items, total, hasMore: offset + items.length < total };
}

async function ensureUserId() {
  if (config.userId) return config.userId;
  const res = await verifyAccount();
  if (!res.ok || !config.userId) throw new Error("请先登录网易云音乐账号");
  return config.userId;
}

async function fetchFilterPage(filterId, page) {
  const offset = (page - 1) * PAGE_SIZE;
  switch (filterId) {
    case "mine-recommend": {
      const { data } = await weapiCall("/v3/discovery/recommend/songs", {});
      const songs = list((data && data.data && data.data.dailySongs) || (data && data.recommend));
      const items = songs.map(songCard);
      return { items, total: items.length, hasMore: false };
    }
    case "mine-playlist": {
      const uid = await ensureUserId();
      const { data } = await weapiCall("/user/playlist", {
        uid,
        limit: PAGE_SIZE,
        offset,
        includeVideo: false,
      });
      const items = list(data && data.playlist).map(playlistCard);
      return { items, total: 0, hasMore: Boolean(data && data.more) };
    }
    case "mine-album": {
      const { data } = await weapiCall("/album/sublist", {
        limit: PAGE_SIZE,
        offset,
        total: true,
      });
      const items = list(data && data.data).map(albumCard);
      const total = Number((data && data.count) || 0);
      return { items, total, hasMore: Boolean(data && data.hasMore) };
    }
    case "mine-artist": {
      const { data } = await weapiCall("/artist/sublist", {
        limit: PAGE_SIZE,
        offset,
        total: true,
      });
      const items = list(data && data.data).map(artistCard);
      const total = Number((data && data.count) || 0);
      return { items, total, hasMore: Boolean(data && data.hasMore) };
    }
    case "playlist-recommend": {
      const { data } = await weapiCall("/personalized/playlist", {
        limit: PAGE_SIZE,
        total: true,
        n: 1000,
      });
      const items = list(data && data.result).map(playlistCard);
      return { items, total: items.length, hasMore: false };
    }
    case "playlist-hot": {
      const { data } = await weapiCall("/playlist/list", {
        cat: "全部",
        order: "hot",
        limit: PAGE_SIZE,
        offset,
        total: true,
      });
      const items = list(data && data.playlists).map(playlistCard);
      const total = Number((data && data.total) || 0);
      return { items, total, hasMore: Boolean(data && data.more) };
    }
    case "playlist-hq": {
      if (page === 1) hqLastTime = 0;
      const { data } = await weapiCall("/playlist/highquality/list", {
        cat: "全部",
        limit: PAGE_SIZE,
        lasttime: hqLastTime,
        total: true,
      });
      const raw = list(data && data.playlists);
      if (raw.length) hqLastTime = Number(raw[raw.length - 1].updateTime || 0);
      const items = raw.map(playlistCard);
      const total = Number((data && data.total) || 0);
      return { items, total, hasMore: Boolean(data && data.more) && items.length > 0 };
    }
    case "album-new": {
      const { data } = await weapiCall("/album/new", {
        area: "ALL",
        limit: PAGE_SIZE,
        offset,
        total: true,
      });
      const items = list(data && data.albums).map(albumCard);
      const total = Number((data && data.total) || 0);
      return { items, total, hasMore: offset + items.length < total };
    }
    case "artist-top": {
      const { data } = await weapiCall("/artist/top", {
        limit: PAGE_SIZE,
        offset,
        total: true,
      });
      const items = list(data && data.artists).map(artistCard);
      return { items, total: 0, hasMore: Boolean(data && data.more) };
    }
    default:
      return { items: [], total: 0, hasMore: false };
  }
}

async function load(next, append) {
  const seq = ++requestSeq;
  stopQrPoll();
  state = {
    ...state,
    ...next,
    items: append ? state.items : [],
    status: "loading",
    error: "",
  };
  publish();

  const needsLogin =
    !state.query &&
    (state.filterId === "mine-recommend" ||
      state.filterId === "mine-playlist" ||
      state.filterId === "mine-album" ||
      state.filterId === "mine-artist");

  if (!state.query && (state.filterId === "mine-qr" || (needsLogin && !isLoggedIn()))) {
    try {
      await startQrLogin(state.filterId);
    } catch (error) {
      if (seq !== requestSeq) return;
      state = {
        ...state,
        status: "error",
        error: (error && error.message) || "生成登录二维码失败",
      };
      publish();
    }
    return;
  }

  try {
    const pageData = state.query
      ? await fetchSearchPage(state.groupId, state.query, state.page)
      : await fetchFilterPage(state.filterId, state.page);
    if (seq !== requestSeq) return;
    state = {
      ...state,
      items: append ? state.items.concat(pageData.items) : pageData.items,
      total: pageData.total,
      hasMore: pageData.hasMore,
      status: "ready",
      error: "",
    };
    publish();
  } catch (error) {
    if (seq !== requestSeq) return;
    state = {
      ...state,
      status: "error",
      error: (error && error.message) || "加载失败",
    };
    publish();
  }
}

function reload() {
  return load({ page: 1 }, false);
}

// ---------- Details ----------

async function playlistDetail(id) {
  const { data } = await weapiCall("/v6/playlist/detail", { id: Number(id) || id, n: 1000, s: 8 });
  const pl = data && data.playlist;
  if (!pl) throw new Error("没有找到这个歌单");
  const byId = new Map();
  for (const s of list(pl.tracks)) {
    if (s && s.id != null) byId.set(String(s.id), s);
  }
  const allIds = list(pl.trackIds)
    .map((t) => (t && t.id != null ? String(t.id) : ""))
    .filter(Boolean)
    .slice(0, MAX_TRACKS);
  const missing = allIds.filter((tid) => !byId.has(tid));
  for (let i = 0; i < missing.length; i += 400) {
    const batch = missing.slice(i, i + 400);
    try {
      const res = await weapiCall("/v3/song/detail", {
        c: JSON.stringify(batch.map((tid) => ({ id: Number(tid) || tid }))),
      });
      for (const s of list(res.data && res.data.songs)) {
        if (s && s.id != null) byId.set(String(s.id), s);
      }
    } catch {
      // Partial batch failure should not drop already-loaded tracks.
    }
  }
  const ordered = allIds.length
    ? allIds.map((tid) => byId.get(tid)).filter(Boolean)
    : list(pl.tracks);
  return {
    type: "playlist",
    title: clip(pl.name || "未命名歌单", 120),
    artist: clip((pl.creator && pl.creator.nickname) || "", 120),
    overview: clip(pl.description || "", 2000),
    poster: coverUrl(pl.coverImgUrl || ""),
    tracks: uniqueTrackList(ordered),
  };
}

async function albumDetail(id) {
  const { data } = await weapiCall("/v1/album/" + encodeURIComponent(id), {});
  const al = data && data.album;
  if (!al) throw new Error("没有找到这张专辑");
  const firstArtist = (al.artist && al.artist.id ? al.artist : list(al.artists)[0]) || {};
  return {
    type: "album",
    title: clip(al.name || "未命名专辑", 120),
    artist: clip(al.artist ? al.artist.name : joinArtists(al.artists), 120),
    artistId: prefixed("ar", firstArtist.id),
    year: yearFromMs(al.publishTime),
    overview: clip(al.description || "", 2000),
    poster: coverUrl(al.picUrl || ""),
    tracks: uniqueTrackList(list(data.songs), al),
  };
}

async function artistDetail(id) {
  const [infoRes, albumsRes] = await Promise.all([
    weapiCall("/v1/artist/" + encodeURIComponent(id), {}),
    weapiCall("/artist/albums/" + encodeURIComponent(id), {
      limit: 100,
      offset: 0,
      total: true,
    }).catch(() => null),
  ]);
  const ar = infoRes.data && infoRes.data.artist;
  if (!ar) throw new Error("没有找到这位歌手");
  const hotSongs = list(infoRes.data && infoRes.data.hotSongs);
  let albums = list(albumsRes && albumsRes.data && albumsRes.data.hotAlbums)
    .slice(0, 500)
    .map(albumCard);
  if (!albums.length && hotSongs.length) {
    const seenAl = new Set();
    const fallback = [];
    for (const s of hotSongs) {
      const al = s && (s.al || s.album);
      if (!al || al.id == null || seenAl.has(al.id)) continue;
      seenAl.add(al.id);
      fallback.push(albumCard({ ...al, artist: { name: ar.name } }));
    }
    albums = fallback;
  }
  return {
    type: "artist",
    title: clip(ar.name || "未知歌手", 120),
    overview: clip(ar.briefDesc || "", 2000),
    poster: coverUrl(ar.picUrl || ar.img1v1Url || ""),
    albums,
    tracks: uniqueTrackList(hotSongs),
  };
}

// ---------- Lyrics ----------

function parseTimestampToSec(minStr, secStr, fracStr) {
  const m = Number(minStr);
  const s = Number(secStr);
  const f = fracStr ? Number(fracStr) / Math.pow(10, fracStr.length) : 0;
  if (!Number.isFinite(m) || !Number.isFinite(s) || !Number.isFinite(f)) return null;
  const sec = m * 60 + s + f;
  return sec >= 0 && sec <= 86400 ? Math.round(sec * 1000) / 1000 : null;
}

function parseLrc(raw) {
  const text = String(raw || "");
  if (!text.trim()) return [];
  const rows = [];
  const tagRe = /\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("{")) continue;
    const times = [];
    let match;
    tagRe.lastIndex = 0;
    while ((match = tagRe.exec(line)) !== null) {
      const sec = parseTimestampToSec(match[1], match[2], match[3]);
      if (sec != null) times.push(sec);
    }
    const content = clip(line.replace(tagRe, ""), 200);
    if (!content) continue;
    if (times.length) {
      for (const start of times) rows.push({ text: content, start });
    } else {
      rows.push({ text: content });
    }
  }
  return rows;
}

function parseYrc(raw) {
  const text = String(raw || "");
  if (!text.trim()) return [];
  const rows = [];
  const lineRe = /^\[(\d+),(\d+)\](.*)$/;
  const wordRe = /\((\d+),(\d+),\d+\)([^(]*)/g;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("{")) continue;
    const m = lineRe.exec(line);
    if (!m) continue;
    const lineStart = Number(m[1]) / 1000;
    if (!Number.isFinite(lineStart) || lineStart < 0 || lineStart > 86400) continue;
    const body = m[3];
    const words = [];
    let wMatch;
    wordRe.lastIndex = 0;
    let rawJoined = "";
    while ((wMatch = wordRe.exec(body)) !== null) {
      const wStart = Number(wMatch[1]) / 1000;
      const wText = wMatch[3];
      rawJoined += wText;
      if (!Number.isFinite(wStart) || wStart < 0 || wStart > 86400) continue;
      if (!wText.trim()) continue;
      words.push({ text: wText, start: Math.round(wStart * 1000) / 1000 });
    }
    const content = clip(rawJoined, 200);
    if (!content) continue;
    const item = { text: content, start: Math.round(lineStart * 1000) / 1000 };
    if (words.length) {
      const sorted = words
        .map((w, idx) => ({ ...w, idx }))
        .sort((a, b) => a.start - b.start || a.idx - b.idx);
      const rejoined = sorted.map((w) => w.text).join("");
      if (rejoined === content) {
        item.words = sorted.map((w) => ({ text: w.text, start: w.start }));
      }
    }
    rows.push(item);
  }
  return rows;
}

function attachTranslations(lines, transLines, toleranceSec) {
  const timedTrans = transLines.filter((t) => typeof t.start === "number");
  if (!timedTrans.length) return lines;
  return lines.map((line) => {
    if (typeof line.start !== "number") return line;
    let best = null;
    let bestDiff = toleranceSec;
    for (const t of timedTrans) {
      const diff = Math.abs(t.start - line.start);
      if (diff <= bestDiff) {
        bestDiff = diff;
        best = t;
      }
    }
    if (best && best.text) return { ...line, translation: best.text };
    return line;
  });
}

function normalizeLyricLines(rows) {
  const cleaned = [];
  for (const row of rows) {
    const text = clip(row.text, 200);
    if (!text) continue;
    const item = { text };
    if (
      typeof row.start === "number" &&
      Number.isFinite(row.start) &&
      row.start >= 0 &&
      row.start <= 86400
    ) {
      item.start = row.start;
    }
    const trans = clip(row.translation || "", 200);
    if (trans) item.translation = trans;
    if (item.start != null && Array.isArray(row.words) && row.words.length) {
      const validWords = row.words.every(
        (w) =>
          w &&
          typeof w.text === "string" &&
          w.text.trim() &&
          typeof w.start === "number" &&
          Number.isFinite(w.start) &&
          w.start >= 0 &&
          w.start <= 86400,
      );
      if (validWords) {
        const sorted = row.words
          .map((w, idx) => ({ text: w.text, start: w.start, idx }))
          .sort((a, b) => a.start - b.start || a.idx - b.idx);
        if (sorted.map((w) => w.text).join("") === text) {
          item.words = sorted.map((w) => ({ text: w.text, start: w.start }));
        }
      }
    }
    cleaned.push(item);
    if (cleaned.length >= LYRIC_LINES) break;
  }
  const allTimed = cleaned.length > 0 && cleaned.every((l) => typeof l.start === "number");
  if (!allTimed) {
    return cleaned.map((l) => {
      const out = { text: l.text };
      if (l.translation) out.translation = l.translation;
      return out;
    });
  }
  return cleaned
    .map((l, idx) => ({ l, idx }))
    .sort((a, b) => a.l.start - b.l.start || a.idx - b.idx)
    .map((x) => x.l);
}

function buildLyrics(data) {
  if (!data || typeof data !== "object") return { lines: [] };
  const yrcRaw = data.yrc && data.yrc.lyric;
  const ytlrcRaw = data.ytlrc && data.ytlrc.lyric;
  const lrcRaw = data.lrc && data.lrc.lyric;
  const tlyricRaw = data.tlyric && data.tlyric.lyric;

  const yrcLines = parseYrc(yrcRaw);
  if (yrcLines.length) {
    const trans = parseLrc(ytlrcRaw || tlyricRaw);
    return { lines: normalizeLyricLines(attachTranslations(yrcLines, trans, 0.15)) };
  }
  const lrcLines = parseLrc(lrcRaw);
  if (lrcLines.length) {
    const trans = parseLrc(tlyricRaw);
    return { lines: normalizeLyricLines(attachTranslations(lrcLines, trans, 0.05)) };
  }
  return { lines: [] };
}

// ---------- Harbor Handlers & Events ----------

harbor.handle("getDetail", async ({ id }) => {
  const text = String(id || "");
  if (text === "qr-login") {
    return {
      type: "album",
      title: "网易云音乐扫码登录",
      overview: clip(
        "当前状态：" +
          (qrState.statusText || "等待扫码") +
          "。请打开手机上的网易云音乐 App，使用「扫一扫」扫描二维码并在手机端确认登录。建议留在列表页扫码以实时查看状态变化。也可以在插件设置中直接粘贴 Cookie 登录。",
        2000,
      ),
      poster: qrState.poster || "",
      tracks: [],
    };
  }
  if (text.startsWith("pl-")) return playlistDetail(numericId(text));
  if (text.startsWith("al-")) return albumDetail(numericId(text));
  if (text.startsWith("ar-")) return artistDetail(numericId(text));
  throw new Error("不支持查看此条目的详情");
});

harbor.handle("getPlayInfo", async ({ id }) => {
  const text = String(id || "");
  if (!text.startsWith("tr-")) throw new Error("没有可播放的音频地址");
  const songId = Number(numericId(text)) || numericId(text);
  const { data } = await weapiCall("/song/enhance/player/url/v1", {
    ids: JSON.stringify([songId]),
    level: config.quality || "exhigh",
    encodeType: "flac",
  });
  const entry = list(data && data.data)[0];
  if (!entry || !entry.url) {
    throw new Error("暂无播放地址，可能需要网易云 VIP、登录账号或暂无版权");
  }
  return {
    type: "audio",
    url: httpsUrl(entry.url),
  };
});

harbor.handle("getLyrics", async ({ id }) => {
  const text = String(id || "");
  if (!text.startsWith("tr-")) return { lines: [] };
  const songId = Number(numericId(text)) || numericId(text);
  try {
    const { data } = await weapiCall("/song/lyric/v1", {
      id: songId,
      cp: false,
      tv: -1,
      lv: -1,
      rv: -1,
      kv: -1,
      yv: -1,
      ytv: -1,
      yrv: -1,
    });
    return buildLyrics(data);
  } catch {
    return { lines: [] };
  }
});

harbor.handle("search", async ({ query }) => {
  const q = clip(query, 100);
  if (!q) return { items: [] };
  const req = (type, limit) =>
    weapiCall("/cloudsearch/pc", { s: q, type, limit, offset: 0, total: true })
      .then((r) => (r.data && r.data.result) || {})
      .catch(() => ({}));
  const [songsRes, albumsRes, artistsRes, playlistsRes] = await Promise.all([
    req(1, SEARCH_LIMIT),
    req(10, 8),
    req(100, 6),
    req(1000, 6),
  ]);
  const parts = [
    { places: 6, items: list(songsRes.songs).map(songCard) },
    { places: 4, items: list(albumsRes.albums).map(albumCard) },
    { places: 3, items: list(artistsRes.artists).map(artistCard) },
    { places: 3, items: list(playlistsRes.playlists).map(playlistCard) },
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
  const filterId = selected || payload.id || group.filters[0].id;
  const validFilter = group.filters.some((entry) => entry.id === filterId)
    ? filterId
    : group.filters[0].id;
  return load(
    {
      groupId: group.id,
      filterId: validFilter,
      query: clip(payload.query, 100),
      page: payload.page > 1 ? payload.page : 1,
    },
    payload.reason === "page" && state.status !== "error",
  );
});

harbor.on("settings", async (payload) => {
  const values = payload && payload.values;
  if (!values) return;
  const parsed = parseCookieInput(values.cookie);
  const quality = QUALITIES.some((q) => q.id === values.quality) ? values.quality : config.quality;
  config.musicU = parsed.musicU;
  config.csrf = parsed.csrf;
  if (parsed.nmtid) config.nmtid = parsed.nmtid;
  config.quality = quality;
  if (!isLoggedIn()) {
    config.userId = 0;
    config.nickname = "";
    await saveConfig();
    publishSettings("已退出登录");
    if (state.groupId === "mine") return reload();
    return;
  }
  await saveConfig();
  try {
    const check = await verifyAccount();
    if (check.ok) {
      publishSettings("已登录：" + check.nickname);
    } else {
      publishSettings(check.message);
    }
  } catch (error) {
    publishSettings((error && error.message) || "校验登录状态失败");
  }
  if (state.groupId === "mine") return reload();
});

harbor.register({
  sidebar: { label: "网易云音乐", icon: "music" },
  page: { title: "网易云音乐" },
  settings: { title: "网易云音乐" },
  search: { title: "网易云音乐" },
});

(async () => {
  applyConfig(await harbor.call("storageGet").catch(() => null));
  if (isLoggedIn()) {
    state.groupId = "mine";
    state.filterId = "mine-recommend";
  }
  publishSettings("");
  await reload();
})();
