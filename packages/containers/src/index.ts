import { gdFormatBool, gdFormatFloat, gdFormatInt, gdFormatNull, gdIntAdd } from "@gds2js/runtime";

export type GdKey = number | string;

export type Variant =
  | { readonly kind: "int"; readonly value: number }
  | { readonly kind: "float"; readonly value: number }
  | { readonly kind: "string"; readonly value: string }
  | { readonly kind: "bool"; readonly value: boolean }
  | { readonly kind: "null" }
  | { readonly kind: "json"; readonly printValue: string; readonly jsonValue: string };

export type GdElement = number | string | boolean | null | Variant | GdArray | GdDict;

function gdKeyToPrint(key: GdKey): string {
  return typeof key === "string" ? JSON.stringify(key) : String(key);
}

function gdElementToPrint(value: GdElement | GdArray | GdDict, quoteStrings: boolean): string {
  if (value === null) {
    return gdFormatNull();
  }
  if (typeof value === "number") {
    return gdFormatInt(value);
  }
  if (typeof value === "string") {
    return quoteStrings ? JSON.stringify(value) : value;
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
    const start = from < 0 ? this.items.length - 1 : Math.min(from, this.items.length - 1);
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
  return { kind: "json", printValue: gdValueToPrint(value), jsonValue: gdJsonWrite(value, "", true, 0) };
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
    case "json":
      return 20;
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
