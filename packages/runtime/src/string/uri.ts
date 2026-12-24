import { gdDecodeUtf8, gdEncodeUtf8 } from "../host/memory-fs.ts";

export function gdStringUriFileDecode(value: string): string {
  const src = gdEncodeUtf8(value);
  const out: number[] = [];
  const isDigit = (code: number): boolean => code >= 0x30 && code <= 0x39;
  const isUpper = (code: number): boolean => code >= 0x41 && code <= 0x5a;
  for (let i = 0; i < src.length; i += 1) {
    const current = src[i] ?? 0;
    if (current === 0x25 && i + 2 < src.length) {
      const ord1 = src[i + 1] ?? 0;
      if (isDigit(ord1) || isUpper(ord1)) {
        const ord2 = src[i + 2] ?? 0;
        if (isDigit(ord2) || isUpper(ord2)) {
          const hexText = String.fromCharCode(ord1, ord2);
          const parsed = parseInt(hexText, 16);
          out.push(parsed & 0xff);
          i += 2;
        }
      } else {
        out.push(current);
      }
    } else {
      out.push(current);
    }
  }
  return gdDecodeUtf8(out);
}

export function gdStringUriEncode(value: string): string {
  const bytes = gdEncodeUtf8(value);
  const hex = "0123456789ABCDEF";
  let result = "";
  for (const byte of bytes) {
    const unreserved =
      (byte >= 0x41 && byte <= 0x5a) ||
      (byte >= 0x61 && byte <= 0x7a) ||
      (byte >= 0x30 && byte <= 0x39) ||
      byte === 0x5f ||
      byte === 0x2e ||
      byte === 0x2d ||
      byte === 0x7e;
    if (unreserved) {
      result += String.fromCharCode(byte);
    } else {
      result += `%${hex[byte >> 4] ?? "0"}${hex[byte & 0x0f] ?? "0"}`;
    }
  }
  return result;
}

export function gdStringUriDecode(value: string): string {
  const bytes = gdEncodeUtf8(value);
  const out: number[] = [];
  const hexValue = (code: number): number => {
    if (code >= 0x30 && code <= 0x39) return code - 0x30;
    if (code >= 0x41 && code <= 0x46) return code - 0x41 + 10;
    return 0;
  };
  for (let index = 0; index < bytes.length; index += 1) {
    const byte = bytes[index] ?? 0;
    if (byte === 0x25 && index + 2 < bytes.length) {
      const first = bytes[index + 1] ?? 0;
      const second = bytes[index + 2] ?? 0;
      const firstOk = (first >= 0x30 && first <= 0x39) || (first >= 0x41 && first <= 0x5a);
      const secondOk = (second >= 0x30 && second <= 0x39) || (second >= 0x41 && second <= 0x5a);
      if (firstOk) {
        if (secondOk) {
          out.push(hexValue(first) * 16 + hexValue(second));
          index += 2;
        }
      } else {
        out.push(byte);
      }
    } else if (byte === 0x2b) {
      out.push(0x20);
    } else {
      out.push(byte);
    }
  }
  return gdDecodeUtf8(out);
}
