export const HOST_NEWLINE = "\r\n";

export function gdFormatInt(value: number): string {
  return String(value);
}

export function gdFloatRound(value: number): number {
  return value < 0 ? -Math.floor(-value + 0.5) : Math.floor(value + 0.5);
}

const GD_FLOAT_MAX_INT64 = 9223372036854775807;

// Godot 4.6.3 `String::num_real(double, trailing = true)`:
// integral values print as `<int64 digits>.0`; otherwise the number of decimals is
// `14 - floor(log10(|value|))` for |value| > 10, capped at MAX_DECIMALS (32), with
// trailing zeros trimmed but at least one digit kept after the decimal point.
export function gdFormatFloat(value: number): string {
  if (Number.isNaN(value)) {
    return "nan";
  }
  if (value === Number.POSITIVE_INFINITY) {
    return "inf";
  }
  if (value === Number.NEGATIVE_INFINITY) {
    return "-inf";
  }
  if (Number.isInteger(value) && Math.abs(value) <= GD_FLOAT_MAX_INT64) {
    return `${String(value)}.0`;
  }
  let decimals = 14;
  const magnitude = Math.abs(value);
  if (magnitude > 10) {
    decimals -= Math.floor(Math.log10(magnitude));
  }
  const effective = decimals < 0 ? 6 : decimals;
  let rounded = value.toFixed(effective);
  if (rounded.includes(".")) {
    rounded = rounded.replace(/0+$/, "");
    if (rounded.endsWith(".")) {
      rounded += "0";
    }
  }
  return rounded;
}

// Godot 4.6.3 `String::num_real(float, trailing = true)`: components of math
// value types are 32-bit floats, so the decimal budget starts at 6 and the
// magnitude is reduced with a float32 log10 (matching `std::log10(float)`).
export function gdFormatFloat32(value: number): string {
  const rounded = Math.fround(value);
  if (Number.isNaN(rounded)) {
    return "nan";
  }
  if (rounded === Number.POSITIVE_INFINITY) {
    return "inf";
  }
  if (rounded === Number.NEGATIVE_INFINITY) {
    return "-inf";
  }
  if (Number.isInteger(rounded) && Math.abs(rounded) <= GD_FLOAT_MAX_INT64) {
    return `${String(rounded)}.0`;
  }
  let decimals = 6;
  const magnitude = Math.abs(rounded);
  if (magnitude > 10) {
    decimals -= Math.floor(Math.fround(Math.log10(magnitude)));
  }
  const effective = decimals < 0 ? 6 : decimals;
  let text = rounded.toFixed(effective);
  if (text.includes(".")) {
    text = text.replace(/0+$/, "");
    if (text.endsWith(".")) {
      text += "0";
    }
  }
  return text;
}

export function gdFormatFloat32Trim(value: number): string {
  const rounded = Math.fround(value);
  if (Number.isNaN(rounded)) {
    return "nan";
  }
  if (rounded === Number.POSITIVE_INFINITY) {
    return "inf";
  }
  if (rounded === Number.NEGATIVE_INFINITY) {
    return "-inf";
  }
  if (Number.isInteger(rounded) && Math.abs(rounded) <= GD_FLOAT_MAX_INT64) {
    return String(rounded);
  }
  let decimals = 6;
  const magnitude = Math.abs(rounded);
  if (magnitude > 10) {
    decimals -= Math.floor(Math.fround(Math.log10(magnitude)));
  }
  const effective = decimals < 0 ? 6 : decimals;
  let text = rounded.toFixed(effective);
  if (text.includes(".")) {
    text = text.replace(/0+$/, "");
    if (text.endsWith(".")) {
      text += "0";
    }
  }
  return text;
}

export function gdFloat32(value: number): number {
  return Math.fround(value);
}

export function gdInt32(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  const truncated = Math.trunc(value);
  const modulo = truncated % 4294967296;
  const unsigned = modulo < 0 ? modulo + 4294967296 : modulo;
  return unsigned >= 2147483648 ? unsigned - 4294967296 : unsigned;
}

export function gdFormatBool(value: boolean): string {
  return value ? "true" : "false";
}

export function gdFormatNull(): string {
  return "<null>";
}
