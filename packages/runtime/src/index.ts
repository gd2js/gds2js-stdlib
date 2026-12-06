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
  if (Number.isInteger(value)) {
    return `${String(value)}.0`;
  }
  let rounded = value.toFixed(14).replace(/0+$/, "");
  if (rounded.endsWith(".")) {
    rounded += "0";
  }
  return rounded;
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

export function gdPrint(host: Host, parts: readonly string[]): void {
  const text = parts.join("").replace(/\r?\n/g, HOST_NEWLINE);
  host.print(text);
}

export function gdAssert(condition: boolean): void {
  if (!condition) {
    throw new Error("assertion failed");
  }
}
