import { GdArray } from "./array.ts";
import { GdDict } from "./dict.ts";
import { gdJsonWrite } from "./json.ts";
import { gdValueToPrint } from "./printing.ts";
import type { GdElement, Variant } from "./types.ts";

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
