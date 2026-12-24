import { GD_NAMED_COLORS } from "../color-names.ts";
import { GdColor } from "./color.ts";

export function gdColorNum(value: number): string {
  const x = Math.fround(value);
  if (Number.isNaN(x)) return "nan";
  if (x === Number.POSITIVE_INFINITY) return "inf";
  if (x === Number.NEGATIVE_INFINITY) return "-inf";
  let text = x.toFixed(4).replace(/0+$/, "");
  if (text.endsWith(".")) text += "0";
  return text;
}

function gdCol4(ch: string): number {
  if (ch.length === 0) return -1;
  const code = ch.charCodeAt(0);
  if (code >= 48 && code <= 57) return code - 48;
  if (code >= 97 && code <= 102) return code - 87;
  if (code >= 65 && code <= 70) return code - 55;
  return -1;
}

function gdCol8Pair(text: string, at: number): number {
  const high = gdCol4(text.charAt(at));
  const low = gdCol4(text.charAt(at + 1));
  if (high < 0 || low < 0) return -1;
  return high * 16 + low;
}

export function gdColorHtmlIsValid(text: string): boolean {
  if (text.length === 0) return false;
  const start = text.charAt(0) === "#" ? 1 : 0;
  const digits = text.length - start;
  if (digits !== 3 && digits !== 4 && digits !== 6 && digits !== 8) return false;
  for (let index = start; index < text.length; index += 1) {
    if (gdCol4(text.charAt(index)) < 0) return false;
  }
  return true;
}

export function gdColorHtmlComponents(text: string): readonly [number, number, number, number] {
  if (text.length === 0) return [0, 0, 0, 1];
  const start = text.charAt(0) === "#" ? 1 : 0;
  const digits = text.length - start;
  if (digits === 3 || digits === 4) {
    const d0 = gdCol4(text.charAt(start));
    const d1 = gdCol4(text.charAt(start + 1));
    const d2 = gdCol4(text.charAt(start + 2));
    const d3 = digits === 4 ? gdCol4(text.charAt(start + 3)) : 15;
    if (d0 < 0 || d1 < 0 || d2 < 0 || d3 < 0) return [0, 0, 0, 1];
    return [d0 / 15, d1 / 15, d2 / 15, d3 / 15];
  }
  if (digits === 6 || digits === 8) {
    const r8 = gdCol8Pair(text, start);
    const g8 = gdCol8Pair(text, start + 2);
    const b8 = gdCol8Pair(text, start + 4);
    const a8 = digits === 8 ? gdCol8Pair(text, start + 6) : 255;
    if (r8 < 0 || g8 < 0 || b8 < 0 || a8 < 0) return [0, 0, 0, 1];
    return [r8 / 255, g8 / 255, b8 / 255, a8 / 255];
  }
  return [0, 0, 0, 1];
}

export function gdColorLookupNamed(text: string): number | undefined {
  let normalized = "";
  for (let index = 0; index < text.length; index += 1) {
    const ch = text.charAt(index);
    if (ch === " " || ch === "-" || ch === "_" || ch === "'" || ch === ".") {
      continue;
    }
    normalized += ch;
  }
  return GD_NAMED_COLORS[normalized.toUpperCase()];
}

export function gdColorFromRgba32(value: number): GdColor {
  const p = ((value % 4294967296) + 4294967296) % 4294967296;
  const r = Math.floor(p / 16777216) % 256;
  const g = Math.floor(p / 65536) % 256;
  const b = Math.floor(p / 256) % 256;
  const a = Math.floor(p) % 256;
  return new GdColor(r / 255, g / 255, b / 255, a / 255);
}

const gdOkF = (value: number): number => Math.fround(value);

const gdOkAdd = (a: number, b: number): number => Math.fround(a + b);

const gdOkSub = (a: number, b: number): number => Math.fround(a - b);

const gdOkMul = (a: number, b: number): number => Math.fround(a * b);

const gdOkDiv = (a: number, b: number): number => Math.fround(a / b);

const GD_OK_PI = Math.fround(3.14159265358979323846);

function gdOkMax(a: number, b: number): number {
  return a > b ? a : b;
}

function gdOkMin(a: number, b: number): number {
  return a < b ? a : b;
}

function gdOkSrgbTransfer(a: number): number {
  if (Math.fround(0.0031308) >= a) {
    return gdOkMul(Math.fround(12.92), a);
  }
  const powered = gdOkF(Math.pow(a, Math.fround(0.4166666666666667)));
  return gdOkSub(gdOkMul(Math.fround(1.055), powered), Math.fround(0.055));
}

function gdOkOklabToLinearSrgb(L: number, a: number, b: number): readonly [number, number, number] {
  const l_ = gdOkAdd(gdOkAdd(L, gdOkMul(Math.fround(0.3963377774), a)), gdOkMul(Math.fround(0.2158037573), b));
  const m_ = gdOkSub(gdOkSub(L, gdOkMul(Math.fround(0.1055613458), a)), gdOkMul(Math.fround(0.0638541728), b));
  const s_ = gdOkSub(gdOkSub(L, gdOkMul(Math.fround(0.0894841775), a)), gdOkMul(Math.fround(1.291485548), b));
  const l = gdOkMul(gdOkMul(l_, l_), l_);
  const m = gdOkMul(gdOkMul(m_, m_), m_);
  const s = gdOkMul(gdOkMul(s_, s_), s_);
  const r = gdOkAdd(
    gdOkAdd(gdOkMul(Math.fround(4.0767416621), l), gdOkMul(Math.fround(-3.3077115913), m)),
    gdOkMul(Math.fround(0.2309699292), s),
  );
  const g = gdOkAdd(
    gdOkAdd(gdOkMul(Math.fround(-1.2684380046), l), gdOkMul(Math.fround(2.6097574011), m)),
    gdOkMul(Math.fround(-0.3413193965), s),
  );
  const bl = gdOkAdd(
    gdOkAdd(gdOkMul(Math.fround(-0.0041960863), l), gdOkMul(Math.fround(-0.7034186147), m)),
    gdOkMul(Math.fround(1.707614701), s),
  );
  return [r, g, bl];
}

function gdOkComputeMaxSaturation(a: number, b: number): number {
  let k0: number;
  let k1: number;
  let k2: number;
  let k3: number;
  let k4: number;
  let wl: number;
  let wm: number;
  let ws: number;
  const redTest = gdOkAdd(gdOkMul(Math.fround(-1.88170328), a), gdOkMul(Math.fround(-0.80936493), b));
  const greenTest = gdOkAdd(gdOkMul(Math.fround(1.81444104), a), gdOkMul(Math.fround(-1.19445276), b));
  if (redTest > 1) {
    k0 = Math.fround(1.19086277);
    k1 = Math.fround(1.76576728);
    k2 = Math.fround(0.59662641);
    k3 = Math.fround(0.75515197);
    k4 = Math.fround(0.56771245);
    wl = Math.fround(4.0767416621);
    wm = Math.fround(-3.3077115913);
    ws = Math.fround(0.2309699292);
  } else if (greenTest > 1) {
    k0 = Math.fround(0.73956515);
    k1 = Math.fround(-0.45954404);
    k2 = Math.fround(0.08285427);
    k3 = Math.fround(0.1254107);
    k4 = Math.fround(0.14503204);
    wl = Math.fround(-1.2684380046);
    wm = Math.fround(2.6097574011);
    ws = Math.fround(-0.3413193965);
  } else {
    k0 = Math.fround(1.35733652);
    k1 = Math.fround(-0.00915799);
    k2 = Math.fround(-1.1513021);
    k3 = Math.fround(-0.50559606);
    k4 = Math.fround(0.00692167);
    wl = Math.fround(-0.0041960863);
    wm = Math.fround(-0.7034186147);
    ws = Math.fround(1.707614701);
  }
  let S = gdOkAdd(
    gdOkAdd(gdOkAdd(k0, gdOkMul(k1, a)), gdOkMul(k2, b)),
    gdOkAdd(gdOkMul(gdOkMul(k3, a), a), gdOkMul(gdOkMul(k4, a), b)),
  );
  const kL = gdOkAdd(gdOkMul(Math.fround(0.3963377774), a), gdOkMul(Math.fround(0.2158037573), b));
  const kM = gdOkSub(gdOkMul(Math.fround(-0.1055613458), a), gdOkMul(Math.fround(0.0638541728), b));
  const kS = gdOkSub(gdOkMul(Math.fround(-0.0894841775), a), gdOkMul(Math.fround(1.291485548), b));
  {
    const l_ = gdOkAdd(1, gdOkMul(S, kL));
    const m_ = gdOkAdd(1, gdOkMul(S, kM));
    const s_ = gdOkAdd(1, gdOkMul(S, kS));
    const l = gdOkMul(gdOkMul(l_, l_), l_);
    const m = gdOkMul(gdOkMul(m_, m_), m_);
    const s = gdOkMul(gdOkMul(s_, s_), s_);
    const lDS = gdOkMul(gdOkMul(3, kL), gdOkMul(l_, l_));
    const mDS = gdOkMul(gdOkMul(3, kM), gdOkMul(m_, m_));
    const sDS = gdOkMul(gdOkMul(3, kS), gdOkMul(s_, s_));
    const lDS2 = gdOkMul(gdOkMul(gdOkMul(6, kL), kL), l_);
    const mDS2 = gdOkMul(gdOkMul(gdOkMul(6, kM), kM), m_);
    const sDS2 = gdOkMul(gdOkMul(gdOkMul(6, kS), kS), s_);
    const f = gdOkAdd(gdOkAdd(gdOkMul(wl, l), gdOkMul(wm, m)), gdOkMul(ws, s));
    const f1 = gdOkAdd(gdOkAdd(gdOkMul(wl, lDS), gdOkMul(wm, mDS)), gdOkMul(ws, sDS));
    const f2 = gdOkAdd(gdOkAdd(gdOkMul(wl, lDS2), gdOkMul(wm, mDS2)), gdOkMul(ws, sDS2));
    S = gdOkSub(S, gdOkDiv(gdOkMul(f, f1), gdOkSub(gdOkMul(f1, f1), gdOkMul(gdOkMul(Math.fround(0.5), f), f2))));
  }
  return S;
}

interface GdOkCusp {
  readonly L: number;
  readonly C: number;
}

function gdOkFindCusp(a: number, b: number): GdOkCusp {
  const sCusp = gdOkComputeMaxSaturation(a, b);
  const rgb = gdOkOklabToLinearSrgb(1, gdOkMul(sCusp, a), gdOkMul(sCusp, b));
  const peak = gdOkMax(gdOkMax(rgb[0], rgb[1]), rgb[2]);
  const lCusp = gdOkF(Math.cbrt(gdOkDiv(1, peak)));
  return { L: lCusp, C: gdOkMul(lCusp, sCusp) };
}

function gdOkFindGamutIntersection(
  a: number,
  b: number,
  L1: number,
  C1: number,
  L0: number,
  cusp: GdOkCusp,
): number {
  let t: number;
  const lowerTest = gdOkSub(gdOkMul(gdOkSub(L1, L0), cusp.C), gdOkMul(gdOkSub(cusp.L, L0), C1));
  if (lowerTest <= 0) {
    t = gdOkDiv(
      gdOkMul(cusp.C, L0),
      gdOkAdd(gdOkMul(C1, cusp.L), gdOkMul(cusp.C, gdOkSub(L0, L1))),
    );
  } else {
    t = gdOkDiv(
      gdOkMul(cusp.C, gdOkSub(L0, 1)),
      gdOkAdd(gdOkMul(C1, gdOkSub(cusp.L, 1)), gdOkMul(cusp.C, gdOkSub(L0, L1))),
    );
    const dL = gdOkSub(L1, L0);
    const dC = C1;
    const kL = gdOkAdd(gdOkMul(Math.fround(0.3963377774), a), gdOkMul(Math.fround(0.2158037573), b));
    const kM = gdOkSub(gdOkMul(Math.fround(-0.1055613458), a), gdOkMul(Math.fround(0.0638541728), b));
    const kS = gdOkSub(gdOkMul(Math.fround(-0.0894841775), a), gdOkMul(Math.fround(1.291485548), b));
    const lDt = gdOkAdd(dL, gdOkMul(dC, kL));
    const mDt = gdOkAdd(dL, gdOkMul(dC, kM));
    const sDt = gdOkAdd(dL, gdOkMul(dC, kS));
    const L = gdOkAdd(gdOkMul(L0, gdOkSub(1, t)), gdOkMul(t, L1));
    const C = gdOkMul(t, C1);
    const l_ = gdOkAdd(L, gdOkMul(C, kL));
    const m_ = gdOkAdd(L, gdOkMul(C, kM));
    const s_ = gdOkAdd(L, gdOkMul(C, kS));
    const l = gdOkMul(gdOkMul(l_, l_), l_);
    const m = gdOkMul(gdOkMul(m_, m_), m_);
    const s = gdOkMul(gdOkMul(s_, s_), s_);
    const ldt = gdOkMul(gdOkMul(3, lDt), gdOkMul(l_, l_));
    const mdt = gdOkMul(gdOkMul(3, mDt), gdOkMul(m_, m_));
    const sdt = gdOkMul(gdOkMul(3, sDt), gdOkMul(s_, s_));
    const ldt2 = gdOkMul(gdOkMul(gdOkMul(6, lDt), lDt), l_);
    const mdt2 = gdOkMul(gdOkMul(gdOkMul(6, mDt), mDt), m_);
    const sdt2 = gdOkMul(gdOkMul(gdOkMul(6, sDt), sDt), s_);
    const r = gdOkSub(
      gdOkAdd(
        gdOkAdd(gdOkMul(Math.fround(4.0767416621), l), gdOkMul(Math.fround(-3.3077115913), m)),
        gdOkMul(Math.fround(0.2309699292), s),
      ),
      1,
    );
    const r1 = gdOkAdd(
      gdOkAdd(gdOkMul(Math.fround(4.0767416621), ldt), gdOkMul(Math.fround(-3.3077115913), mdt)),
      gdOkMul(Math.fround(0.2309699292), sdt),
    );
    const r2 = gdOkAdd(
      gdOkAdd(gdOkMul(Math.fround(4.0767416621), ldt2), gdOkMul(Math.fround(-3.3077115913), mdt2)),
      gdOkMul(Math.fround(0.2309699292), sdt2),
    );
    const uR = gdOkDiv(r1, gdOkSub(gdOkMul(r1, r1), gdOkMul(gdOkMul(Math.fround(0.5), r), r2)));
    let tR = gdOkMul(gdOkSub(0, r), uR);
    const g = gdOkSub(
      gdOkAdd(
        gdOkAdd(gdOkMul(Math.fround(-1.2684380046), l), gdOkMul(Math.fround(2.6097574011), m)),
        gdOkMul(Math.fround(-0.3413193965), s),
      ),
      1,
    );
    const g1 = gdOkAdd(
      gdOkAdd(gdOkMul(Math.fround(-1.2684380046), ldt), gdOkMul(Math.fround(2.6097574011), mdt)),
      gdOkMul(Math.fround(-0.3413193965), sdt),
    );
    const g2 = gdOkAdd(
      gdOkAdd(gdOkMul(Math.fround(-1.2684380046), ldt2), gdOkMul(Math.fround(2.6097574011), mdt2)),
      gdOkMul(Math.fround(-0.3413193965), sdt2),
    );
    const uG = gdOkDiv(g1, gdOkSub(gdOkMul(g1, g1), gdOkMul(gdOkMul(Math.fround(0.5), g), g2)));
    let tG = gdOkMul(gdOkSub(0, g), uG);
    const bl = gdOkSub(
      gdOkAdd(
        gdOkAdd(gdOkMul(Math.fround(-0.0041960863), l), gdOkMul(Math.fround(-0.7034186147), m)),
        gdOkMul(Math.fround(1.707614701), s),
      ),
      1,
    );
    const b1 = gdOkAdd(
      gdOkAdd(gdOkMul(Math.fround(-0.0041960863), ldt), gdOkMul(Math.fround(-0.7034186147), mdt)),
      gdOkMul(Math.fround(1.707614701), sdt),
    );
    const b2 = gdOkAdd(
      gdOkAdd(gdOkMul(Math.fround(-0.0041960863), ldt2), gdOkMul(Math.fround(-0.7034186147), mdt2)),
      gdOkMul(Math.fround(1.707614701), sdt2),
    );
    const uB = gdOkDiv(b1, gdOkSub(gdOkMul(b1, b1), gdOkMul(gdOkMul(Math.fround(0.5), bl), b2)));
    let tB = gdOkMul(gdOkSub(0, bl), uB);
    tR = uR >= 0 ? tR : Number.MAX_VALUE;
    tG = uG >= 0 ? tG : Number.MAX_VALUE;
    tB = uB >= 0 ? tB : Number.MAX_VALUE;
    t = gdOkAdd(t, gdOkMin(tR, gdOkMin(tG, tB)));
  }
  return t;
}

function gdOkToeInv(x: number): number {
  const k1 = Math.fround(0.206);
  const k2 = Math.fround(0.03);
  const k3 = Math.fround(gdOkDiv(gdOkAdd(1, k1), gdOkAdd(1, k2)));
  return gdOkDiv(
    gdOkAdd(gdOkMul(x, x), gdOkMul(k1, x)),
    gdOkMul(k3, gdOkAdd(x, k2)),
  );
}

function gdOkGetStMid(a: number, b: number): readonly [number, number] {
  const innerS = gdOkAdd(
    gdOkAdd(Math.fround(7.4477897), gdOkMul(Math.fround(4.1590124), b)),
    gdOkMul(
      a,
      gdOkAdd(
        gdOkAdd(Math.fround(-2.19557347), gdOkMul(Math.fround(1.75198401), b)),
        gdOkMul(
          a,
          gdOkAdd(
            gdOkAdd(Math.fround(-2.13704948), gdOkMul(Math.fround(-10.02301043), b)),
            gdOkMul(
              a,
              gdOkAdd(
                gdOkAdd(Math.fround(-4.24894561), gdOkMul(Math.fround(5.38770819), b)),
                gdOkMul(Math.fround(4.69891013), a),
              ),
            ),
          ),
        ),
      ),
    ),
  );
  const S = gdOkAdd(Math.fround(0.11516993), gdOkDiv(1, innerS));
  const innerT = gdOkAdd(
    gdOkAdd(Math.fround(1.6132032), gdOkMul(Math.fround(-0.68124379), b)),
    gdOkMul(
      a,
      gdOkAdd(
        gdOkAdd(Math.fround(0.40370612), gdOkMul(Math.fround(0.90148123), b)),
        gdOkMul(
          a,
          gdOkAdd(
            gdOkAdd(Math.fround(-0.27087943), gdOkMul(Math.fround(0.6122399), b)),
            gdOkMul(
              a,
              gdOkAdd(
                gdOkAdd(Math.fround(0.00299215), gdOkMul(Math.fround(-0.45399568), b)),
                gdOkMul(Math.fround(-0.14661872), a),
              ),
            ),
          ),
        ),
      ),
    ),
  );
  const T = gdOkAdd(Math.fround(0.11239642), gdOkDiv(1, innerT));
  return [S, T];
}

interface GdOkCs {
  readonly c0: number;
  readonly cMid: number;
  readonly cMax: number;
}

function gdOkGetCs(L: number, a: number, b: number): GdOkCs {
  const cusp = gdOkFindCusp(a, b);
  const cMax = gdOkFindGamutIntersection(a, b, L, 1, L, cusp);
  const stMaxS = gdOkDiv(cusp.C, cusp.L);
  const stMaxT = gdOkDiv(cusp.C, gdOkSub(1, cusp.L));
  const k = gdOkDiv(
    cMax,
    gdOkMin(gdOkMul(L, stMaxS), gdOkMul(gdOkSub(1, L), stMaxT)),
  );
  const stMid = gdOkGetStMid(a, b);
  const cA = gdOkMul(L, stMid[0]);
  const cB = gdOkMul(gdOkSub(1, L), stMid[1]);
  const cA2 = gdOkMul(cA, cA);
  const cB2 = gdOkMul(cB, cB);
  const cA4 = gdOkMul(cA2, cA2);
  const cB4 = gdOkMul(cB2, cB2);
  const cMid = gdOkMul(
    gdOkMul(Math.fround(0.9), k),
    gdOkF(Math.sqrt(gdOkF(Math.sqrt(gdOkDiv(1, gdOkAdd(gdOkDiv(1, cA4), gdOkDiv(1, cB4))))))),
  );
  const c0A = gdOkMul(L, Math.fround(0.4));
  const c0B = gdOkMul(gdOkSub(1, L), Math.fround(0.8));
  const c0 = gdOkF(
    Math.sqrt(
      gdOkDiv(1, gdOkAdd(gdOkDiv(1, gdOkMul(c0A, c0A)), gdOkDiv(1, gdOkMul(c0B, c0B)))),
    ),
  );
  return { c0, cMid, cMax };
}

export function gdOkHslToSrgb(h: number, s: number, l: number): readonly [number, number, number] {
  if (l === 1) {
    return [1, 1, 1];
  }
  if (l === 0) {
    return [0, 0, 0];
  }
  const angle = gdOkMul(gdOkMul(2, GD_OK_PI), h);
  const a_ = gdOkF(Math.cos(angle));
  const b_ = gdOkF(Math.sin(angle));
  const L = gdOkToeInv(l);
  const cs = gdOkGetCs(L, a_, b_);
  const mid = Math.fround(0.8);
  const midInv = Math.fround(1.25);
  let C: number;
  if (s < mid) {
    const t = gdOkMul(midInv, s);
    const k1 = gdOkMul(mid, cs.c0);
    const k2 = gdOkSub(1, gdOkDiv(k1, cs.cMid));
    C = gdOkDiv(gdOkMul(t, k1), gdOkSub(1, gdOkMul(k2, t)));
  } else {
    const t = gdOkDiv(gdOkSub(s, mid), gdOkSub(1, mid));
    const k0 = cs.cMid;
    const k1 = gdOkDiv(
      gdOkMul(
        gdOkMul(
          gdOkMul(gdOkMul(gdOkSub(1, mid), cs.cMid), cs.cMid),
          midInv,
        ),
        midInv,
      ),
      cs.c0,
    );
    const k2 = gdOkSub(1, gdOkDiv(k1, gdOkSub(cs.cMax, cs.cMid)));
    C = gdOkAdd(k0, gdOkDiv(gdOkMul(t, k1), gdOkSub(1, gdOkMul(k2, t))));
  }
  const rgb = gdOkOklabToLinearSrgb(L, gdOkMul(C, a_), gdOkMul(C, b_));
  return [
    gdOkSrgbTransfer(rgb[0]),
    gdOkSrgbTransfer(rgb[1]),
    gdOkSrgbTransfer(rgb[2]),
  ];
}

export function gdColorChannelByte(value: number): number {
  const scaled = Math.fround(value * Math.fround(255));
  const rounded = scaled < 0 ? -Math.floor(-scaled + 0.5) : Math.floor(scaled + 0.5);
  return ((rounded % 256) + 256) % 256;
}

export function gdColorChannelWord(value: number): bigint {
  const scaled = Math.fround(value * Math.fround(65535));
  const rounded = scaled < 0 ? -Math.floor(-scaled + 0.5) : Math.floor(scaled + 0.5);
  return BigInt(((rounded % 65536) + 65536) % 65536);
}

export function gdColorSafeInt64(value: bigint): number {
  let signed = value;
  if (signed >= 18446744073709551616n) {
    signed = signed % 18446744073709551616n;
  }
  if (signed >= 9223372036854775808n) {
    signed -= 18446744073709551616n;
  }
  if (signed > 9007199254740991n || signed < -9007199254740991n) {
    throw new RangeError("64-bit color value exceeds the safe integer range");
  }
  return Number(signed);
}
