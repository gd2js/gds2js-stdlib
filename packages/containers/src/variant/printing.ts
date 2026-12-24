import { gdFormatBool, gdFormatInt, gdFormatNull } from "@gds2js/runtime";
import { GdArray } from "./array.ts";
import { GdDict } from "./dict.ts";
import { variantToPrint } from "./operations.ts";
import type { GdElement, GdKey } from "./types.ts";

export function gdQuoteString(value: string): string {
  return JSON.stringify(value).replace(/'/g, "\\'");
}

export function gdKeyToPrint(key: GdKey): string {
  return typeof key === "string" ? gdQuoteString(key) : String(key);
}

export function gdElementToPrint(value: GdElement | GdArray | GdDict, quoteStrings: boolean): string {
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

export function gdCopyElement(value: GdElement, deep: boolean): GdElement {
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
