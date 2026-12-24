import type { GdElement } from "../variant/types.ts";

export type GdPackedKind = "string" | "int32" | "float32" | "byte" | "int64" | "float64";

export function gdPackedIndex(length: number, index: number, label: string): number {
  const normalized = index < 0 ? length + index : index;
  if (!Number.isInteger(normalized) || normalized < 0 || normalized >= length) {
    throw new RangeError(`${label} index out of range`);
  }
  return normalized;
}

export function gdPackedSliceStart(length: number, index: number): number {
  return index < 0 ? Math.max(0, length + index) : Math.min(index, length);
}

export function gdPackedBsearch(length: number, compare: (index: number) => number, before: boolean): number {
  let low = 0;
  let high = length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    const order = compare(middle);
    if (order < 0 || (order === 0 && !before)) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low;
}

export function gdPackedPrint(parts: readonly string[]): string {
  return `[${parts.join(", ")}]`;
}

export function gdUtf8Bytes(text: string): number[] {
  const bytes: number[] = [];
  for (let index = 0; index < text.length; index += 1) {
    let code = text.charCodeAt(index);
    if (code >= 0xd800 && code <= 0xdbff && index + 1 < text.length) {
      const next = text.charCodeAt(index + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
        index += 1;
      }
    }
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0x10000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      bytes.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 0x3f), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return bytes;
}

export function gdInt32ToBytes(value: number): number[] {
  const bits = value >>> 0;
  return [bits & 0xff, (bits >>> 8) & 0xff, (bits >>> 16) & 0xff, (bits >>> 24) & 0xff];
}

export function gdFloat32ToBytes(value: number): number[] {
  const rounded = Math.fround(value);
  let bits: number;
  if (Number.isNaN(rounded)) {
    bits = 0x7fc00000;
  } else if (rounded === Number.POSITIVE_INFINITY) {
    bits = 0x7f800000;
  } else if (rounded === Number.NEGATIVE_INFINITY) {
    bits = 0xff800000;
  } else if (rounded === 0) {
    bits = Object.is(rounded, -0) ? 0x80000000 : 0;
  } else {
    const negative = rounded < 0;
    const magnitude = Math.abs(rounded);
    const signBit = negative ? 0x80000000 : 0;
    if (magnitude < Math.pow(2, -126)) {
      const fraction = magnitude / Math.pow(2, -149);
      bits = signBit | fraction;
    } else {
      let exponent = Math.floor(Math.log2(magnitude));
      if (magnitude < Math.pow(2, exponent)) exponent -= 1;
      if (magnitude >= Math.pow(2, exponent + 1)) exponent += 1;
      const fraction = (magnitude / Math.pow(2, exponent) - 1) * Math.pow(2, 23);
      bits = signBit | ((exponent + 127) << 23) | fraction;
    }
  }
  const unsigned = bits >>> 0;
  return [unsigned & 0xff, (unsigned >>> 8) & 0xff, (unsigned >>> 16) & 0xff, (unsigned >>> 24) & 0xff];
}

export function gdFloat32FromBits(bits: number): number {
  const negative = bits >= 0x80000000;
  const exponent = (bits >>> 23) & 0xff;
  const fraction = bits & 0x7fffff;
  const sign = negative ? -1 : 1;
  if (exponent === 0xff) {
    return fraction === 0 ? sign * Number.POSITIVE_INFINITY : Number.NaN;
  }
  if (exponent === 0) {
    return sign * fraction * Math.pow(2, -149);
  }
  return sign * (1 + fraction / 8388608) * Math.pow(2, exponent - 127);
}

export function gdUtf8Decode(bytes: readonly number[]): string {
  let result = "";
  let index = 0;
  while (index < bytes.length) {
    const first = bytes[index] ?? 0;
    if (first < 0x80) {
      result += String.fromCharCode(first);
      index += 1;
      continue;
    }
    let needed = 0;
    let code = 0;
    let minimum = 0;
    if (first >= 0xc2 && first <= 0xdf) {
      needed = 1;
      code = first & 0x1f;
      minimum = 0x80;
    } else if (first >= 0xe0 && first <= 0xef) {
      needed = 2;
      code = first & 0x0f;
      minimum = 0x800;
    } else if (first >= 0xf0 && first <= 0xf4) {
      needed = 3;
      code = first & 0x07;
      minimum = 0x10000;
    } else {
      result += "\ufffd";
      index += 1;
      continue;
    }
    let valid = index + needed < bytes.length;
    if (valid) {
      for (let offset = 1; offset <= needed; offset += 1) {
        const next = bytes[index + offset] ?? 0;
        if ((next & 0xc0) !== 0x80) {
          valid = false;
          break;
        }
        code = (code << 6) | (next & 0x3f);
      }
    }
    if (!valid || code < minimum || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) {
      result += "\ufffd";
      index += 1;
      continue;
    }
    if (code >= 0x10000) {
      const paired = code - 0x10000;
      result += String.fromCharCode(0xd800 + (paired >> 10), 0xdc00 + (paired & 0x3ff));
    } else {
      result += String.fromCharCode(code);
    }
    index += needed + 1;
  }
  return result;
}

export function gdPackedStringOf(value: GdElement): string {
  if (typeof value !== "string") throw new TypeError("PackedStringArray only accepts String values");
  return value;
}

export function gdPackedInt32Of(value: GdElement): number {
  if (typeof value !== "number") throw new TypeError("PackedInt32Array only accepts int values");
  return Math.trunc(value) | 0;
}

export function gdPackedFloat32Of(value: GdElement): number {
  if (typeof value !== "number") throw new TypeError("PackedFloat32Array only accepts int or float values");
  return Math.fround(value);
}

export function gdPackedByteOf(value: GdElement): number {
  if (typeof value !== "number") throw new TypeError("PackedByteArray only accepts int values");
  return Math.trunc(value) & 0xff;
}

export function gdPackedInt64Of(value: GdElement): number {
  if (typeof value !== "number") throw new TypeError("PackedInt64Array only accepts int values");
  const truncated = Math.trunc(value);
  if (!Number.isSafeInteger(truncated)) {
    throw new RangeError("PackedInt64Array value is outside the safe integer range");
  }
  return truncated;
}

export function gdPackedFloat64Of(value: GdElement): number {
  if (typeof value !== "number") throw new TypeError("PackedFloat64Array only accepts int or float values");
  return value;
}

function gdUint32Bytes(value: number): number[] {
  let normalized = ((value % 4294967296) + 4294967296) % 4294967296;
  const bytes: number[] = [];
  for (let index = 0; index < 4; index += 1) {
    bytes.push(normalized % 256);
    normalized = Math.floor(normalized / 256);
  }
  return bytes;
}

export function gdInt64ToBytes(value: number): number[] {
  const low = ((value % 4294967296) + 4294967296) % 4294967296;
  const high = Math.floor(value / 4294967296);
  return [...gdUint32Bytes(low), ...gdUint32Bytes(high)];
}

export function gdFloat64ToBytes(value: number): number[] {
  let high = 0;
  let low = 0;
  if (Number.isNaN(value)) {
    high = 0x7ff80000;
    low = 0;
  } else if (value === Number.POSITIVE_INFINITY) {
    high = 0x7ff00000;
    low = 0;
  } else if (value === Number.NEGATIVE_INFINITY) {
    high = 0xfff00000;
    low = 0;
  } else if (value === 0) {
    high = Object.is(value, -0) ? 0x80000000 : 0;
    low = 0;
  } else {
    const negative = value < 0;
    const magnitude = Math.abs(value);
    const signHigh = negative ? 0x80000000 : 0;
    if (magnitude < Math.pow(2, -1022)) {
      const fraction = magnitude / Math.pow(2, -1074);
      const fractionHigh = Math.floor(fraction / 4294967296);
      low = fraction - fractionHigh * 4294967296;
      high = signHigh + fractionHigh;
    } else {
      let exponent = Math.floor(Math.log2(magnitude));
      if (magnitude < Math.pow(2, exponent)) exponent -= 1;
      if (magnitude >= Math.pow(2, exponent + 1)) exponent += 1;
      const scaled = magnitude / Math.pow(2, exponent);
      let mantissa = Math.round((scaled - 1) * 4503599627370496);
      if (mantissa >= 4503599627370496) {
        mantissa = 0;
        exponent += 1;
      }
      const fractionHigh = Math.floor(mantissa / 4294967296);
      low = mantissa - fractionHigh * 4294967296;
      high = signHigh + (exponent + 1023) * 1048576 + fractionHigh;
    }
  }
  return [...gdUint32Bytes(low), ...gdUint32Bytes(high)];
}

function gdFloat32ToBits(value: number): number {
  const bytes = gdFloat32ToBytes(value);
  return ((bytes[0] ?? 0) | ((bytes[1] ?? 0) << 8) | ((bytes[2] ?? 0) << 16) | ((bytes[3] ?? 0) << 24)) >>> 0;
}

export function gdHalfBitsToFloatBits(half: number): number {
  const h = half & 0xffff;
  const hExp = h & 0x7c00;
  const fSign = ((h & 0x8000) << 16) >>> 0;
  if (hExp === 0) {
    let hSig = h & 0x03ff;
    if (hSig === 0) {
      return fSign;
    }
    let exp = 0;
    hSig <<= 1;
    while ((hSig & 0x0400) === 0) {
      hSig <<= 1;
      exp += 1;
    }
    const fExp = ((127 - 15 - exp) << 23) >>> 0;
    const fSig = ((hSig & 0x03ff) << 13) >>> 0;
    return (fSign + fExp + fSig) >>> 0;
  }
  if (hExp === 0x7c00) {
    return (fSign + 0x7f800000 + ((h & 0x03ff) << 13)) >>> 0;
  }
  return (fSign + (((h & 0x7fff) + 0x1c000) << 13)) >>> 0;
}

export function gdFloatToHalfBits(value: number): number {
  const bits = gdFloat32ToBits(value);
  const sign = bits >>> 31;
  let mantissa = bits & 0x7fffff;
  const exponent = bits & 0x7f800000;
  if (exponent >= 0x47800000) {
    if (mantissa !== 0 && exponent === 0x7f800000) {
      mantissa = 0x7fffff;
    } else {
      mantissa = 0;
    }
    return ((sign << 15) | (0x1f << 10) | (mantissa >>> 13)) & 0xffff;
  }
  if (exponent <= 0x38000000) {
    return 0;
  }
  return ((sign << 15) | ((exponent - 0x38000000) >>> 13) | (mantissa >>> 13)) & 0xffff;
}

export function gdCodePointToText(point: number): string {
  if (point < 0 || point > 0x10ffff) {
    return "\ufffd";
  }
  if (point <= 0xffff) {
    return String.fromCharCode(point);
  }
  const adjusted = point - 0x10000;
  return String.fromCharCode(0xd800 + (adjusted >> 10), 0xdc00 + (adjusted & 0x3ff));
}
