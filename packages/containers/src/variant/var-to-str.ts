import { GdColor, GdPlane, GdQuaternion, GdRect2, GdRect2i, GdVector2, GdVector2i, GdVector3, GdVector3i, GdVector4, GdVector4i } from "../math.ts";
import { gdFormatBool, gdFormatInt } from "@gds2js/runtime";
import { GdPackedByteArray } from "../packed/byte.ts";
import { GdPackedColorArray } from "../packed/color.ts";
import { GdPackedFloat32Array } from "../packed/float32.ts";
import { GdPackedFloat64Array } from "../packed/float64.ts";
import { GdPackedInt32Array } from "../packed/int32.ts";
import { GdPackedInt64Array } from "../packed/int64.ts";
import { GdPackedStringArray } from "../packed/string.ts";
import { GdPackedVector2Array } from "../packed/vector2.ts";
import { GdPackedVector3Array } from "../packed/vector3.ts";
import { GdPackedVector4Array } from "../packed/vector4.ts";
import { GdArray } from "./array.ts";
import { GdDict } from "./dict.ts";
import { variantToPrint } from "./operations.ts";
import { gdValueToPrint } from "./printing.ts";
import type { GdElement, Variant } from "./types.ts";

function gdVariantFloatText(value: number): string {
  if (Number.isNaN(value)) {
    return "nan";
  }
  if (value === Number.POSITIVE_INFINITY) {
    return "inf";
  }
  if (value === Number.NEGATIVE_INFINITY) {
    return "inf_neg";
  }
  if (value === 0) {
    return "0.0";
  }
  const negative = value < 0;
  const abs = negative ? -value : value;
  const text = String(abs);
  let mantissa = text;
  let exponentPart = 0;
  const eIndex = text.indexOf("e");
  if (eIndex >= 0) {
    mantissa = text.slice(0, eIndex);
    exponentPart = Number(text.slice(eIndex + 1));
  }
  const dotIndex = mantissa.indexOf(".");
  const intPart = dotIndex >= 0 ? mantissa.slice(0, dotIndex) : mantissa;
  const fracPart = dotIndex >= 0 ? mantissa.slice(dotIndex + 1) : "";
  let digits = intPart + fracPart;
  let leadingZeros = 0;
  while (leadingZeros < digits.length - 1 && digits.charAt(leadingZeros) === "0") {
    leadingZeros += 1;
  }
  digits = digits.slice(leadingZeros);
  const decimalExponent = intPart.length - 1 - leadingZeros + exponentPart;
  let body: string;
  if (decimalExponent < -4 || decimalExponent >= 15) {
    let trimmed = digits;
    while (trimmed.length > 1 && trimmed.charAt(trimmed.length - 1) === "0") {
      trimmed = trimmed.slice(0, trimmed.length - 1);
    }
    const head = trimmed.charAt(0);
    const tail = trimmed.slice(1);
    const exponentSign = decimalExponent < 0 ? "-" : "+";
    let exponentDigits = String(Math.abs(decimalExponent));
    while (exponentDigits.length < 2) {
      exponentDigits = "0" + exponentDigits;
    }
    body = (tail.length > 0 ? head + "." + tail : head) + "e" + exponentSign + exponentDigits;
  } else if (decimalExponent >= digits.length - 1) {
    body = digits + "0".repeat(decimalExponent - (digits.length - 1));
  } else if (decimalExponent >= 0) {
    body = digits.slice(0, decimalExponent + 1) + "." + digits.slice(decimalExponent + 1);
  } else {
    body = "0." + "0".repeat(-decimalExponent - 1) + digits;
  }
  const result = negative ? "-" + body : body;
  if (!result.includes(".") && !result.includes("e") && !result.includes("E")) {
    return result + ".0";
  }
  return result;
}

function gdFloat32SciText(value: number): string {
  const f = Math.fround(value);
  if (Number.isNaN(f)) {
    return "nan";
  }
  if (f === Number.POSITIVE_INFINITY) {
    return "inf";
  }
  if (f === Number.NEGATIVE_INFINITY) {
    return "-inf";
  }
  if (f === 0) {
    return "0";
  }
  const negative = f < 0;
  const abs = negative ? -f : f;
  let chosen = "";
  for (let precision = 1; precision <= 9; precision += 1) {
    const candidate = abs.toPrecision(precision);
    if (Math.fround(Number(candidate)) === abs) {
      chosen = candidate;
      break;
    }
  }
  if (chosen.length === 0) {
    chosen = abs.toPrecision(9);
  }
  let mantissa = chosen;
  let exponentPart = 0;
  const eIndex = chosen.indexOf("e");
  if (eIndex >= 0) {
    mantissa = chosen.slice(0, eIndex);
    exponentPart = Number(chosen.slice(eIndex + 1));
  }
  const dotIndex = mantissa.indexOf(".");
  const intPart = dotIndex >= 0 ? mantissa.slice(0, dotIndex) : mantissa;
  const fracPart = dotIndex >= 0 ? mantissa.slice(dotIndex + 1) : "";
  let digits = intPart + fracPart;
  let leadingZeros = 0;
  while (leadingZeros < digits.length - 1 && digits.charAt(leadingZeros) === "0") {
    leadingZeros += 1;
  }
  digits = digits.slice(leadingZeros);
  while (digits.length > 1 && digits.charAt(digits.length - 1) === "0") {
    digits = digits.slice(0, digits.length - 1);
  }
  const decimalExponent = intPart.length - 1 - leadingZeros + exponentPart;
  let body: string;
  if (decimalExponent < -4 || decimalExponent >= 15) {
    const head = digits.charAt(0);
    const tail = digits.slice(1);
    const exponentSign = decimalExponent < 0 ? "-" : "+";
    let exponentDigits = String(Math.abs(decimalExponent));
    while (exponentDigits.length < 2) {
      exponentDigits = "0" + exponentDigits;
    }
    body = (tail.length > 0 ? head + "." + tail : head) + "e" + exponentSign + exponentDigits;
  } else if (decimalExponent >= digits.length - 1) {
    body = digits + "0".repeat(decimalExponent - (digits.length - 1));
  } else if (decimalExponent >= 0) {
    body = digits.slice(0, decimalExponent + 1) + "." + digits.slice(decimalExponent + 1);
  } else {
    body = "0." + "0".repeat(-decimalExponent - 1) + digits;
  }
  return negative ? "-" + body : body;
}

function gdEscapeMultiline(value: string): string {
  let escaped = value.split("\\").join("\\\\");
  escaped = escaped.split('"').join('\\"');
  return escaped;
}

function gdDoubleSciText(value: number): string {
  if (Number.isNaN(value)) {
    return "nan";
  }
  if (value === Number.POSITIVE_INFINITY) {
    return "inf";
  }
  if (value === Number.NEGATIVE_INFINITY) {
    return "-inf";
  }
  if (value === 0) {
    return "0";
  }
  const text = gdVariantFloatText(value);
  return text.endsWith(".0") ? text.slice(0, -2) : text;
}

function gdVarTypeName(kind: string): string {
  if (kind === "packed:byte") return "PackedByteArray";
  if (kind === "packed:int32") return "PackedInt32Array";
  if (kind === "packed:int64") return "PackedInt64Array";
  if (kind === "packed:float32") return "PackedFloat32Array";
  if (kind === "packed:float64") return "PackedFloat64Array";
  if (kind === "packed:string") return "PackedStringArray";
  if (kind === "packed:vector2") return "PackedVector2Array";
  if (kind === "packed:vector3") return "PackedVector3Array";
  if (kind === "packed:vector4") return "PackedVector4Array";
  if (kind === "packed:color") return "PackedColorArray";
  if (kind === "String") return "String";
  if (kind === "int") return "int";
  if (kind === "float") return "float";
  if (kind === "bool") return "bool";
  if (kind === "vector2") return "Vector2";
  if (kind === "vector2i") return "Vector2i";
  if (kind === "vector3") return "Vector3";
  if (kind === "vector3i") return "Vector3i";
  if (kind === "vector4") return "Vector4";
  if (kind === "vector4i") return "Vector4i";
  if (kind === "rect2") return "Rect2";
  if (kind === "rect2i") return "Rect2i";
  if (kind === "color") return "Color";
  if (kind === "plane") return "Plane";
  if (kind === "quaternion") return "Quaternion";
  return "Variant";
}

function gdVarFormatMath(kind: string, value: unknown): string | undefined {
  const f = gdFloat32SciText;
  if (kind === "vector2") {
    const v = value as GdVector2;
    return `Vector2(${f(v.x)}, ${f(v.y)})`;
  }
  if (kind === "vector2i") {
    const v = value as GdVector2i;
    return `Vector2i(${v.x}, ${v.y})`;
  }
  if (kind === "vector3") {
    const v = value as GdVector3;
    return `Vector3(${f(v.x)}, ${f(v.y)}, ${f(v.z)})`;
  }
  if (kind === "vector3i") {
    const v = value as GdVector3i;
    return `Vector3i(${v.x}, ${v.y}, ${v.z})`;
  }
  if (kind === "vector4") {
    const v = value as GdVector4;
    return `Vector4(${f(v.x)}, ${f(v.y)}, ${f(v.z)}, ${f(v.w)})`;
  }
  if (kind === "vector4i") {
    const v = value as GdVector4i;
    return `Vector4i(${v.x}, ${v.y}, ${v.z}, ${v.w})`;
  }
  if (kind === "rect2") {
    const r = value as GdRect2;
    const position = r.getPosition();
    const size = r.getSize();
    return `Rect2(${f(position.x)}, ${f(position.y)}, ${f(size.x)}, ${f(size.y)})`;
  }
  if (kind === "rect2i") {
    const r = value as GdRect2i;
    const position = r.getPosition();
    const size = r.getSize();
    return `Rect2i(${position.x}, ${position.y}, ${size.x}, ${size.y})`;
  }
  if (kind === "color") {
    const c = value as GdColor;
    return `Color(${f(c.r)}, ${f(c.g)}, ${f(c.b)}, ${f(c.a)})`;
  }
  if (kind === "plane") {
    const p = value as GdPlane;
    return `Plane(${f(p.normal.x)}, ${f(p.normal.y)}, ${f(p.normal.z)}, ${f(p.d)})`;
  }
  if (kind === "quaternion") {
    const q = value as GdQuaternion;
    return `Quaternion(${f(q.x)}, ${f(q.y)}, ${f(q.z)}, ${f(q.w)})`;
  }
  return undefined;
}

function gdVarFormatPacked(kind: string, value: unknown): string | undefined {
  if (!kind.startsWith("packed:")) {
    return undefined;
  }
  const packedKind = kind.slice(7);
  const f32 = gdFloat32SciText;
  const f64 = gdDoubleSciText;
  if (packedKind === "byte") {
    const items = (value as GdPackedByteArray).values();
    return `PackedByteArray(${items.join(", ")})`;
  }
  if (packedKind === "int32") {
    const items = (value as GdPackedInt32Array).values();
    return `PackedInt32Array(${items.join(", ")})`;
  }
  if (packedKind === "int64") {
    const items = (value as GdPackedInt64Array).values();
    return `PackedInt64Array(${items.join(", ")})`;
  }
  if (packedKind === "float32") {
    const items = (value as GdPackedFloat32Array).values();
    return `PackedFloat32Array(${items.map((item) => f32(item)).join(", ")})`;
  }
  if (packedKind === "float64") {
    const items = (value as GdPackedFloat64Array).values();
    return `PackedFloat64Array(${items.map((item) => f64(item)).join(", ")})`;
  }
  if (packedKind === "string") {
    const items = (value as GdPackedStringArray).values();
    return `PackedStringArray(${items.map((item) => '"' + gdEscapeMultiline(item) + '"').join(", ")})`;
  }
  if (packedKind === "vector2") {
    const parts: string[] = [];
    for (const item of (value as GdPackedVector2Array).values()) {
      parts.push(f32(item.x), f32(item.y));
    }
    return `PackedVector2Array(${parts.join(", ")})`;
  }
  if (packedKind === "vector3") {
    const parts: string[] = [];
    for (const item of (value as GdPackedVector3Array).values()) {
      parts.push(f32(item.x), f32(item.y), f32(item.z));
    }
    return `PackedVector3Array(${parts.join(", ")})`;
  }
  if (packedKind === "vector4") {
    const parts: string[] = [];
    for (const item of (value as GdPackedVector4Array).values()) {
      parts.push(f32(item.x), f32(item.y), f32(item.z), f32(item.w));
    }
    return `PackedVector4Array(${parts.join(", ")})`;
  }
  if (packedKind === "color") {
    const parts: string[] = [];
    for (const item of (value as GdPackedColorArray).values()) {
      parts.push(f32(item.r), f32(item.g), f32(item.b), f32(item.a));
    }
    return `PackedColorArray(${parts.join(", ")})`;
  }
  return undefined;
}

function gdFormatRawVariant(value: unknown): string {
  if (value instanceof GdArray) {
    return "[" + value.values().map((item) => gdFormatRawVariant(item)).join(", ") + "]";
  }
  if (value instanceof GdDict) {
    const keys = value.keys();
    if (keys.length === 0) {
      return "{}";
    }
    const entries = keys.map((key) => {
      const renderedKey = typeof key === "string" ? '"' + gdEscapeMultiline(key) + '"' : String(key);
      return `${renderedKey}: ${gdFormatRawVariant(value.get(key))}`;
    });
    return "{\n" + entries.join(",\n") + "\n}";
  }
  if (value !== null && typeof value === "object" && "kind" in value) {
    return gdFormatVariantConstruct(value as Variant);
  }
  if (typeof value === "string") {
    return '"' + gdEscapeMultiline(value) + '"';
  }
  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }
  if (typeof value === "number") {
    return Number.isInteger(value) ? gdFormatInt(value) : gdVariantFloatText(value);
  }
  return "null";
}

function gdFormatVariantConstruct(variant: Variant): string {
  if (variant.kind === "int") return gdFormatInt(variant.value);
  if (variant.kind === "float") return gdVariantFloatText(variant.value);
  if (variant.kind === "string") return '"' + gdEscapeMultiline(variant.value) + '"';
  if (variant.kind === "bool") return gdFormatBool(variant.value);
  if (variant.kind === "null") return "null";
  if (variant.kind === "vector2") return gdVarFormatMath("vector2", variant.value) ?? "null";
  if (variant.kind === "vector2i") return gdVarFormatMath("vector2i", variant.value) ?? "null";
  if (variant.kind === "vector3") return gdVarFormatMath("vector3", variant.value) ?? "null";
  if (variant.kind === "vector3i") return gdVarFormatMath("vector3i", variant.value) ?? "null";
  if (variant.kind === "vector4") return gdVarFormatMath("vector4", variant.value) ?? "null";
  if (variant.kind === "vector4i") return gdVarFormatMath("vector4i", variant.value) ?? "null";
  if (variant.kind === "rect2") return gdVarFormatMath("rect2", variant.value) ?? "null";
  if (variant.kind === "rect2i") return gdVarFormatMath("rect2i", variant.value) ?? "null";
  if (variant.kind === "color") return gdVarFormatMath("color", variant.value) ?? "null";
  if (variant.kind === "plane") return gdVarFormatMath("plane", variant.value) ?? "null";
  if (variant.kind === "quaternion") return gdVarFormatMath("quaternion", variant.value) ?? "null";
  if (variant.kind === "packed") {
    return gdVarFormatPacked(`packed:${variant.packedKind}`, variant.value) ?? "null";
  }
  if (variant.kind === "array" || variant.kind === "dict") {
    return gdFormatRawVariant(variant.value);
  }
  return gdFormatRawVariant(variant.rawValue);
}

function gdVarFormatByKind(kind: string, item: unknown): string {
  if (kind === "int") {
    return gdFormatInt(item as number);
  }
  if (kind === "float") {
    return gdVariantFloatText(item as number);
  }
  if (kind === "String") {
    return '"' + gdEscapeMultiline(item as string) + '"';
  }
  if (kind === "bool") {
    return gdFormatBool(item as boolean);
  }
  if (kind === "null") {
    return "null";
  }
  if (kind === "Variant") {
    if (item !== null && typeof item === "object" && "kind" in item) {
      return variantToPrint(item as Variant);
    }
    return gdValueToPrint(item as GdElement);
  }
  const packedText = gdVarFormatPacked(kind, item);
  if (packedText !== undefined) {
    return packedText;
  }
  const mathText = gdVarFormatMath(kind, item);
  if (mathText !== undefined) {
    return mathText;
  }
  return gdValueToPrint(item as GdElement);
}

export function gdVarToStr(value: unknown, kindSpec: string): string {
  if (kindSpec === "Variant") {
    return gdFormatVariantConstruct(value as Variant);
  }
  if (kindSpec === "int") {
    return gdFormatInt(value as number);
  }
  if (kindSpec === "float") {
    return gdVariantFloatText(value as number);
  }
  if (kindSpec === "String") {
    return '"' + gdEscapeMultiline(value as string) + '"';
  }
  if (kindSpec === "bool") {
    return gdFormatBool(value as boolean);
  }
  if (kindSpec === "null") {
    return "null";
  }
  if (kindSpec.startsWith("array:")) {
    const elementKind = kindSpec.slice(6);
    const array = value as GdArray;
    const parts = array.values().map((item) => gdVarFormatByKind(elementKind, item));
    return `Array[${gdVarTypeName(elementKind)}]([${parts.join(", ")}])`;
  }
  if (kindSpec.startsWith("dict:")) {
    const pieces = kindSpec.split(":");
    const keyKind = pieces[1] ?? "Variant";
    const valueKind = pieces[2] ?? "Variant";
    const dict = value as GdDict;
    const sorted = [...dict.keys()];
    sorted.sort((left, right) => {
      if (typeof left === "number" && typeof right === "number") {
        return left - right;
      }
      const ls = String(left);
      const rs = String(right);
      return ls < rs ? -1 : ls > rs ? 1 : 0;
    });
    const entries = sorted.map((key) => {
      const renderedKey = gdVarFormatByKind(keyKind, key);
      const renderedValue = gdVarFormatByKind(valueKind, dict.get(key));
      return `${renderedKey}: ${renderedValue}`;
    });
    const body = entries.length > 0 ? "{\n" + entries.join(",\n") + "\n}" : "{}";
    return `Dictionary[${gdVarTypeName(keyKind)}, ${gdVarTypeName(valueKind)}](${body})`;
  }
  return gdVarFormatByKind(kindSpec, value);
}
