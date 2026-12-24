import { gdEncodeUtf8 } from "../host/memory-fs.ts";
import { gdStringToFloat } from "./core.ts";

export function gdStringToWcharBuffer(value: string): number[] {
  return gdStringToUtf16Buffer(value);
}

export function gdStringHash(value: string): number {
  let hashValue = 5381;
  let index = 0;
  while (index < value.length) {
    const point = value.codePointAt(index) ?? 0;
    hashValue = ((hashValue << 5) + hashValue + point) >>> 0;
    index += point > 0xffff ? 2 : 1;
  }
  return hashValue;
}

export function gdStringToAsciiBuffer(value: string): number[] {
  const bytes: number[] = [];
  let index = 0;
  while (index < value.length) {
    const point = value.codePointAt(index) ?? 0;
    bytes.push(point <= 0x7f ? point : 0x20);
    index += point > 0xffff ? 2 : 1;
  }
  return bytes;
}

export function gdStringToUtf16Buffer(value: string): number[] {
  const bytes: number[] = [];
  let index = 0;
  while (index < value.length) {
    const point = value.codePointAt(index) ?? 0;
    if (point <= 0xffff) {
      bytes.push(point & 0xff, (point >>> 8) & 0xff);
    } else {
      const adjusted = point - 0x10000;
      const lead = 0xd800 + (adjusted >> 10);
      const trail = 0xdc00 + (adjusted & 0x3ff);
      bytes.push(lead & 0xff, (lead >>> 8) & 0xff, trail & 0xff, (trail >>> 8) & 0xff);
    }
    index += point > 0xffff ? 2 : 1;
  }
  return bytes;
}

export function gdStringToUtf32Buffer(value: string): number[] {
  const bytes: number[] = [];
  let index = 0;
  while (index < value.length) {
    const point = value.codePointAt(index) ?? 0;
    bytes.push(point & 0xff, (point >>> 8) & 0xff, (point >>> 16) & 0xff, (point >>> 24) & 0xff);
    index += point > 0xffff ? 2 : 1;
  }
  return bytes;
}

export function gdStringHexToInt(value: string): number {
  const length = value.length;
  if (length === 0) {
    return 0;
  }
  let index = 0;
  let negative = false;
  if (value.charAt(0) === "-") {
    negative = true;
    index += 1;
  }
  if (length > 2 && value.charAt(index) === "0" && value.charAt(index + 1).toLowerCase() === "x") {
    index += 2;
  }
  let hex = 0;
  while (index < length) {
    const ch = value.charAt(index).toLowerCase();
    const code = ch.charCodeAt(0);
    let digit: number;
    if (code >= 0x30 && code <= 0x39) {
      digit = code - 0x30;
    } else if (code >= 0x61 && code <= 0x66) {
      digit = code - 0x61 + 10;
    } else {
      return 0;
    }
    hex = hex * 16 + digit;
    if (!Number.isSafeInteger(hex)) {
      throw new RangeError("String.hex_to_int value is outside the safe integer range");
    }
    index += 1;
  }
  return negative ? -hex : hex;
}

export function gdStringBinToInt(value: string): number {
  const length = value.length;
  if (length === 0) {
    return 0;
  }
  let index = 0;
  let negative = false;
  if (value.charAt(0) === "-") {
    negative = true;
    index += 1;
  }
  if (length > 2 && value.charAt(index) === "0" && value.charAt(index + 1).toLowerCase() === "b") {
    index += 2;
  }
  let binary = 0;
  while (index < length) {
    const ch = value.charAt(index);
    if (ch !== "0" && ch !== "1") {
      return 0;
    }
    binary = binary * 2 + (ch === "1" ? 1 : 0);
    if (!Number.isSafeInteger(binary)) {
      throw new RangeError("String.bin_to_int value is outside the safe integer range");
    }
    index += 1;
  }
  return negative ? -binary : binary;
}

export function gdStringIsValidHexNumber(value: string, withPrefix = false): boolean {
  const length = value.length;
  if (length === 0) {
    return false;
  }
  let from = 0;
  if (length !== 1 && (value.charAt(0) === "+" || value.charAt(0) === "-")) {
    from += 1;
  }
  if (withPrefix) {
    if (length < 3) {
      return false;
    }
    if (value.charAt(from) !== "0" || value.charAt(from + 1) !== "x") {
      return false;
    }
    from += 2;
  }
  if (from === length) {
    return false;
  }
  for (let index = from; index < length; index += 1) {
    const code = value.charAt(index).charCodeAt(0);
    const valid =
      (code >= 0x30 && code <= 0x39) ||
      (code >= 0x41 && code <= 0x46) ||
      (code >= 0x61 && code <= 0x66);
    if (!valid) {
      return false;
    }
  }
  return true;
}

export function gdStringJoin(separator: string, parts: readonly string[]): string {
  let result = "";
  for (let index = 0; index < parts.length; index += 1) {
    if (index > 0) {
      result += separator;
    }
    result += parts[index] ?? "";
  }
  return result;
}

export function gdStringUnicodeAt(value: string, at: number): number {
  if (at < 0 || at >= value.length) {
    throw new RangeError("String.unicode_at index out of range");
  }
  return value.codePointAt(at) ?? 0;
}

export function gdStringSplitFloats(value: string, delimiter: string, allowEmpty = true): number[] {
  if (delimiter.length === 0) {
    throw new RangeError("String.split_floats delimiter must not be empty");
  }
  const result: number[] = [];
  const length = value.length;
  if (length === 0) {
    return result;
  }
  let from = 0;
  for (;;) {
    let end = value.indexOf(delimiter, from);
    if (end < 0) {
      end = length;
    }
    if (allowEmpty || end > from) {
      result.push(gdStringToFloat(value.slice(from, end)));
    }
    if (end === length) {
      break;
    }
    from = end + delimiter.length;
  }
  return result;
}

export function gdStringHexDecode(value: string): number[] {
  if (value.length % 2 !== 0) {
    return [];
  }
  const digit = (ch: string): number => {
    const code = ch.charCodeAt(0);
    if (code >= 0x30 && code <= 0x39) return code - 0x30;
    if (code >= 0x41 && code <= 0x46) return code - 0x41 + 10;
    if (code >= 0x61 && code <= 0x66) return code - 0x61 + 10;
    return -1;
  };
  const bytes: number[] = [];
  for (let index = 0; index < value.length; index += 2) {
    const high = digit(value.charAt(index));
    const low = digit(value.charAt(index + 1));
    if (high < 0 || low < 0) {
      return [];
    }
    bytes.push(high * 16 + low);
  }
  return bytes;
}

export function gdStringToUtf8Buffer(value: string): number[] {
  return gdEncodeUtf8(value);
}
