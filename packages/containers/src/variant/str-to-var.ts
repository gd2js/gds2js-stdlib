import { GdColor, GdPlane, GdQuaternion, GdRect2, GdRect2i, GdVector2, GdVector2i, GdVector3, GdVector3i, GdVector4, GdVector4i } from "../math.ts";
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
import type { GdKey, Variant } from "./types.ts";

type GdPackedVariantValue =
  | GdPackedByteArray
  | GdPackedInt32Array
  | GdPackedInt64Array
  | GdPackedFloat32Array
  | GdPackedFloat64Array
  | GdPackedStringArray
  | GdPackedVector2Array
  | GdPackedVector3Array
  | GdPackedVector4Array
  | GdPackedColorArray;

function gdPackedConstruct(
  packedKind: string,
  numbers: readonly number[],
  strings: readonly string[],
): GdPackedVariantValue {
  if (packedKind === "byte") return new GdPackedByteArray(numbers);
  if (packedKind === "int32") return new GdPackedInt32Array(numbers);
  if (packedKind === "int64") return new GdPackedInt64Array(numbers);
  if (packedKind === "float32") return new GdPackedFloat32Array(numbers);
  if (packedKind === "float64") return new GdPackedFloat64Array(numbers);
  if (packedKind === "string") return new GdPackedStringArray(strings);
  if (packedKind === "vector2") {
    const items: GdVector2[] = [];
    for (let index = 0; index + 1 < numbers.length; index += 2) {
      items.push(new GdVector2(numbers[index] ?? 0, numbers[index + 1] ?? 0));
    }
    return new GdPackedVector2Array(items);
  }
  if (packedKind === "vector3") {
    const items: GdVector3[] = [];
    for (let index = 0; index + 2 < numbers.length; index += 3) {
      items.push(new GdVector3(numbers[index] ?? 0, numbers[index + 1] ?? 0, numbers[index + 2] ?? 0));
    }
    return new GdPackedVector3Array(items);
  }
  if (packedKind === "vector4") {
    const items: GdVector4[] = [];
    for (let index = 0; index + 3 < numbers.length; index += 4) {
      items.push(
        new GdVector4(numbers[index] ?? 0, numbers[index + 1] ?? 0, numbers[index + 2] ?? 0, numbers[index + 3] ?? 0),
      );
    }
    return new GdPackedVector4Array(items);
  }
  const colors: GdColor[] = [];
  for (let index = 0; index + 3 < numbers.length; index += 4) {
    colors.push(
      new GdColor(numbers[index] ?? 0, numbers[index + 1] ?? 0, numbers[index + 2] ?? 0, numbers[index + 3] ?? 0),
    );
  }
  return new GdPackedColorArray(colors);
}

class GdVarParser {
  private readonly text: string;
  private position = 0;

  constructor(text: string) {
    this.text = text;
  }

  private skipWhitespace(): void {
    while (this.position < this.text.length) {
      const code = this.text.charCodeAt(this.position);
      if (code === 0x20 || code === 0x09 || code === 0x0a || code === 0x0d || code === 0x0b || code === 0x0c) {
        this.position += 1;
      } else {
        break;
      }
    }
  }

  private peek(): string {
    return this.position < this.text.length ? this.text.charAt(this.position) : "";
  }

  private parseString(): string | undefined {
    this.position += 1;
    let result = "";
    while (this.position < this.text.length) {
      const ch = this.text.charAt(this.position);
      this.position += 1;
      if (ch === '"') {
        return result;
      }
      if (ch === "\\") {
        if (this.position >= this.text.length) {
          return undefined;
        }
        const next = this.text.charAt(this.position);
        this.position += 1;
        if (next === "n") result += "\n";
        else if (next === "t") result += "\t";
        else if (next === "r") result += "\r";
        else if (next === "b") result += "\b";
        else if (next === "f") result += "\f";
        else if (next === "v") result += "\v";
        else result += next;
      } else {
        result += ch;
      }
    }
    return undefined;
  }

  private parseNumber(): Variant | undefined {
    const start = this.position;
    while (this.position < this.text.length) {
      const ch = this.text.charAt(this.position);
      if (
        (ch >= "0" && ch <= "9") ||
        ch === "+" ||
        ch === "-" ||
        ch === "." ||
        ch === "e" ||
        ch === "E"
      ) {
        this.position += 1;
      } else {
        break;
      }
    }
    const token = this.text.slice(start, this.position);
    if (token.length === 0) {
      return undefined;
    }
    let index = 0;
    if (token.charAt(index) === "+" || token.charAt(index) === "-") {
      index += 1;
    }
    let digits = 0;
    while (index < token.length && token.charAt(index) >= "0" && token.charAt(index) <= "9") {
      index += 1;
      digits += 1;
    }
    let isFloat = false;
    if (index < token.length && token.charAt(index) === ".") {
      isFloat = true;
      index += 1;
      while (index < token.length && token.charAt(index) >= "0" && token.charAt(index) <= "9") {
        index += 1;
        digits += 1;
      }
    }
    if (index < token.length && (token.charAt(index) === "e" || token.charAt(index) === "E")) {
      isFloat = true;
      index += 1;
      if (index < token.length && (token.charAt(index) === "+" || token.charAt(index) === "-")) {
        index += 1;
      }
      let expDigits = 0;
      while (index < token.length && token.charAt(index) >= "0" && token.charAt(index) <= "9") {
        index += 1;
        expDigits += 1;
      }
      if (expDigits === 0) {
        return undefined;
      }
    }
    if (digits === 0 || index !== token.length) {
      return undefined;
    }
    const number = Number(token);
    if (isFloat) {
      return { kind: "float", value: number };
    }
    if (!Number.isSafeInteger(number)) {
      throw new RangeError("str_to_var integer is outside the safe integer range");
    }
    return { kind: "int", value: number };
  }

  private parseValue(): Variant | undefined {
    this.skipWhitespace();
    if (this.position >= this.text.length) {
      return undefined;
    }
    const ch = this.peek();
    if (ch === '"') {
      const content = this.parseString();
      if (content === undefined) return undefined;
      return { kind: "string", value: content };
    }
    if (ch === "[") {
      this.position += 1;
      const items: Variant[] = [];
      this.skipWhitespace();
      if (this.peek() === "]") {
        this.position += 1;
        return { kind: "array", value: new GdArray(items, "Variant") };
      }
      for (;;) {
        const item = this.parseValue();
        if (item === undefined) return undefined;
        items.push(item);
        this.skipWhitespace();
        const next = this.peek();
        if (next === ",") {
          this.position += 1;
          continue;
        }
        if (next === "]") {
          this.position += 1;
          return { kind: "array", value: new GdArray(items, "Variant") };
        }
        return undefined;
      }
    }
    if (ch === "{") {
      this.position += 1;
      const entries: [GdKey, Variant][] = [];
      this.skipWhitespace();
      if (this.peek() === "}") {
        this.position += 1;
        return { kind: "dict", value: new GdDict(entries, "Variant") };
      }
      for (;;) {
        const key = this.parseValue();
        if (key === undefined) return undefined;
        let parsedKey: GdKey;
        if (key.kind === "string") parsedKey = key.value;
        else if (key.kind === "int") parsedKey = key.value;
        else return undefined;
        this.skipWhitespace();
        if (this.peek() !== ":") return undefined;
        this.position += 1;
        const value = this.parseValue();
        if (value === undefined) return undefined;
        entries.push([parsedKey, value]);
        this.skipWhitespace();
        const next = this.peek();
        if (next === ",") {
          this.position += 1;
          continue;
        }
        if (next === "}") {
          this.position += 1;
          return { kind: "dict", value: new GdDict(entries, "Variant") };
        }
        return undefined;
      }
    }
    if ((ch >= "0" && ch <= "9") || ch === "-" || ch === "+" || ch === ".") {
      return this.parseNumber();
    }
    if ((ch >= "A" && ch <= "Z") || (ch >= "a" && ch <= "z") || ch === "_") {
      const start = this.position;
      while (this.position < this.text.length) {
        const c = this.text.charAt(this.position);
        if (
          (c >= "A" && c <= "Z") ||
          (c >= "a" && c <= "z") ||
          (c >= "0" && c <= "9") ||
          c === "_"
        ) {
          this.position += 1;
        } else {
          break;
        }
      }
      const word = this.text.slice(start, this.position);
      if (word === "null") return { kind: "null" };
      if (word === "true") return { kind: "bool", value: true };
      if (word === "false") return { kind: "bool", value: false };
      const mathKinds: Readonly<Record<string, string>> = {
        Vector2: "vector2",
        Vector2i: "vector2i",
        Vector3: "vector3",
        Vector3i: "vector3i",
        Vector4: "vector4",
        Vector4i: "vector4i",
        Rect2: "rect2",
        Rect2i: "rect2i",
        Color: "color",
        Plane: "plane",
        Quaternion: "quaternion",
      };
      const mathKind = mathKinds[word];
      if (mathKind !== undefined) {
        this.skipWhitespace();
        if (this.peek() !== "(") return undefined;
        this.position += 1;
        const numbers: number[] = [];
        for (;;) {
          const argument = this.parseValue();
          if (argument === undefined) return undefined;
          if (argument.kind === "int" || argument.kind === "float") {
            numbers.push(argument.value);
          } else {
            return undefined;
          }
          this.skipWhitespace();
          const next = this.peek();
          if (next === ",") {
            this.position += 1;
            continue;
          }
          if (next === ")") {
            this.position += 1;
            break;
          }
          return undefined;
        }
        const expected = mathKind === "vector2" || mathKind === "vector2i" ? 2 : mathKind === "vector3" || mathKind === "vector3i" ? 3 : 4;
        if (numbers.length !== expected) return undefined;
        const n = (index: number): number => numbers[index] ?? 0;
        if (mathKind === "vector2") return { kind: "vector2", value: new GdVector2(n(0), n(1)) };
        if (mathKind === "vector2i") return { kind: "vector2i", value: new GdVector2i(n(0), n(1)) };
        if (mathKind === "vector3") return { kind: "vector3", value: new GdVector3(n(0), n(1), n(2)) };
        if (mathKind === "vector3i") return { kind: "vector3i", value: new GdVector3i(n(0), n(1), n(2)) };
        if (mathKind === "vector4") return { kind: "vector4", value: new GdVector4(n(0), n(1), n(2), n(3)) };
        if (mathKind === "vector4i") return { kind: "vector4i", value: new GdVector4i(n(0), n(1), n(2), n(3)) };
        if (mathKind === "rect2") return { kind: "rect2", value: new GdRect2(n(0), n(1), n(2), n(3)) };
        if (mathKind === "rect2i") return { kind: "rect2i", value: new GdRect2i(n(0), n(1), n(2), n(3)) };
        if (mathKind === "color") return { kind: "color", value: new GdColor(n(0), n(1), n(2), n(3)) };
        if (mathKind === "plane") return { kind: "plane", value: new GdPlane(n(0), n(1), n(2), n(3)) };
        return { kind: "quaternion", value: new GdQuaternion(n(0), n(1), n(2), n(3)) };
      }
      const packedConstructors: Readonly<Record<string, string>> = {
        PackedByteArray: "byte",
        PackedInt32Array: "int32",
        PackedInt64Array: "int64",
        PackedFloat32Array: "float32",
        PackedFloat64Array: "float64",
        PackedStringArray: "string",
        PackedVector2Array: "vector2",
        PackedVector3Array: "vector3",
        PackedVector4Array: "vector4",
        PackedColorArray: "color",
      };
      const packedKind = packedConstructors[word];
      if (packedKind !== undefined) {
        this.skipWhitespace();
        if (this.peek() !== "(") return undefined;
        this.position += 1;
        this.skipWhitespace();
        if (this.peek() === ")") {
          this.position += 1;
          return { kind: "packed", packedKind, value: gdPackedConstruct(packedKind, [], []) };
        }
        const numbers: number[] = [];
        const strings: string[] = [];
        for (;;) {
          const argument = this.parseValue();
          if (argument === undefined) return undefined;
          if (packedKind === "string") {
            if (argument.kind !== "string") return undefined;
            strings.push(argument.value);
          } else if (argument.kind === "int" || argument.kind === "float") {
            numbers.push(argument.value);
          } else {
            return undefined;
          }
          this.skipWhitespace();
          const next = this.peek();
          if (next === ",") {
            this.position += 1;
            continue;
          }
          if (next === ")") {
            this.position += 1;
            break;
          }
          return undefined;
        }
        if (packedKind === "vector2" && numbers.length % 2 !== 0) return undefined;
        if (
          (packedKind === "vector3" || packedKind === "vector4" || packedKind === "color") &&
          numbers.length % (packedKind === "vector3" ? 3 : 4) !== 0
        ) {
          return undefined;
        }
        return { kind: "packed", packedKind, value: gdPackedConstruct(packedKind, numbers, strings) };
      }
      if (word === "Array" || word === "Dictionary") {
        if (this.peek() !== "[") return undefined;
        let depth = 0;
        while (this.position < this.text.length) {
          const c = this.peek();
          this.position += 1;
          if (c === "[") depth += 1;
          else if (c === "]") {
            depth -= 1;
            if (depth === 0) break;
          }
        }
        if (depth !== 0) return undefined;
        if (this.peek() !== "(") return undefined;
        this.position += 1;
        const inner = this.parseValue();
        if (inner === undefined) return undefined;
        this.skipWhitespace();
        if (this.peek() !== ")") return undefined;
        this.position += 1;
        return inner;
      }
      return undefined;
    }
    return undefined;
  }

  parse(): Variant {
    const value = this.parseValue();
    if (value === undefined) {
      return { kind: "null" };
    }
    return value;
  }
}

export function gdStrToVar(text: string): Variant {
  return new GdVarParser(text).parse();
}
