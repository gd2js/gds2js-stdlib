import { gdColorChannelByte, gdColorChannelWord, gdColorFromRgba32, gdColorHtmlComponents, gdColorHtmlIsValid, gdColorLookupNamed, gdColorNum, gdColorSafeInt64, gdOkHslToSrgb } from "./color-internal.ts";
import { gdEqualApproxFloat, gdMathClamp } from "./internal.ts";

export interface GdColorLike {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

export class GdColor {
  r: number;
  g: number;
  b: number;
  a: number;

  constructor();
  constructor(code: string, alpha?: number);
  constructor(from: GdColorLike, alpha?: number);
  constructor(r: number, g: number, b: number, a?: number);
  constructor(a: number | string | GdColorLike = 0, b?: number | string | GdColorLike, c = 0, d = 1) {
    if (typeof a === "string") {
      const parsed = GdColor.fromString(a, new GdColor());
      this.r = parsed.r;
      this.g = parsed.g;
      this.b = parsed.b;
      this.a = typeof b === "number" ? Math.fround(b) : parsed.a;
    } else if (typeof a === "object") {
      this.r = Math.fround(a.r);
      this.g = Math.fround(a.g);
      this.b = Math.fround(a.b);
      this.a = typeof b === "number" ? Math.fround(b) : Math.fround(a.a);
    } else {
      this.r = Math.fround(a);
      this.g = Math.fround(typeof b === "number" ? b : 0);
      this.b = Math.fround(c);
      this.a = Math.fround(d);
    }
  }

  static hex(value: number): GdColor {
    return gdColorFromRgba32(value);
  }

  static hex64(value: number): GdColor {
    let p = value;
    if (p < 0) {
      p += 18446744073709551616;
    }
    const a16 = p % 65536;
    p = Math.floor(p / 65536);
    const b16 = p % 65536;
    p = Math.floor(p / 65536);
    const g16 = p % 65536;
    p = Math.floor(p / 65536);
    const r16 = p % 65536;
    return new GdColor(r16 / 65535, g16 / 65535, b16 / 65535, a16 / 65535);
  }

  static html(text: string): GdColor {
    if (!gdColorHtmlIsValid(text)) {
      return new GdColor();
    }
    const parts = gdColorHtmlComponents(text);
    return new GdColor(parts[0], parts[1], parts[2], parts[3]);
  }

  static fromString(text: string, defaultValue: GdColor): GdColor {
    if (gdColorHtmlIsValid(text)) {
      return GdColor.html(text);
    }
    const named = gdColorLookupNamed(text);
    if (named === undefined) {
      return defaultValue.copy();
    }
    return gdColorFromRgba32(named);
  }

  static fromRgba8(r8: number, g8: number, b8: number, a8 = 255): GdColor {
    return new GdColor(r8 / 255, g8 / 255, b8 / 255, a8 / 255);
  }

  static htmlIsValid(text: string): boolean {
    return gdColorHtmlIsValid(text);
  }

  static fromHsv(h: number, s: number, v: number, alpha = 1): GdColor {
    const alphaF = Math.fround(alpha);
    const sF = Math.fround(s);
    const vF = Math.fround(v);
    let hF = Math.fround(h);
    if (sF === 0) {
      return new GdColor(vF, vF, vF, alphaF);
    }
    hF = Math.fround(hF * 6);
    hF = Math.fround(hF % 6);
    const sector = Math.floor(hF);
    const f = Math.fround(hF - sector);
    const p = Math.fround(vF * Math.fround(1 - sF));
    const q = Math.fround(vF * Math.fround(1 - Math.fround(sF * f)));
    const t = Math.fround(vF * Math.fround(1 - Math.fround(sF * Math.fround(1 - f))));
    if (sector === 0) {
      return new GdColor(vF, t, p, alphaF);
    }
    if (sector === 1) {
      return new GdColor(q, vF, p, alphaF);
    }
    if (sector === 2) {
      return new GdColor(p, vF, t, alphaF);
    }
    if (sector === 3) {
      return new GdColor(p, q, vF, alphaF);
    }
    if (sector === 4) {
      return new GdColor(t, p, vF, alphaF);
    }
    return new GdColor(vF, p, q, alphaF);
  }

  static fromRgbe9995(rgbe: number): GdColor {
    let value = Math.trunc(rgbe) % 4294967296;
    if (value < 0) {
      value += 4294967296;
    }
    const r = value % 512;
    const g = Math.floor(value / 512) % 512;
    const b = Math.floor(value / 262144) % 512;
    const e = Math.floor(value / 134217728) % 32;
    const exponent = Math.fround(Math.fround(e - 15) - 9);
    const m = Math.fround(Math.pow(2, exponent));
    return new GdColor(Math.fround(r * m), Math.fround(g * m), Math.fround(b * m), 1);
  }

  static fromOkHsl(h: number, s: number, l: number, alpha = 1): GdColor {
    const hF = Math.fround(h);
    const sF = Math.fround(s);
    const lF = Math.fround(l);
    const rgb = gdOkHslToSrgb(hF, sF, lF);
    const clamp01 = (value: number): number => gdMathClamp(Math.fround(value), 0, 1);
    return new GdColor(clamp01(rgb[0]), clamp01(rgb[1]), clamp01(rgb[2]), clamp01(alpha));
  }

  copy(): GdColor {
    return new GdColor(this.r, this.g, this.b, this.a);
  }

  equals(other: GdColor): boolean {
    return this.r === other.r && this.g === other.g && this.b === other.b && this.a === other.a;
  }

  add(other: GdColor): GdColor {
    return new GdColor(this.r + other.r, this.g + other.g, this.b + other.b, this.a + other.a);
  }

  sub(other: GdColor): GdColor {
    return new GdColor(this.r - other.r, this.g - other.g, this.b - other.b, this.a - other.a);
  }

  mul(other: GdColor): GdColor {
    return new GdColor(this.r * other.r, this.g * other.g, this.b * other.b, this.a * other.a);
  }

  divVec(other: GdColor): GdColor {
    return new GdColor(this.r / other.r, this.g / other.g, this.b / other.b, this.a / other.a);
  }

  scale(scalar: number): GdColor {
    const s = Math.fround(scalar);
    return new GdColor(this.r * s, this.g * s, this.b * s, this.a * s);
  }

  divScalar(scalar: number): GdColor {
    const s = Math.fround(scalar);
    return new GdColor(this.r / s, this.g / s, this.b / s, this.a / s);
  }

  negate(): GdColor {
    return new GdColor(1 - this.r, 1 - this.g, 1 - this.b, 1 - this.a);
  }

  blend(over: GdColor): GdColor {
    const sa = Math.fround(1 - over.a);
    const alpha = Math.fround(Math.fround(this.a * sa) + over.a);
    if (alpha === 0) {
      return new GdColor(0, 0, 0, 0);
    }
    const channel = (src: number, dst: number): number => {
      const left = Math.fround(Math.fround(src * this.a) * sa);
      const right = Math.fround(dst * over.a);
      return Math.fround(Math.fround(left + right) / alpha);
    };
    return new GdColor(channel(this.r, over.r), channel(this.g, over.g), channel(this.b, over.b), alpha);
  }

  clamp(boundsMin?: GdColor, boundsMax?: GdColor): GdColor {
    const min = boundsMin ?? new GdColor(0, 0, 0, 0);
    const max = boundsMax ?? new GdColor(1, 1, 1, 1);
    return new GdColor(
      gdMathClamp(this.r, min.r, max.r),
      gdMathClamp(this.g, min.g, max.g),
      gdMathClamp(this.b, min.b, max.b),
      gdMathClamp(this.a, min.a, max.a),
    );
  }

  darkened(amount: number): GdColor {
    const amt = Math.fround(amount);
    const factor = Math.fround(1 - amt);
    return new GdColor(
      Math.fround(this.r * factor),
      Math.fround(this.g * factor),
      Math.fround(this.b * factor),
      this.a,
    );
  }

  lightened(amount: number): GdColor {
    const amt = Math.fround(amount);
    const channel = (c: number): number => Math.fround(c + Math.fround(Math.fround(1 - c) * amt));
    return new GdColor(channel(this.r), channel(this.g), channel(this.b), this.a);
  }

  inverted(): GdColor {
    return new GdColor(1 - this.r, 1 - this.g, 1 - this.b, this.a);
  }

  lerp(to: GdColor, weight: number): GdColor {
    const w = Math.fround(weight);
    const channel = (from: number, target: number): number =>
      Math.fround(from + Math.fround(w * Math.fround(target - from)));
    return new GdColor(channel(this.r, to.r), channel(this.g, to.g), channel(this.b, to.b), channel(this.a, to.a));
  }

  srgbToLinear(): GdColor {
    const convert = (c: number): number => {
      if (c < Math.fround(0.04045)) {
        return Math.fround(c * Math.fround(1 / 12.92));
      }
      const base = Math.fround((c + 0.055) * (1 / 1.055));
      return Math.fround(Math.pow(base, Math.fround(2.4)));
    };
    return new GdColor(convert(this.r), convert(this.g), convert(this.b), this.a);
  }

  linearToSrgb(): GdColor {
    const convert = (c: number): number => {
      if (c < Math.fround(0.0031308)) {
        return Math.fround(Math.fround(12.92) * c);
      }
      return Math.fround(1.055 * Math.pow(c, Math.fround(1 / Math.fround(2.4))) - 0.055);
    };
    return new GdColor(convert(this.r), convert(this.g), convert(this.b), this.a);
  }

  getLuminance(): number {
    const rr = Math.fround(Math.fround(0.2126) * this.r);
    const gg = Math.fround(Math.fround(0.7152) * this.g);
    const bb = Math.fround(Math.fround(0.0722) * this.b);
    return Math.fround(Math.fround(rr + gg) + bb);
  }

  toHtml(withAlpha = true): string {
    const digits = "0123456789abcdef";
    const byte = (value: number): string => {
      const scaled = Math.fround(value * Math.fround(255));
      const rounded = scaled < 0 ? -Math.floor(-scaled + 0.5) : Math.floor(scaled + 0.5);
      let clamped = rounded;
      if (clamped < 0) clamped = 0;
      if (clamped > 255) clamped = 255;
      return `${digits.charAt(Math.floor(clamped / 16))}${digits.charAt(clamped % 16)}`;
    };
    const rgb = `${byte(this.r)}${byte(this.g)}${byte(this.b)}`;
    return withAlpha ? `${rgb}${byte(this.a)}` : rgb;
  }

  isEqualApprox(other: GdColor): boolean {
    return (
      gdEqualApproxFloat(this.r, other.r) &&
      gdEqualApproxFloat(this.g, other.g) &&
      gdEqualApproxFloat(this.b, other.b) &&
      gdEqualApproxFloat(this.a, other.a)
    );
  }

  toRgba32(): number {
    return (
      gdColorChannelByte(this.r) * 16777216 +
      gdColorChannelByte(this.g) * 65536 +
      gdColorChannelByte(this.b) * 256 +
      gdColorChannelByte(this.a)
    );
  }

  toArgb32(): number {
    return (
      gdColorChannelByte(this.a) * 16777216 +
      gdColorChannelByte(this.r) * 65536 +
      gdColorChannelByte(this.g) * 256 +
      gdColorChannelByte(this.b)
    );
  }

  toAbgr32(): number {
    return (
      gdColorChannelByte(this.a) * 16777216 +
      gdColorChannelByte(this.b) * 65536 +
      gdColorChannelByte(this.g) * 256 +
      gdColorChannelByte(this.r)
    );
  }

  toRgba64(): number {
    const r = gdColorChannelWord(this.r);
    const g = gdColorChannelWord(this.g);
    const b = gdColorChannelWord(this.b);
    const a = gdColorChannelWord(this.a);
    return gdColorSafeInt64(r * 281474976710656n + g * 4294967296n + b * 65536n + a);
  }

  toArgb64(): number {
    const r = gdColorChannelWord(this.r);
    const g = gdColorChannelWord(this.g);
    const b = gdColorChannelWord(this.b);
    const a = gdColorChannelWord(this.a);
    return gdColorSafeInt64(a * 281474976710656n + r * 4294967296n + g * 65536n + b);
  }

  toAbgr64(): number {
    const r = gdColorChannelWord(this.r);
    const g = gdColorChannelWord(this.g);
    const b = gdColorChannelWord(this.b);
    const a = gdColorChannelWord(this.a);
    return gdColorSafeInt64(a * 281474976710656n + b * 4294967296n + g * 65536n + r);
  }

  toPrintString(): string {
    return `(${gdColorNum(this.r)}, ${gdColorNum(this.g)}, ${gdColorNum(this.b)}, ${gdColorNum(this.a)})`;
  }
}
