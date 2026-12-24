import { GdColor, GdPlane, GdQuaternion, GdRect2, GdRect2i, GdVector2, GdVector2i, GdVector3, GdVector3i, GdVector4, GdVector4i } from "../math.ts";
import { gdStringHash } from "@gds2js/runtime";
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
import { gdDoubleToBytes, gdWriteU32 } from "./var-to-bytes.ts";
import type { GdElement } from "./types.ts";

type GdHashInput =
  | GdElement
  | GdVector2
  | GdVector2i
  | GdVector3
  | GdVector3i
  | GdVector4
  | GdVector4i
  | GdRect2
  | GdRect2i
  | GdColor
  | GdPlane
  | GdQuaternion
  | GdPackedStringArray
  | GdPackedInt32Array
  | GdPackedFloat32Array
  | GdPackedByteArray
  | GdPackedInt64Array
  | GdPackedFloat64Array
  | GdPackedVector2Array
  | GdPackedVector3Array
  | GdPackedVector4Array
  | GdPackedColorArray;

const GD_HASH_SEED = 0x7f07c65;

const GD_HASH_MASK64 = 0xffffffffffffffffn;

function gdMurmur3One32(input: number, seed = GD_HASH_SEED): number {
  let k = Math.imul(input >>> 0, 0xcc9e2d51) >>> 0;
  k = ((k << 15) | (k >>> 17)) >>> 0;
  k = Math.imul(k, 0x1b873593) >>> 0;
  let h = (seed ^ k) >>> 0;
  h = ((h << 13) | (h >>> 19)) >>> 0;
  h = (Math.imul(h, 5) + 0xe6546b64) >>> 0;
  return h;
}

function gdMurmur3One64(input: bigint, seed = GD_HASH_SEED): number {
  const low = Number(input & 0xffffffffn) >>> 0;
  const high = Number((input >> 32n) & 0xffffffffn) >>> 0;
  const h = gdMurmur3One32(low, seed);
  return gdMurmur3One32(high, h);
}

function gdHashFmix32(raw: number): number {
  let h = raw >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return h;
}

function gdHashOneUint64(input: bigint): number {
  let v = input & GD_HASH_MASK64;
  v = ((~v & GD_HASH_MASK64) + ((v << 18n) & GD_HASH_MASK64)) & GD_HASH_MASK64;
  v = (v ^ (v >> 31n)) & GD_HASH_MASK64;
  v = (v * 21n) & GD_HASH_MASK64;
  v = (v ^ (v >> 11n)) & GD_HASH_MASK64;
  v = (v + ((v << 6n) & GD_HASH_MASK64)) & GD_HASH_MASK64;
  v = (v ^ (v >> 22n)) & GD_HASH_MASK64;
  return Number(v & 0xffffffffn) >>> 0;
}

function gdHashOneFloat(value: number, seed = GD_HASH_SEED): number {
  if (value === 0) {
    return gdMurmur3One32(0, seed);
  }
  if (Number.isNaN(value)) {
    return gdMurmur3One32(0x7fc00000, seed);
  }
  const bytes = gdFloat32ToBytes(value);
  const bits = ((bytes[0] ?? 0) | ((bytes[1] ?? 0) << 8) | ((bytes[2] ?? 0) << 16) | ((bytes[3] ?? 0) << 24)) >>> 0;
  return gdMurmur3One32(bits, seed);
}

function gdHashOneDouble(value: number, seed = GD_HASH_SEED): number {
  if (value === 0) {
    return gdMurmur3One64(0n, seed);
  }
  if (Number.isNaN(value)) {
    return gdMurmur3One64(0x7ff8000000000000n, seed);
  }
  const bytes = gdDoubleToBytes(value);
  let bits = 0n;
  for (let index = 7; index >= 0; index -= 1) {
    bits = (bits << 8n) | BigInt(bytes[index] ?? 0);
  }
  return gdMurmur3One64(bits, seed);
}

function gdMurmur3Buffer(bytes: readonly number[], seed = GD_HASH_SEED): number {
  const c1 = 0xcc9e2d51;
  const c2 = 0x1b873593;
  let h1 = seed >>> 0;
  const nblocks = Math.floor(bytes.length / 4);
  for (let block = 0; block < nblocks; block += 1) {
    const base = block * 4;
    let k1 =
      ((bytes[base] ?? 0) |
        ((bytes[base + 1] ?? 0) << 8) |
        ((bytes[base + 2] ?? 0) << 16) |
        ((bytes[base + 3] ?? 0) << 24)) >>>
      0;
    k1 = Math.imul(k1, c1) >>> 0;
    k1 = ((k1 << 15) | (k1 >>> 17)) >>> 0;
    k1 = Math.imul(k1, c2) >>> 0;
    h1 = (h1 ^ k1) >>> 0;
    h1 = ((h1 << 13) | (h1 >>> 19)) >>> 0;
    h1 = (Math.imul(h1, 5) + 0xe6546b64) >>> 0;
  }
  const tail = nblocks * 4;
  const remaining = bytes.length & 3;
  let k1 = 0;
  if (remaining >= 3) k1 ^= (bytes[tail + 2] ?? 0) << 16;
  if (remaining >= 2) k1 ^= (bytes[tail + 1] ?? 0) << 8;
  if (remaining >= 1) {
    k1 ^= bytes[tail] ?? 0;
    k1 = Math.imul(k1, c1) >>> 0;
    k1 = ((k1 << 15) | (k1 >>> 17)) >>> 0;
    k1 = Math.imul(k1, c2) >>> 0;
    h1 = (h1 ^ k1) >>> 0;
  }
  h1 = (h1 ^ (bytes.length >>> 0)) >>> 0;
  return gdHashFmix32(h1);
}

function gdHashArithmetic(components: readonly number[], integer: boolean): number {
  let h = GD_HASH_SEED;
  for (const component of components) {
    h = integer ? gdMurmur3One32(component >>> 0, h) : gdHashOneFloat(component, h);
  }
  return gdHashFmix32(h);
}

function gdHashVariantRaw(value: GdElement | GdArray | GdDict, depth: number): number {
  if (value instanceof GdArray) {
    let h = gdMurmur3One32(28);
    for (const item of value.values()) {
      h = gdMurmur3One32(gdHashVariantRaw(item, depth + 1), h);
    }
    return gdHashFmix32(h);
  }
  if (value instanceof GdDict) {
    let h = gdMurmur3One32(27);
    for (const key of value.keys()) {
      const keyHash =
        typeof key === "number"
          ? gdHashElement(key, "int", depth + 1)
          : gdHashElement(key, "String", depth + 1);
      h = gdMurmur3One32(keyHash, h);
      h = gdMurmur3One32(gdHashVariantRaw(value.get(key), depth + 1), h);
    }
    return gdHashFmix32(h);
  }
  if (value !== null && typeof value === "object" && "kind" in value) {
    return gdHashElement(value, "Variant", depth);
  }
  if (typeof value === "string") {
    return gdHashElement(value, "String", depth);
  }
  if (typeof value === "boolean") {
    return value ? 1 : 0;
  }
  if (typeof value === "number") {
    return Number.isInteger(value) ? gdHashElement(value, "int", depth) : gdHashElement(value, "float", depth);
  }
  return 0;
}

function gdHashElement(value: GdHashInput, kind: string, depth = 0): number {
  if (kind === "int") {
    const intValue = value as number;
    return gdHashOneUint64(BigInt.asUintN(64, BigInt(intValue)));
  }
  if (kind === "float") {
    return gdHashOneDouble(value as number);
  }
  if (kind === "String") {
    return gdStringHash(value as string);
  }
  if (kind === "bool") {
    return value ? 1 : 0;
  }
  if (kind === "null") {
    return 0;
  }
  if (kind === "Variant") {
    if (value !== null && typeof value === "object" && "kind" in value) {
      const variant = value;
      if (variant.kind === "int") return gdHashElement(variant.value, "int", depth);
      if (variant.kind === "float") return gdHashElement(variant.value, "float", depth);
      if (variant.kind === "string") return gdHashElement(variant.value, "String", depth);
      if (variant.kind === "bool") return gdHashElement(variant.value, "bool", depth);
      if (variant.kind === "null") return 0;
      if (variant.kind === "vector2") return gdHashElement(variant.value, "vector2", depth);
      if (variant.kind === "vector2i") return gdHashElement(variant.value, "vector2i", depth);
      if (variant.kind === "vector3") return gdHashElement(variant.value, "vector3", depth);
      if (variant.kind === "vector3i") return gdHashElement(variant.value, "vector3i", depth);
      if (variant.kind === "vector4") return gdHashElement(variant.value, "vector4", depth);
      if (variant.kind === "vector4i") return gdHashElement(variant.value, "vector4i", depth);
      if (variant.kind === "rect2") return gdHashElement(variant.value, "rect2", depth);
      if (variant.kind === "rect2i") return gdHashElement(variant.value, "rect2i", depth);
      if (variant.kind === "color") return gdHashElement(variant.value, "color", depth);
      if (variant.kind === "plane") return gdHashElement(variant.value, "plane", depth);
      if (variant.kind === "quaternion") return gdHashElement(variant.value, "quaternion", depth);
      if (variant.kind === "packed") return gdHashElement(variant.value, `packed:${variant.packedKind}`, depth);
      if (variant.kind === "array") return gdHashVariantRaw(variant.value, depth);
      if (variant.kind === "dict") return gdHashVariantRaw(variant.value, depth);
      if (variant.kind === "json") return gdHashVariantRaw(variant.rawValue, depth);
      return 0;
    }
    if (value instanceof GdArray || value instanceof GdDict) {
      return gdHashVariantRaw(value, depth);
    }
    if (typeof value === "string") return gdHashElement(value, "String", depth);
    if (typeof value === "boolean") return value ? 1 : 0;
    if (typeof value === "number") {
      return Number.isInteger(value)
        ? gdHashElement(value, "int", depth)
        : gdHashElement(value, "float", depth);
    }
    if (value instanceof GdVector3) return gdHashElement(value, "vector3", depth);
    return 0;
  }
  if (kind === "vector2") {
    const v = value as GdVector2;
    return gdHashArithmetic([v.x, v.y], false);
  }
  if (kind === "vector2i") {
    const v = value as GdVector2i;
    return gdHashArithmetic([v.x, v.y], true);
  }
  if (kind === "vector3") {
    const v = value as GdVector3;
    return gdHashArithmetic([v.x, v.y, v.z], false);
  }
  if (kind === "vector3i") {
    const v = value as GdVector3i;
    return gdHashArithmetic([v.x, v.y, v.z], true);
  }
  if (kind === "vector4") {
    const v = value as GdVector4;
    return gdHashArithmetic([v.x, v.y, v.z, v.w], false);
  }
  if (kind === "vector4i") {
    const v = value as GdVector4i;
    return gdHashArithmetic([v.x, v.y, v.z, v.w], true);
  }
  if (kind === "rect2") {
    const r = value as GdRect2;
    const position = r.getPosition();
    const size = r.getSize();
    return gdHashArithmetic([position.x, position.y, size.x, size.y], false);
  }
  if (kind === "rect2i") {
    const r = value as GdRect2i;
    const position = r.getPosition();
    const size = r.getSize();
    return gdHashArithmetic([position.x, position.y, size.x, size.y], true);
  }
  if (kind === "color") {
    const c = value as GdColor;
    let h = GD_HASH_SEED;
    h = gdHashOneFloat(c.r, h);
    h = gdHashOneFloat(c.g, h);
    h = gdHashOneFloat(c.b, h);
    h = gdHashOneFloat(c.a, h);
    return gdHashFmix32(h);
  }
  if (kind === "plane") {
    const p = value as GdPlane;
    let h = GD_HASH_SEED;
    h = gdHashOneFloat(p.normal.x, h);
    h = gdHashOneFloat(p.normal.y, h);
    h = gdHashOneFloat(p.normal.z, h);
    h = gdHashOneFloat(p.d, h);
    return gdHashFmix32(h);
  }
  if (kind === "quaternion") {
    const q = value as GdQuaternion;
    let h = GD_HASH_SEED;
    h = gdHashOneFloat(q.x, h);
    h = gdHashOneFloat(q.y, h);
    h = gdHashOneFloat(q.z, h);
    h = gdHashOneFloat(q.w, h);
    return gdHashFmix32(h);
  }
  if (kind.startsWith("array:")) {
    const elementKind = kind.slice(6);
    const array = value as GdArray;
    let h = gdMurmur3One32(28);
    for (const item of array.values()) {
      h = gdMurmur3One32(gdHashElement(item, elementKind, depth + 1), h);
    }
    return gdHashFmix32(h);
  }
  if (kind.startsWith("dict:")) {
    const pieces = kind.split(":");
    const keyKind = pieces[1] ?? "Variant";
    const valueKind = pieces[2] ?? "Variant";
    const dict = value as GdDict;
    let h = gdMurmur3One32(27);
    for (const key of dict.keys()) {
      h = gdMurmur3One32(gdHashElement(key, keyKind, depth + 1), h);
      h = gdMurmur3One32(gdHashElement(dict.get(key), valueKind, depth + 1), h);
    }
    return gdHashFmix32(h);
  }
  if (kind.startsWith("packed:")) {
    const packedKind = kind.slice(7);
    if (packedKind === "byte") {
      const array = value as GdPackedByteArray;
      const data = array.values();
      return data.length > 0 ? gdMurmur3Buffer(data) : gdMurmur3One64(0n);
    }
    if (packedKind === "int32") {
      const array = value as GdPackedInt32Array;
      const data = array.values();
      if (data.length === 0) return gdMurmur3One64(0n);
      const bytes: number[] = [];
      for (const item of data) {
        gdWriteU32(bytes, item >>> 0);
      }
      return gdMurmur3Buffer(bytes);
    }
    if (packedKind === "int64") {
      const array = value as GdPackedInt64Array;
      const data = array.values();
      if (data.length === 0) return gdMurmur3One64(0n);
      const bytes: number[] = [];
      for (const item of data) {
        gdWriteU32(bytes, item >>> 0);
        gdWriteU32(bytes, Math.floor(item / 4294967296) >>> 0);
      }
      return gdMurmur3Buffer(bytes);
    }
    if (packedKind === "float32") {
      const array = value as GdPackedFloat32Array;
      const data = array.values();
      if (data.length === 0) return gdHashOneFloat(0);
      let h = GD_HASH_SEED;
      for (const item of data) {
        h = gdHashOneFloat(item, h);
      }
      return gdHashFmix32(h);
    }
    if (packedKind === "float64") {
      const array = value as GdPackedFloat64Array;
      const data = array.values();
      if (data.length === 0) return gdHashOneDouble(0);
      let h = GD_HASH_SEED;
      for (const item of data) {
        h = gdHashOneDouble(item, h);
      }
      return gdHashFmix32(h);
    }
    if (packedKind === "string") {
      const array = value as GdPackedStringArray;
      const data = array.values();
      let h = GD_HASH_SEED;
      if (data.length > 0) {
        for (const item of data) {
          h = gdMurmur3One32(gdStringHash(item), h);
        }
        h = gdHashFmix32(h);
      }
      return h;
    }
    if (packedKind === "vector2") {
      const array = value as GdPackedVector2Array;
      const data = array.values();
      let h = GD_HASH_SEED;
      if (data.length > 0) {
        for (const item of data) {
          h = gdHashOneFloat(item.x, h);
          h = gdHashOneFloat(item.y, h);
        }
        h = gdHashFmix32(h);
      }
      return h;
    }
    if (packedKind === "vector3") {
      const array = value as GdPackedVector3Array;
      const data = array.values();
      let h = GD_HASH_SEED;
      if (data.length > 0) {
        for (const item of data) {
          h = gdHashOneFloat(item.x, h);
          h = gdHashOneFloat(item.y, h);
          h = gdHashOneFloat(item.z, h);
        }
        h = gdHashFmix32(h);
      }
      return h;
    }
    if (packedKind === "vector4") {
      const array = value as GdPackedVector4Array;
      const data = array.values();
      let h = GD_HASH_SEED;
      if (data.length > 0) {
        for (const item of data) {
          h = gdHashOneFloat(item.x, h);
          h = gdHashOneFloat(item.y, h);
          h = gdHashOneFloat(item.z, h);
          h = gdHashOneFloat(item.w, h);
        }
        h = gdHashFmix32(h);
      }
      return h;
    }
    if (packedKind === "color") {
      const array = value as GdPackedColorArray;
      const data = array.values();
      let h = GD_HASH_SEED;
      if (data.length > 0) {
        for (const item of data) {
          h = gdHashOneFloat(item.r, h);
          h = gdHashOneFloat(item.g, h);
          h = gdHashOneFloat(item.b, h);
          h = gdHashOneFloat(item.a, h);
        }
        h = gdHashFmix32(h);
      }
      return h;
    }
  }
  throw new RangeError("hash cannot encode this value");
}

export function gdHashValue(value: GdHashInput, kindSpec: string): number {
  return gdHashElement(value, kindSpec);
}
