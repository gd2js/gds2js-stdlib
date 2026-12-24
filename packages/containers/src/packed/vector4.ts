import { GdVector4 } from "../math.ts";
import { GdPackedByteArray } from "./byte.ts";
import { gdFloat32ToBytes, gdPackedBsearch, gdPackedIndex, gdPackedPrint, gdPackedSliceStart } from "./helpers.ts";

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
