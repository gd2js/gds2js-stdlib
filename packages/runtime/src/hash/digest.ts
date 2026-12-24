import { gdEncodeUtf8 } from "../host/memory-fs.ts";
import type { Host } from "../host/types.ts";

function gdRotl32(value: number, bits: number): number {
  return ((value << bits) | (value >>> (32 - bits))) | 0;
}

function gdRotr32(value: number, bits: number): number {
  return ((value >>> bits) | (value << (32 - bits))) | 0;
}

function gdHexLower(bytes: readonly number[]): string {
  const digits = "0123456789abcdef";
  let text = "";
  for (const byte of bytes) {
    text += (digits[(byte >> 4) & 0x0f] ?? "0") + (digits[byte & 0x0f] ?? "0");
  }
  return text;
}

function gdHashPadBigEndian(input: readonly number[]): number[] {
  const out: number[] = [];
  for (const byte of input) out.push(byte);
  out.push(0x80);
  while (out.length % 64 !== 56) out.push(0);
  const bitLength = input.length * 8;
  const high = Math.floor(bitLength / 4294967296) >>> 0;
  const low = bitLength % 4294967296;
  out.push((high >>> 24) & 0xff, (high >>> 16) & 0xff, (high >>> 8) & 0xff, high & 0xff);
  out.push((low >>> 24) & 0xff, (low >>> 16) & 0xff, (low >>> 8) & 0xff, low & 0xff);
  return out;
}

function gdHashPadLittleEndian(input: readonly number[]): number[] {
  const out: number[] = [];
  for (const byte of input) out.push(byte);
  out.push(0x80);
  while (out.length % 64 !== 56) out.push(0);
  const bitLength = input.length * 8;
  const high = Math.floor(bitLength / 4294967296) >>> 0;
  const low = bitLength % 4294967296;
  out.push(low & 0xff, (low >>> 8) & 0xff, (low >>> 16) & 0xff, (low >>> 24) & 0xff);
  out.push(high & 0xff, (high >>> 8) & 0xff, (high >>> 16) & 0xff, (high >>> 24) & 0xff);
  return out;
}

const GD_MD5_K: readonly number[] = [
  0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
  0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
  0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
  0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
  0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
  0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
  0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1,
  0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391,
];

const GD_MD5_S: readonly number[] = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];

function gdMd5Bytes(input: readonly number[]): number[] {
  const padded = gdHashPadLittleEndian(input);
  let a0 = 0x67452301 | 0;
  let b0 = 0xefcdab89 | 0;
  let c0 = 0x98badcfe | 0;
  let d0 = 0x10325476 | 0;
  const words: number[] = [];
  for (let offset = 0; offset < padded.length; offset += 64) {
    words.length = 0;
    for (let index = 0; index < 16; index += 1) {
      const base = offset + index * 4;
      const value =
        ((padded[base] ?? 0) | ((padded[base + 1] ?? 0) << 8) | ((padded[base + 2] ?? 0) << 16) | ((padded[base + 3] ?? 0) << 24)) | 0;
      words.push(value);
    }
    let a = a0;
    let b = b0;
    let c = c0;
    let d = d0;
    for (let index = 0; index < 64; index += 1) {
      let f: number;
      let g: number;
      if (index < 16) {
        f = (b & c) | (~b & d);
        g = index;
      } else if (index < 32) {
        f = (d & b) | (~d & c);
        g = (5 * index + 1) % 16;
      } else if (index < 48) {
        f = b ^ c ^ d;
        g = (3 * index + 5) % 16;
      } else {
        f = c ^ (b | ~d);
        g = (7 * index) % 16;
      }
      const k = GD_MD5_K[index] ?? 0;
      const rotate = GD_MD5_S[index] ?? 7;
      const combined = (a + f + k + (words[g] ?? 0)) | 0;
      const rotated = gdRotl32(combined, rotate);
      const nextB = (b + rotated) | 0;
      a = d;
      d = c;
      c = b;
      b = nextB;
    }
    a0 = (a0 + a) | 0;
    b0 = (b0 + b) | 0;
    c0 = (c0 + c) | 0;
    d0 = (d0 + d) | 0;
  }
  const result: number[] = [];
  for (const word of [a0, b0, c0, d0]) {
    result.push(word & 0xff, (word >>> 8) & 0xff, (word >>> 16) & 0xff, (word >>> 24) & 0xff);
  }
  return result;
}

function gdSha1Bytes(input: readonly number[]): number[] {
  const padded = gdHashPadBigEndian(input);
  let h0 = 0x67452301 | 0;
  let h1 = 0xefcdab89 | 0;
  let h2 = 0x98badcfe | 0;
  let h3 = 0x10325476 | 0;
  let h4 = 0xc3d2e1f0 | 0;
  const words: number[] = [];
  for (let offset = 0; offset < padded.length; offset += 64) {
    words.length = 0;
    for (let index = 0; index < 16; index += 1) {
      const base = offset + index * 4;
      const value =
        (((padded[base] ?? 0) << 24) |
          ((padded[base + 1] ?? 0) << 16) |
          ((padded[base + 2] ?? 0) << 8) |
          (padded[base + 3] ?? 0)) | 0;
      words.push(value);
    }
    for (let index = 16; index < 80; index += 1) {
      const value = gdRotl32(
        (words[index - 3] ?? 0) ^ (words[index - 8] ?? 0) ^ (words[index - 14] ?? 0) ^ (words[index - 16] ?? 0),
        1,
      );
      words.push(value);
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    for (let index = 0; index < 80; index += 1) {
      let f: number;
      let k: number;
      if (index < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (index < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (index < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }
      const temp = (gdRotl32(a, 5) + f + e + k + (words[index] ?? 0)) | 0;
      e = d;
      d = c;
      c = gdRotl32(b, 30);
      b = a;
      a = temp;
    }
    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
  }
  const result: number[] = [];
  for (const word of [h0, h1, h2, h3, h4]) {
    result.push((word >>> 24) & 0xff, (word >>> 16) & 0xff, (word >>> 8) & 0xff, word & 0xff);
  }
  return result;
}

const GD_SHA256_K: readonly number[] = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function gdSha256Bytes(input: readonly number[]): number[] {
  const padded = gdHashPadBigEndian(input);
  let h0 = 0x6a09e667 | 0;
  let h1 = 0xbb67ae85 | 0;
  let h2 = 0x3c6ef372 | 0;
  let h3 = 0xa54ff53a | 0;
  let h4 = 0x510e527f | 0;
  let h5 = 0x9b05688c | 0;
  let h6 = 0x1f83d9ab | 0;
  let h7 = 0x5be0cd19 | 0;
  const words: number[] = [];
  for (let offset = 0; offset < padded.length; offset += 64) {
    words.length = 0;
    for (let index = 0; index < 16; index += 1) {
      const base = offset + index * 4;
      const value =
        (((padded[base] ?? 0) << 24) |
          ((padded[base + 1] ?? 0) << 16) |
          ((padded[base + 2] ?? 0) << 8) |
          (padded[base + 3] ?? 0)) | 0;
      words.push(value);
    }
    for (let index = 16; index < 64; index += 1) {
      const w15 = words[index - 15] ?? 0;
      const w2 = words[index - 2] ?? 0;
      const s0 = gdRotr32(w15, 7) ^ gdRotr32(w15, 18) ^ (w15 >>> 3);
      const s1 = gdRotr32(w2, 17) ^ gdRotr32(w2, 19) ^ (w2 >>> 10);
      const value = ((words[index - 16] ?? 0) + s0 + (words[index - 7] ?? 0) + s1) | 0;
      words.push(value);
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;
    for (let index = 0; index < 64; index += 1) {
      const S1 = gdRotr32(e, 6) ^ gdRotr32(e, 11) ^ gdRotr32(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + (GD_SHA256_K[index] ?? 0) + (words[index] ?? 0)) | 0;
      const S0 = gdRotr32(a, 2) ^ gdRotr32(a, 13) ^ gdRotr32(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }
    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
    h5 = (h5 + f) | 0;
    h6 = (h6 + g) | 0;
    h7 = (h7 + h) | 0;
  }
  const result: number[] = [];
  for (const word of [h0, h1, h2, h3, h4, h5, h6, h7]) {
    result.push((word >>> 24) & 0xff, (word >>> 16) & 0xff, (word >>> 8) & 0xff, word & 0xff);
  }
  return result;
}

export function gdStringMd5Bytes(value: string): number[] {
  return gdMd5Bytes(gdEncodeUtf8(value));
}

export function gdStringMd5Text(value: string): string {
  return gdHexLower(gdStringMd5Bytes(value));
}

export function gdStringSha1Bytes(value: string): number[] {
  return gdSha1Bytes(gdEncodeUtf8(value));
}

export function gdStringSha1Text(value: string): string {
  return gdHexLower(gdStringSha1Bytes(value));
}

export function gdStringSha256Bytes(value: string): number[] {
  return gdSha256Bytes(gdEncodeUtf8(value));
}

export function gdStringSha256Text(value: string): string {
  return gdHexLower(gdStringSha256Bytes(value));
}

function gdReadFileText(host: Host, path: string): string | undefined {
  const handle = host.fs.open(path, "read");
  if (handle === null) {
    return undefined;
  }
  const text = host.fs.readAll(handle);
  host.fs.close(handle);
  return text;
}

export function gdFileMd5Text(host: Host, path: string): string {
  const text = gdReadFileText(host, path);
  if (text === undefined) {
    return "";
  }
  return gdStringMd5Text(text);
}

export function gdFileSha256Text(host: Host, path: string): string {
  const text = gdReadFileText(host, path);
  if (text === undefined) {
    return "";
  }
  return gdStringSha256Text(text);
}
