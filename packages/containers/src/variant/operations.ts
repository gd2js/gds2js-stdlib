import { gdFormatBool, gdFormatFloat, gdFormatInt, gdFormatNull, gdIntAdd } from "@gds2js/runtime";
import { GdArray } from "./array.ts";
import { variantFloat, variantInt, variantString } from "./constructors.ts";
import { GdDict } from "./dict.ts";
import type { GdElement, GdKey, Variant } from "./types.ts";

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
