import { gdFormatBool, gdFormatFloat, gdFormatInt, gdFormatNull, gdStringReplace } from "@gds2js/runtime";
import { GdArray } from "./array.ts";
import { GdDict } from "./dict.ts";
import { variantToPrint } from "./operations.ts";
import type { GdElement } from "./types.ts";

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
