import { gdFormatFloat } from "@gds2js/runtime";
import { GdArray } from "./array.ts";
import { gdCopyElement, gdElementToPrint, gdKeyToPrint } from "./printing.ts";
import type { GdElement, GdKey } from "./types.ts";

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
