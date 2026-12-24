import { gdFormatBool, gdFormatFloat, gdFormatInt } from "@gds2js/runtime";
import { GdArray } from "./array.ts";
import { variantFloat, variantJson } from "./constructors.ts";
import { GdDict } from "./dict.ts";
import type { GdElement, GdKey, Variant } from "./types.ts";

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

export function gdJsonWrite(value: GdElement | GdArray | GdDict, indent: string, sortKeys: boolean, level: number): string {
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
