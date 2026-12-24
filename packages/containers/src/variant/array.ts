import { gdFormatFloat, gdRandi } from "@gds2js/runtime";
import { gdCopyElement, gdElementToPrint } from "./printing.ts";
import type { GdElement } from "./types.ts";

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
