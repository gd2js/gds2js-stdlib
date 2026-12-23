import { gdFormatBool, gdFormatFloat, gdFormatInt, gdFormatNull, gdIntAdd, gdRandi, gdStringHash, gdStringReplace, gdStringToUtf8Buffer, type Host } from "@gds2js/runtime";
import {
  GdColor,
  GdPlane,
  GdQuaternion,
  GdRect2,
  GdRect2i,
  GdVector2,
  GdVector2i,
  GdVector3,
  GdVector3i,
  GdVector4,
  GdVector4i,
} from "./math.ts";

export type GdKey = number | string;

export type Variant =
  | { readonly kind: "int"; readonly value: number }
  | { readonly kind: "float"; readonly value: number }
  | { readonly kind: "string"; readonly value: string }
  | { readonly kind: "bool"; readonly value: boolean }
  | { readonly kind: "null" }
  | { readonly kind: "vector2"; readonly value: GdVector2 }
  | { readonly kind: "vector2i"; readonly value: GdVector2i }
  | { readonly kind: "vector3"; readonly value: GdVector3 }
  | { readonly kind: "vector3i"; readonly value: GdVector3i }
  | { readonly kind: "vector4"; readonly value: GdVector4 }
  | { readonly kind: "vector4i"; readonly value: GdVector4i }
  | { readonly kind: "rect2"; readonly value: GdRect2 }
  | { readonly kind: "rect2i"; readonly value: GdRect2i }
  | { readonly kind: "color"; readonly value: GdColor }
  | { readonly kind: "plane"; readonly value: GdPlane }
  | { readonly kind: "quaternion"; readonly value: GdQuaternion }
  | { readonly kind: "array"; readonly value: GdArray }
  | { readonly kind: "dict"; readonly value: GdDict }
  | {
      readonly kind: "json";
      readonly printValue: string;
      readonly jsonValue: string;
      readonly rawValue: GdElement | GdArray | GdDict;
    }
  | {
      readonly kind: "packed";
      readonly packedKind: string;
      readonly value:
        | GdPackedByteArray
        | GdPackedInt32Array
        | GdPackedInt64Array
        | GdPackedFloat32Array
        | GdPackedFloat64Array
        | GdPackedStringArray
        | GdPackedVector2Array
        | GdPackedVector3Array
        | GdPackedVector4Array
        | GdPackedColorArray;
    };

export type GdElement = number | string | boolean | null | Variant | GdArray | GdDict;

function gdQuoteString(value: string): string {
  return JSON.stringify(value).replace(/'/g, "\\'");
}

function gdKeyToPrint(key: GdKey): string {
  return typeof key === "string" ? gdQuoteString(key) : String(key);
}

function gdElementToPrint(value: GdElement | GdArray | GdDict, quoteStrings: boolean): string {
  if (value === null) {
    return gdFormatNull();
  }
  if (typeof value === "number") {
    return gdFormatInt(value);
  }
  if (typeof value === "string") {
    return quoteStrings ? gdQuoteString(value) : value;
  }
  if (typeof value === "boolean") {
    return gdFormatBool(value);
  }
  if (value instanceof GdArray) {
    return value.toPrintString();
  }
  if (value instanceof GdDict) {
    return value.toPrintString();
  }
  if (value.kind === "string") {
    return quoteStrings ? gdQuoteString(value.value) : value.value;
  }
  return variantToPrint(value);
}

export function gdValueToPrint(value: GdElement | GdArray | GdDict): string {
  return gdElementToPrint(value, false);
}

function gdCopyElement(value: GdElement, deep: boolean): GdElement {
  if (!deep) return value;
  if (value instanceof GdArray) {
    return new GdArray(value.values().map((item) => gdCopyElement(item, true)), value.elementKind);
  }
  if (value instanceof GdDict) {
    return new GdDict(
      value.keys().map((key) => [key, gdCopyElement(value.get(key), true)] as const),
      value.valueKind,
    );
  }
  return value;
}

export class GdArray {
  private readonly items: GdElement[];
  readonly elementKind: string | undefined;

  constructor(items: readonly GdElement[] = [], elementKind: string | undefined = undefined) {
    this.items = [...items];
    this.elementKind = elementKind;
    if (elementKind !== undefined) {
      for (const item of items) {
        this.assertElement(item);
      }
    }
  }

  private normalizeIndex(index: number): number {
    const normalized = index < 0 ? this.items.length + index : index;
    if (!Number.isInteger(normalized) || normalized < 0 || normalized >= this.items.length) {
      throw new RangeError("array index out of range");
    }
    return normalized;
  }

  private assertElement(value: GdElement): void {
    if (this.elementKind === undefined) {
      return;
    }
    switch (this.elementKind) {
      case "int":
        if (typeof value !== "number" || !Number.isInteger(value)) {
          throw new TypeError("Array[int] only accepts int values");
        }
        return;
      case "float":
        if (typeof value !== "number") {
          throw new TypeError("Array[float] only accepts float values");
        }
        return;
      case "String":
        if (typeof value !== "string") {
          throw new TypeError("Array[String] only accepts String values");
        }
        return;
      case "bool":
        if (typeof value !== "boolean") {
          throw new TypeError("Array[bool] only accepts bool values");
        }
        return;
      case "null":
        if (value !== null) {
          throw new TypeError("Array[null] only accepts null");
        }
        return;
      case "Variant":
        return;
      default:
        throw new TypeError(`unsupported element kind '${this.elementKind}'`);
    }
  }

  private defaultValue(): GdElement {
    switch (this.elementKind) {
      case "int":
      case "float":
        return 0;
      case "String":
        return "";
      case "bool":
        return false;
      case "null":
      case "Variant":
      case undefined:
        return null;
      default:
        throw new TypeError(`unsupported element kind '${this.elementKind}'`);
    }
  }

  private compareElements(left: GdElement, right: GdElement): number {
    switch (this.elementKind) {
      case "int":
      case "float":
        return Number(left) - Number(right);
      case "String": {
        const first = String(left);
        const second = String(right);
        return first < second ? -1 : first > second ? 1 : 0;
      }
      default:
        throw new TypeError(`Array.sort is not supported for '${String(this.elementKind)}'`);
    }
  }

  get(index: number): GdElement {
    const value = this.items[this.normalizeIndex(index)];
    if (value === undefined) {
      throw new RangeError("array index out of range");
    }
    return value;
  }

  set(index: number, value: GdElement): void {
    this.assertElement(value);
    this.items[this.normalizeIndex(index)] = value;
  }

  append(value: GdElement): void {
    this.assertElement(value);
    this.items.push(value);
  }

  pushFront(value: GdElement): void {
    this.assertElement(value);
    this.items.unshift(value);
  }

  popFront(): GdElement {
    if (this.items.length === 0) throw new RangeError("array is empty");
    const value = this.items.shift();
    if (value === undefined) throw new RangeError("array is empty");
    return value;
  }

  insert(position: number, value: GdElement): number {
    if (!Number.isInteger(position)) throw new TypeError("Array.insert expects an int position");
    this.assertElement(value);
    const index = Math.max(0, Math.min(position, this.items.length));
    this.items.splice(index, 0, value);
    return 0;
  }

  removeAt(position: number): void {
    this.items.splice(this.normalizeIndex(position), 1);
  }

  fill(value: GdElement): void {
    this.assertElement(value);
    this.items.fill(value);
  }

  resize(size: number): number {
    if (!Number.isInteger(size) || size < 0) throw new RangeError("Array.resize expects a non-negative int");
    if (size < this.items.length) {
      this.items.length = size;
      return 0;
    }
    while (this.items.length < size) {
      this.items.push(this.defaultValue());
    }
    return 0;
  }

  count(value: GdElement): number {
    return this.items.filter((item) => item === value).length;
  }

  rfind(value: GdElement, from = -1): number {
    if (!Number.isInteger(from)) throw new TypeError("Array.rfind expects an int from index");
    if (this.items.length === 0) return -1;
    const offset = from < 0 ? this.items.length + from : from;
    const start = offset < 0 || offset >= this.items.length ? this.items.length - 1 : offset;
    for (let index = start; index >= 0; index -= 1) {
      if (this.items[index] === value) return index;
    }
    return -1;
  }

  slice(begin: number, end = 2147483647, step = 1, deep = false): GdArray {
    if (!Number.isInteger(begin) || !Number.isInteger(end) || !Number.isInteger(step)) {
      throw new TypeError("Array.slice expects int indices");
    }
    if (step === 0) throw new RangeError("Array.slice step cannot be zero");
    const length = this.items.length;
    const normalize = (index: number): number => (index < 0 ? Math.max(0, length + index) : Math.min(index, length));
    const start = normalize(begin);
    const stop = normalize(end);
    const result: GdElement[] = [];
    if (step > 0) {
      for (let index = start; index < stop; index += step) {
        const item = this.items[index];
        if (item !== undefined) result.push(gdCopyElement(item, deep));
      }
    } else {
      for (let index = start; index > stop; index += step) {
        const item = this.items[index];
        if (item !== undefined) result.push(gdCopyElement(item, deep));
      }
    }
    return new GdArray(result, this.elementKind);
  }

  duplicate(deep = false): GdArray {
    return new GdArray(
      this.items.map((item) => gdCopyElement(item, deep)),
      this.elementKind,
    );
  }

  appendArray(other: GdArray): void {
    for (const item of other.values()) {
      this.assertElement(item);
      this.items.push(item);
    }
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  all<T extends GdElement>(predicate: (value: T) => boolean): boolean {
    for (const item of this.items) {
      const result = predicate(item as T);
      if (typeof result !== "boolean") throw new TypeError("Array.all predicate must return bool");
      if (!result) return false;
    }
    return true;
  }

  any<T extends GdElement>(predicate: (value: T) => boolean): boolean {
    for (const item of this.items) {
      const result = predicate(item as T);
      if (typeof result !== "boolean") throw new TypeError("Array.any predicate must return bool");
      if (result) return true;
    }
    return false;
  }

  filter<T extends GdElement>(predicate: (value: T) => boolean): GdArray {
    const result: GdElement[] = [];
    for (const item of this.items) {
      const keep = predicate(item as T);
      if (typeof keep !== "boolean") throw new TypeError("Array.filter predicate must return bool");
      if (keep) result.push(item);
    }
    return new GdArray(result, this.elementKind);
  }

  map<T extends GdElement>(transform: (value: T) => GdElement): GdArray {
    const result = this.items.map((item) => transform(item as T));
    for (const item of result) this.assertElement(item);
    return new GdArray(result);
  }

  reduce<T extends GdElement>(callback: (accumulator: T, value: T) => T, initial: T): T {
    this.assertElement(initial);
    let accumulator = initial;
    for (const item of this.items) {
      accumulator = callback(accumulator, item as T);
      this.assertElement(accumulator);
    }
    return accumulator;
  }

  min(): GdElement {
    const first = this.items[0];
    if (first === undefined) throw new RangeError("array is empty");
    let result = first;
    for (const item of this.items.slice(1)) {
      if (this.compareElements(item, result) < 0) result = item;
    }
    return result;
  }

  max(): GdElement {
    const first = this.items[0];
    if (first === undefined) throw new RangeError("array is empty");
    let result = first;
    for (const item of this.items.slice(1)) {
      if (this.compareElements(item, result) > 0) result = item;
    }
    return result;
  }

  size(): number {
    return this.items.length;
  }

  has(value: GdElement): boolean {
    return this.items.includes(value);
  }

  front(): GdElement {
    const value = this.items[0];
    if (value === undefined) {
      throw new RangeError("array is empty");
    }
    return value;
  }

  back(): GdElement {
    const value = this.items[this.items.length - 1];
    if (value === undefined) {
      throw new RangeError("array is empty");
    }
    return value;
  }

  erase(value: GdElement): void {
    const index = this.items.findIndex((item) => item === value);
    if (index >= 0) {
      this.items.splice(index, 1);
    }
  }

  popBack(): GdElement {
    const value = this.items.pop();
    if (value === undefined) {
      throw new RangeError("array is empty");
    }
    return value;
  }

  sort(): void {
    this.items.sort((left, right) => this.compareElements(left, right));
  }

  bsearch(value: GdElement, before = true): number {
    let low = 0;
    let high = this.items.length;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      const item = this.items[middle] ?? null;
      if (before) {
        if (this.compareElements(item, value) < 0) low = middle + 1;
        else high = middle;
      } else {
        if (this.compareElements(value, item) < 0) high = middle;
        else low = middle + 1;
      }
    }
    return low;
  }

  bsearchCustom<T extends GdElement>(value: GdElement, comparator: (left: T, right: T) => boolean, before = true): number {
    let low = 0;
    let high = this.items.length;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      const item = this.items[middle] ?? null;
      if (before) {
        if (comparator(item as T, value as T)) low = middle + 1;
        else high = middle;
      } else {
        if (comparator(value as T, item as T)) high = middle;
        else low = middle + 1;
      }
    }
    return low;
  }

  sortCustom<T extends GdElement>(comparator: (left: T, right: T) => boolean): void {
    for (let index = 1; index < this.items.length; index += 1) {
      const current = this.items[index];
      if (current === undefined) continue;
      let position = index - 1;
      while (position >= 0) {
        const previous = this.items[position];
        if (previous === undefined || !comparator(current as T, previous as T)) break;
        this.items[position + 1] = previous;
        position -= 1;
      }
      this.items[position + 1] = current;
    }
  }

  pickRandom(): GdElement {
    if (this.items.length === 0) {
      throw new RangeError("can't take value from empty array");
    }
    const index = gdRandi() % this.items.length;
    const value = this.items[index];
    if (value === undefined) {
      throw new RangeError("can't take value from empty array");
    }
    return value;
  }

  shuffle(): void {
    const count = this.items.length;
    for (let index = count - 1; index >= 1; index -= 1) {
      const swapIndex = gdRandi() % (index + 1);
      const left = this.items[index];
      const right = this.items[swapIndex];
      if (left === undefined || right === undefined) continue;
      this.items[index] = right;
      this.items[swapIndex] = left;
    }
  }

  clear(): void {
    this.items.length = 0;
  }

  values(): readonly GdElement[] {
    return [...this.items];
  }

  toPrintString(): string {
    const parts = this.items.map((item) =>
      this.elementKind === "float" && typeof item === "number" ? gdFormatFloat(item) : gdElementToPrint(item, true),
    );
    return `[${parts.join(", ")}]`;
  }
}

export class GdDict {
  private readonly map = new Map<GdKey, GdElement>();
  readonly valueKind: string | undefined;

  constructor(entries: readonly (readonly [GdKey, GdElement])[] = [], valueKind: string | undefined = undefined) {
    this.valueKind = valueKind;
    for (const [key, value] of entries) {
      this.map.set(key, value);
    }
  }

  get(key: GdKey, defaultValue: GdElement = null): GdElement {
    if (!this.map.has(key)) return defaultValue;
    const value = this.map.get(key);
    return value === undefined ? defaultValue : value;
  }

  set(key: GdKey, value: GdElement): void {
    this.map.set(key, value);
  }

  has(key: GdKey): boolean {
    return this.map.has(key);
  }

  keys(): readonly GdKey[] {
    return [...this.map.keys()];
  }

  values(): GdArray {
    return new GdArray([...this.map.values()], this.valueKind);
  }

  size(): number {
    return this.map.size;
  }

  erase(key: GdKey): boolean {
    return this.map.delete(key);
  }

  isEmpty(): boolean {
    return this.map.size === 0;
  }

  merge(other: GdDict, overwrite = false): void {
    for (const key of other.keys()) {
      if (overwrite || !this.map.has(key)) {
        const value = other.get(key);
        this.map.set(key, value);
      }
    }
  }

  hasAll(keys: GdArray): boolean {
    return keys.values().every((key) => (typeof key === "string" || typeof key === "number") && this.map.has(key));
  }

  findKey(value: GdElement): GdElement {
    for (const key of this.keys()) {
      if (this.map.get(key) === value) return key;
    }
    return null;
  }

  duplicate(deep = false): GdDict {
    return new GdDict(
      this.keys().map((key) => [key, gdCopyElement(this.get(key), deep)] as const),
      this.valueKind,
    );
  }

  duplicateDeep(deepSubresourcesMode = 1): GdDict {
    void deepSubresourcesMode;
    return this.duplicate(true);
  }

  getOrAdd(key: GdKey, defaultValue: GdElement): GdElement {
    if (this.map.has(key)) {
      const existing = this.map.get(key);
      if (existing !== undefined) return existing;
    }
    this.map.set(key, defaultValue);
    return defaultValue;
  }

  merged(other: GdDict, overwrite = false): GdDict {
    const result = this.duplicate();
    result.merge(other, overwrite);
    return result;
  }

  recursiveEqual(other: GdDict, recursionCount: number): boolean {
    if (recursionCount > 1024) {
      return true;
    }
    if (this.map.size !== other.map.size) {
      return false;
    }
    for (const key of this.keys()) {
      if (!other.map.has(key)) return false;
      if (this.map.get(key) !== other.map.get(key)) return false;
    }
    return true;
  }

  clear(): void {
    this.map.clear();
  }

  toPrintString(): string {
    const parts = this.keys().map((key) => {
      const value = this.get(key);
      const rendered = this.valueKind === "float" && typeof value === "number" ? gdFormatFloat(value) : gdElementToPrint(value, true);
      return `${gdKeyToPrint(key)}: ${rendered}`;
    });
    return `{ ${parts.join(", ")} }`;
  }
}

export type GdPackedKind = "string" | "int32" | "float32" | "byte" | "int64" | "float64";

function gdPackedIndex(length: number, index: number, label: string): number {
  const normalized = index < 0 ? length + index : index;
  if (!Number.isInteger(normalized) || normalized < 0 || normalized >= length) {
    throw new RangeError(`${label} index out of range`);
  }
  return normalized;
}

function gdPackedSliceStart(length: number, index: number): number {
  return index < 0 ? Math.max(0, length + index) : Math.min(index, length);
}

function gdPackedBsearch(length: number, compare: (index: number) => number, before: boolean): number {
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

function gdPackedPrint(parts: readonly string[]): string {
  return `[${parts.join(", ")}]`;
}

function gdUtf8Bytes(text: string): number[] {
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

function gdInt32ToBytes(value: number): number[] {
  const bits = value >>> 0;
  return [bits & 0xff, (bits >>> 8) & 0xff, (bits >>> 16) & 0xff, (bits >>> 24) & 0xff];
}

function gdFloat32ToBytes(value: number): number[] {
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

function gdFloat32FromBits(bits: number): number {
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

function gdUtf8Decode(bytes: readonly number[]): string {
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

function gdPackedStringOf(value: GdElement): string {
  if (typeof value !== "string") throw new TypeError("PackedStringArray only accepts String values");
  return value;
}

function gdPackedInt32Of(value: GdElement): number {
  if (typeof value !== "number") throw new TypeError("PackedInt32Array only accepts int values");
  return Math.trunc(value) | 0;
}

function gdPackedFloat32Of(value: GdElement): number {
  if (typeof value !== "number") throw new TypeError("PackedFloat32Array only accepts int or float values");
  return Math.fround(value);
}

function gdPackedByteOf(value: GdElement): number {
  if (typeof value !== "number") throw new TypeError("PackedByteArray only accepts int values");
  return Math.trunc(value) & 0xff;
}

function gdPackedInt64Of(value: GdElement): number {
  if (typeof value !== "number") throw new TypeError("PackedInt64Array only accepts int values");
  const truncated = Math.trunc(value);
  if (!Number.isSafeInteger(truncated)) {
    throw new RangeError("PackedInt64Array value is outside the safe integer range");
  }
  return truncated;
}

function gdPackedFloat64Of(value: GdElement): number {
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

function gdInt64ToBytes(value: number): number[] {
  const low = ((value % 4294967296) + 4294967296) % 4294967296;
  const high = Math.floor(value / 4294967296);
  return [...gdUint32Bytes(low), ...gdUint32Bytes(high)];
}

function gdFloat64ToBytes(value: number): number[] {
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


function gdFormatElement(value: GdElement, kind: string | undefined): string {
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number") {
    return kind === "float" ? gdFormatFloat(value) : gdFormatInt(value);
  }
  if (typeof value === "boolean") {
    return gdFormatBool(value);
  }
  if (value === null) {
    return gdFormatNull();
  }
  if (value instanceof GdArray) {
    return value.toPrintString();
  }
  if (value instanceof GdDict) {
    return value.toPrintString();
  }
  return variantToPrint(value);
}

function gdStringReplacFirst(template: string, needle: string, replacement: string): string {
  if (needle.length === 0) {
    return replacement + template;
  }
  const at = template.indexOf(needle);
  if (at < 0) {
    return template;
  }
  return template.slice(0, at) + replacement + template.slice(at + needle.length);
}

export function gdStringFormat(template: string, values: GdArray | GdDict, placeholder = "{_}"): string {
  let result = template;
  if (values instanceof GdArray) {
    const items = values.values();
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index] ?? null;
      const rendered = gdFormatElement(item, values.elementKind);
      if (placeholder.includes("_")) {
        const needle = placeholder.split("_").join(String(index));
        result = gdStringReplace(result, needle, rendered);
      } else {
        result = gdStringReplacFirst(result, placeholder, rendered);
      }
    }
    return result;
  }
  for (const key of values.keys()) {
    const rendered = gdFormatElement(values.get(key), values.valueKind);
    const keyText = typeof key === "number" ? gdFormatInt(key) : key;
    const needle = placeholder.split("_").join(keyText);
    result = gdStringReplace(result, needle, rendered);
  }
  return result;
}

function gdVariantFloatText(value: number): string {
  if (Number.isNaN(value)) {
    return "nan";
  }
  if (value === Number.POSITIVE_INFINITY) {
    return "inf";
  }
  if (value === Number.NEGATIVE_INFINITY) {
    return "inf_neg";
  }
  if (value === 0) {
    return "0.0";
  }
  const negative = value < 0;
  const abs = negative ? -value : value;
  const text = String(abs);
  let mantissa = text;
  let exponentPart = 0;
  const eIndex = text.indexOf("e");
  if (eIndex >= 0) {
    mantissa = text.slice(0, eIndex);
    exponentPart = Number(text.slice(eIndex + 1));
  }
  const dotIndex = mantissa.indexOf(".");
  const intPart = dotIndex >= 0 ? mantissa.slice(0, dotIndex) : mantissa;
  const fracPart = dotIndex >= 0 ? mantissa.slice(dotIndex + 1) : "";
  let digits = intPart + fracPart;
  let leadingZeros = 0;
  while (leadingZeros < digits.length - 1 && digits.charAt(leadingZeros) === "0") {
    leadingZeros += 1;
  }
  digits = digits.slice(leadingZeros);
  const decimalExponent = intPart.length - 1 - leadingZeros + exponentPart;
  let body: string;
  if (decimalExponent < -4 || decimalExponent >= 15) {
    let trimmed = digits;
    while (trimmed.length > 1 && trimmed.charAt(trimmed.length - 1) === "0") {
      trimmed = trimmed.slice(0, trimmed.length - 1);
    }
    const head = trimmed.charAt(0);
    const tail = trimmed.slice(1);
    const exponentSign = decimalExponent < 0 ? "-" : "+";
    let exponentDigits = String(Math.abs(decimalExponent));
    while (exponentDigits.length < 2) {
      exponentDigits = "0" + exponentDigits;
    }
    body = (tail.length > 0 ? head + "." + tail : head) + "e" + exponentSign + exponentDigits;
  } else if (decimalExponent >= digits.length - 1) {
    body = digits + "0".repeat(decimalExponent - (digits.length - 1));
  } else if (decimalExponent >= 0) {
    body = digits.slice(0, decimalExponent + 1) + "." + digits.slice(decimalExponent + 1);
  } else {
    body = "0." + "0".repeat(-decimalExponent - 1) + digits;
  }
  const result = negative ? "-" + body : body;
  if (!result.includes(".") && !result.includes("e") && !result.includes("E")) {
    return result + ".0";
  }
  return result;
}

function gdFloat32SciText(value: number): string {
  const f = Math.fround(value);
  if (Number.isNaN(f)) {
    return "nan";
  }
  if (f === Number.POSITIVE_INFINITY) {
    return "inf";
  }
  if (f === Number.NEGATIVE_INFINITY) {
    return "-inf";
  }
  if (f === 0) {
    return "0";
  }
  const negative = f < 0;
  const abs = negative ? -f : f;
  let chosen = "";
  for (let precision = 1; precision <= 9; precision += 1) {
    const candidate = abs.toPrecision(precision);
    if (Math.fround(Number(candidate)) === abs) {
      chosen = candidate;
      break;
    }
  }
  if (chosen.length === 0) {
    chosen = abs.toPrecision(9);
  }
  let mantissa = chosen;
  let exponentPart = 0;
  const eIndex = chosen.indexOf("e");
  if (eIndex >= 0) {
    mantissa = chosen.slice(0, eIndex);
    exponentPart = Number(chosen.slice(eIndex + 1));
  }
  const dotIndex = mantissa.indexOf(".");
  const intPart = dotIndex >= 0 ? mantissa.slice(0, dotIndex) : mantissa;
  const fracPart = dotIndex >= 0 ? mantissa.slice(dotIndex + 1) : "";
  let digits = intPart + fracPart;
  let leadingZeros = 0;
  while (leadingZeros < digits.length - 1 && digits.charAt(leadingZeros) === "0") {
    leadingZeros += 1;
  }
  digits = digits.slice(leadingZeros);
  while (digits.length > 1 && digits.charAt(digits.length - 1) === "0") {
    digits = digits.slice(0, digits.length - 1);
  }
  const decimalExponent = intPart.length - 1 - leadingZeros + exponentPart;
  let body: string;
  if (decimalExponent < -4 || decimalExponent >= 15) {
    const head = digits.charAt(0);
    const tail = digits.slice(1);
    const exponentSign = decimalExponent < 0 ? "-" : "+";
    let exponentDigits = String(Math.abs(decimalExponent));
    while (exponentDigits.length < 2) {
      exponentDigits = "0" + exponentDigits;
    }
    body = (tail.length > 0 ? head + "." + tail : head) + "e" + exponentSign + exponentDigits;
  } else if (decimalExponent >= digits.length - 1) {
    body = digits + "0".repeat(decimalExponent - (digits.length - 1));
  } else if (decimalExponent >= 0) {
    body = digits.slice(0, decimalExponent + 1) + "." + digits.slice(decimalExponent + 1);
  } else {
    body = "0." + "0".repeat(-decimalExponent - 1) + digits;
  }
  return negative ? "-" + body : body;
}

function gdEscapeMultiline(value: string): string {
  let escaped = value.split("\\").join("\\\\");
  escaped = escaped.split('"').join('\\"');
  return escaped;
}

function gdDoubleSciText(value: number): string {
  if (Number.isNaN(value)) {
    return "nan";
  }
  if (value === Number.POSITIVE_INFINITY) {
    return "inf";
  }
  if (value === Number.NEGATIVE_INFINITY) {
    return "-inf";
  }
  if (value === 0) {
    return "0";
  }
  const text = gdVariantFloatText(value);
  return text.endsWith(".0") ? text.slice(0, -2) : text;
}

function gdVarTypeName(kind: string): string {
  if (kind === "packed:byte") return "PackedByteArray";
  if (kind === "packed:int32") return "PackedInt32Array";
  if (kind === "packed:int64") return "PackedInt64Array";
  if (kind === "packed:float32") return "PackedFloat32Array";
  if (kind === "packed:float64") return "PackedFloat64Array";
  if (kind === "packed:string") return "PackedStringArray";
  if (kind === "packed:vector2") return "PackedVector2Array";
  if (kind === "packed:vector3") return "PackedVector3Array";
  if (kind === "packed:vector4") return "PackedVector4Array";
  if (kind === "packed:color") return "PackedColorArray";
  if (kind === "String") return "String";
  if (kind === "int") return "int";
  if (kind === "float") return "float";
  if (kind === "bool") return "bool";
  if (kind === "vector2") return "Vector2";
  if (kind === "vector2i") return "Vector2i";
  if (kind === "vector3") return "Vector3";
  if (kind === "vector3i") return "Vector3i";
  if (kind === "vector4") return "Vector4";
  if (kind === "vector4i") return "Vector4i";
  if (kind === "rect2") return "Rect2";
  if (kind === "rect2i") return "Rect2i";
  if (kind === "color") return "Color";
  if (kind === "plane") return "Plane";
  if (kind === "quaternion") return "Quaternion";
  return "Variant";
}

function gdVarFormatMath(kind: string, value: unknown): string | undefined {
  const f = gdFloat32SciText;
  if (kind === "vector2") {
    const v = value as GdVector2;
    return `Vector2(${f(v.x)}, ${f(v.y)})`;
  }
  if (kind === "vector2i") {
    const v = value as GdVector2i;
    return `Vector2i(${v.x}, ${v.y})`;
  }
  if (kind === "vector3") {
    const v = value as GdVector3;
    return `Vector3(${f(v.x)}, ${f(v.y)}, ${f(v.z)})`;
  }
  if (kind === "vector3i") {
    const v = value as GdVector3i;
    return `Vector3i(${v.x}, ${v.y}, ${v.z})`;
  }
  if (kind === "vector4") {
    const v = value as GdVector4;
    return `Vector4(${f(v.x)}, ${f(v.y)}, ${f(v.z)}, ${f(v.w)})`;
  }
  if (kind === "vector4i") {
    const v = value as GdVector4i;
    return `Vector4i(${v.x}, ${v.y}, ${v.z}, ${v.w})`;
  }
  if (kind === "rect2") {
    const r = value as GdRect2;
    const position = r.getPosition();
    const size = r.getSize();
    return `Rect2(${f(position.x)}, ${f(position.y)}, ${f(size.x)}, ${f(size.y)})`;
  }
  if (kind === "rect2i") {
    const r = value as GdRect2i;
    const position = r.getPosition();
    const size = r.getSize();
    return `Rect2i(${position.x}, ${position.y}, ${size.x}, ${size.y})`;
  }
  if (kind === "color") {
    const c = value as GdColor;
    return `Color(${f(c.r)}, ${f(c.g)}, ${f(c.b)}, ${f(c.a)})`;
  }
  if (kind === "plane") {
    const p = value as GdPlane;
    return `Plane(${f(p.normal.x)}, ${f(p.normal.y)}, ${f(p.normal.z)}, ${f(p.d)})`;
  }
  if (kind === "quaternion") {
    const q = value as GdQuaternion;
    return `Quaternion(${f(q.x)}, ${f(q.y)}, ${f(q.z)}, ${f(q.w)})`;
  }
  return undefined;
}

function gdVarFormatPacked(kind: string, value: unknown): string | undefined {
  if (!kind.startsWith("packed:")) {
    return undefined;
  }
  const packedKind = kind.slice(7);
  const f32 = gdFloat32SciText;
  const f64 = gdDoubleSciText;
  if (packedKind === "byte") {
    const items = (value as GdPackedByteArray).values();
    return `PackedByteArray(${items.join(", ")})`;
  }
  if (packedKind === "int32") {
    const items = (value as GdPackedInt32Array).values();
    return `PackedInt32Array(${items.join(", ")})`;
  }
  if (packedKind === "int64") {
    const items = (value as GdPackedInt64Array).values();
    return `PackedInt64Array(${items.join(", ")})`;
  }
  if (packedKind === "float32") {
    const items = (value as GdPackedFloat32Array).values();
    return `PackedFloat32Array(${items.map((item) => f32(item)).join(", ")})`;
  }
  if (packedKind === "float64") {
    const items = (value as GdPackedFloat64Array).values();
    return `PackedFloat64Array(${items.map((item) => f64(item)).join(", ")})`;
  }
  if (packedKind === "string") {
    const items = (value as GdPackedStringArray).values();
    return `PackedStringArray(${items.map((item) => '"' + gdEscapeMultiline(item) + '"').join(", ")})`;
  }
  if (packedKind === "vector2") {
    const parts: string[] = [];
    for (const item of (value as GdPackedVector2Array).values()) {
      parts.push(f32(item.x), f32(item.y));
    }
    return `PackedVector2Array(${parts.join(", ")})`;
  }
  if (packedKind === "vector3") {
    const parts: string[] = [];
    for (const item of (value as GdPackedVector3Array).values()) {
      parts.push(f32(item.x), f32(item.y), f32(item.z));
    }
    return `PackedVector3Array(${parts.join(", ")})`;
  }
  if (packedKind === "vector4") {
    const parts: string[] = [];
    for (const item of (value as GdPackedVector4Array).values()) {
      parts.push(f32(item.x), f32(item.y), f32(item.z), f32(item.w));
    }
    return `PackedVector4Array(${parts.join(", ")})`;
  }
  if (packedKind === "color") {
    const parts: string[] = [];
    for (const item of (value as GdPackedColorArray).values()) {
      parts.push(f32(item.r), f32(item.g), f32(item.b), f32(item.a));
    }
    return `PackedColorArray(${parts.join(", ")})`;
  }
  return undefined;
}

function gdFormatRawVariant(value: unknown): string {
  if (value instanceof GdArray) {
    return "[" + value.values().map((item) => gdFormatRawVariant(item)).join(", ") + "]";
  }
  if (value instanceof GdDict) {
    const keys = value.keys();
    if (keys.length === 0) {
      return "{}";
    }
    const entries = keys.map((key) => {
      const renderedKey = typeof key === "string" ? '"' + gdEscapeMultiline(key) + '"' : String(key);
      return `${renderedKey}: ${gdFormatRawVariant(value.get(key))}`;
    });
    return "{\n" + entries.join(",\n") + "\n}";
  }
  if (value !== null && typeof value === "object" && "kind" in value) {
    return gdFormatVariantConstruct(value as Variant);
  }
  if (typeof value === "string") {
    return '"' + gdEscapeMultiline(value) + '"';
  }
  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }
  if (typeof value === "number") {
    return Number.isInteger(value) ? gdFormatInt(value) : gdVariantFloatText(value);
  }
  return "null";
}

function gdFormatVariantConstruct(variant: Variant): string {
  if (variant.kind === "int") return gdFormatInt(variant.value);
  if (variant.kind === "float") return gdVariantFloatText(variant.value);
  if (variant.kind === "string") return '"' + gdEscapeMultiline(variant.value) + '"';
  if (variant.kind === "bool") return gdFormatBool(variant.value);
  if (variant.kind === "null") return "null";
  if (variant.kind === "vector2") return gdVarFormatMath("vector2", variant.value) ?? "null";
  if (variant.kind === "vector2i") return gdVarFormatMath("vector2i", variant.value) ?? "null";
  if (variant.kind === "vector3") return gdVarFormatMath("vector3", variant.value) ?? "null";
  if (variant.kind === "vector3i") return gdVarFormatMath("vector3i", variant.value) ?? "null";
  if (variant.kind === "vector4") return gdVarFormatMath("vector4", variant.value) ?? "null";
  if (variant.kind === "vector4i") return gdVarFormatMath("vector4i", variant.value) ?? "null";
  if (variant.kind === "rect2") return gdVarFormatMath("rect2", variant.value) ?? "null";
  if (variant.kind === "rect2i") return gdVarFormatMath("rect2i", variant.value) ?? "null";
  if (variant.kind === "color") return gdVarFormatMath("color", variant.value) ?? "null";
  if (variant.kind === "plane") return gdVarFormatMath("plane", variant.value) ?? "null";
  if (variant.kind === "quaternion") return gdVarFormatMath("quaternion", variant.value) ?? "null";
  if (variant.kind === "packed") {
    return gdVarFormatPacked(`packed:${variant.packedKind}`, variant.value) ?? "null";
  }
  if (variant.kind === "array" || variant.kind === "dict") {
    return gdFormatRawVariant(variant.value);
  }
  return gdFormatRawVariant(variant.rawValue);
}

function gdVarFormatByKind(kind: string, item: unknown): string {
  if (kind === "int") {
    return gdFormatInt(item as number);
  }
  if (kind === "float") {
    return gdVariantFloatText(item as number);
  }
  if (kind === "String") {
    return '"' + gdEscapeMultiline(item as string) + '"';
  }
  if (kind === "bool") {
    return gdFormatBool(item as boolean);
  }
  if (kind === "null") {
    return "null";
  }
  if (kind === "Variant") {
    if (item !== null && typeof item === "object" && "kind" in item) {
      return variantToPrint(item as Variant);
    }
    return gdValueToPrint(item as GdElement);
  }
  const packedText = gdVarFormatPacked(kind, item);
  if (packedText !== undefined) {
    return packedText;
  }
  const mathText = gdVarFormatMath(kind, item);
  if (mathText !== undefined) {
    return mathText;
  }
  return gdValueToPrint(item as GdElement);
}

export function gdVarToStr(value: unknown, kindSpec: string): string {
  if (kindSpec === "Variant") {
    return gdFormatVariantConstruct(value as Variant);
  }
  if (kindSpec === "int") {
    return gdFormatInt(value as number);
  }
  if (kindSpec === "float") {
    return gdVariantFloatText(value as number);
  }
  if (kindSpec === "String") {
    return '"' + gdEscapeMultiline(value as string) + '"';
  }
  if (kindSpec === "bool") {
    return gdFormatBool(value as boolean);
  }
  if (kindSpec === "null") {
    return "null";
  }
  if (kindSpec.startsWith("array:")) {
    const elementKind = kindSpec.slice(6);
    const array = value as GdArray;
    const parts = array.values().map((item) => gdVarFormatByKind(elementKind, item));
    return `Array[${gdVarTypeName(elementKind)}]([${parts.join(", ")}])`;
  }
  if (kindSpec.startsWith("dict:")) {
    const pieces = kindSpec.split(":");
    const keyKind = pieces[1] ?? "Variant";
    const valueKind = pieces[2] ?? "Variant";
    const dict = value as GdDict;
    const sorted = [...dict.keys()];
    sorted.sort((left, right) => {
      if (typeof left === "number" && typeof right === "number") {
        return left - right;
      }
      const ls = String(left);
      const rs = String(right);
      return ls < rs ? -1 : ls > rs ? 1 : 0;
    });
    const entries = sorted.map((key) => {
      const renderedKey = gdVarFormatByKind(keyKind, key);
      const renderedValue = gdVarFormatByKind(valueKind, dict.get(key));
      return `${renderedKey}: ${renderedValue}`;
    });
    const body = entries.length > 0 ? "{\n" + entries.join(",\n") + "\n}" : "{}";
    return `Dictionary[${gdVarTypeName(keyKind)}, ${gdVarTypeName(valueKind)}](${body})`;
  }
  return gdVarFormatByKind(kindSpec, value);
}

type GdPackedVariantValue =
  | GdPackedByteArray
  | GdPackedInt32Array
  | GdPackedInt64Array
  | GdPackedFloat32Array
  | GdPackedFloat64Array
  | GdPackedStringArray
  | GdPackedVector2Array
  | GdPackedVector3Array
  | GdPackedVector4Array
  | GdPackedColorArray;

function gdPackedConstruct(
  packedKind: string,
  numbers: readonly number[],
  strings: readonly string[],
): GdPackedVariantValue {
  if (packedKind === "byte") return new GdPackedByteArray(numbers);
  if (packedKind === "int32") return new GdPackedInt32Array(numbers);
  if (packedKind === "int64") return new GdPackedInt64Array(numbers);
  if (packedKind === "float32") return new GdPackedFloat32Array(numbers);
  if (packedKind === "float64") return new GdPackedFloat64Array(numbers);
  if (packedKind === "string") return new GdPackedStringArray(strings);
  if (packedKind === "vector2") {
    const items: GdVector2[] = [];
    for (let index = 0; index + 1 < numbers.length; index += 2) {
      items.push(new GdVector2(numbers[index] ?? 0, numbers[index + 1] ?? 0));
    }
    return new GdPackedVector2Array(items);
  }
  if (packedKind === "vector3") {
    const items: GdVector3[] = [];
    for (let index = 0; index + 2 < numbers.length; index += 3) {
      items.push(new GdVector3(numbers[index] ?? 0, numbers[index + 1] ?? 0, numbers[index + 2] ?? 0));
    }
    return new GdPackedVector3Array(items);
  }
  if (packedKind === "vector4") {
    const items: GdVector4[] = [];
    for (let index = 0; index + 3 < numbers.length; index += 4) {
      items.push(
        new GdVector4(numbers[index] ?? 0, numbers[index + 1] ?? 0, numbers[index + 2] ?? 0, numbers[index + 3] ?? 0),
      );
    }
    return new GdPackedVector4Array(items);
  }
  const colors: GdColor[] = [];
  for (let index = 0; index + 3 < numbers.length; index += 4) {
    colors.push(
      new GdColor(numbers[index] ?? 0, numbers[index + 1] ?? 0, numbers[index + 2] ?? 0, numbers[index + 3] ?? 0),
    );
  }
  return new GdPackedColorArray(colors);
}

class GdVarParser {
  private readonly text: string;
  private position = 0;

  constructor(text: string) {
    this.text = text;
  }

  private skipWhitespace(): void {
    while (this.position < this.text.length) {
      const code = this.text.charCodeAt(this.position);
      if (code === 0x20 || code === 0x09 || code === 0x0a || code === 0x0d || code === 0x0b || code === 0x0c) {
        this.position += 1;
      } else {
        break;
      }
    }
  }

  private peek(): string {
    return this.position < this.text.length ? this.text.charAt(this.position) : "";
  }

  private parseString(): string | undefined {
    this.position += 1;
    let result = "";
    while (this.position < this.text.length) {
      const ch = this.text.charAt(this.position);
      this.position += 1;
      if (ch === '"') {
        return result;
      }
      if (ch === "\\") {
        if (this.position >= this.text.length) {
          return undefined;
        }
        const next = this.text.charAt(this.position);
        this.position += 1;
        if (next === "n") result += "\n";
        else if (next === "t") result += "\t";
        else if (next === "r") result += "\r";
        else if (next === "b") result += "\b";
        else if (next === "f") result += "\f";
        else if (next === "v") result += "\v";
        else result += next;
      } else {
        result += ch;
      }
    }
    return undefined;
  }

  private parseNumber(): Variant | undefined {
    const start = this.position;
    while (this.position < this.text.length) {
      const ch = this.text.charAt(this.position);
      if (
        (ch >= "0" && ch <= "9") ||
        ch === "+" ||
        ch === "-" ||
        ch === "." ||
        ch === "e" ||
        ch === "E"
      ) {
        this.position += 1;
      } else {
        break;
      }
    }
    const token = this.text.slice(start, this.position);
    if (token.length === 0) {
      return undefined;
    }
    let index = 0;
    if (token.charAt(index) === "+" || token.charAt(index) === "-") {
      index += 1;
    }
    let digits = 0;
    while (index < token.length && token.charAt(index) >= "0" && token.charAt(index) <= "9") {
      index += 1;
      digits += 1;
    }
    let isFloat = false;
    if (index < token.length && token.charAt(index) === ".") {
      isFloat = true;
      index += 1;
      while (index < token.length && token.charAt(index) >= "0" && token.charAt(index) <= "9") {
        index += 1;
        digits += 1;
      }
    }
    if (index < token.length && (token.charAt(index) === "e" || token.charAt(index) === "E")) {
      isFloat = true;
      index += 1;
      if (index < token.length && (token.charAt(index) === "+" || token.charAt(index) === "-")) {
        index += 1;
      }
      let expDigits = 0;
      while (index < token.length && token.charAt(index) >= "0" && token.charAt(index) <= "9") {
        index += 1;
        expDigits += 1;
      }
      if (expDigits === 0) {
        return undefined;
      }
    }
    if (digits === 0 || index !== token.length) {
      return undefined;
    }
    const number = Number(token);
    if (isFloat) {
      return { kind: "float", value: number };
    }
    if (!Number.isSafeInteger(number)) {
      throw new RangeError("str_to_var integer is outside the safe integer range");
    }
    return { kind: "int", value: number };
  }

  private parseValue(): Variant | undefined {
    this.skipWhitespace();
    if (this.position >= this.text.length) {
      return undefined;
    }
    const ch = this.peek();
    if (ch === '"') {
      const content = this.parseString();
      if (content === undefined) return undefined;
      return { kind: "string", value: content };
    }
    if (ch === "[") {
      this.position += 1;
      const items: Variant[] = [];
      this.skipWhitespace();
      if (this.peek() === "]") {
        this.position += 1;
        return { kind: "array", value: new GdArray(items, "Variant") };
      }
      for (;;) {
        const item = this.parseValue();
        if (item === undefined) return undefined;
        items.push(item);
        this.skipWhitespace();
        const next = this.peek();
        if (next === ",") {
          this.position += 1;
          continue;
        }
        if (next === "]") {
          this.position += 1;
          return { kind: "array", value: new GdArray(items, "Variant") };
        }
        return undefined;
      }
    }
    if (ch === "{") {
      this.position += 1;
      const entries: [GdKey, Variant][] = [];
      this.skipWhitespace();
      if (this.peek() === "}") {
        this.position += 1;
        return { kind: "dict", value: new GdDict(entries, "Variant") };
      }
      for (;;) {
        const key = this.parseValue();
        if (key === undefined) return undefined;
        let parsedKey: GdKey;
        if (key.kind === "string") parsedKey = key.value;
        else if (key.kind === "int") parsedKey = key.value;
        else return undefined;
        this.skipWhitespace();
        if (this.peek() !== ":") return undefined;
        this.position += 1;
        const value = this.parseValue();
        if (value === undefined) return undefined;
        entries.push([parsedKey, value]);
        this.skipWhitespace();
        const next = this.peek();
        if (next === ",") {
          this.position += 1;
          continue;
        }
        if (next === "}") {
          this.position += 1;
          return { kind: "dict", value: new GdDict(entries, "Variant") };
        }
        return undefined;
      }
    }
    if ((ch >= "0" && ch <= "9") || ch === "-" || ch === "+" || ch === ".") {
      return this.parseNumber();
    }
    if ((ch >= "A" && ch <= "Z") || (ch >= "a" && ch <= "z") || ch === "_") {
      const start = this.position;
      while (this.position < this.text.length) {
        const c = this.text.charAt(this.position);
        if (
          (c >= "A" && c <= "Z") ||
          (c >= "a" && c <= "z") ||
          (c >= "0" && c <= "9") ||
          c === "_"
        ) {
          this.position += 1;
        } else {
          break;
        }
      }
      const word = this.text.slice(start, this.position);
      if (word === "null") return { kind: "null" };
      if (word === "true") return { kind: "bool", value: true };
      if (word === "false") return { kind: "bool", value: false };
      const mathKinds: Readonly<Record<string, string>> = {
        Vector2: "vector2",
        Vector2i: "vector2i",
        Vector3: "vector3",
        Vector3i: "vector3i",
        Vector4: "vector4",
        Vector4i: "vector4i",
        Rect2: "rect2",
        Rect2i: "rect2i",
        Color: "color",
        Plane: "plane",
        Quaternion: "quaternion",
      };
      const mathKind = mathKinds[word];
      if (mathKind !== undefined) {
        this.skipWhitespace();
        if (this.peek() !== "(") return undefined;
        this.position += 1;
        const numbers: number[] = [];
        for (;;) {
          const argument = this.parseValue();
          if (argument === undefined) return undefined;
          if (argument.kind === "int" || argument.kind === "float") {
            numbers.push(argument.value);
          } else {
            return undefined;
          }
          this.skipWhitespace();
          const next = this.peek();
          if (next === ",") {
            this.position += 1;
            continue;
          }
          if (next === ")") {
            this.position += 1;
            break;
          }
          return undefined;
        }
        const expected = mathKind === "vector2" || mathKind === "vector2i" ? 2 : mathKind === "vector3" || mathKind === "vector3i" ? 3 : 4;
        if (numbers.length !== expected) return undefined;
        const n = (index: number): number => numbers[index] ?? 0;
        if (mathKind === "vector2") return { kind: "vector2", value: new GdVector2(n(0), n(1)) };
        if (mathKind === "vector2i") return { kind: "vector2i", value: new GdVector2i(n(0), n(1)) };
        if (mathKind === "vector3") return { kind: "vector3", value: new GdVector3(n(0), n(1), n(2)) };
        if (mathKind === "vector3i") return { kind: "vector3i", value: new GdVector3i(n(0), n(1), n(2)) };
        if (mathKind === "vector4") return { kind: "vector4", value: new GdVector4(n(0), n(1), n(2), n(3)) };
        if (mathKind === "vector4i") return { kind: "vector4i", value: new GdVector4i(n(0), n(1), n(2), n(3)) };
        if (mathKind === "rect2") return { kind: "rect2", value: new GdRect2(n(0), n(1), n(2), n(3)) };
        if (mathKind === "rect2i") return { kind: "rect2i", value: new GdRect2i(n(0), n(1), n(2), n(3)) };
        if (mathKind === "color") return { kind: "color", value: new GdColor(n(0), n(1), n(2), n(3)) };
        if (mathKind === "plane") return { kind: "plane", value: new GdPlane(n(0), n(1), n(2), n(3)) };
        return { kind: "quaternion", value: new GdQuaternion(n(0), n(1), n(2), n(3)) };
      }
      const packedConstructors: Readonly<Record<string, string>> = {
        PackedByteArray: "byte",
        PackedInt32Array: "int32",
        PackedInt64Array: "int64",
        PackedFloat32Array: "float32",
        PackedFloat64Array: "float64",
        PackedStringArray: "string",
        PackedVector2Array: "vector2",
        PackedVector3Array: "vector3",
        PackedVector4Array: "vector4",
        PackedColorArray: "color",
      };
      const packedKind = packedConstructors[word];
      if (packedKind !== undefined) {
        this.skipWhitespace();
        if (this.peek() !== "(") return undefined;
        this.position += 1;
        this.skipWhitespace();
        if (this.peek() === ")") {
          this.position += 1;
          return { kind: "packed", packedKind, value: gdPackedConstruct(packedKind, [], []) };
        }
        const numbers: number[] = [];
        const strings: string[] = [];
        for (;;) {
          const argument = this.parseValue();
          if (argument === undefined) return undefined;
          if (packedKind === "string") {
            if (argument.kind !== "string") return undefined;
            strings.push(argument.value);
          } else if (argument.kind === "int" || argument.kind === "float") {
            numbers.push(argument.value);
          } else {
            return undefined;
          }
          this.skipWhitespace();
          const next = this.peek();
          if (next === ",") {
            this.position += 1;
            continue;
          }
          if (next === ")") {
            this.position += 1;
            break;
          }
          return undefined;
        }
        if (packedKind === "vector2" && numbers.length % 2 !== 0) return undefined;
        if (
          (packedKind === "vector3" || packedKind === "vector4" || packedKind === "color") &&
          numbers.length % (packedKind === "vector3" ? 3 : 4) !== 0
        ) {
          return undefined;
        }
        return { kind: "packed", packedKind, value: gdPackedConstruct(packedKind, numbers, strings) };
      }
      if (word === "Array" || word === "Dictionary") {
        if (this.peek() !== "[") return undefined;
        let depth = 0;
        while (this.position < this.text.length) {
          const c = this.peek();
          this.position += 1;
          if (c === "[") depth += 1;
          else if (c === "]") {
            depth -= 1;
            if (depth === 0) break;
          }
        }
        if (depth !== 0) return undefined;
        if (this.peek() !== "(") return undefined;
        this.position += 1;
        const inner = this.parseValue();
        if (inner === undefined) return undefined;
        this.skipWhitespace();
        if (this.peek() !== ")") return undefined;
        this.position += 1;
        return inner;
      }
      return undefined;
    }
    return undefined;
  }

  parse(): Variant {
    const value = this.parseValue();
    if (value === undefined) {
      return { kind: "null" };
    }
    return value;
  }
}

export function gdStrToVar(text: string): Variant {
  return new GdVarParser(text).parse();
}

function gdWriteU32(bytes: number[], value: number): void {
  bytes.push(value & 0xff, (value >>> 8) & 0xff, (value >>> 16) & 0xff, (value >>> 24) & 0xff);
}

function gdReadU32(bytes: readonly number[], offset: number): number | undefined {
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

function gdDoubleToBytes(value: number): number[] {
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

function gdDoubleFromBytes(bytes: readonly number[], offset: number): number | undefined {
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

function gdFloat32FromBytes(bytes: readonly number[], offset: number): number | undefined {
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

function gdUtf8DecodeBytes(bytes: readonly number[]): string {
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

class GdVarBinaryReader {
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

function gdFloat32ToBits(value: number): number {
  const bytes = gdFloat32ToBytes(value);
  return ((bytes[0] ?? 0) | ((bytes[1] ?? 0) << 8) | ((bytes[2] ?? 0) << 16) | ((bytes[3] ?? 0) << 24)) >>> 0;
}

function gdHalfBitsToFloatBits(half: number): number {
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

function gdFloatToHalfBits(value: number): number {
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

function gdCodePointToText(point: number): string {
  if (point < 0 || point > 0x10ffff) {
    return "\ufffd";
  }
  if (point <= 0xffff) {
    return String.fromCharCode(point);
  }
  const adjusted = point - 0x10000;
  return String.fromCharCode(0xd800 + (adjusted >> 10), 0xdc00 + (adjusted & 0x3ff));
}

export class GdPackedByteArray {
  private items: number[];

  constructor(items: readonly GdElement[] = []) {
    this.items = [];
    for (const item of items) {
      this.items.push(gdPackedByteOf(item));
    }
  }

  values(): readonly number[] {
    return this.items;
  }

  copy(): GdPackedByteArray {
    return new GdPackedByteArray(this.items);
  }

  concat(other: GdPackedByteArray): GdPackedByteArray {
    const merged: number[] = [];
    for (const value of this.items) merged.push(value);
    for (const value of other.items) merged.push(value);
    return new GdPackedByteArray(merged);
  }

  equals(other: GdPackedByteArray): boolean {
    if (this.items.length !== other.items.length) return false;
    for (let index = 0; index < this.items.length; index += 1) {
      if (this.items[index] !== other.items[index]) return false;
    }
    return true;
  }

  append(value: GdElement): boolean {
    this.items.push(gdPackedByteOf(value));
    return false;
  }

  pushBack(value: GdElement): boolean {
    return this.append(value);
  }

  appendArray(other: GdPackedByteArray): void {
    for (const value of other.items) this.items.push(value);
  }

  bsearch(value: GdElement, before = true): number {
    const target = gdPackedByteOf(value);
    return gdPackedBsearch(this.items.length, (index) => (this.items[index] ?? 0) - target, before);
  }

  clear(): void {
    this.items = [];
  }

  count(value: GdElement): number {
    const target = gdPackedByteOf(value);
    let total = 0;
    for (const item of this.items) {
      if (item === target) total += 1;
    }
    return total;
  }

  duplicate(): GdPackedByteArray {
    return this.copy();
  }

  erase(value: GdElement): boolean {
    const target = gdPackedByteOf(value);
    for (let index = 0; index < this.items.length; index += 1) {
      if (this.items[index] === target) {
        this.items.splice(index, 1);
        return true;
      }
    }
    return false;
  }

  fill(value: GdElement): void {
    const target = gdPackedByteOf(value);
    for (let index = 0; index < this.items.length; index += 1) {
      this.items[index] = target;
    }
  }

  find(value: GdElement, from = 0): number {
    const target = gdPackedByteOf(value);
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index < this.items.length; index += 1) {
      if (this.items[index] === target) return index;
    }
    return -1;
  }

  get(index: number): number {
    const value = this.items[gdPackedIndex(this.items.length, index, "PackedByteArray")];
    if (value === undefined) throw new RangeError("PackedByteArray index out of range");
    return value;
  }

  has(value: GdElement): boolean {
    return this.find(value) !== -1;
  }

  insert(atIndex: number, value: GdElement): number {
    if (!Number.isInteger(atIndex) || atIndex < 0 || atIndex > this.items.length) return 31;
    this.items.splice(atIndex, 0, gdPackedByteOf(value));
    return 0;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  removeAt(index: number): void {
    this.items.splice(gdPackedIndex(this.items.length, index, "PackedByteArray"), 1);
  }

  resize(newSize: number): number {
    if (!Number.isInteger(newSize) || newSize < 0) return 31;
    if (newSize < this.items.length) {
      this.items.length = newSize;
      return 0;
    }
    while (this.items.length < newSize) this.items.push(0);
    return 0;
  }

  reverse(): void {
    this.items.reverse();
  }

  rfind(value: GdElement, from = -1): number {
    const target = gdPackedByteOf(value);
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index >= 0; index -= 1) {
      if (this.items[index] === target) return index;
    }
    return -1;
  }

  set(index: number, value: GdElement): void {
    this.items[gdPackedIndex(this.items.length, index, "PackedByteArray")] = gdPackedByteOf(value);
  }

  size(): number {
    return this.items.length;
  }

  slice(begin: number, end = 2147483647): GdPackedByteArray {
    const start = gdPackedSliceStart(this.items.length, begin);
    const stop = gdPackedSliceStart(this.items.length, end);
    const result: number[] = [];
    for (let index = start; index < stop; index += 1) {
      const value = this.items[index];
      if (value !== undefined) result.push(value);
    }
    return new GdPackedByteArray(result);
  }

  sort(): void {
    for (let index = 1; index < this.items.length; index += 1) {
      const current = this.items[index];
      if (current === undefined) continue;
      let position = index - 1;
      while (position >= 0) {
        const previous = this.items[position];
        if (previous === undefined || previous <= current) break;
        this.items[position + 1] = previous;
        position -= 1;
      }
      this.items[position + 1] = current;
    }
  }

  private checkRange(offset: number, width: number): void {
    if (!Number.isInteger(offset) || offset < 0 || offset + width > this.items.length) {
      throw new RangeError("PackedByteArray offset out of range");
    }
  }

  private writeLittle(offset: number, width: number, value: GdElement): void {
    if (typeof value !== "number") {
      throw new TypeError("PackedByteArray encode expects an int value");
    }
    this.checkRange(offset, width);
    const base = width === 1 ? 0x100 : width === 2 ? 0x10000 : 0x100000000;
    let normalized = Math.trunc(value);
    normalized = ((normalized % base) + base) % base;
    for (let index = 0; index < width; index += 1) {
      this.items[offset + index] = normalized % 256;
      normalized = Math.floor(normalized / 256);
    }
  }

  private readLittle(offset: number, width: number): number {
    this.checkRange(offset, width);
    let value = 0;
    let scale = 1;
    for (let index = 0; index < width; index += 1) {
      value += (this.items[offset + index] ?? 0) * scale;
      scale *= 256;
    }
    return value;
  }

  hexEncode(): string {
    const digits = "0123456789abcdef";
    let text = "";
    for (const value of this.items) {
      text += (digits[value >> 4] ?? "0") + (digits[value & 0x0f] ?? "0");
    }
    return text;
  }

  getStringFromUtf8(): string {
    return gdUtf8Decode(this.items);
  }

  encodeU8(offset: number, value: GdElement): void {
    this.writeLittle(offset, 1, value);
  }

  encodeU16(offset: number, value: GdElement): void {
    this.writeLittle(offset, 2, value);
  }

  encodeU32(offset: number, value: GdElement): void {
    this.writeLittle(offset, 4, value);
  }

  encodeS8(offset: number, value: GdElement): void {
    this.writeLittle(offset, 1, value);
  }

  encodeS16(offset: number, value: GdElement): void {
    this.writeLittle(offset, 2, value);
  }

  encodeS32(offset: number, value: GdElement): void {
    this.writeLittle(offset, 4, value);
  }

  decodeU8(offset: number): number {
    return this.readLittle(offset, 1);
  }

  decodeU16(offset: number): number {
    return this.readLittle(offset, 2);
  }

  decodeU32(offset: number): number {
    return this.readLittle(offset, 4);
  }

  decodeS8(offset: number): number {
    const value = this.readLittle(offset, 1);
    return value >= 0x80 ? value - 0x100 : value;
  }

  decodeS16(offset: number): number {
    const value = this.readLittle(offset, 2);
    return value >= 0x8000 ? value - 0x10000 : value;
  }

  decodeS32(offset: number): number {
    const value = this.readLittle(offset, 4);
    return value >= 0x80000000 ? value - 0x100000000 : value;
  }

  toInt32Array(): GdPackedInt32Array {
    if (this.items.length % 4 !== 0) {
      throw new RangeError("PackedByteArray size must be a multiple of 4");
    }
    const result: number[] = [];
    for (let offset = 0; offset < this.items.length; offset += 4) {
      const raw = this.readLittle(offset, 4);
      result.push(raw >= 0x80000000 ? raw - 0x100000000 : raw);
    }
    return new GdPackedInt32Array(result);
  }

  toFloat32Array(): GdPackedFloat32Array {
    if (this.items.length % 4 !== 0) {
      throw new RangeError("PackedByteArray size must be a multiple of 4");
    }
    const result: number[] = [];
    for (let offset = 0; offset < this.items.length; offset += 4) {
      result.push(gdFloat32FromBits(this.readLittle(offset, 4)));
    }
    return new GdPackedFloat32Array(result);
  }

  encodeFloat(offset: number, value: GdElement): void {
    if (typeof value !== "number") {
      throw new TypeError("PackedByteArray.encode_float expects a numeric value");
    }
    this.checkRange(offset, 4);
    const bytes = gdFloat32ToBytes(value);
    for (let index = 0; index < 4; index += 1) this.items[offset + index] = bytes[index] ?? 0;
  }

  encodeDouble(offset: number, value: GdElement): void {
    if (typeof value !== "number") {
      throw new TypeError("PackedByteArray.encode_double expects a numeric value");
    }
    this.checkRange(offset, 8);
    const bytes = gdDoubleToBytes(value);
    for (let index = 0; index < 8; index += 1) this.items[offset + index] = bytes[index] ?? 0;
  }

  encodeHalf(offset: number, value: GdElement): void {
    if (typeof value !== "number") {
      throw new TypeError("PackedByteArray.encode_half expects a numeric value");
    }
    this.checkRange(offset, 2);
    const bits = gdFloatToHalfBits(value);
    this.items[offset] = bits & 0xff;
    this.items[offset + 1] = (bits >>> 8) & 0xff;
  }

  private writeBigLittle(offset: number, value: number): void {
    this.checkRange(offset, 8);
    const big = BigInt.asUintN(64, BigInt(Math.trunc(value)));
    for (let index = 0; index < 8; index += 1) {
      this.items[offset + index] = Number((big >> BigInt(8 * index)) & 0xffn);
    }
  }

  private readBigLittle(offset: number): bigint {
    this.checkRange(offset, 8);
    let value = 0n;
    for (let index = 7; index >= 0; index -= 1) {
      value = (value << 8n) | BigInt(this.items[offset + index] ?? 0);
    }
    return value;
  }

  private readSignedBig(offset: number): bigint {
    const raw = this.readBigLittle(offset);
    return raw >= 9223372036854775808n ? raw - 18446744073709551616n : raw;
  }

  private bigToSafeInt(value: bigint): number {
    if (value > 9007199254740991n || value < -9007199254740991n) {
      throw new RangeError("PackedByteArray 64-bit value exceeds the safe integer range");
    }
    return Number(value);
  }

  encodeS64(offset: number, value: GdElement): void {
    if (typeof value !== "number") {
      throw new TypeError("PackedByteArray.encode_s64 expects an int value");
    }
    this.writeBigLittle(offset, value);
  }

  encodeU64(offset: number, value: GdElement): void {
    if (typeof value !== "number") {
      throw new TypeError("PackedByteArray.encode_u64 expects an int value");
    }
    this.writeBigLittle(offset, value);
  }

  decodeFloat(offset: number): number {
    return gdFloat32FromBits(this.readLittle(offset, 4));
  }

  decodeDouble(offset: number): number {
    this.checkRange(offset, 8);
    return gdDoubleFromBytes(this.items, offset) ?? 0;
  }

  decodeHalf(offset: number): number {
    const bits = gdHalfBitsToFloatBits(this.readLittle(offset, 2));
    return gdFloat32FromBits(bits);
  }

  decodeS64(offset: number): number {
    return this.bigToSafeInt(this.readSignedBig(offset));
  }

  decodeU64(offset: number): number {
    return this.bigToSafeInt(this.readSignedBig(offset));
  }

  private swapElements(size: number, offset: number, count: number): void {
    const available = Math.floor((this.items.length - offset) / size);
    const total = count < 0 ? available : count;
    if (!Number.isInteger(offset) || offset < 0 || total < 0 || total > available) {
      throw new RangeError("PackedByteArray.bswap range is out of bounds");
    }
    for (let element = 0; element < total; element += 1) {
      const base = offset + element * size;
      for (let index = 0; index < Math.floor(size / 2); index += 1) {
        const left = base + index;
        const right = base + size - 1 - index;
        const temp = this.items[left] ?? 0;
        this.items[left] = this.items[right] ?? 0;
        this.items[right] = temp;
      }
    }
  }

  bswap16(offset = 0, count = -1): void {
    this.swapElements(2, offset, count);
  }

  bswap32(offset = 0, count = -1): void {
    this.swapElements(4, offset, count);
  }

  bswap64(offset = 0, count = -1): void {
    this.swapElements(8, offset, count);
  }

  getStringFromAscii(): string {
    let text = "";
    for (const byte of this.items) {
      if ((byte & 0xff) === 0) break;
      text += String.fromCharCode(byte & 0xff);
    }
    return text;
  }

  getStringFromUtf16(): string {
    let text = "";
    let index = 0;
    while (index + 1 < this.items.length) {
      const unit = (this.items[index] ?? 0) | ((this.items[index + 1] ?? 0) << 8);
      if (unit === 0) break;
      if (unit >= 0xd800 && unit <= 0xdbff && index + 3 < this.items.length) {
        const low = (this.items[index + 2] ?? 0) | ((this.items[index + 3] ?? 0) << 8);
        if (low >= 0xdc00 && low <= 0xdfff) {
          text += String.fromCharCode(unit, low);
          index += 4;
          continue;
        }
      }
      text += String.fromCharCode(unit);
      index += 2;
    }
    return text;
  }

  getStringFromUtf32(): string {
    let text = "";
    let index = 0;
    while (index + 3 < this.items.length) {
      const point =
        ((this.items[index] ?? 0) |
          ((this.items[index + 1] ?? 0) << 8) |
          ((this.items[index + 2] ?? 0) << 16) |
          ((this.items[index + 3] ?? 0) << 24)) >>>
        0;
      if (point === 0) break;
      text += gdCodePointToText(point);
      index += 4;
    }
    return text;
  }

  getStringFromWchar(): string {
    return this.getStringFromUtf16();
  }

  toInt64Array(): GdPackedInt64Array {
    if (this.items.length % 8 !== 0) {
      throw new RangeError("PackedByteArray size must be a multiple of 8");
    }
    const result: number[] = [];
    for (let offset = 0; offset < this.items.length; offset += 8) {
      result.push(this.bigToSafeInt(this.readSignedBig(offset)));
    }
    return new GdPackedInt64Array(result);
  }

  toFloat64Array(): GdPackedFloat64Array {
    if (this.items.length % 8 !== 0) {
      throw new RangeError("PackedByteArray size must be a multiple of 8");
    }
    const result: number[] = [];
    for (let offset = 0; offset < this.items.length; offset += 8) {
      result.push(gdDoubleFromBytes(this.items, offset) ?? 0);
    }
    return new GdPackedFloat64Array(result);
  }

  toVector2Array(): GdPackedVector2Array {
    if (this.items.length % 8 !== 0) {
      throw new RangeError("PackedByteArray size must be a multiple of 8");
    }
    const result: GdVector2[] = [];
    for (let offset = 0; offset < this.items.length; offset += 8) {
      result.push(new GdVector2(this.decodeFloat(offset), this.decodeFloat(offset + 4)));
    }
    return new GdPackedVector2Array(result);
  }

  toVector3Array(): GdPackedVector3Array {
    if (this.items.length % 12 !== 0) {
      throw new RangeError("PackedByteArray size must be a multiple of 12");
    }
    const result: GdVector3[] = [];
    for (let offset = 0; offset < this.items.length; offset += 12) {
      result.push(new GdVector3(this.decodeFloat(offset), this.decodeFloat(offset + 4), this.decodeFloat(offset + 8)));
    }
    return new GdPackedVector3Array(result);
  }

  toVector4Array(): GdPackedVector4Array {
    if (this.items.length % 16 !== 0) {
      throw new RangeError("PackedByteArray size must be a multiple of 16");
    }
    const result: GdVector4[] = [];
    for (let offset = 0; offset < this.items.length; offset += 16) {
      result.push(
        new GdVector4(
          this.decodeFloat(offset),
          this.decodeFloat(offset + 4),
          this.decodeFloat(offset + 8),
          this.decodeFloat(offset + 12),
        ),
      );
    }
    return new GdPackedVector4Array(result);
  }

  toColorArray(): GdPackedColorArray {
    if (this.items.length % 16 !== 0) {
      throw new RangeError("PackedByteArray size must be a multiple of 16");
    }
    const result: GdColor[] = [];
    for (let offset = 0; offset < this.items.length; offset += 16) {
      result.push(
        new GdColor(
          this.decodeFloat(offset),
          this.decodeFloat(offset + 4),
          this.decodeFloat(offset + 8),
          this.decodeFloat(offset + 12),
        ),
      );
    }
    return new GdPackedColorArray(result);
  }

  encodeVar(offset: number, value: unknown, kindSpec: string, allowObjects = false): number {
    void allowObjects;
    if (offset < 0) {
      return -1;
    }
    const bytes = gdVarToBytes(value, kindSpec);
    if (offset + bytes.length > this.items.length) {
      return -1;
    }
    for (let index = 0; index < bytes.length; index += 1) {
      this.items[offset + index] = bytes[index] ?? 0;
    }
    return bytes.length;
  }

  decodeVar(offset: number, allowObjects = false): Variant {
    void allowObjects;
    if (offset < 0) {
      return { kind: "null" };
    }
    const reader = new GdVarBinaryReader(this.items.slice(offset));
    const value = reader.decode();
    return value === undefined ? { kind: "null" } : value;
  }

  decodeVarSize(offset: number, allowObjects = false): number {
    void allowObjects;
    if (offset < 0) {
      return 0;
    }
    const reader = new GdVarBinaryReader(this.items.slice(offset));
    const value = reader.decode();
    return value === undefined ? 0 : reader.offset;
  }

  hasEncodedVar(offset: number, allowObjects = false): boolean {
    void allowObjects;
    if (offset < 0) {
      return false;
    }
    try {
      const reader = new GdVarBinaryReader(this.items.slice(offset));
      return reader.decode() !== undefined;
    } catch {
      return false;
    }
  }

  toPrintString(): string {
    return gdPackedPrint(this.items.map((value) => gdFormatInt(value)));
  }
}

export class GdPackedInt32Array {
  private items: number[];

  constructor(items: readonly GdElement[] = []) {
    this.items = [];
    for (const item of items) {
      this.items.push(gdPackedInt32Of(item));
    }
  }

  values(): readonly number[] {
    return this.items;
  }

  copy(): GdPackedInt32Array {
    return new GdPackedInt32Array(this.items);
  }

  concat(other: GdPackedInt32Array): GdPackedInt32Array {
    const merged: number[] = [];
    for (const value of this.items) merged.push(value);
    for (const value of other.items) merged.push(value);
    return new GdPackedInt32Array(merged);
  }

  equals(other: GdPackedInt32Array): boolean {
    if (this.items.length !== other.items.length) return false;
    for (let index = 0; index < this.items.length; index += 1) {
      if (this.items[index] !== other.items[index]) return false;
    }
    return true;
  }

  append(value: GdElement): boolean {
    this.items.push(gdPackedInt32Of(value));
    return false;
  }

  pushBack(value: GdElement): boolean {
    return this.append(value);
  }

  appendArray(other: GdPackedInt32Array): void {
    for (const value of other.items) this.items.push(value);
  }

  bsearch(value: GdElement, before = true): number {
    const target = gdPackedInt32Of(value);
    return gdPackedBsearch(this.items.length, (index) => (this.items[index] ?? 0) - target, before);
  }

  clear(): void {
    this.items = [];
  }

  count(value: GdElement): number {
    const target = gdPackedInt32Of(value);
    let total = 0;
    for (const item of this.items) {
      if (item === target) total += 1;
    }
    return total;
  }

  duplicate(): GdPackedInt32Array {
    return this.copy();
  }

  erase(value: GdElement): boolean {
    const target = gdPackedInt32Of(value);
    for (let index = 0; index < this.items.length; index += 1) {
      if (this.items[index] === target) {
        this.items.splice(index, 1);
        return true;
      }
    }
    return false;
  }

  fill(value: GdElement): void {
    const target = gdPackedInt32Of(value);
    for (let index = 0; index < this.items.length; index += 1) {
      this.items[index] = target;
    }
  }

  find(value: GdElement, from = 0): number {
    const target = gdPackedInt32Of(value);
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index < this.items.length; index += 1) {
      if (this.items[index] === target) return index;
    }
    return -1;
  }

  get(index: number): number {
    const value = this.items[gdPackedIndex(this.items.length, index, "PackedInt32Array")];
    if (value === undefined) throw new RangeError("PackedInt32Array index out of range");
    return value;
  }

  has(value: GdElement): boolean {
    return this.find(value) !== -1;
  }

  insert(atIndex: number, value: GdElement): number {
    if (!Number.isInteger(atIndex) || atIndex < 0 || atIndex > this.items.length) return 31;
    this.items.splice(atIndex, 0, gdPackedInt32Of(value));
    return 0;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  removeAt(index: number): void {
    this.items.splice(gdPackedIndex(this.items.length, index, "PackedInt32Array"), 1);
  }

  resize(newSize: number): number {
    if (!Number.isInteger(newSize) || newSize < 0) return 31;
    if (newSize < this.items.length) {
      this.items.length = newSize;
      return 0;
    }
    while (this.items.length < newSize) this.items.push(0);
    return 0;
  }

  reverse(): void {
    this.items.reverse();
  }

  rfind(value: GdElement, from = -1): number {
    const target = gdPackedInt32Of(value);
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index >= 0; index -= 1) {
      if (this.items[index] === target) return index;
    }
    return -1;
  }

  set(index: number, value: GdElement): void {
    this.items[gdPackedIndex(this.items.length, index, "PackedInt32Array")] = gdPackedInt32Of(value);
  }

  size(): number {
    return this.items.length;
  }

  slice(begin: number, end = 2147483647): GdPackedInt32Array {
    const start = gdPackedSliceStart(this.items.length, begin);
    const stop = gdPackedSliceStart(this.items.length, end);
    const result: number[] = [];
    for (let index = start; index < stop; index += 1) {
      const value = this.items[index];
      if (value !== undefined) result.push(value);
    }
    return new GdPackedInt32Array(result);
  }

  sort(): void {
    for (let index = 1; index < this.items.length; index += 1) {
      const current = this.items[index];
      if (current === undefined) continue;
      let position = index - 1;
      while (position >= 0) {
        const previous = this.items[position];
        if (previous === undefined || previous <= current) break;
        this.items[position + 1] = previous;
        position -= 1;
      }
      this.items[position + 1] = current;
    }
  }

  toByteArray(): GdPackedByteArray {
    const bytes: number[] = [];
    for (const value of this.items) {
      for (const byte of gdInt32ToBytes(value)) bytes.push(byte);
    }
    return new GdPackedByteArray(bytes);
  }

  toPrintString(): string {
    return gdPackedPrint(this.items.map((value) => gdFormatInt(value)));
  }
}

export class GdPackedFloat32Array {
  private items: number[];

  constructor(items: readonly GdElement[] = []) {
    this.items = [];
    for (const item of items) {
      this.items.push(gdPackedFloat32Of(item));
    }
  }

  values(): readonly number[] {
    return this.items;
  }

  copy(): GdPackedFloat32Array {
    return new GdPackedFloat32Array(this.items);
  }

  concat(other: GdPackedFloat32Array): GdPackedFloat32Array {
    const merged: number[] = [];
    for (const value of this.items) merged.push(value);
    for (const value of other.items) merged.push(value);
    return new GdPackedFloat32Array(merged);
  }

  equals(other: GdPackedFloat32Array): boolean {
    if (this.items.length !== other.items.length) return false;
    for (let index = 0; index < this.items.length; index += 1) {
      if (this.items[index] !== other.items[index]) return false;
    }
    return true;
  }

  append(value: GdElement): boolean {
    this.items.push(gdPackedFloat32Of(value));
    return false;
  }

  pushBack(value: GdElement): boolean {
    return this.append(value);
  }

  appendArray(other: GdPackedFloat32Array): void {
    for (const value of other.items) this.items.push(value);
  }

  bsearch(value: GdElement, before = true): number {
    const target = gdPackedFloat32Of(value);
    return gdPackedBsearch(this.items.length, (index) => (this.items[index] ?? 0) - target, before);
  }

  clear(): void {
    this.items = [];
  }

  count(value: GdElement): number {
    const target = gdPackedFloat32Of(value);
    let total = 0;
    for (const item of this.items) {
      if (item === target) total += 1;
    }
    return total;
  }

  duplicate(): GdPackedFloat32Array {
    return this.copy();
  }

  erase(value: GdElement): boolean {
    const target = gdPackedFloat32Of(value);
    for (let index = 0; index < this.items.length; index += 1) {
      if (this.items[index] === target) {
        this.items.splice(index, 1);
        return true;
      }
    }
    return false;
  }

  fill(value: GdElement): void {
    const target = gdPackedFloat32Of(value);
    for (let index = 0; index < this.items.length; index += 1) {
      this.items[index] = target;
    }
  }

  find(value: GdElement, from = 0): number {
    const target = gdPackedFloat32Of(value);
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index < this.items.length; index += 1) {
      if (this.items[index] === target) return index;
    }
    return -1;
  }

  get(index: number): number {
    const value = this.items[gdPackedIndex(this.items.length, index, "PackedFloat32Array")];
    if (value === undefined) throw new RangeError("PackedFloat32Array index out of range");
    return value;
  }

  has(value: GdElement): boolean {
    return this.find(value) !== -1;
  }

  insert(atIndex: number, value: GdElement): number {
    if (!Number.isInteger(atIndex) || atIndex < 0 || atIndex > this.items.length) return 31;
    this.items.splice(atIndex, 0, gdPackedFloat32Of(value));
    return 0;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  removeAt(index: number): void {
    this.items.splice(gdPackedIndex(this.items.length, index, "PackedFloat32Array"), 1);
  }

  resize(newSize: number): number {
    if (!Number.isInteger(newSize) || newSize < 0) return 31;
    if (newSize < this.items.length) {
      this.items.length = newSize;
      return 0;
    }
    while (this.items.length < newSize) this.items.push(0);
    return 0;
  }

  reverse(): void {
    this.items.reverse();
  }

  rfind(value: GdElement, from = -1): number {
    const target = gdPackedFloat32Of(value);
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index >= 0; index -= 1) {
      if (this.items[index] === target) return index;
    }
    return -1;
  }

  set(index: number, value: GdElement): void {
    this.items[gdPackedIndex(this.items.length, index, "PackedFloat32Array")] = gdPackedFloat32Of(value);
  }

  size(): number {
    return this.items.length;
  }

  slice(begin: number, end = 2147483647): GdPackedFloat32Array {
    const start = gdPackedSliceStart(this.items.length, begin);
    const stop = gdPackedSliceStart(this.items.length, end);
    const result: number[] = [];
    for (let index = start; index < stop; index += 1) {
      const value = this.items[index];
      if (value !== undefined) result.push(value);
    }
    return new GdPackedFloat32Array(result);
  }

  sort(): void {
    for (let index = 1; index < this.items.length; index += 1) {
      const current = this.items[index];
      if (current === undefined) continue;
      let position = index - 1;
      while (position >= 0) {
        const previous = this.items[position];
        if (previous === undefined || previous <= current) break;
        this.items[position + 1] = previous;
        position -= 1;
      }
      this.items[position + 1] = current;
    }
  }

  toByteArray(): GdPackedByteArray {
    const bytes: number[] = [];
    for (const value of this.items) {
      for (const byte of gdFloat32ToBytes(value)) bytes.push(byte);
    }
    return new GdPackedByteArray(bytes);
  }

  toPrintString(): string {
    return gdPackedPrint(this.items.map((value) => gdFormatFloat(value)));
  }
}

export class GdPackedStringArray {
  private items: string[];

  constructor(items: readonly GdElement[] = []) {
    this.items = [];
    for (const item of items) {
      this.items.push(gdPackedStringOf(item));
    }
  }

  values(): readonly string[] {
    return this.items;
  }

  copy(): GdPackedStringArray {
    return new GdPackedStringArray(this.items);
  }

  concat(other: GdPackedStringArray): GdPackedStringArray {
    const merged: string[] = [];
    for (const value of this.items) merged.push(value);
    for (const value of other.items) merged.push(value);
    return new GdPackedStringArray(merged);
  }

  equals(other: GdPackedStringArray): boolean {
    if (this.items.length !== other.items.length) return false;
    for (let index = 0; index < this.items.length; index += 1) {
      if (this.items[index] !== other.items[index]) return false;
    }
    return true;
  }

  append(value: GdElement): boolean {
    this.items.push(gdPackedStringOf(value));
    return false;
  }

  pushBack(value: GdElement): boolean {
    return this.append(value);
  }

  appendArray(other: GdPackedStringArray): void {
    for (const value of other.items) this.items.push(value);
  }

  bsearch(value: GdElement, before = true): number {
    const target = gdPackedStringOf(value);
    return gdPackedBsearch(
      this.items.length,
      (index) => {
        const item = this.items[index] ?? "";
        return item < target ? -1 : item > target ? 1 : 0;
      },
      before,
    );
  }

  clear(): void {
    this.items = [];
  }

  count(value: GdElement): number {
    const target = gdPackedStringOf(value);
    let total = 0;
    for (const item of this.items) {
      if (item === target) total += 1;
    }
    return total;
  }

  duplicate(): GdPackedStringArray {
    return this.copy();
  }

  erase(value: GdElement): boolean {
    const target = gdPackedStringOf(value);
    for (let index = 0; index < this.items.length; index += 1) {
      if (this.items[index] === target) {
        this.items.splice(index, 1);
        return true;
      }
    }
    return false;
  }

  fill(value: GdElement): void {
    const target = gdPackedStringOf(value);
    for (let index = 0; index < this.items.length; index += 1) {
      this.items[index] = target;
    }
  }

  find(value: GdElement, from = 0): number {
    const target = gdPackedStringOf(value);
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index < this.items.length; index += 1) {
      if (this.items[index] === target) return index;
    }
    return -1;
  }

  get(index: number): string {
    const value = this.items[gdPackedIndex(this.items.length, index, "PackedStringArray")];
    if (value === undefined) throw new RangeError("PackedStringArray index out of range");
    return value;
  }

  has(value: GdElement): boolean {
    return this.find(value) !== -1;
  }

  insert(atIndex: number, value: GdElement): number {
    if (!Number.isInteger(atIndex) || atIndex < 0 || atIndex > this.items.length) return 31;
    this.items.splice(atIndex, 0, gdPackedStringOf(value));
    return 0;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  removeAt(index: number): void {
    this.items.splice(gdPackedIndex(this.items.length, index, "PackedStringArray"), 1);
  }

  resize(newSize: number): number {
    if (!Number.isInteger(newSize) || newSize < 0) return 31;
    if (newSize < this.items.length) {
      this.items.length = newSize;
      return 0;
    }
    while (this.items.length < newSize) this.items.push("");
    return 0;
  }

  reverse(): void {
    this.items.reverse();
  }

  rfind(value: GdElement, from = -1): number {
    const target = gdPackedStringOf(value);
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index >= 0; index -= 1) {
      if (this.items[index] === target) return index;
    }
    return -1;
  }

  set(index: number, value: GdElement): void {
    this.items[gdPackedIndex(this.items.length, index, "PackedStringArray")] = gdPackedStringOf(value);
  }

  size(): number {
    return this.items.length;
  }

  slice(begin: number, end = 2147483647): GdPackedStringArray {
    const start = gdPackedSliceStart(this.items.length, begin);
    const stop = gdPackedSliceStart(this.items.length, end);
    const result: string[] = [];
    for (let index = start; index < stop; index += 1) {
      const value = this.items[index];
      if (value !== undefined) result.push(value);
    }
    return new GdPackedStringArray(result);
  }

  sort(): void {
    for (let index = 1; index < this.items.length; index += 1) {
      const current = this.items[index];
      if (current === undefined) continue;
      let position = index - 1;
      while (position >= 0) {
        const previous = this.items[position];
        if (previous === undefined || previous <= current) break;
        this.items[position + 1] = previous;
        position -= 1;
      }
      this.items[position + 1] = current;
    }
  }

  toByteArray(): GdPackedByteArray {
    const bytes: number[] = [];
    for (const value of this.items) {
      for (const byte of gdUtf8Bytes(value)) bytes.push(byte);
      bytes.push(0);
    }
    return new GdPackedByteArray(bytes);
  }

  toPrintString(): string {
    return gdPackedPrint(this.items.map((value) => gdQuoteString(value)));
  }
}

type JsonValue = unknown;

function gdJsonElementKind(values: readonly GdElement[]): string | undefined {
  if (values.length === 0) return undefined;
  if (values.every((value) => typeof value === "string")) return "String";
  if (values.every((value) => typeof value === "boolean")) return "bool";
  if (values.every((value) => value === null)) return "null";
  if (values.every((value) => typeof value === "number" && Number.isInteger(value))) return "int";
  if (values.every((value) => typeof value === "number")) return "float";
  return undefined;
}

function gdJsonSortKeys(keys: readonly GdKey[]): GdKey[] {
  const result = [...keys];
  for (let index = 1; index < result.length; index += 1) {
    const current = result[index];
    if (current === undefined) continue;
    let position = index - 1;
    while (position >= 0) {
      const previous = result[position];
      if (previous === undefined || previous <= current) break;
      result[position + 1] = previous;
      position -= 1;
    }
    result[position + 1] = current;
  }
  return result;
}

function gdJsonWrite(value: GdElement | GdArray | GdDict, indent: string, sortKeys: boolean, level: number): string {
  if (value === null) return "null";
  if (typeof value === "boolean") return gdFormatBool(value);
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new RangeError("JSON cannot represent non-finite numbers");
    return Number.isInteger(value) ? gdFormatInt(value) : gdFormatFloat(value);
  }
  if (typeof value === "object" && "kind" in value) {
    if (value.kind === "null") return "null";
    if (value.kind === "json") return value.jsonValue;
    if (value.kind === "vector3") throw new RangeError("JSON cannot represent a Vector3 variant");
    if (
      value.kind === "vector2" ||
      value.kind === "vector2i" ||
      value.kind === "vector3i" ||
      value.kind === "vector4" ||
      value.kind === "vector4i" ||
      value.kind === "rect2" ||
      value.kind === "rect2i" ||
      value.kind === "color" ||
      value.kind === "plane" ||
      value.kind === "quaternion"
    ) {
      throw new RangeError("JSON cannot represent a math variant");
    }
    if (value.kind === "packed") {
      throw new RangeError("JSON cannot represent a packed array variant");
    }
    if (value.kind === "array" || value.kind === "dict") return gdJsonWrite(value.value, indent, sortKeys, level);
    return gdJsonWrite(value.value, indent, sortKeys, level);
  }
  const childIndent = indent.repeat(level + 1);
  const closeIndent = indent.repeat(level);
  const newline = indent === "" ? "" : "\n";
  if (value instanceof GdArray) {
    const items = value.values();
    if (items.length === 0) return "[]";
    const parts = items.map((item) => gdJsonWrite(item, indent, sortKeys, level + 1));
    return indent === ""
      ? `[${parts.join(",")}]`
      : `[${newline}${parts.map((part) => `${childIndent}${part}`).join(`,${newline}`)}${newline}${closeIndent}]`;
  }
  const keys = sortKeys ? gdJsonSortKeys(value.keys()) : value.keys();
  if (keys.length === 0) return "{}";
  const parts = keys.map((key) => {
    const rendered = gdJsonWrite(value.get(key), indent, sortKeys, level + 1);
    return `${JSON.stringify(String(key))}:${rendered}`;
  });
  return indent === ""
    ? `{${parts.join(",")}}`
    : `{${newline}${parts.map((part) => `${childIndent}${part}`).join(`,${newline}`)}${newline}${closeIndent}}`;
}

function gdJsonRead(value: JsonValue): GdElement | GdArray | GdDict {
  if (typeof value === "number") return variantFloat(value);
  if (value === null || typeof value === "boolean" || typeof value === "string") {
    return value;
  }
  if (Array.isArray(value)) {
    const items = value.map((item: unknown) => gdJsonRead(item));
    const kind = gdJsonElementKind(items);
    return new GdArray(items, kind);
  }
  if (typeof value !== "object" || value === null) throw new TypeError("invalid JSON value");
  const entries = Object.entries(value).map(([key, item]) => [key, gdJsonRead(item)] as const);
  const values = entries.map(([, item]) => item);
  return new GdDict(entries, gdJsonElementKind(values));
}

export function gdJsonStringify(value: GdElement | GdArray | GdDict, indent = "", sortKeys = true, fullPrecision = false): string {
  void fullPrecision;
  return gdJsonWrite(value, indent, sortKeys, 0);
}

export function gdJsonParse(text: string): Variant {
  let parsed: JsonValue;
  try {
    parsed = JSON.parse(text) as JsonValue;
  } catch {
    throw new SyntaxError("invalid JSON text");
  }
  return variantJson(gdJsonRead(parsed));
}

export function gdArrayValues(array: GdArray): readonly GdElement[] {
  return array.values();
}

export function gdDictKeys(dict: GdDict): readonly GdKey[] {
  return dict.keys();
}

export function gdRange(first: number, second: number | undefined, third: number | undefined): GdArray {
  for (const value of [first, second, third]) {
    if (value !== undefined && !Number.isSafeInteger(value)) {
      throw new RangeError("range expects safe integer arguments");
    }
  }
  const start = second === undefined ? 0 : first;
  const stop = second === undefined ? first : second;
  const step = third === undefined ? 1 : third;
  if (step === 0) {
    throw new RangeError("range step cannot be zero");
  }
  const values: number[] = [];
  let current = start;
  while (step > 0 ? current < stop : current > stop) {
    values.push(current);
    current = gdIntAdd(current, step);
  }
  return new GdArray(values, "int");
}

export function variantInt(value: number): Variant {
  return { kind: "int", value };
}

export function variantFloat(value: number): Variant {
  return { kind: "float", value };
}

export function variantString(value: string): Variant {
  return { kind: "string", value };
}

export function variantBool(value: boolean): Variant {
  return { kind: "bool", value };
}

export function variantNull(): Variant {
  return { kind: "null" };
}

export function variantJson(value: GdElement | GdArray | GdDict): Variant {
  return {
    kind: "json",
    printValue: gdValueToPrint(value),
    jsonValue: gdJsonWrite(value, "", true, 0),
    rawValue: value,
  };
}

export function variantToPrint(value: Variant): string {
  switch (value.kind) {
    case "int":
      return gdFormatInt(value.value);
    case "float":
      return gdFormatFloat(value.value);
    case "string":
      return value.value;
    case "bool":
      return gdFormatBool(value.value);
    case "null":
      return gdFormatNull();
    case "vector2":
    case "vector2i":
    case "vector3":
    case "vector3i":
    case "vector4":
    case "vector4i":
    case "rect2":
    case "rect2i":
    case "color":
    case "plane":
    case "quaternion":
      return value.value.toPrintString();
    case "packed":
      return (value.value as { toPrintString(): string }).toPrintString();
    case "array":
    case "dict":
      return value.value.toPrintString();
    case "json":
      return value.printValue;
  }
}

export function variantTypeCode(value: Variant): number {
  switch (value.kind) {
    case "null":
      return 0;
    case "bool":
      return 1;
    case "int":
      return 2;
    case "float":
      return 3;
    case "string":
      return 4;
    case "vector2":
      return 5;
    case "vector2i":
      return 6;
    case "rect2":
      return 7;
    case "rect2i":
      return 8;
    case "vector3":
      return 9;
    case "vector3i":
      return 10;
    case "vector4":
      return 12;
    case "vector4i":
      return 13;
    case "plane":
      return 14;
    case "quaternion":
      return 15;
    case "color":
      return 20;
    case "dict":
      return 27;
    case "array":
      return 28;
    case "json":
      return 20;
    case "packed":
      if (value.packedKind === "byte") return 29;
      if (value.packedKind === "int32") return 30;
      if (value.packedKind === "int64") return 31;
      if (value.packedKind === "float32") return 32;
      if (value.packedKind === "float64") return 33;
      if (value.packedKind === "string") return 34;
      if (value.packedKind === "vector2") return 35;
      if (value.packedKind === "vector3") return 36;
      if (value.packedKind === "color") return 37;
      if (value.packedKind === "vector4") return 38;
      return 0;
  }
}

function assertSafeInteger(value: number): number {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError("integer result is outside the safe range");
  }
  return value;
}

export function variantAdd(left: Variant, right: Variant): Variant {
  if (left.kind === "string") {
    if (right.kind !== "string") {
      throw new TypeError("cannot add string and non-string Variant");
    }
    return variantString(left.value + right.value);
  }
  if (left.kind === "int" && right.kind === "int") {
    return variantInt(assertSafeInteger(left.value + right.value));
  }
  if ((left.kind === "int" || left.kind === "float") && (right.kind === "int" || right.kind === "float")) {
    return variantFloat(left.value + right.value);
  }
  throw new TypeError("unsupported Variant addition");
}

export * from "./math.ts";


export class GdPackedInt64Array {
  private items: number[];

  constructor(items: readonly GdElement[] = []) {
    this.items = [];
    for (const item of items) {
      this.items.push(gdPackedInt64Of(item));
    }
  }

  values(): readonly number[] {
    return this.items;
  }

  copy(): GdPackedInt64Array {
    return new GdPackedInt64Array(this.items);
  }

  concat(other: GdPackedInt64Array): GdPackedInt64Array {
    const merged: number[] = [];
    for (const value of this.items) merged.push(value);
    for (const value of other.items) merged.push(value);
    return new GdPackedInt64Array(merged);
  }

  equals(other: GdPackedInt64Array): boolean {
    if (this.items.length !== other.items.length) return false;
    for (let index = 0; index < this.items.length; index += 1) {
      if (this.items[index] !== other.items[index]) return false;
    }
    return true;
  }

  append(value: GdElement): boolean {
    this.items.push(gdPackedInt64Of(value));
    return false;
  }

  pushBack(value: GdElement): boolean {
    return this.append(value);
  }

  appendArray(other: GdPackedInt64Array): void {
    for (const value of other.items) this.items.push(value);
  }

  bsearch(value: GdElement, before = true): number {
    const target = gdPackedInt64Of(value);
    return gdPackedBsearch(this.items.length, (index) => (this.items[index] ?? 0) - target, before);
  }

  clear(): void {
    this.items = [];
  }

  count(value: GdElement): number {
    const target = gdPackedInt64Of(value);
    let total = 0;
    for (const item of this.items) {
      if (item === target) total += 1;
    }
    return total;
  }

  duplicate(): GdPackedInt64Array {
    return this.copy();
  }

  erase(value: GdElement): boolean {
    const target = gdPackedInt64Of(value);
    for (let index = 0; index < this.items.length; index += 1) {
      if (this.items[index] === target) {
        this.items.splice(index, 1);
        return true;
      }
    }
    return false;
  }

  fill(value: GdElement): void {
    const target = gdPackedInt64Of(value);
    for (let index = 0; index < this.items.length; index += 1) {
      this.items[index] = target;
    }
  }

  find(value: GdElement, from = 0): number {
    const target = gdPackedInt64Of(value);
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index < this.items.length; index += 1) {
      if (this.items[index] === target) return index;
    }
    return -1;
  }

  get(index: number): number {
    const value = this.items[gdPackedIndex(this.items.length, index, "PackedInt64Array")];
    if (value === undefined) throw new RangeError("PackedInt64Array index out of range");
    return value;
  }

  has(value: GdElement): boolean {
    return this.find(value) !== -1;
  }

  insert(atIndex: number, value: GdElement): number {
    if (!Number.isInteger(atIndex) || atIndex < 0 || atIndex > this.items.length) return 31;
    this.items.splice(atIndex, 0, gdPackedInt64Of(value));
    return 0;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  removeAt(index: number): void {
    this.items.splice(gdPackedIndex(this.items.length, index, "PackedInt64Array"), 1);
  }

  resize(newSize: number): number {
    if (!Number.isInteger(newSize) || newSize < 0) return 31;
    if (newSize < this.items.length) {
      this.items.length = newSize;
      return 0;
    }
    while (this.items.length < newSize) this.items.push(0);
    return 0;
  }

  reverse(): void {
    this.items.reverse();
  }

  rfind(value: GdElement, from = -1): number {
    const target = gdPackedInt64Of(value);
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index >= 0; index -= 1) {
      if (this.items[index] === target) return index;
    }
    return -1;
  }

  set(index: number, value: GdElement): void {
    this.items[gdPackedIndex(this.items.length, index, "PackedInt64Array")] = gdPackedInt64Of(value);
  }

  size(): number {
    return this.items.length;
  }

  slice(begin: number, end = 2147483647): GdPackedInt64Array {
    const start = gdPackedSliceStart(this.items.length, begin);
    const stop = gdPackedSliceStart(this.items.length, end);
    const result: number[] = [];
    for (let index = start; index < stop; index += 1) {
      const value = this.items[index];
      if (value !== undefined) result.push(value);
    }
    return new GdPackedInt64Array(result);
  }

  sort(): void {
    for (let index = 1; index < this.items.length; index += 1) {
      const current = this.items[index];
      if (current === undefined) continue;
      let position = index - 1;
      while (position >= 0) {
        const previous = this.items[position];
        if (previous === undefined || previous <= current) break;
        this.items[position + 1] = previous;
        position -= 1;
      }
      this.items[position + 1] = current;
    }
  }

  toByteArray(): GdPackedByteArray {
    const bytes: number[] = [];
    for (const value of this.items) {
      for (const byte of gdInt64ToBytes(value)) bytes.push(byte);
    }
    return new GdPackedByteArray(bytes);
  }

  toPrintString(): string {
    return gdPackedPrint(this.items.map((value) => gdFormatInt(value)));
  }
}

export class GdPackedFloat64Array {
  private items: number[];

  constructor(items: readonly GdElement[] = []) {
    this.items = [];
    for (const item of items) {
      this.items.push(gdPackedFloat64Of(item));
    }
  }

  values(): readonly number[] {
    return this.items;
  }

  copy(): GdPackedFloat64Array {
    return new GdPackedFloat64Array(this.items);
  }

  concat(other: GdPackedFloat64Array): GdPackedFloat64Array {
    const merged: number[] = [];
    for (const value of this.items) merged.push(value);
    for (const value of other.items) merged.push(value);
    return new GdPackedFloat64Array(merged);
  }

  equals(other: GdPackedFloat64Array): boolean {
    if (this.items.length !== other.items.length) return false;
    for (let index = 0; index < this.items.length; index += 1) {
      if (this.items[index] !== other.items[index]) return false;
    }
    return true;
  }

  append(value: GdElement): boolean {
    this.items.push(gdPackedFloat64Of(value));
    return false;
  }

  pushBack(value: GdElement): boolean {
    return this.append(value);
  }

  appendArray(other: GdPackedFloat64Array): void {
    for (const value of other.items) this.items.push(value);
  }

  bsearch(value: GdElement, before = true): number {
    const target = gdPackedFloat64Of(value);
    return gdPackedBsearch(this.items.length, (index) => (this.items[index] ?? 0) - target, before);
  }

  clear(): void {
    this.items = [];
  }

  count(value: GdElement): number {
    const target = gdPackedFloat64Of(value);
    let total = 0;
    for (const item of this.items) {
      if (item === target) total += 1;
    }
    return total;
  }

  duplicate(): GdPackedFloat64Array {
    return this.copy();
  }

  erase(value: GdElement): boolean {
    const target = gdPackedFloat64Of(value);
    for (let index = 0; index < this.items.length; index += 1) {
      if (this.items[index] === target) {
        this.items.splice(index, 1);
        return true;
      }
    }
    return false;
  }

  fill(value: GdElement): void {
    const target = gdPackedFloat64Of(value);
    for (let index = 0; index < this.items.length; index += 1) {
      this.items[index] = target;
    }
  }

  find(value: GdElement, from = 0): number {
    const target = gdPackedFloat64Of(value);
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index < this.items.length; index += 1) {
      if (this.items[index] === target) return index;
    }
    return -1;
  }

  get(index: number): number {
    const value = this.items[gdPackedIndex(this.items.length, index, "PackedFloat64Array")];
    if (value === undefined) throw new RangeError("PackedFloat64Array index out of range");
    return value;
  }

  has(value: GdElement): boolean {
    return this.find(value) !== -1;
  }

  insert(atIndex: number, value: GdElement): number {
    if (!Number.isInteger(atIndex) || atIndex < 0 || atIndex > this.items.length) return 31;
    this.items.splice(atIndex, 0, gdPackedFloat64Of(value));
    return 0;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  removeAt(index: number): void {
    this.items.splice(gdPackedIndex(this.items.length, index, "PackedFloat64Array"), 1);
  }

  resize(newSize: number): number {
    if (!Number.isInteger(newSize) || newSize < 0) return 31;
    if (newSize < this.items.length) {
      this.items.length = newSize;
      return 0;
    }
    while (this.items.length < newSize) this.items.push(0);
    return 0;
  }

  reverse(): void {
    this.items.reverse();
  }

  rfind(value: GdElement, from = -1): number {
    const target = gdPackedFloat64Of(value);
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index >= 0; index -= 1) {
      if (this.items[index] === target) return index;
    }
    return -1;
  }

  set(index: number, value: GdElement): void {
    this.items[gdPackedIndex(this.items.length, index, "PackedFloat64Array")] = gdPackedFloat64Of(value);
  }

  size(): number {
    return this.items.length;
  }

  slice(begin: number, end = 2147483647): GdPackedFloat64Array {
    const start = gdPackedSliceStart(this.items.length, begin);
    const stop = gdPackedSliceStart(this.items.length, end);
    const result: number[] = [];
    for (let index = start; index < stop; index += 1) {
      const value = this.items[index];
      if (value !== undefined) result.push(value);
    }
    return new GdPackedFloat64Array(result);
  }

  sort(): void {
    for (let index = 1; index < this.items.length; index += 1) {
      const current = this.items[index];
      if (current === undefined) continue;
      let position = index - 1;
      while (position >= 0) {
        const previous = this.items[position];
        if (previous === undefined || previous <= current) break;
        this.items[position + 1] = previous;
        position -= 1;
      }
      this.items[position + 1] = current;
    }
  }

  toByteArray(): GdPackedByteArray {
    const bytes: number[] = [];
    for (const value of this.items) {
      for (const byte of gdFloat64ToBytes(value)) bytes.push(byte);
    }
    return new GdPackedByteArray(bytes);
  }

  toPrintString(): string {
    return gdPackedPrint(this.items.map((value) => gdFormatFloat(value)));
  }
}

export class GdPackedVector2Array {
  private items: GdVector2[];

  constructor(items: readonly GdVector2[] = []) {
    this.items = [];
    for (const item of items) {
      this.items.push(item.copy());
    }
  }

  values(): readonly GdVector2[] {
    return this.items;
  }

  copy(): GdPackedVector2Array {
    return new GdPackedVector2Array(this.items);
  }

  concat(other: GdPackedVector2Array): GdPackedVector2Array {
    const merged: GdVector2[] = [];
    for (const value of this.items) merged.push(value.copy());
    for (const value of other.items) merged.push(value.copy());
    return new GdPackedVector2Array(merged);
  }

  equals(other: GdPackedVector2Array): boolean {
    if (this.items.length !== other.items.length) return false;
    for (let index = 0; index < this.items.length; index += 1) {
      const left = this.items[index];
      const right = other.items[index];
      if (left === undefined || right === undefined || !left.equals(right)) return false;
    }
    return true;
  }

  private compare(left: GdVector2, right: GdVector2): number {
    if (left.x !== right.x) return left.x < right.x ? -1 : 1;
    if (left.y !== right.y) return left.y < right.y ? -1 : 1;
    return 0;
  }

  append(value: GdVector2): boolean {
    this.items.push(value.copy());
    return false;
  }

  pushBack(value: GdVector2): boolean {
    return this.append(value);
  }

  appendArray(other: GdPackedVector2Array): void {
    for (const value of other.items) this.items.push(value.copy());
  }

  bsearch(value: GdVector2, before = true): number {
    return gdPackedBsearch(
      this.items.length,
      (index) => {
        const item = this.items[index];
        if (item === undefined) return 0;
        return this.compare(item, value);
      },
      before,
    );
  }

  clear(): void {
    this.items = [];
  }

  count(value: GdVector2): number {
    let total = 0;
    for (const item of this.items) {
      if (item.equals(value)) total += 1;
    }
    return total;
  }

  duplicate(): GdPackedVector2Array {
    return this.copy();
  }

  erase(value: GdVector2): boolean {
    for (let index = 0; index < this.items.length; index += 1) {
      const item = this.items[index];
      if (item !== undefined && item.equals(value)) {
        this.items.splice(index, 1);
        return true;
      }
    }
    return false;
  }

  fill(value: GdVector2): void {
    for (let index = 0; index < this.items.length; index += 1) {
      this.items[index] = value.copy();
    }
  }

  find(value: GdVector2, from = 0): number {
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index < this.items.length; index += 1) {
      const item = this.items[index];
      if (item !== undefined && item.equals(value)) return index;
    }
    return -1;
  }

  get(index: number): GdVector2 {
    const value = this.items[gdPackedIndex(this.items.length, index, "GdPackedVector2Array")];
    if (value === undefined) throw new RangeError("GdPackedVector2Array index out of range");
    return value.copy();
  }

  has(value: GdVector2): boolean {
    return this.find(value) !== -1;
  }

  insert(atIndex: number, value: GdVector2): number {
    if (!Number.isInteger(atIndex) || atIndex < 0 || atIndex > this.items.length) return 31;
    this.items.splice(atIndex, 0, value.copy());
    return 0;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  removeAt(index: number): void {
    this.items.splice(gdPackedIndex(this.items.length, index, "GdPackedVector2Array"), 1);
  }

  resize(newSize: number): number {
    if (!Number.isInteger(newSize) || newSize < 0) return 31;
    if (newSize < this.items.length) {
      this.items.length = newSize;
      return 0;
    }
    while (this.items.length < newSize) this.items.push(new GdVector2(0, 0));
    return 0;
  }

  reverse(): void {
    this.items.reverse();
  }

  rfind(value: GdVector2, from = -1): number {
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index >= 0; index -= 1) {
      const item = this.items[index];
      if (item !== undefined && item.equals(value)) return index;
    }
    return -1;
  }

  set(index: number, value: GdVector2): void {
    this.items[gdPackedIndex(this.items.length, index, "GdPackedVector2Array")] = value.copy();
  }

  size(): number {
    return this.items.length;
  }

  slice(begin: number, end = 2147483647): GdPackedVector2Array {
    const start = gdPackedSliceStart(this.items.length, begin);
    const stop = gdPackedSliceStart(this.items.length, end);
    const result: GdVector2[] = [];
    for (let index = start; index < stop; index += 1) {
      const value = this.items[index];
      if (value !== undefined) result.push(value.copy());
    }
    return new GdPackedVector2Array(result);
  }

  sort(): void {
    for (let index = 1; index < this.items.length; index += 1) {
      const current = this.items[index];
      if (current === undefined) continue;
      let position = index - 1;
      while (position >= 0) {
        const previous = this.items[position];
        if (previous === undefined || this.compare(current, previous) >= 0) break;
        this.items[position + 1] = previous;
        position -= 1;
      }
      this.items[position + 1] = current;
    }
  }

  toByteArray(): GdPackedByteArray {
    const bytes: number[] = [];
    for (const value of this.items) {
      for (const byte of gdFloat32ToBytes(value.x)) bytes.push(byte);
      for (const byte of gdFloat32ToBytes(value.y)) bytes.push(byte);
    }
    return new GdPackedByteArray(bytes);
  }

  toPrintString(): string {
    return gdPackedPrint(this.items.map((value) => value.toPrintString()));
  }
}

export class GdPackedVector3Array {
  private items: GdVector3[];

  constructor(items: readonly GdVector3[] = []) {
    this.items = [];
    for (const item of items) {
      this.items.push(item.copy());
    }
  }

  values(): readonly GdVector3[] {
    return this.items;
  }

  copy(): GdPackedVector3Array {
    return new GdPackedVector3Array(this.items);
  }

  concat(other: GdPackedVector3Array): GdPackedVector3Array {
    const merged: GdVector3[] = [];
    for (const value of this.items) merged.push(value.copy());
    for (const value of other.items) merged.push(value.copy());
    return new GdPackedVector3Array(merged);
  }

  equals(other: GdPackedVector3Array): boolean {
    if (this.items.length !== other.items.length) return false;
    for (let index = 0; index < this.items.length; index += 1) {
      const left = this.items[index];
      const right = other.items[index];
      if (left === undefined || right === undefined || !left.equals(right)) return false;
    }
    return true;
  }

  private compare(left: GdVector3, right: GdVector3): number {
    if (left.x !== right.x) return left.x < right.x ? -1 : 1;
    if (left.y !== right.y) return left.y < right.y ? -1 : 1;
    if (left.z !== right.z) return left.z < right.z ? -1 : 1;
    return 0;
  }

  append(value: GdVector3): boolean {
    this.items.push(value.copy());
    return false;
  }

  pushBack(value: GdVector3): boolean {
    return this.append(value);
  }

  appendArray(other: GdPackedVector3Array): void {
    for (const value of other.items) this.items.push(value.copy());
  }

  bsearch(value: GdVector3, before = true): number {
    return gdPackedBsearch(
      this.items.length,
      (index) => {
        const item = this.items[index];
        if (item === undefined) return 0;
        return this.compare(item, value);
      },
      before,
    );
  }

  clear(): void {
    this.items = [];
  }

  count(value: GdVector3): number {
    let total = 0;
    for (const item of this.items) {
      if (item.equals(value)) total += 1;
    }
    return total;
  }

  duplicate(): GdPackedVector3Array {
    return this.copy();
  }

  erase(value: GdVector3): boolean {
    for (let index = 0; index < this.items.length; index += 1) {
      const item = this.items[index];
      if (item !== undefined && item.equals(value)) {
        this.items.splice(index, 1);
        return true;
      }
    }
    return false;
  }

  fill(value: GdVector3): void {
    for (let index = 0; index < this.items.length; index += 1) {
      this.items[index] = value.copy();
    }
  }

  find(value: GdVector3, from = 0): number {
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index < this.items.length; index += 1) {
      const item = this.items[index];
      if (item !== undefined && item.equals(value)) return index;
    }
    return -1;
  }

  get(index: number): GdVector3 {
    const value = this.items[gdPackedIndex(this.items.length, index, "GdPackedVector3Array")];
    if (value === undefined) throw new RangeError("GdPackedVector3Array index out of range");
    return value.copy();
  }

  has(value: GdVector3): boolean {
    return this.find(value) !== -1;
  }

  insert(atIndex: number, value: GdVector3): number {
    if (!Number.isInteger(atIndex) || atIndex < 0 || atIndex > this.items.length) return 31;
    this.items.splice(atIndex, 0, value.copy());
    return 0;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  removeAt(index: number): void {
    this.items.splice(gdPackedIndex(this.items.length, index, "GdPackedVector3Array"), 1);
  }

  resize(newSize: number): number {
    if (!Number.isInteger(newSize) || newSize < 0) return 31;
    if (newSize < this.items.length) {
      this.items.length = newSize;
      return 0;
    }
    while (this.items.length < newSize) this.items.push(new GdVector3(0, 0, 0));
    return 0;
  }

  reverse(): void {
    this.items.reverse();
  }

  rfind(value: GdVector3, from = -1): number {
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index >= 0; index -= 1) {
      const item = this.items[index];
      if (item !== undefined && item.equals(value)) return index;
    }
    return -1;
  }

  set(index: number, value: GdVector3): void {
    this.items[gdPackedIndex(this.items.length, index, "GdPackedVector3Array")] = value.copy();
  }

  size(): number {
    return this.items.length;
  }

  slice(begin: number, end = 2147483647): GdPackedVector3Array {
    const start = gdPackedSliceStart(this.items.length, begin);
    const stop = gdPackedSliceStart(this.items.length, end);
    const result: GdVector3[] = [];
    for (let index = start; index < stop; index += 1) {
      const value = this.items[index];
      if (value !== undefined) result.push(value.copy());
    }
    return new GdPackedVector3Array(result);
  }

  sort(): void {
    for (let index = 1; index < this.items.length; index += 1) {
      const current = this.items[index];
      if (current === undefined) continue;
      let position = index - 1;
      while (position >= 0) {
        const previous = this.items[position];
        if (previous === undefined || this.compare(current, previous) >= 0) break;
        this.items[position + 1] = previous;
        position -= 1;
      }
      this.items[position + 1] = current;
    }
  }

  toByteArray(): GdPackedByteArray {
    const bytes: number[] = [];
    for (const value of this.items) {
      for (const byte of gdFloat32ToBytes(value.x)) bytes.push(byte);
      for (const byte of gdFloat32ToBytes(value.y)) bytes.push(byte);
      for (const byte of gdFloat32ToBytes(value.z)) bytes.push(byte);
    }
    return new GdPackedByteArray(bytes);
  }

  toPrintString(): string {
    return gdPackedPrint(this.items.map((value) => value.toPrintString()));
  }
}

export class GdPackedVector4Array {
  private items: GdVector4[];

  constructor(items: readonly GdVector4[] = []) {
    this.items = [];
    for (const item of items) {
      this.items.push(item.copy());
    }
  }

  values(): readonly GdVector4[] {
    return this.items;
  }

  copy(): GdPackedVector4Array {
    return new GdPackedVector4Array(this.items);
  }

  concat(other: GdPackedVector4Array): GdPackedVector4Array {
    const merged: GdVector4[] = [];
    for (const value of this.items) merged.push(value.copy());
    for (const value of other.items) merged.push(value.copy());
    return new GdPackedVector4Array(merged);
  }

  equals(other: GdPackedVector4Array): boolean {
    if (this.items.length !== other.items.length) return false;
    for (let index = 0; index < this.items.length; index += 1) {
      const left = this.items[index];
      const right = other.items[index];
      if (left === undefined || right === undefined || !left.equals(right)) return false;
    }
    return true;
  }

  private compare(left: GdVector4, right: GdVector4): number {
    if (left.x !== right.x) return left.x < right.x ? -1 : 1;
    if (left.y !== right.y) return left.y < right.y ? -1 : 1;
    if (left.z !== right.z) return left.z < right.z ? -1 : 1;
    if (left.w !== right.w) return left.w < right.w ? -1 : 1;
    return 0;
  }

  append(value: GdVector4): boolean {
    this.items.push(value.copy());
    return false;
  }

  pushBack(value: GdVector4): boolean {
    return this.append(value);
  }

  appendArray(other: GdPackedVector4Array): void {
    for (const value of other.items) this.items.push(value.copy());
  }

  bsearch(value: GdVector4, before = true): number {
    return gdPackedBsearch(
      this.items.length,
      (index) => {
        const item = this.items[index];
        if (item === undefined) return 0;
        return this.compare(item, value);
      },
      before,
    );
  }

  clear(): void {
    this.items = [];
  }

  count(value: GdVector4): number {
    let total = 0;
    for (const item of this.items) {
      if (item.equals(value)) total += 1;
    }
    return total;
  }

  duplicate(): GdPackedVector4Array {
    return this.copy();
  }

  erase(value: GdVector4): boolean {
    for (let index = 0; index < this.items.length; index += 1) {
      const item = this.items[index];
      if (item !== undefined && item.equals(value)) {
        this.items.splice(index, 1);
        return true;
      }
    }
    return false;
  }

  fill(value: GdVector4): void {
    for (let index = 0; index < this.items.length; index += 1) {
      this.items[index] = value.copy();
    }
  }

  find(value: GdVector4, from = 0): number {
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index < this.items.length; index += 1) {
      const item = this.items[index];
      if (item !== undefined && item.equals(value)) return index;
    }
    return -1;
  }

  get(index: number): GdVector4 {
    const value = this.items[gdPackedIndex(this.items.length, index, "GdPackedVector4Array")];
    if (value === undefined) throw new RangeError("GdPackedVector4Array index out of range");
    return value.copy();
  }

  has(value: GdVector4): boolean {
    return this.find(value) !== -1;
  }

  insert(atIndex: number, value: GdVector4): number {
    if (!Number.isInteger(atIndex) || atIndex < 0 || atIndex > this.items.length) return 31;
    this.items.splice(atIndex, 0, value.copy());
    return 0;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  removeAt(index: number): void {
    this.items.splice(gdPackedIndex(this.items.length, index, "GdPackedVector4Array"), 1);
  }

  resize(newSize: number): number {
    if (!Number.isInteger(newSize) || newSize < 0) return 31;
    if (newSize < this.items.length) {
      this.items.length = newSize;
      return 0;
    }
    while (this.items.length < newSize) this.items.push(new GdVector4(0, 0, 0, 0));
    return 0;
  }

  reverse(): void {
    this.items.reverse();
  }

  rfind(value: GdVector4, from = -1): number {
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index >= 0; index -= 1) {
      const item = this.items[index];
      if (item !== undefined && item.equals(value)) return index;
    }
    return -1;
  }

  set(index: number, value: GdVector4): void {
    this.items[gdPackedIndex(this.items.length, index, "GdPackedVector4Array")] = value.copy();
  }

  size(): number {
    return this.items.length;
  }

  slice(begin: number, end = 2147483647): GdPackedVector4Array {
    const start = gdPackedSliceStart(this.items.length, begin);
    const stop = gdPackedSliceStart(this.items.length, end);
    const result: GdVector4[] = [];
    for (let index = start; index < stop; index += 1) {
      const value = this.items[index];
      if (value !== undefined) result.push(value.copy());
    }
    return new GdPackedVector4Array(result);
  }

  sort(): void {
    for (let index = 1; index < this.items.length; index += 1) {
      const current = this.items[index];
      if (current === undefined) continue;
      let position = index - 1;
      while (position >= 0) {
        const previous = this.items[position];
        if (previous === undefined || this.compare(current, previous) >= 0) break;
        this.items[position + 1] = previous;
        position -= 1;
      }
      this.items[position + 1] = current;
    }
  }

  toByteArray(): GdPackedByteArray {
    const bytes: number[] = [];
    for (const value of this.items) {
      for (const byte of gdFloat32ToBytes(value.x)) bytes.push(byte);
      for (const byte of gdFloat32ToBytes(value.y)) bytes.push(byte);
      for (const byte of gdFloat32ToBytes(value.z)) bytes.push(byte);
      for (const byte of gdFloat32ToBytes(value.w)) bytes.push(byte);
    }
    return new GdPackedByteArray(bytes);
  }

  toPrintString(): string {
    return gdPackedPrint(this.items.map((value) => value.toPrintString()));
  }
}

export class GdPackedColorArray {
  private items: GdColor[];

  constructor(items: readonly GdColor[] = []) {
    this.items = [];
    for (const item of items) {
      this.items.push(item.copy());
    }
  }

  values(): readonly GdColor[] {
    return this.items;
  }

  copy(): GdPackedColorArray {
    return new GdPackedColorArray(this.items);
  }

  concat(other: GdPackedColorArray): GdPackedColorArray {
    const merged: GdColor[] = [];
    for (const value of this.items) merged.push(value.copy());
    for (const value of other.items) merged.push(value.copy());
    return new GdPackedColorArray(merged);
  }

  equals(other: GdPackedColorArray): boolean {
    if (this.items.length !== other.items.length) return false;
    for (let index = 0; index < this.items.length; index += 1) {
      const left = this.items[index];
      const right = other.items[index];
      if (left === undefined || right === undefined || !left.equals(right)) return false;
    }
    return true;
  }

  private compare(left: GdColor, right: GdColor): number {
    if (left.r !== right.r) return left.r < right.r ? -1 : 1;
    if (left.g !== right.g) return left.g < right.g ? -1 : 1;
    if (left.b !== right.b) return left.b < right.b ? -1 : 1;
    if (left.a !== right.a) return left.a < right.a ? -1 : 1;
    return 0;
  }

  append(value: GdColor): boolean {
    this.items.push(value.copy());
    return false;
  }

  pushBack(value: GdColor): boolean {
    return this.append(value);
  }

  appendArray(other: GdPackedColorArray): void {
    for (const value of other.items) this.items.push(value.copy());
  }

  bsearch(value: GdColor, before = true): number {
    return gdPackedBsearch(
      this.items.length,
      (index) => {
        const item = this.items[index];
        if (item === undefined) return 0;
        return this.compare(item, value);
      },
      before,
    );
  }

  clear(): void {
    this.items = [];
  }

  count(value: GdColor): number {
    let total = 0;
    for (const item of this.items) {
      if (item.equals(value)) total += 1;
    }
    return total;
  }

  duplicate(): GdPackedColorArray {
    return this.copy();
  }

  erase(value: GdColor): boolean {
    for (let index = 0; index < this.items.length; index += 1) {
      const item = this.items[index];
      if (item !== undefined && item.equals(value)) {
        this.items.splice(index, 1);
        return true;
      }
    }
    return false;
  }

  fill(value: GdColor): void {
    for (let index = 0; index < this.items.length; index += 1) {
      this.items[index] = value.copy();
    }
  }

  find(value: GdColor, from = 0): number {
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index < this.items.length; index += 1) {
      const item = this.items[index];
      if (item !== undefined && item.equals(value)) return index;
    }
    return -1;
  }

  get(index: number): GdColor {
    const value = this.items[gdPackedIndex(this.items.length, index, "GdPackedColorArray")];
    if (value === undefined) throw new RangeError("GdPackedColorArray index out of range");
    return value.copy();
  }

  has(value: GdColor): boolean {
    return this.find(value) !== -1;
  }

  insert(atIndex: number, value: GdColor): number {
    if (!Number.isInteger(atIndex) || atIndex < 0 || atIndex > this.items.length) return 31;
    this.items.splice(atIndex, 0, value.copy());
    return 0;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  removeAt(index: number): void {
    this.items.splice(gdPackedIndex(this.items.length, index, "GdPackedColorArray"), 1);
  }

  resize(newSize: number): number {
    if (!Number.isInteger(newSize) || newSize < 0) return 31;
    if (newSize < this.items.length) {
      this.items.length = newSize;
      return 0;
    }
    while (this.items.length < newSize) this.items.push(new GdColor(0, 0, 0, 1));
    return 0;
  }

  reverse(): void {
    this.items.reverse();
  }

  rfind(value: GdColor, from = -1): number {
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index >= 0; index -= 1) {
      const item = this.items[index];
      if (item !== undefined && item.equals(value)) return index;
    }
    return -1;
  }

  set(index: number, value: GdColor): void {
    this.items[gdPackedIndex(this.items.length, index, "GdPackedColorArray")] = value.copy();
  }

  size(): number {
    return this.items.length;
  }

  slice(begin: number, end = 2147483647): GdPackedColorArray {
    const start = gdPackedSliceStart(this.items.length, begin);
    const stop = gdPackedSliceStart(this.items.length, end);
    const result: GdColor[] = [];
    for (let index = start; index < stop; index += 1) {
      const value = this.items[index];
      if (value !== undefined) result.push(value.copy());
    }
    return new GdPackedColorArray(result);
  }

  sort(): void {
    for (let index = 1; index < this.items.length; index += 1) {
      const current = this.items[index];
      if (current === undefined) continue;
      let position = index - 1;
      while (position >= 0) {
        const previous = this.items[position];
        if (previous === undefined || this.compare(current, previous) >= 0) break;
        this.items[position + 1] = previous;
        position -= 1;
      }
      this.items[position + 1] = current;
    }
  }

  toByteArray(): GdPackedByteArray {
    const bytes: number[] = [];
    for (const value of this.items) {
      for (const byte of gdFloat32ToBytes(value.r)) bytes.push(byte);
      for (const byte of gdFloat32ToBytes(value.g)) bytes.push(byte);
      for (const byte of gdFloat32ToBytes(value.b)) bytes.push(byte);
      for (const byte of gdFloat32ToBytes(value.a)) bytes.push(byte);
    }
    return new GdPackedByteArray(bytes);
  }

  toPrintString(): string {
    return gdPackedPrint(this.items.map((value) => value.toPrintString()));
  }
}

// ---------------------------------------------------------------------------
// P14 Time helpers (Godot 4.6 core/os/time.cpp semantics)
// ---------------------------------------------------------------------------

const GD_MONTH_DAYS_TABLE: readonly (readonly number[])[] = [
  [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
  [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
];
const GD_UNIX_EPOCH_YEAR = 1970;
const GD_WEEKDAY_THURSDAY = 4;

function gdTimeTruncDiv(value: number, divisor: number): number {
  return Math.trunc(value / divisor);
}

function gdIsLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function gdTotalLeapDays(year: number): number {
  if (year > 0) {
    const previous = year - 1;
    return 1 + (gdTimeTruncDiv(previous, 4) - gdTimeTruncDiv(previous, 100) + gdTimeTruncDiv(previous, 400));
  }
  return gdTimeTruncDiv(year, 4) - gdTimeTruncDiv(year, 100) + gdTimeTruncDiv(year, 400);
}

function gdYearToDays(year: number): number {
  return year * 365 + gdTotalLeapDays(year);
}

function gdDaysToYear(days: number): number {
  let year = gdTimeTruncDiv(400 * days, gdYearToDays(400));
  if (year < 0) {
    year -= 1;
  }
  if (gdYearToDays(year) > days) {
    year -= 1;
  }
  if (gdYearToDays(year + 1) <= days) {
    year += 1;
  }
  return year;
}

function gdPosMod(value: number, modulo: number): number {
  const remainder = value % modulo;
  return remainder < 0 ? remainder + modulo : remainder;
}

interface GdTimeYmd {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly weekday: number;
  readonly dayNumber: number;
}

function gdUnixToYmd(unixTime: number): GdTimeYmd {
  const dayNumber = Math.floor(unixTime / 86400);
  let dayOfYear = dayNumber + gdYearToDays(GD_UNIX_EPOCH_YEAR);
  const year = gdDaysToYear(dayOfYear);
  dayOfYear -= gdYearToDays(year);
  const leap = gdIsLeapYear(year) ? 1 : 0;
  let monthIndex = 0;
  for (;;) {
    const monthDays = GD_MONTH_DAYS_TABLE[leap]?.[monthIndex] ?? 0;
    if (dayOfYear < monthDays) {
      break;
    }
    dayOfYear -= monthDays;
    monthIndex += 1;
  }
  return {
    year,
    month: monthIndex + 1,
    day: dayOfYear + 1,
    weekday: gdPosMod(dayNumber + GD_WEEKDAY_THURSDAY, 7),
    dayNumber,
  };
}

function gdUnixToHms(unixTime: number): readonly [number, number, number] {
  const dayClock = gdPosMod(unixTime, 86400);
  const second = dayClock % 60;
  const minute = Math.floor(dayClock / 60) % 60;
  const hour = Math.floor(dayClock / 3600);
  return [hour, minute, second];
}

function gdPadNumber(value: number, width: number): string {
  if (value < 0) {
    return `-${String(-value).padStart(width - 1, "0")}`;
  }
  return String(value).padStart(width, "0");
}

function gdDatetimeString(ymd: GdTimeYmd, hms: readonly [number, number, number], useSpace: boolean): string {
  const separator = useSpace ? " " : "T";
  const date = `${gdPadNumber(ymd.year, 4)}-${gdPadNumber(ymd.month, 2)}-${gdPadNumber(ymd.day, 2)}`;
  const time = `${gdPadNumber(hms[0], 2)}:${gdPadNumber(hms[1], 2)}:${gdPadNumber(hms[2], 2)}`;
  return `${date}${separator}${time}`;
}

function gdDateString(ymd: GdTimeYmd): string {
  return `${gdPadNumber(ymd.year, 4)}-${gdPadNumber(ymd.month, 2)}-${gdPadNumber(ymd.day, 2)}`;
}

function gdTimeString(hms: readonly [number, number, number]): string {
  return `${gdPadNumber(hms[0], 2)}:${gdPadNumber(hms[1], 2)}:${gdPadNumber(hms[2], 2)}`;
}

function gdYmdToDayNumber(year: number, month: number, day: number): number {
  let dayNumber = day - 1;
  const leap = gdIsLeapYear(year) ? 1 : 0;
  for (let index = 0; index < month - 1; index += 1) {
    dayNumber += GD_MONTH_DAYS_TABLE[leap]?.[index] ?? 0;
  }
  dayNumber += gdYearToDays(year);
  dayNumber -= gdYearToDays(GD_UNIX_EPOCH_YEAR);
  return dayNumber;
}

function gdDatetimeDict(ymd: GdTimeYmd, hms: readonly [number, number, number]): GdDict {
  return new GdDict(
    [
      ["year", ymd.year],
      ["month", ymd.month],
      ["day", ymd.day],
      ["weekday", ymd.weekday],
      ["hour", hms[0]],
      ["minute", hms[1]],
      ["second", hms[2]],
    ],
    "int",
  );
}

export function gdTimeUnixFromDatetimeDict(datetime: GdDict): number {
  if (datetime.size() === 0) {
    return 0;
  }
  const read = (key: string, fallback: number): number => {
    if (!datetime.has(key)) {
      return fallback;
    }
    const value = datetime.get(key);
    return typeof value === "number" ? value : fallback;
  };
  const year = read("year", GD_UNIX_EPOCH_YEAR);
  const month = read("month", 1);
  const day = read("day", 1);
  const hour = read("hour", 0);
  const minute = read("minute", 0);
  const second = read("second", 0);
  if (month < 1 || month > 12 || hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
    return 0;
  }
  const daysInMonth = GD_MONTH_DAYS_TABLE[gdIsLeapYear(year) ? 1 : 0]?.[month - 1] ?? 0;
  if (day < 1 || day > daysInMonth) {
    return 0;
  }
  const dayNumber = gdYmdToDayNumber(year, month, day);
  return dayNumber * 86400 + hour * 3600 + minute * 60 + second;
}

export function gdTimeDatetimeDictFromUnix(unixTime: number): GdDict {
  return gdDatetimeDict(gdUnixToYmd(unixTime), gdUnixToHms(unixTime));
}

export function gdTimeDateDictFromUnix(unixTime: number): GdDict {
  const ymd = gdUnixToYmd(unixTime);
  return new GdDict(
    [
      ["year", ymd.year],
      ["month", ymd.month],
      ["day", ymd.day],
      ["weekday", ymd.weekday],
    ],
    "int",
  );
}

export function gdTimeTimeDictFromUnix(unixTime: number): GdDict {
  const hms = gdUnixToHms(unixTime);
  return new GdDict(
    [
      ["hour", hms[0]],
      ["minute", hms[1]],
      ["second", hms[2]],
    ],
    "int",
  );
}

export function gdTimeDateStringFromUnix(unixTime: number): string {
  return gdDateString(gdUnixToYmd(unixTime));
}

export function gdTimeTimeStringFromUnix(unixTime: number): string {
  return gdTimeString(gdUnixToHms(unixTime));
}

export function gdTimeDatetimeStringFromUnix(unixTime: number, useSpace: boolean): string {
  return gdDatetimeString(gdUnixToYmd(unixTime), gdUnixToHms(unixTime), useSpace);
}

function gdSystemUnix(host: Host, utc: boolean): number {
  const seconds = Math.floor(host.os.unixTime());
  if (utc) {
    return seconds;
  }
  return seconds + host.os.timeZoneBias() * 60;
}

export function gdTimeDatetimeDictFromSystem(host: Host, utc: boolean): GdDict {
  const unixTime = gdSystemUnix(host, utc);
  const dict = gdDatetimeDict(gdUnixToYmd(unixTime), gdUnixToHms(unixTime));
  dict.set("dst", false);
  return dict;
}

export function gdTimeDateDictFromSystem(host: Host, utc: boolean): GdDict {
  return gdTimeDateDictFromUnix(gdSystemUnix(host, utc));
}

export function gdTimeTimeDictFromSystem(host: Host, utc: boolean): GdDict {
  return gdTimeTimeDictFromUnix(gdSystemUnix(host, utc));
}

export function gdTimeDateStringFromSystem(host: Host, utc: boolean): string {
  return gdTimeDateStringFromUnix(gdSystemUnix(host, utc));
}

export function gdTimeTimeStringFromSystem(host: Host, utc: boolean): string {
  return gdTimeTimeStringFromUnix(gdSystemUnix(host, utc));
}

export function gdTimeDatetimeStringFromSystem(host: Host, utc: boolean, useSpace: boolean): string {
  return gdTimeDatetimeStringFromUnix(gdSystemUnix(host, utc), useSpace);
}

export function gdTimeZoneFromSystem(host: Host): GdDict {
  return new GdDict(
    [
      ["bias", variantInt(host.os.timeZoneBias())],
      ["name", variantString(host.os.timeZoneName())],
    ],
    undefined,
  );
}
