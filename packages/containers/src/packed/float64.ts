import { gdFormatFloat } from "@gds2js/runtime";
import { GdPackedByteArray } from "./byte.ts";
import { gdFloat64ToBytes, gdPackedBsearch, gdPackedFloat64Of, gdPackedIndex, gdPackedPrint, gdPackedSliceStart } from "./helpers.ts";
import type { GdElement } from "../variant/types.ts";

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
