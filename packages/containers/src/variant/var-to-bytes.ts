import { GdColor, GdPlane, GdQuaternion, GdRect2, GdRect2i, GdVector2, GdVector2i, GdVector3, GdVector3i, GdVector4, GdVector4i } from "../math.ts";
import { gdStringToUtf8Buffer } from "@gds2js/runtime";
import { GdPackedByteArray } from "../packed/byte.ts";
import { GdPackedColorArray } from "../packed/color.ts";
import { GdPackedFloat32Array } from "../packed/float32.ts";
import { GdPackedFloat64Array } from "../packed/float64.ts";
import { gdFloat32ToBytes } from "../packed/helpers.ts";
import { GdPackedInt32Array } from "../packed/int32.ts";
import { GdPackedInt64Array } from "../packed/int64.ts";
import { GdPackedStringArray } from "../packed/string.ts";
import { GdPackedVector2Array } from "../packed/vector2.ts";
import { GdPackedVector3Array } from "../packed/vector3.ts";
import { GdPackedVector4Array } from "../packed/vector4.ts";
import { GdArray } from "./array.ts";
import { GdDict } from "./dict.ts";
import type { Variant } from "./types.ts";

export function gdWriteU32(bytes: number[], value: number): void {
  bytes.push(value & 0xff, (value >>> 8) & 0xff, (value >>> 16) & 0xff, (value >>> 24) & 0xff);
}

export function gdReadU32(bytes: readonly number[], offset: number): number | undefined {
  if (offset + 4 > bytes.length) {
    return undefined;
  }
  return (
    ((bytes[offset] ?? 0) |
      ((bytes[offset + 1] ?? 0) << 8) |
      ((bytes[offset + 2] ?? 0) << 16) |
      ((bytes[offset + 3] ?? 0) << 24)) >>>
    0
  );
}

export function gdDoubleToBytes(value: number): number[] {
  if (Number.isNaN(value)) {
    return [0, 0, 0, 0, 0, 0, 0xf8, 0x7f];
  }
  const negative = value < 0 || Object.is(value, -0);
  const signBit = negative ? 0x80000000 : 0;
  const abs = negative ? -value : value;
  if (abs === Number.POSITIVE_INFINITY) {
    const high = signBit | 0x7ff00000;
    return [0, 0, 0, 0, high & 0xff, (high >>> 8) & 0xff, (high >>> 16) & 0xff, (high >>> 24) & 0xff];
  }
  if (abs === 0) {
    const high = signBit;
    return [0, 0, 0, 0, high & 0xff, (high >>> 8) & 0xff, (high >>> 16) & 0xff, (high >>> 24) & 0xff];
  }
  let exponent = Math.floor(Math.log2(abs));
  let scaled = abs / Math.pow(2, exponent);
  if (scaled >= 2) {
    exponent += 1;
    scaled = abs / Math.pow(2, exponent);
  } else if (scaled < 1) {
    exponent -= 1;
    scaled = abs / Math.pow(2, exponent);
  }
  let biased: number;
  let fraction: number;
  if (exponent < -1022) {
    biased = 0;
    const subnormal = abs / Math.pow(2, -1074);
    fraction = Math.floor(subnormal);
  } else {
    biased = exponent + 1023;
    fraction = Math.floor((scaled - 1) * 4503599627370496);
  }
  const low = fraction % 4294967296;
  const high = signBit | (biased << 20) | Math.floor(fraction / 4294967296);
  return [
    low & 0xff,
    (low >>> 8) & 0xff,
    (low >>> 16) & 0xff,
    (low >>> 24) & 0xff,
    high & 0xff,
    (high >>> 8) & 0xff,
    (high >>> 16) & 0xff,
    (high >>> 24) & 0xff,
  ];
}

export function gdDoubleFromBytes(bytes: readonly number[], offset: number): number | undefined {
  const low = gdReadU32(bytes, offset);
  const high = gdReadU32(bytes, offset + 4);
  if (low === undefined || high === undefined) {
    return undefined;
  }
  const negative = (high >>> 31) === 1;
  const exponent = (high >>> 20) & 0x7ff;
  const fraction = (high & 0xfffff) * 4294967296 + low;
  let value: number;
  if (exponent === 0x7ff) {
    value = fraction === 0 ? Number.POSITIVE_INFINITY : Number.NaN;
  } else if (exponent === 0) {
    value = fraction * Math.pow(2, -1074);
  } else {
    value = (1 + fraction / 4503599627370496) * Math.pow(2, exponent - 1023);
  }
  return negative ? -value : value;
}

export function gdFloat32FromBytes(bytes: readonly number[], offset: number): number | undefined {
  if (offset + 4 > bytes.length) {
    return undefined;
  }
  const b0 = bytes[offset] ?? 0;
  const b1 = bytes[offset + 1] ?? 0;
  const b2 = bytes[offset + 2] ?? 0;
  const b3 = bytes[offset + 3] ?? 0;
  const negative = (b3 & 0x80) !== 0;
  const exponent = ((b3 & 0x7f) << 1) | (b2 >>> 7);
  const fraction = ((b2 & 0x7f) << 16) | (b1 << 8) | b0;
  let value: number;
  if (exponent === 0xff) {
    value = fraction === 0 ? Number.POSITIVE_INFINITY : Number.NaN;
  } else if (exponent === 0) {
    value = fraction * Math.pow(2, -149);
  } else {
    value = (1 + fraction / 8388608) * Math.pow(2, exponent - 127);
  }
  return negative ? -value : value;
}

export function gdUtf8DecodeBytes(bytes: readonly number[]): string {
  let result = "";
  let index = 0;
  while (index < bytes.length) {
    const first = bytes[index] ?? 0;
    if (first < 0x80) {
      result += String.fromCharCode(first);
      index += 1;
    } else if ((first & 0xe0) === 0xc0) {
      const second = bytes[index + 1] ?? 0;
      result += String.fromCharCode(((first & 0x1f) << 6) | (second & 0x3f));
      index += 2;
    } else if ((first & 0xf0) === 0xe0) {
      const second = bytes[index + 1] ?? 0;
      const third = bytes[index + 2] ?? 0;
      result += String.fromCharCode(((first & 0x0f) << 12) | ((second & 0x3f) << 6) | (third & 0x3f));
      index += 3;
    } else {
      const second = bytes[index + 1] ?? 0;
      const third = bytes[index + 2] ?? 0;
      const fourth = bytes[index + 3] ?? 0;
      const point = ((first & 0x07) << 18) | ((second & 0x3f) << 12) | ((third & 0x3f) << 6) | (fourth & 0x3f);
      const adjusted = point - 0x10000;
      result += String.fromCharCode(0xd800 + (adjusted >> 10), 0xdc00 + (adjusted & 0x3ff));
      index += 4;
    }
  }
  return result;
}

function gdBinaryTypeCode(kind: string): number {
  if (kind === "bool") return 1;
  if (kind === "int") return 2;
  if (kind === "float") return 3;
  if (kind === "String") return 4;
  if (kind === "vector2") return 5;
  if (kind === "vector2i") return 6;
  if (kind === "rect2") return 7;
  if (kind === "rect2i") return 8;
  if (kind === "vector3") return 9;
  if (kind === "vector3i") return 10;
  if (kind === "vector4") return 12;
  if (kind === "vector4i") return 13;
  if (kind === "plane") return 14;
  if (kind === "quaternion") return 15;
  if (kind === "color") return 20;
  return 0;
}

function gdBinaryWriteFloat(bytes: number[], value: number): void {
  for (const byte of gdFloat32ToBytes(value)) bytes.push(byte);
}

function gdBinaryWriteString(bytes: number[], value: string): void {
  const data = gdStringToUtf8Buffer(value);
  gdWriteU32(bytes, data.length);
  for (const byte of data) {
    bytes.push(byte);
  }
  const pad = (4 - (data.length % 4)) % 4;
  for (let index = 0; index < pad; index += 1) {
    bytes.push(0);
  }
}

function gdBinaryWriteI64(bytes: number[], value: number): void {
  const big = BigInt.asUintN(64, BigInt(Math.trunc(value)));
  const low = Number(big % 4294967296n);
  const high = Number(big / 4294967296n);
  gdWriteU32(bytes, low);
  gdWriteU32(bytes, high);
}

function gdBinaryEncodeRawVariant(value: unknown, bytes: number[]): void {
  if (value instanceof GdArray) {
    const items = value.values();
    gdWriteU32(bytes, 28);
    gdWriteU32(bytes, items.length);
    for (const item of items) gdBinaryEncodeRawVariant(item, bytes);
    return;
  }
  if (value instanceof GdDict) {
    const keys = value.keys();
    gdWriteU32(bytes, 27);
    gdWriteU32(bytes, keys.length);
    for (const key of keys) {
      if (typeof key === "string") {
        gdBinaryEncodeVariant(key, "String", bytes);
      } else {
        gdBinaryEncodeVariant(Number(key), "int", bytes);
      }
      gdBinaryEncodeRawVariant(value.get(key), bytes);
    }
    return;
  }
  if (value !== null && typeof value === "object" && "kind" in value) {
    gdBinaryEncodeVariant(value as Variant, "Variant", bytes);
    return;
  }
  if (typeof value === "string") {
    gdBinaryEncodeVariant(value, "String", bytes);
    return;
  }
  if (typeof value === "boolean") {
    gdBinaryEncodeVariant(value, "bool", bytes);
    return;
  }
  if (typeof value === "number") {
    gdBinaryEncodeVariant(value, Number.isInteger(value) ? "int" : "float", bytes);
    return;
  }
  gdWriteU32(bytes, 0);
}

function gdBinaryEncodeVariant(value: unknown, kindSpec: string, bytes: number[]): void {
  if (kindSpec === "int") {
    const intValue = value as number;
    const wide = intValue > 2147483647 || intValue < -2147483648;
    gdWriteU32(bytes, wide ? 0x00010002 : 2);
    if (wide) {
      const low = intValue >>> 0;
      const high = Math.floor(intValue / 4294967296) >>> 0;
      gdWriteU32(bytes, low);
      gdWriteU32(bytes, high);
    } else {
      gdWriteU32(bytes, intValue >>> 0);
    }
    return;
  }
  if (kindSpec === "float") {
    const floatValue = value as number;
    const rounded = Math.fround(floatValue);
    if (rounded !== floatValue) {
      gdWriteU32(bytes, 0x00010003);
      for (const byte of gdDoubleToBytes(floatValue)) bytes.push(byte);
    } else {
      gdWriteU32(bytes, 3);
      for (const byte of gdFloat32ToBytes(floatValue)) bytes.push(byte);
    }
    return;
  }
  if (kindSpec === "String") {
    gdWriteU32(bytes, 4);
    gdBinaryWriteString(bytes, value as string);
    return;
  }
  if (kindSpec === "bool") {
    gdWriteU32(bytes, 1);
    gdWriteU32(bytes, value ? 1 : 0);
    return;
  }
  if (kindSpec === "null") {
    gdWriteU32(bytes, 0);
    return;
  }
  if (kindSpec === "vector2") {
    const v = value as GdVector2;
    gdWriteU32(bytes, 5);
    gdBinaryWriteFloat(bytes, v.x);
    gdBinaryWriteFloat(bytes, v.y);
    return;
  }
  if (kindSpec === "vector2i") {
    const v = value as GdVector2i;
    gdWriteU32(bytes, 6);
    gdWriteU32(bytes, v.x >>> 0);
    gdWriteU32(bytes, v.y >>> 0);
    return;
  }
  if (kindSpec === "rect2") {
    const r = value as GdRect2;
    const position = r.getPosition();
    const size = r.getSize();
    gdWriteU32(bytes, 7);
    gdBinaryWriteFloat(bytes, position.x);
    gdBinaryWriteFloat(bytes, position.y);
    gdBinaryWriteFloat(bytes, size.x);
    gdBinaryWriteFloat(bytes, size.y);
    return;
  }
  if (kindSpec === "rect2i") {
    const r = value as GdRect2i;
    const position = r.getPosition();
    const size = r.getSize();
    gdWriteU32(bytes, 8);
    gdWriteU32(bytes, position.x >>> 0);
    gdWriteU32(bytes, position.y >>> 0);
    gdWriteU32(bytes, size.x >>> 0);
    gdWriteU32(bytes, size.y >>> 0);
    return;
  }
  if (kindSpec === "vector3") {
    const v = value as GdVector3;
    gdWriteU32(bytes, 9);
    gdBinaryWriteFloat(bytes, v.x);
    gdBinaryWriteFloat(bytes, v.y);
    gdBinaryWriteFloat(bytes, v.z);
    return;
  }
  if (kindSpec === "vector3i") {
    const v = value as GdVector3i;
    gdWriteU32(bytes, 10);
    gdWriteU32(bytes, v.x >>> 0);
    gdWriteU32(bytes, v.y >>> 0);
    gdWriteU32(bytes, v.z >>> 0);
    return;
  }
  if (kindSpec === "vector4") {
    const v = value as GdVector4;
    gdWriteU32(bytes, 12);
    gdBinaryWriteFloat(bytes, v.x);
    gdBinaryWriteFloat(bytes, v.y);
    gdBinaryWriteFloat(bytes, v.z);
    gdBinaryWriteFloat(bytes, v.w);
    return;
  }
  if (kindSpec === "vector4i") {
    const v = value as GdVector4i;
    gdWriteU32(bytes, 13);
    gdWriteU32(bytes, v.x >>> 0);
    gdWriteU32(bytes, v.y >>> 0);
    gdWriteU32(bytes, v.z >>> 0);
    gdWriteU32(bytes, v.w >>> 0);
    return;
  }
  if (kindSpec === "plane") {
    const p = value as GdPlane;
    gdWriteU32(bytes, 14);
    gdBinaryWriteFloat(bytes, p.normal.x);
    gdBinaryWriteFloat(bytes, p.normal.y);
    gdBinaryWriteFloat(bytes, p.normal.z);
    gdBinaryWriteFloat(bytes, p.d);
    return;
  }
  if (kindSpec === "quaternion") {
    const q = value as GdQuaternion;
    gdWriteU32(bytes, 15);
    gdBinaryWriteFloat(bytes, q.x);
    gdBinaryWriteFloat(bytes, q.y);
    gdBinaryWriteFloat(bytes, q.z);
    gdBinaryWriteFloat(bytes, q.w);
    return;
  }
  if (kindSpec === "color") {
    const c = value as GdColor;
    gdWriteU32(bytes, 20);
    gdBinaryWriteFloat(bytes, c.r);
    gdBinaryWriteFloat(bytes, c.g);
    gdBinaryWriteFloat(bytes, c.b);
    gdBinaryWriteFloat(bytes, c.a);
    return;
  }
  if (kindSpec.startsWith("packed:")) {
    const packedKind = kindSpec.slice(7);
    if (packedKind === "byte") {
      const items = (value as GdPackedByteArray).values();
      gdWriteU32(bytes, 29);
      gdWriteU32(bytes, items.length);
      for (const item of items) bytes.push(item & 0xff);
      const pad = (4 - (items.length % 4)) % 4;
      for (let index = 0; index < pad; index += 1) bytes.push(0);
      return;
    }
    if (packedKind === "int32") {
      const items = (value as GdPackedInt32Array).values();
      gdWriteU32(bytes, 30);
      gdWriteU32(bytes, items.length);
      for (const item of items) gdWriteU32(bytes, item >>> 0);
      return;
    }
    if (packedKind === "int64") {
      const items = (value as GdPackedInt64Array).values();
      gdWriteU32(bytes, 31);
      gdWriteU32(bytes, items.length);
      for (const item of items) gdBinaryWriteI64(bytes, item);
      return;
    }
    if (packedKind === "float32") {
      const items = (value as GdPackedFloat32Array).values();
      gdWriteU32(bytes, 32);
      gdWriteU32(bytes, items.length);
      for (const item of items) gdBinaryWriteFloat(bytes, item);
      return;
    }
    if (packedKind === "float64") {
      const items = (value as GdPackedFloat64Array).values();
      gdWriteU32(bytes, 33);
      gdWriteU32(bytes, items.length);
      for (const item of items) for (const byte of gdDoubleToBytes(item)) bytes.push(byte);
      return;
    }
    if (packedKind === "string") {
      const items = (value as GdPackedStringArray).values();
      gdWriteU32(bytes, 34);
      gdWriteU32(bytes, items.length);
      for (const item of items) {
        const data = gdStringToUtf8Buffer(item);
        gdWriteU32(bytes, data.length + 1);
        for (const byte of data) bytes.push(byte);
        bytes.push(0);
        const pad = (4 - ((data.length + 1) % 4)) % 4;
        for (let index = 0; index < pad; index += 1) bytes.push(0);
      }
      return;
    }
    if (packedKind === "vector2") {
      const items = (value as GdPackedVector2Array).values();
      gdWriteU32(bytes, 35);
      gdWriteU32(bytes, items.length);
      for (const item of items) {
        gdBinaryWriteFloat(bytes, item.x);
        gdBinaryWriteFloat(bytes, item.y);
      }
      return;
    }
    if (packedKind === "vector3") {
      const items = (value as GdPackedVector3Array).values();
      gdWriteU32(bytes, 36);
      gdWriteU32(bytes, items.length);
      for (const item of items) {
        gdBinaryWriteFloat(bytes, item.x);
        gdBinaryWriteFloat(bytes, item.y);
        gdBinaryWriteFloat(bytes, item.z);
      }
      return;
    }
    if (packedKind === "color") {
      const items = (value as GdPackedColorArray).values();
      gdWriteU32(bytes, 37);
      gdWriteU32(bytes, items.length);
      for (const item of items) {
        gdBinaryWriteFloat(bytes, item.r);
        gdBinaryWriteFloat(bytes, item.g);
        gdBinaryWriteFloat(bytes, item.b);
        gdBinaryWriteFloat(bytes, item.a);
      }
      return;
    }
    if (packedKind === "vector4") {
      const items = (value as GdPackedVector4Array).values();
      gdWriteU32(bytes, 38);
      gdWriteU32(bytes, items.length);
      for (const item of items) {
        gdBinaryWriteFloat(bytes, item.x);
        gdBinaryWriteFloat(bytes, item.y);
        gdBinaryWriteFloat(bytes, item.z);
        gdBinaryWriteFloat(bytes, item.w);
      }
      return;
    }
    throw new RangeError("var_to_bytes cannot encode this packed array");
  }
  if (kindSpec === "Variant") {
    if (value !== null && typeof value === "object" && "kind" in value) {
      const variant = value as Variant;
      if (variant.kind === "int") gdBinaryEncodeVariant(variant.value, "int", bytes);
      else if (variant.kind === "float") gdBinaryEncodeVariant(variant.value, "float", bytes);
      else if (variant.kind === "string") gdBinaryEncodeVariant(variant.value, "String", bytes);
      else if (variant.kind === "bool") gdBinaryEncodeVariant(variant.value, "bool", bytes);
      else if (variant.kind === "null") gdWriteU32(bytes, 0);
      else if (variant.kind === "vector2") gdBinaryEncodeVariant(variant.value, "vector2", bytes);
      else if (variant.kind === "vector2i") gdBinaryEncodeVariant(variant.value, "vector2i", bytes);
      else if (variant.kind === "vector3") gdBinaryEncodeVariant(variant.value, "vector3", bytes);
      else if (variant.kind === "vector3i") gdBinaryEncodeVariant(variant.value, "vector3i", bytes);
      else if (variant.kind === "vector4") gdBinaryEncodeVariant(variant.value, "vector4", bytes);
      else if (variant.kind === "vector4i") gdBinaryEncodeVariant(variant.value, "vector4i", bytes);
      else if (variant.kind === "rect2") gdBinaryEncodeVariant(variant.value, "rect2", bytes);
      else if (variant.kind === "rect2i") gdBinaryEncodeVariant(variant.value, "rect2i", bytes);
      else if (variant.kind === "color") gdBinaryEncodeVariant(variant.value, "color", bytes);
      else if (variant.kind === "plane") gdBinaryEncodeVariant(variant.value, "plane", bytes);
      else if (variant.kind === "quaternion") gdBinaryEncodeVariant(variant.value, "quaternion", bytes);
      else if (variant.kind === "packed") gdBinaryEncodeVariant(variant.value, `packed:${variant.packedKind}`, bytes);
      else if (variant.kind === "array") gdBinaryEncodeVariant(variant.value, "array:Variant", bytes);
      else if (variant.kind === "dict") gdBinaryEncodeVariant(variant.value, "dict:Variant:Variant", bytes);
      else if (variant.kind === "json") gdBinaryEncodeRawVariant(variant.rawValue, bytes);
      else throw new RangeError("var_to_bytes cannot encode this Variant");
      return;
    }
    if (typeof value === "string") {
      gdBinaryEncodeVariant(value, "String", bytes);
      return;
    }
    if (typeof value === "number") {
      gdBinaryEncodeVariant(value, "int", bytes);
      return;
    }
    if (typeof value === "boolean") {
      gdBinaryEncodeVariant(value, "bool", bytes);
      return;
    }
    gdWriteU32(bytes, 0);
    return;
  }
  if (kindSpec.startsWith("array:")) {
    const elementKind = kindSpec.slice(6);
    const array = value as GdArray;
    const typeCode = gdBinaryTypeCode(elementKind);
    const typed = typeCode !== 0;
    gdWriteU32(bytes, typed ? 28 | 0x10000 : 28);
    if (typed) gdWriteU32(bytes, typeCode);
    const items = array.values();
    gdWriteU32(bytes, items.length);
    for (const item of items) {
      gdBinaryEncodeVariant(item, elementKind, bytes);
    }
    return;
  }
  if (kindSpec.startsWith("dict:")) {
    const pieces = kindSpec.split(":");
    const keyKind = pieces[1] ?? "Variant";
    const valueKind = pieces[2] ?? "Variant";
    const keyCode = gdBinaryTypeCode(keyKind);
    const valueCode = gdBinaryTypeCode(valueKind);
    let header = 27;
    if (keyCode !== 0) header |= 0x10000;
    if (valueCode !== 0) header |= 0x40000;
    gdWriteU32(bytes, header);
    if (keyCode !== 0) gdWriteU32(bytes, keyCode);
    if (valueCode !== 0) gdWriteU32(bytes, valueCode);
    const dict = value as GdDict;
    const keys = dict.keys();
    gdWriteU32(bytes, keys.length);
    for (const key of keys) {
      if (keyKind === "String") gdBinaryEncodeVariant(String(key), "String", bytes);
      else if (keyKind === "int") gdBinaryEncodeVariant(Number(key), "int", bytes);
      else gdBinaryEncodeVariant(key, "Variant", bytes);
      const item = dict.get(key);
      if (valueKind === "Variant") gdBinaryEncodeVariant(item, "Variant", bytes);
      else gdBinaryEncodeVariant(item, valueKind, bytes);
    }
    return;
  }
  throw new RangeError("var_to_bytes cannot encode this value");
}

export function gdVarToBytes(value: unknown, kindSpec: string): number[] {
  const bytes: number[] = [];
  gdBinaryEncodeVariant(value, kindSpec, bytes);
  return bytes;
}
