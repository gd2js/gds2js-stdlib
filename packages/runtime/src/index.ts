/**
 * Host-facing surface used by generated modules.
 *
 * P0 pins a Windows Godot 4.6.3 golden. Godot emits CRLF for `print` on that
 * platform, so adapters append CRLF to every printed line. This is part of the
 * byte-exact contract, not a cosmetic detail.
 */
export type GdFileHandle = number;
export type GdFileMode = "read" | "write" | "read_write";

export interface HostCapabilities {
  readonly filesystem: boolean;
  readonly environment: boolean;
  readonly clock: boolean;
}

export interface FileSystemPort {
  exists(path: string): boolean;
  list(path: string): readonly string[];
  open(path: string, mode: GdFileMode): GdFileHandle | null;
  readAll(handle: GdFileHandle | null): string;
  readLine(handle: GdFileHandle | null): string;
  storeString(handle: GdFileHandle | null, text: string): void;
  close(handle: GdFileHandle | null): void;
}

export interface OsPort {
  getName(): string;
  getEnvironment(key: string): string;
  hasEnvironment(key: string): boolean;
  ticksMsec(): number;
  unixTime(): number;
}

export interface Host {
  readonly capabilities: HostCapabilities;
  readonly fs: FileSystemPort;
  readonly os: OsPort;
  print(line: string): void;
  write(text: string): void;
  eprint(line: string): void;
}

export class HostCapabilityError extends Error {
  readonly capability: keyof HostCapabilities;

  constructor(capability: keyof HostCapabilities) {
    super(`host capability '${capability}' is not available`);
    this.name = "HostCapabilityError";
    this.capability = capability;
  }
}

export interface HostConfig {
  readonly capabilities?: Partial<HostCapabilities>;
  readonly fs?: FileSystemPort;
  readonly os?: OsPort;
  readonly root?: string;
  readonly files?: Readonly<Record<string, string>>;
  readonly env?: Readonly<Record<string, string>>;
  readonly osName?: string;
  readonly ticksMsec?: number;
  readonly unixTime?: number;
}

export interface HostSinks {
  readonly print?: (line: string) => void;
  readonly write?: (text: string) => void;
  readonly eprint?: (line: string) => void;
}

const DEFAULT_CAPABILITIES: HostCapabilities = { filesystem: true, environment: true, clock: true };

function resolveCapabilities(config: HostConfig): HostCapabilities {
  const overrides = config.capabilities;
  return {
    filesystem: overrides?.filesystem ?? DEFAULT_CAPABILITIES.filesystem,
    environment: overrides?.environment ?? DEFAULT_CAPABILITIES.environment,
    clock: overrides?.clock ?? DEFAULT_CAPABILITIES.clock,
  };
}

function normalizePath(path: string): string {
  return path.startsWith("res://") ? path.slice("res://".length) : path;
}

interface OpenFileState {
  readonly path: string;
  readonly mode: GdFileMode;
  text: string;
  offset: number;
}

export function createMemoryFileSystem(config: HostConfig, capabilities: HostCapabilities): FileSystemPort {
  const files = new Map<string, string>();
  const configFiles = config.files;
  if (configFiles !== undefined) {
    for (const [path, content] of Object.entries(configFiles)) {
      files.set(normalizePath(path), content);
    }
  }
  const openFiles = new Map<GdFileHandle, OpenFileState>();
  let nextHandle = 1;

  const requireFilesystem = (): void => {
    if (!capabilities.filesystem) {
      throw new HostCapabilityError("filesystem");
    }
  };
  const stateOf = (handle: GdFileHandle | null): OpenFileState => {
    if (handle === null) {
      throw new RangeError("invalid file handle");
    }
    const state = openFiles.get(handle);
    if (state === undefined) {
      throw new RangeError("invalid file handle");
    }
    return state;
  };

  return {
    exists(path: string): boolean {
      requireFilesystem();
      return files.has(normalizePath(path));
    },
    list(path: string): readonly string[] {
      requireFilesystem();
      const prefix = normalizePath(path).replace(/\/$/, "");
      const base = prefix === "" ? "" : `${prefix}/`;
      const names = new Set<string>();
      for (const key of files.keys()) {
        if (!key.startsWith(base)) {
          continue;
        }
        const rest = key.slice(base.length);
        const slash = rest.indexOf("/");
        if (slash < 0) {
          names.add(rest);
        } else if (rest.slice(0, slash) !== "") {
          names.add(rest.slice(0, slash));
        }
      }
      return [...names].sort();
    },
    open(path: string, mode: GdFileMode): GdFileHandle | null {
      requireFilesystem();
      const normalized = normalizePath(path);
      if (mode === "read" && !files.has(normalized)) {
        return null;
      }
      const handle = nextHandle;
      nextHandle += 1;
      const existing = files.get(normalized) ?? "";
      const text = mode === "write" ? "" : existing;
      openFiles.set(handle, { path: normalized, mode, text, offset: 0 });
      if (mode === "write") {
        files.set(normalized, "");
      }
      return handle;
    },
    readAll(handle: GdFileHandle | null): string {
      requireFilesystem();
      const state = stateOf(handle);
      if (state.mode === "write") {
        throw new TypeError("cannot read from a write-only file");
      }
      state.offset = state.text.length;
      return state.text;
    },
    readLine(handle: GdFileHandle | null): string {
      requireFilesystem();
      const state = stateOf(handle);
      if (state.mode === "write") {
        throw new TypeError("cannot read from a write-only file");
      }
      if (state.offset >= state.text.length) {
        return "";
      }
      const newline = state.text.indexOf("\n", state.offset);
      const end = newline < 0 ? state.text.length : newline;
      let line = state.text.slice(state.offset, end);
      if (line.endsWith("\r")) {
        line = line.slice(0, -1);
      }
      state.offset = newline < 0 ? state.text.length : newline + 1;
      return line;
    },
    storeString(handle: GdFileHandle | null, text: string): void {
      requireFilesystem();
      const state = stateOf(handle);
      if (state.mode === "read") {
        throw new TypeError("cannot write to a read-only file");
      }
      state.text += text;
      state.offset = state.text.length;
    },
    close(handle: GdFileHandle | null): void {
      requireFilesystem();
      const state = stateOf(handle);
      if (state.mode !== "read") {
        files.set(state.path, state.text);
      }
      if (handle !== null) {
        openFiles.delete(handle);
      }
    },
  };
}

export function createOsPort(config: HostConfig, capabilities: HostCapabilities): OsPort {
  const requireEnvironment = (): void => {
    if (!capabilities.environment) {
      throw new HostCapabilityError("environment");
    }
  };
  const requireClock = (): void => {
    if (!capabilities.clock) {
      throw new HostCapabilityError("clock");
    }
  };
  const env = config.env ?? {};
  return {
    getName(): string {
      requireEnvironment();
      return config.osName ?? "Unknown";
    },
    getEnvironment(key: string): string {
      requireEnvironment();
      return env[key] ?? "";
    },
    hasEnvironment(key: string): boolean {
      requireEnvironment();
      return Object.prototype.hasOwnProperty.call(env, key);
    },
    ticksMsec(): number {
      requireClock();
      return config.ticksMsec ?? 0;
    },
    unixTime(): number {
      requireClock();
      return config.unixTime ?? 0;
    },
  };
}

export function createMemoryHost(config: HostConfig = {}, sinks: HostSinks = {}): Host {
  const capabilities = resolveCapabilities(config);
  return {
    capabilities,
    fs: config.fs ?? createMemoryFileSystem(config, capabilities),
    os: config.os ?? createOsPort(config, capabilities),
    print(line: string): void {
      sinks.print?.(line);
    },
    write(text: string): void {
      if (sinks.write !== undefined) {
        sinks.write(text);
        return;
      }
      sinks.print?.(text);
    },
    eprint(line: string): void {
      sinks.eprint?.(line);
    },
  };
}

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

const PCG_MASK64 = (1n << 64n) - 1n;
const PCG_MULTIPLIER = 6364136223846793005n;
const PCG_DEFAULT_INC = 1442695040888963407n;
let pcgState = 0n;
const pcgInc = ((PCG_DEFAULT_INC << 1n) | 1n) & PCG_MASK64;

function pcgNextUint32(): number {
  const oldState = pcgState;
  pcgState = (oldState * PCG_MULTIPLIER + pcgInc) & PCG_MASK64;
  const xorshifted = Number((((oldState >> 18n) ^ oldState) >> 27n) & 0xffffffffn);
  const rotation = Number((oldState >> 59n) & 0x1fn);
  return ((xorshifted >>> rotation) | (xorshifted << ((-rotation) & 31))) >>> 0;
}

export function gdSeed(value: number): void {
  const seed = BigInt(Math.trunc(value)) & PCG_MASK64;
  pcgState = 0n;
  pcgNextUint32();
  pcgState = (pcgState + seed) & PCG_MASK64;
  pcgNextUint32();
}

export function gdRandomize(): void {
  const mixed = Math.floor(Math.random() * 9007199254740991) + Date.now();
  gdSeed(mixed % 9007199254740991);
}

export function gdRandi(): number {
  return pcgNextUint32();
}

export function gdRandf(): number {
  return Math.fround(pcgNextUint32() / 4294967295);
}

export function gdRandd(): number {
  const protoExpOffset = pcgNextUint32();
  if (protoExpOffset === 0) return 0;
  const significand = (BigInt(pcgNextUint32()) << 32n) | BigInt(pcgNextUint32()) | 0x8000000000000001n;
  return Number(significand) * Math.pow(2, -64 - Math.clz32(protoExpOffset));
}

export function gdRandiRange(from: number, to: number): number {
  if (from === to) return from;
  const lower = Math.min(from, to);
  const upper = Math.max(from, to);
  const diff = (upper - lower) >>> 0;
  if (diff === 0xffffffff) return pcgNextUint32() + lower;
  const bound = diff + 1;
  const threshold = ((-bound) >>> 0) % bound;
  for (;;) {
    const value = pcgNextUint32();
    if (value >= threshold) return (value % bound) + lower;
  }
}

export function gdRandfRange(from: number, to: number): number {
  return gdRandd() * (to - from) + from;
}

export const gdPI = Math.PI;
export const gdTAU = Math.PI * 2;
export const gdINF = Number.POSITIVE_INFINITY;
export const gdNAN = Number.NaN;

const GD_CMP_EPSILON = 0.00001;

export function gdPosmod(value: number, modulus: number): number {
  if (modulus === 0) throw new RangeError("posmod by zero");
  const remainder = value % modulus;
  if ((remainder < 0 && modulus > 0) || (remainder > 0 && modulus < 0)) return remainder + modulus;
  return remainder;
}

export function gdFposmod(value: number, modulus: number): number {
  if (modulus === 0) throw new RangeError("fposmod by zero");
  const remainder = value % modulus;
  if ((remainder < 0 && modulus > 0) || (remainder > 0 && modulus < 0)) return remainder + modulus;
  return remainder;
}

export function gdWrap(value: number, minimum: number, maximum: number): number {
  const range = maximum - minimum;
  return range === 0 ? minimum : minimum + ((((value - minimum) % range) + range) % range);
}

export function gdWrapi(value: number, minimum: number, maximum: number): number {
  return gdWrap(value, minimum, maximum);
}

export function gdWrapf(value: number, minimum: number, maximum: number): number {
  return gdWrap(value, minimum, maximum);
}

export function gdNearestPo2(value: number): number {
  if (value <= 0) return 0;
  let result = 1;
  while (result < value) result *= 2;
  return result;
}

export function gdStepDecimals(step: number): number {
  const thresholds = [0.9999, 0.09999, 0.009999, 0.0009999, 0.00009999, 0.000009999, 0.0000009999, 0.00000009999, 0.000000009999, 0.0000000009999];
  const absolute = Math.abs(step);
  const decimals = absolute - Math.trunc(absolute);
  for (let index = 0; index < thresholds.length; index += 1) {
    if (decimals >= (thresholds[index] ?? 0)) return index;
  }
  return 0;
}

export function gdSnappedf(value: number, step: number): number {
  return step === 0 ? value : Math.floor(value / step + 0.5) * step;
}

export function gdSnappedi(value: number, step: number): number {
  return step === 0 ? Math.trunc(value) : Math.trunc(Math.floor(value / step + 0.5) * step);
}

export function gdIsFinite(value: number): boolean {
  return Number.isFinite(value);
}

export function gdIsEqualApprox(left: number, right: number): boolean {
  if (left === right) return true;
  const tolerance = Math.max(GD_CMP_EPSILON * Math.abs(left), GD_CMP_EPSILON);
  return Math.abs(left - right) < tolerance;
}

export function gdIsZeroApprox(value: number): boolean {
  return Math.abs(value) < GD_CMP_EPSILON;
}

export function gdInverseLerp(from: number, to: number, value: number): number {
  return (value - from) / (to - from);
}

export function gdRemap(value: number, inputStart: number, inputStop: number, outputStart: number, outputStop: number): number {
  return gdLerp(outputStart, outputStop, gdInverseLerp(inputStart, inputStop, value));
}

export function gdSmoothstep(from: number, to: number, value: number): number {
  if (gdIsEqualApprox(from, to)) {
    return from <= to ? (value <= from ? 0 : 1) : value <= to ? 1 : 0;
  }
  const scaled = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return scaled * scaled * (3 - 2 * scaled);
}

export function gdMoveToward(from: number, to: number, delta: number): number {
  const distance = Math.abs(to - from);
  return distance <= delta ? to : from + Math.sign(to - from) * delta;
}

export function gdPingpong(value: number, length: number): number {
  if (length === 0) return 0;
  const scaled = (value - length) / (length * 2);
  const fraction = scaled - Math.floor(scaled);
  return Math.abs(fraction * length * 2 - length);
}

export function gdEase(value: number, curve: number): number {
  const x = Math.min(Math.max(value, 0), 1);
  if (curve > 0) {
    return curve < 1 ? 1 - Math.pow(1 - x, 1 / curve) : Math.pow(x, curve);
  }
  if (curve < 0) {
    return x < 0.5
      ? Math.pow(x * 2, -curve) * 0.5
      : (1 - Math.pow(1 - (x - 0.5) * 2, -curve)) * 0.5 + 0.5;
  }
  return 0;
}

export function gdBezierInterpolate(start: number, control1: number, control2: number, end: number, t: number): number {
  const omt = 1 - t;
  const omt2 = omt * omt;
  const omt3 = omt2 * omt;
  const t2 = t * t;
  const t3 = t2 * t;
  return start * omt3 + control1 * omt2 * t * 3 + control2 * omt * t2 * 3 + end * t3;
}

export function gdBezierDerivative(start: number, control1: number, control2: number, end: number, t: number): number {
  const omt = 1 - t;
  const omt2 = omt * omt;
  const t2 = t * t;
  return (control1 - start) * 3 * omt2 + (control2 - control1) * 6 * omt * t + (end - control2) * 3 * t2;
}

function gdLerp(from: number, to: number, weight: number): number {
  return from + (to - from) * weight;
}

export function gdCubicInterpolate(from: number, to: number, pre: number, post: number, weight: number): number {
  return 0.5 *
    (from * 2 +
      (-pre + to) * weight +
      (2 * pre - 5 * from + 4 * to - post) * weight * weight +
      (-pre + 3 * from - 3 * to + post) * weight * weight * weight);
}

function gdAngleRotations(from: number, pre: number, to: number, post: number): readonly [number, number, number, number] {
  const fromRotation = from % gdTAU;
  const preDiff = pre - fromRotation;
  const preRotation = fromRotation + (2 * preDiff) % gdTAU - preDiff;
  const toDiff = to - fromRotation;
  const toRotation = fromRotation + (2 * toDiff) % gdTAU - toDiff;
  const postDiff = post - toRotation;
  const postRotation = toRotation + (2 * postDiff) % gdTAU - postDiff;
  return [fromRotation, preRotation, toRotation, postRotation];
}

export function gdCubicInterpolateAngle(from: number, to: number, pre: number, post: number, weight: number): number {
  const [fromRotation, preRotation, toRotation, postRotation] = gdAngleRotations(from, pre, to, post);
  return gdCubicInterpolate(fromRotation, toRotation, preRotation, postRotation, weight);
}

export function gdCubicInterpolateInTime(
  from: number,
  to: number,
  pre: number,
  post: number,
  weight: number,
  toTime: number,
  preTime: number,
  postTime: number,
): number {
  const t = gdLerp(0, toTime, weight);
  const a1 = gdLerp(pre, from, preTime === 0 ? 0 : (t - preTime) / -preTime);
  const a2 = gdLerp(from, to, toTime === 0 ? 0.5 : t / toTime);
  const a3 = gdLerp(to, post, postTime - toTime === 0 ? 1 : (t - toTime) / (postTime - toTime));
  const b1 = gdLerp(a1, a2, toTime - preTime === 0 ? 0 : (t - preTime) / (toTime - preTime));
  const b2 = gdLerp(a2, a3, postTime === 0 ? 1 : t / postTime);
  return gdLerp(b1, b2, toTime === 0 ? 0.5 : t / toTime);
}

export function gdCubicInterpolateAngleInTime(
  from: number,
  to: number,
  pre: number,
  post: number,
  weight: number,
  toTime: number,
  preTime: number,
  postTime: number,
): number {
  const [fromRotation, preRotation, toRotation, postRotation] = gdAngleRotations(from, pre, to, post);
  return gdCubicInterpolateInTime(fromRotation, toRotation, preRotation, postRotation, weight, toTime, preTime, postTime);
}

export function gdRandfn(mean: number, deviation: number): number {
  let first = gdRandd();
  if (first < GD_CMP_EPSILON) first += GD_CMP_EPSILON;
  return mean + deviation * (Math.cos(gdTAU * gdRandd()) * Math.sqrt(-2 * Math.log(first)));
}

export function gdFormatBool(value: boolean): string {
  return value ? "true" : "false";
}

export function gdFormatNull(): string {
  return "<null>";
}

function assertSafeInteger(value: number): number {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError("integer result is outside the safe range");
  }
  return value;
}

export function gdIntAdd(left: number, right: number): number {
  return assertSafeInteger(left + right);
}

export function gdIntSub(left: number, right: number): number {
  return assertSafeInteger(left - right);
}

export function gdIntMul(left: number, right: number): number {
  return assertSafeInteger(left * right);
}

export function gdIntDiv(dividend: number, divisor: number): number {
  return assertSafeInteger(Math.trunc(dividend / divisor));
}

export function gdIntFromFloat(value: number): number {
  return assertSafeInteger(Math.trunc(value));
}

export function gdIntFromString(value: string): number {
  const parsed = Number(value.trim());
  return assertSafeInteger(Number.isNaN(parsed) ? 0 : Math.trunc(parsed));
}

export function gdIntFromBool(value: boolean): number {
  return value ? 1 : 0;
}

export function gdFloatFromInt(value: number): number {
  return value;
}

export function gdFloatFromString(value: string): number {
  const parsed = Number(value.trim());
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function gdFloatFromBool(value: boolean): number {
  return value ? 1 : 0;
}

export function gdFileMode(value: number): GdFileMode {
  switch (value) {
    case 1:
      return "read";
    case 2:
      return "write";
    case 3:
      return "read_write";
    default:
      throw new TypeError(`unsupported FileAccess mode ${String(value)}`);
  }
}

export function gdStringLength(value: string): number {
  return value.length;
}

export function gdStringUpper(value: string): string {
  return value.toUpperCase();
}

export function gdStringLower(value: string): string {
  return value.toLowerCase();
}

export function gdStringSubstr(value: string, start: number, length: number): string {
  if (!Number.isInteger(start) || !Number.isInteger(length)) {
    throw new TypeError("String.substr expects int arguments");
  }
  const from = start < 0 ? Math.max(0, value.length + start) : Math.min(start, value.length);
  const end = length < 0 ? value.length : Math.min(value.length, from + length);
  return value.slice(from, Math.max(from, end));
}

export function gdStringReplace(value: string, from: string, to: string): string {
  return value.split(from).join(to);
}

export function gdStringFind(value: string, needle: string): number {
  return value.indexOf(needle);
}

export function gdStringContains(value: string, needle: string): boolean {
  return value.includes(needle);
}

function gdCountOccurrences(value: string, needle: string, from: number, to: number): number {
  if (needle === "") return 0;
  const start = Math.max(0, Math.min(from, value.length));
  const end = to === 0 ? value.length : Math.max(start, Math.min(to, value.length));
  const source = value.slice(start, end);
  if (source.length < needle.length) return 0;
  let count = 0;
  let offset = 0;
  for (;;) {
    const found = source.indexOf(needle, offset);
    if (found < 0) return count;
    count += 1;
    offset = found + needle.length;
  }
}

export function gdStringBeginsWith(value: string, prefix: string): boolean {
  return value.startsWith(prefix);
}

export function gdStringEndsWith(value: string, suffix: string): boolean {
  return value.endsWith(suffix);
}

export function gdStringCount(value: string, needle: string, from = 0, to = 0): number {
  return gdCountOccurrences(value, needle, from, to);
}

export function gdStringCountN(value: string, needle: string, from = 0, to = 0): number {
  return gdCountOccurrences(value.toLowerCase(), needle.toLowerCase(), from, to);
}

export function gdStringRfind(value: string, needle: string, from = -1): number {
  return value.lastIndexOf(needle, from < 0 ? value.length : Math.min(from, value.length));
}

export function gdStringRfindN(value: string, needle: string, from = -1): number {
  return gdStringRfind(value.toLowerCase(), needle.toLowerCase(), from);
}

export function gdStringGetSlice(value: string, delimiter: string, slice: number): string {
  const parts = value.split(delimiter);
  const index = slice < 0 ? parts.length + slice : slice;
  return parts[index] ?? "";
}

export function gdStringGetSliceCount(value: string, delimiter: string): number {
  return value.split(delimiter).length;
}

export function gdStringTrimPrefix(value: string, prefix: string): string {
  return value.startsWith(prefix) ? value.slice(prefix.length) : value;
}

export function gdStringTrimSuffix(value: string, suffix: string): string {
  return value.endsWith(suffix) ? value.slice(0, value.length - suffix.length) : value;
}

export function gdStringLeft(value: string, length: number): string {
  return length >= 0 ? value.slice(0, length) : value.slice(0, Math.max(0, value.length + length));
}

export function gdStringRight(value: string, length: number): string {
  return length >= 0 ? value.slice(Math.max(0, value.length - length)) : value.slice(Math.min(value.length, -length));
}

export function gdStringLpad(value: string, minLength: number, character: string): string {
  const missing = minLength - value.length;
  if (missing <= 0 || character === "") return value;
  return character.repeat(Math.ceil(missing / character.length)).slice(0, missing) + value;
}

export function gdStringRpad(value: string, minLength: number, character: string): string {
  const missing = minLength - value.length;
  if (missing <= 0 || character === "") return value;
  return value + character.repeat(Math.ceil(missing / character.length)).slice(0, missing);
}

export function gdStringStripEdges(value: string, left: boolean, right: boolean): string {
  let result = value;
  if (left) result = result.replace(/^\s+/, "");
  if (right) result = result.replace(/\s+$/, "");
  return result;
}

export function gdStringLstrip(value: string, chars: string): string {
  let start = 0;
  while (start < value.length && chars.includes(value.charAt(start))) start += 1;
  return value.slice(start);
}

export function gdStringRstrip(value: string, chars: string): string {
  let end = value.length;
  while (end > 0 && chars.includes(value.charAt(end - 1))) end -= 1;
  return value.slice(0, end);
}

export function gdStringPadDecimals(value: string, digits: number): string {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed.toFixed(digits) : value;
}

export function gdStringPadZeros(value: string, digits: number): string {
  const [integerPart, fractionPart] = value.split(".");
  if (integerPart === undefined) return value;
  const padded = integerPart.padStart(digits, "0");
  return fractionPart === undefined ? padded : `${padded}.${fractionPart}`;
}

export function gdStringRepeat(value: string, count: number): string {
  if (!Number.isInteger(count) || count < 0) throw new RangeError("String.repeat expects a non-negative int");
  return value.repeat(count);
}

export function gdStringReverse(value: string): string {
  return [...value].reverse().join("");
}

export function gdStringToInt(value: string): number {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function gdStringToFloat(value: string): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function gdStringIsEmpty(value: string): boolean {
  return value.length === 0;
}

export function gdPrint(host: Host, parts: readonly string[]): void {
  const text = parts.join("").replace(/\r?\n/g, HOST_NEWLINE);
  host.print(text);
}

export function gdPrints(host: Host, parts: readonly string[]): void {
  host.print(parts.join(" ").replace(/\r?\n/g, HOST_NEWLINE));
}

export function gdPrintt(host: Host, parts: readonly string[]): void {
  host.print(parts.join("\t").replace(/\r?\n/g, HOST_NEWLINE));
}

export function gdPrintraw(host: Host, parts: readonly string[]): void {
  host.write(parts.join(""));
}

export function gdPrinterr(host: Host, parts: readonly string[]): void {
  host.eprint(parts.join("").replace(/\r?\n/g, HOST_NEWLINE));
}

export function gdAssert(condition: boolean): void {
  if (!condition) {
    throw new Error("assertion failed");
  }
}
