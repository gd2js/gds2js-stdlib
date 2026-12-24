import { GdColor, GdPlane, GdQuaternion, GdRect2, GdRect2i, GdVector2, GdVector2i, GdVector3, GdVector3i, GdVector4, GdVector4i } from "../math.ts";
import { GdPackedByteArray } from "../packed/byte.ts";
import { GdPackedColorArray } from "../packed/color.ts";
import { GdPackedFloat32Array } from "../packed/float32.ts";
import { GdPackedFloat64Array } from "../packed/float64.ts";
import { GdPackedInt32Array } from "../packed/int32.ts";
import { GdPackedInt64Array } from "../packed/int64.ts";
import { GdPackedStringArray } from "../packed/string.ts";
import { GdPackedVector2Array } from "../packed/vector2.ts";
import { GdPackedVector3Array } from "../packed/vector3.ts";
import { GdPackedVector4Array } from "../packed/vector4.ts";
import { GdArray } from "./array.ts";
import { GdDict } from "./dict.ts";
import { gdDoubleFromBytes, gdFloat32FromBytes, gdReadU32, gdUtf8DecodeBytes } from "./var-to-bytes.ts";
import type { GdKey, Variant } from "./types.ts";

export class GdVarBinaryReader {
  private readonly bytes: readonly number[];
  private position = 0;

  constructor(bytes: readonly number[]) {
    this.bytes = bytes;
  }

  get offset(): number {
    return this.position;
  }

  readU32(): number | undefined {
    const value = gdReadU32(this.bytes, this.position);
    if (value === undefined) return undefined;
    this.position += 4;
    return value;
  }

  readBytes(count: number): number[] | undefined {
    if (count < 0 || this.position + count > this.bytes.length) return undefined;
    const slice = this.bytes.slice(this.position, this.position + count);
    this.position += count;
    return slice;
  }

  readString(): string | undefined {
    const length = this.readU32();
    if (length === undefined) return undefined;
    const data = this.readBytes(length);
    if (data === undefined) return undefined;
    const pad = (4 - (length % 4)) % 4;
    const padding = this.readBytes(pad);
    if (padding === undefined) return undefined;
    return gdUtf8DecodeBytes(data);
  }

  readFloat32(): number | undefined {
    const value = gdFloat32FromBytes(this.bytes, this.position);
    if (value === undefined) return undefined;
    this.position += 4;
    return value;
  }

  readFloat64(): number | undefined {
    const value = gdDoubleFromBytes(this.bytes, this.position);
    if (value === undefined) return undefined;
    this.position += 8;
    return value;
  }

  readSigned32(): number | undefined {
    const value = this.readU32();
    if (value === undefined) return undefined;
    return value >= 0x80000000 ? value - 4294967296 : value;
  }

  readContainerType(kind: number): string | number | undefined {
    if (kind === 0) return 0;
    if (kind === 1) {
      return this.readU32();
    }
    if (kind === 2 || kind === 3) {
      const text = this.readString();
      return text === undefined ? undefined : text;
    }
    return undefined;
  }

  decode(): Variant | undefined {
    const header = this.readU32();
    if (header === undefined) return undefined;
    const type = header & 0xff;
    if (type === 0) {
      return { kind: "null" };
    }
    if (type === 1) {
      const value = this.readU32();
      if (value === undefined) return undefined;
      return { kind: "bool", value: value !== 0 };
    }
    if (type === 2) {
      if ((header & 0x10000) !== 0) {
        const low = this.readU32();
        const high = this.readU32();
        if (low === undefined || high === undefined) return undefined;
        let value: number;
        if (high >= 0x80000000) {
          value = (high - 4294967296) * 4294967296 + low;
        } else {
          value = high * 4294967296 + low;
        }
        if (!Number.isSafeInteger(value)) {
          throw new RangeError("bytes_to_var integer is outside the safe integer range");
        }
        return { kind: "int", value };
      }
      const value = this.readU32();
      if (value === undefined) return undefined;
      return { kind: "int", value: value >= 0x80000000 ? value - 4294967296 : value };
    }
    if (type === 3) {
      if ((header & 0x10000) !== 0) {
        const value = gdDoubleFromBytes(this.bytes, this.position);
        if (value === undefined) return undefined;
        this.position += 8;
        return { kind: "float", value };
      }
      const value = gdFloat32FromBytes(this.bytes, this.position);
      if (value === undefined) return undefined;
      this.position += 4;
      return { kind: "float", value };
    }
    if (type === 4) {
      const text = this.readString();
      if (text === undefined) return undefined;
      return { kind: "string", value: text };
    }
    if (type === 5) {
      const x = this.readFloat32();
      const y = this.readFloat32();
      if (x === undefined || y === undefined) return undefined;
      return { kind: "vector2", value: new GdVector2(x, y) };
    }
    if (type === 6) {
      const x = this.readSigned32();
      const y = this.readSigned32();
      if (x === undefined || y === undefined) return undefined;
      return { kind: "vector2i", value: new GdVector2i(x, y) };
    }
    if (type === 7) {
      const x = this.readFloat32();
      const y = this.readFloat32();
      const w = this.readFloat32();
      const h = this.readFloat32();
      if (x === undefined || y === undefined || w === undefined || h === undefined) return undefined;
      return { kind: "rect2", value: new GdRect2(x, y, w, h) };
    }
    if (type === 8) {
      const x = this.readSigned32();
      const y = this.readSigned32();
      const w = this.readSigned32();
      const h = this.readSigned32();
      if (x === undefined || y === undefined || w === undefined || h === undefined) return undefined;
      return { kind: "rect2i", value: new GdRect2i(x, y, w, h) };
    }
    if (type === 9) {
      const x = this.readFloat32();
      const y = this.readFloat32();
      const z = this.readFloat32();
      if (x === undefined || y === undefined || z === undefined) return undefined;
      return { kind: "vector3", value: new GdVector3(x, y, z) };
    }
    if (type === 10) {
      const x = this.readSigned32();
      const y = this.readSigned32();
      const z = this.readSigned32();
      if (x === undefined || y === undefined || z === undefined) return undefined;
      return { kind: "vector3i", value: new GdVector3i(x, y, z) };
    }
    if (type === 12) {
      const x = this.readFloat32();
      const y = this.readFloat32();
      const z = this.readFloat32();
      const w = this.readFloat32();
      if (x === undefined || y === undefined || z === undefined || w === undefined) return undefined;
      return { kind: "vector4", value: new GdVector4(x, y, z, w) };
    }
    if (type === 13) {
      const x = this.readSigned32();
      const y = this.readSigned32();
      const z = this.readSigned32();
      const w = this.readSigned32();
      if (x === undefined || y === undefined || z === undefined || w === undefined) return undefined;
      return { kind: "vector4i", value: new GdVector4i(x, y, z, w) };
    }
    if (type === 14) {
      const x = this.readFloat32();
      const y = this.readFloat32();
      const z = this.readFloat32();
      const d = this.readFloat32();
      if (x === undefined || y === undefined || z === undefined || d === undefined) return undefined;
      return { kind: "plane", value: new GdPlane(x, y, z, d) };
    }
    if (type === 15) {
      const x = this.readFloat32();
      const y = this.readFloat32();
      const z = this.readFloat32();
      const w = this.readFloat32();
      if (x === undefined || y === undefined || z === undefined || w === undefined) return undefined;
      return { kind: "quaternion", value: new GdQuaternion(x, y, z, w) };
    }
    if (type === 20) {
      const r = this.readFloat32();
      const g = this.readFloat32();
      const b = this.readFloat32();
      const a = this.readFloat32();
      if (r === undefined || g === undefined || b === undefined || a === undefined) return undefined;
      return { kind: "color", value: new GdColor(r, g, b, a) };
    }
    if (type === 29) {
      const count = this.readU32();
      if (count === undefined) return undefined;
      const pad = (4 - (count % 4)) % 4;
      const data = this.readBytes(count + pad);
      if (data === undefined) return undefined;
      return { kind: "packed", packedKind: "byte", value: new GdPackedByteArray(data.slice(0, count)) };
    }
    if (type === 30) {
      const count = this.readU32();
      if (count === undefined) return undefined;
      const items: number[] = [];
      for (let index = 0; index < count; index += 1) {
        const item = this.readSigned32();
        if (item === undefined) return undefined;
        items.push(item);
      }
      return { kind: "packed", packedKind: "int32", value: new GdPackedInt32Array(items) };
    }
    if (type === 31) {
      const count = this.readU32();
      if (count === undefined) return undefined;
      const items: number[] = [];
      for (let index = 0; index < count; index += 1) {
        const low = this.readU32();
        const high = this.readU32();
        if (low === undefined || high === undefined) return undefined;
        const value = high >= 0x80000000 ? (high - 4294967296) * 4294967296 + low : high * 4294967296 + low;
        if (!Number.isSafeInteger(value)) {
          throw new RangeError("bytes_to_var integer is outside the safe integer range");
        }
        items.push(value);
      }
      return { kind: "packed", packedKind: "int64", value: new GdPackedInt64Array(items) };
    }
    if (type === 32) {
      const count = this.readU32();
      if (count === undefined) return undefined;
      const items: number[] = [];
      for (let index = 0; index < count; index += 1) {
        const item = this.readFloat32();
        if (item === undefined) return undefined;
        items.push(item);
      }
      return { kind: "packed", packedKind: "float32", value: new GdPackedFloat32Array(items) };
    }
    if (type === 33) {
      const count = this.readU32();
      if (count === undefined) return undefined;
      const items: number[] = [];
      for (let index = 0; index < count; index += 1) {
        const item = this.readFloat64();
        if (item === undefined) return undefined;
        items.push(item);
      }
      return { kind: "packed", packedKind: "float64", value: new GdPackedFloat64Array(items) };
    }
    if (type === 34) {
      const count = this.readU32();
      if (count === undefined) return undefined;
      const items: string[] = [];
      for (let index = 0; index < count; index += 1) {
        const length = this.readU32();
        if (length === undefined) return undefined;
        const data = this.readBytes(length);
        if (data === undefined) return undefined;
        const pad = (4 - (length % 4)) % 4;
        const padding = this.readBytes(pad);
        if (padding === undefined) return undefined;
        items.push(gdUtf8DecodeBytes(data.slice(0, Math.max(0, length - 1))));
      }
      return { kind: "packed", packedKind: "string", value: new GdPackedStringArray(items) };
    }
    if (type === 35) {
      const count = this.readU32();
      if (count === undefined) return undefined;
      const items: GdVector2[] = [];
      for (let index = 0; index < count; index += 1) {
        const x = this.readFloat32();
        const y = this.readFloat32();
        if (x === undefined || y === undefined) return undefined;
        items.push(new GdVector2(x, y));
      }
      return { kind: "packed", packedKind: "vector2", value: new GdPackedVector2Array(items) };
    }
    if (type === 36) {
      const count = this.readU32();
      if (count === undefined) return undefined;
      const items: GdVector3[] = [];
      for (let index = 0; index < count; index += 1) {
        const x = this.readFloat32();
        const y = this.readFloat32();
        const z = this.readFloat32();
        if (x === undefined || y === undefined || z === undefined) return undefined;
        items.push(new GdVector3(x, y, z));
      }
      return { kind: "packed", packedKind: "vector3", value: new GdPackedVector3Array(items) };
    }
    if (type === 37) {
      const count = this.readU32();
      if (count === undefined) return undefined;
      const items: GdColor[] = [];
      for (let index = 0; index < count; index += 1) {
        const r = this.readFloat32();
        const g = this.readFloat32();
        const b = this.readFloat32();
        const a = this.readFloat32();
        if (r === undefined || g === undefined || b === undefined || a === undefined) return undefined;
        items.push(new GdColor(r, g, b, a));
      }
      return { kind: "packed", packedKind: "color", value: new GdPackedColorArray(items) };
    }
    if (type === 38) {
      const count = this.readU32();
      if (count === undefined) return undefined;
      const items: GdVector4[] = [];
      for (let index = 0; index < count; index += 1) {
        const x = this.readFloat32();
        const y = this.readFloat32();
        const z = this.readFloat32();
        const w = this.readFloat32();
        if (x === undefined || y === undefined || z === undefined || w === undefined) return undefined;
        items.push(new GdVector4(x, y, z, w));
      }
      return { kind: "packed", packedKind: "vector4", value: new GdPackedVector4Array(items) };
    }
    if (type === 28) {
      const kindBits = (header >>> 16) & 3;
      const elementType = this.readContainerType(kindBits);
      if (elementType === undefined) return undefined;
      if (typeof elementType !== "number") return undefined;
      const count = this.readU32();
      if (count === undefined) return undefined;
      const items: Variant[] = [];
      for (let index = 0; index < count; index += 1) {
        const item = this.decode();
        if (item === undefined) return undefined;
        items.push(item);
      }
      return { kind: "array", value: new GdArray(items, "Variant") };
    }
    if (type === 27) {
      const keyKindBits = (header >>> 16) & 3;
      const valueKindBits = (header >>> 18) & 3;
      const keyType = this.readContainerType(keyKindBits);
      if (keyType === undefined) return undefined;
      if (typeof keyType !== "number") return undefined;
      const valueType = this.readContainerType(valueKindBits);
      if (valueType === undefined) return undefined;
      if (typeof valueType !== "number") return undefined;
      const count = this.readU32();
      if (count === undefined) return undefined;
      const entries: [GdKey, Variant][] = [];
      for (let index = 0; index < count; index += 1) {
        const key = this.decode();
        if (key === undefined) return undefined;
        let parsedKey: GdKey;
        if (key.kind === "string") parsedKey = key.value;
        else if (key.kind === "int") parsedKey = key.value;
        else return undefined;
        const value = this.decode();
        if (value === undefined) return undefined;
        entries.push([parsedKey, value]);
      }
      return { kind: "dict", value: new GdDict(entries, "Variant") };
    }
    return undefined;
  }
}

export function gdBytesToVar(data: GdPackedByteArray): Variant {
  const reader = new GdVarBinaryReader(data.values());
  const value = reader.decode();
  if (value === undefined) {
    return { kind: "null" };
  }
  return value;
}
