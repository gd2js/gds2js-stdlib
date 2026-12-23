/**
 * Host-facing surface used by generated modules.
 *
 * P0 pins a Windows Godot 4.6.3 golden. Godot emits CRLF for `print` on that
 * platform, so adapters append CRLF to every printed line. This is part of the
 * byte-exact contract, not a cosmetic detail.
 */
export type GdFileHandle = number;
export type GdDirHandle = number;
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
  getSize(path: string): number;
  getLength(handle: GdFileHandle | null): number;
  eofReached(handle: GdFileHandle | null): boolean;
  seek(handle: GdFileHandle | null, position: number): void;
  seekEnd(handle: GdFileHandle | null, position: number): void;
  getPosition(handle: GdFileHandle | null): number;
  flush(handle: GdFileHandle | null): void;
  getError(handle: GdFileHandle | null): number;
  isOpen(handle: GdFileHandle | null): boolean;
  getPath(handle: GdFileHandle | null): string;
  getPathAbsolute(handle: GdFileHandle | null): string;
  storeLine(handle: GdFileHandle | null, line: string): boolean;
  readCsvLine(handle: GdFileHandle | null, delim: string): readonly string[];
  storeCsvLine(handle: GdFileHandle | null, values: readonly string[], delim: string): boolean;
  openDir(path: string): GdDirHandle | null;
  getDirOpenError(): number;
  currentIsDir(handle: GdDirHandle | null): boolean;
  dirExists(handle: GdDirHandle | null, path: string): boolean;
  dirFileExists(handle: GdDirHandle | null, path: string): boolean;
  makeDir(handle: GdDirHandle | null, path: string): number;
  makeDirRecursive(handle: GdDirHandle | null, path: string): number;
  removeEntry(handle: GdDirHandle | null, path: string): number;
  renameEntry(handle: GdDirHandle | null, from: string, to: string): number;
  listFiles(handle: GdDirHandle | null): readonly string[];
  listDirs(handle: GdDirHandle | null): readonly string[];
  getCurrentDir(handle: GdDirHandle | null, includeDrive: boolean): string;
}

export interface OsPort {
  getName(): string;
  getEnvironment(key: string): string;
  hasEnvironment(key: string): boolean;
  ticksMsec(): number;
  ticksUsec(): number;
  unixTime(): number;
  getVersion(): string;
  getVersionAlias(): string;
  isDebugBuild(): boolean;
  getProcessorCount(): number;
  getLocale(): string;
  getLocaleLanguage(): string;
  getTempDir(): string;
  getUserDataDir(): string;
  getCacheDir(): string;
  getConfigDir(): string;
  getSystemDir(dir: number, sharedStorage: boolean): string;
  hasFeature(tag: string): boolean;
  timeZoneBias(): number;
  timeZoneName(): string;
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
  readonly ticksUsec?: number;
  readonly unixTime?: number;
  readonly osVersion?: string;
  readonly osVersionAlias?: string;
  readonly osDebugBuild?: boolean;
  readonly processorCount?: number;
  readonly locale?: string;
  readonly localeLanguage?: string;
  readonly tempDir?: string;
  readonly userDataDir?: string;
  readonly cacheDir?: string;
  readonly configDir?: string;
  readonly systemDirs?: Readonly<Record<string, string>>;
  readonly features?: readonly string[];
  readonly timeZoneBias?: number;
  readonly timeZoneName?: string;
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

function gdEncodeUtf8(text: string): number[] {
  const bytes: number[] = [];
  for (let index = 0; index < text.length; index += 1) {
    let code = text.charCodeAt(index);
    if (code >= 0xd800 && code <= 0xdbff && index + 1 < text.length) {
      const next = text.charCodeAt(index + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
        index += 1;
      }
    }
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0x10000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      bytes.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 0x3f), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return bytes;
}

function gdDecodeUtf8(bytes: readonly number[]): string {
  let result = "";
  let index = 0;
  while (index < bytes.length) {
    const first = bytes[index] ?? 0;
    let needed = 0;
    let code = 0;
    let minimum = 0;
    if (first < 0x80) {
      result += String.fromCharCode(first);
      index += 1;
      continue;
    }
    if (first >= 0xc2 && first <= 0xdf) {
      needed = 1;
      code = first & 0x1f;
      minimum = 0x80;
    } else if (first >= 0xe0 && first <= 0xef) {
      needed = 2;
      code = first & 0x0f;
      minimum = 0x800;
    } else if (first >= 0xf0 && first <= 0xf4) {
      needed = 3;
      code = first & 0x07;
      minimum = 0x10000;
    } else {
      result += "\ufffd";
      index += 1;
      continue;
    }
    let valid = index + needed < bytes.length;
    if (valid) {
      for (let offset = 1; offset <= needed; offset += 1) {
        const next = bytes[index + offset] ?? 0;
        if ((next & 0xc0) !== 0x80) {
          valid = false;
          break;
        }
        code = (code << 6) | (next & 0x3f);
      }
    }
    if (!valid || code < minimum || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) {
      result += "\ufffd";
      index += 1;
      continue;
    }
    if (code >= 0x10000) {
      const paired = code - 0x10000;
      result += String.fromCharCode(0xd800 + (paired >> 10), 0xdc00 + (paired & 0x3ff));
    } else {
      result += String.fromCharCode(code);
    }
    index += needed + 1;
  }
  return result;
}

const GD_ERR_FAILED = 1;
const GD_ERR_FILE_EOF = 18;
const GD_ERR_CANT_CREATE = 20;
const GD_ERR_INVALID_PARAMETER = 31;
const GD_ERR_ALREADY_EXISTS = 32;

interface OpenFileState {
  readonly requested: string;
  readonly path: string;
  readonly mode: GdFileMode;
  bytes: number[];
  offset: number;
  eof: boolean;
  error: number;
}

interface OpenDirState {
  readonly requested: string;
  readonly path: string;
}

function gdNormalizeDirPath(path: string): string {
  let normalized = normalizePath(path);
  while (normalized.length > 1 && normalized.endsWith("/")) {
    normalized = normalized.slice(0, -1);
  }
  return normalized;
}

function gdStripTrailingDirSlash(path: string): string {
  if (path === "res://") {
    return path;
  }
  if (path.startsWith("res://")) {
    let rest = path.slice("res://".length);
    while (rest.length > 1 && rest.endsWith("/")) {
      rest = rest.slice(0, -1);
    }
    return `res://${rest}`;
  }
  let value = path;
  while (value.length > 1 && (value.endsWith("/") || value.endsWith("\\"))) {
    value = value.slice(0, -1);
  }
  return value;
}

function gdDirectoryParent(path: string): string {
  const slash = path.lastIndexOf("/");
  if (slash < 0) {
    return "";
  }
  return path.slice(0, slash);
}

export function createMemoryFileSystem(config: HostConfig, capabilities: HostCapabilities): FileSystemPort {
  const files = new Map<string, string>();
  const dirs = new Set<string>();
  const registerParents = (path: string): void => {
    let parent = gdDirectoryParent(path);
    while (parent !== "") {
      dirs.add(parent);
      parent = gdDirectoryParent(parent);
    }
  };
  const configFiles = config.files;
  if (configFiles !== undefined) {
    for (const [path, content] of Object.entries(configFiles)) {
      const normalized = normalizePath(path);
      files.set(normalized, content);
      registerParents(normalized);
    }
  }
  const openFiles = new Map<GdFileHandle, OpenFileState>();
  const openDirs = new Map<GdDirHandle, OpenDirState>();
  let nextHandle = 1;
  let lastDirOpenError = 0;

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
  const dirStateOf = (handle: GdDirHandle | null): OpenDirState => {
    if (handle === null) {
      throw new RangeError("invalid directory handle");
    }
    const state = openDirs.get(handle);
    if (state === undefined) {
      throw new RangeError("invalid directory handle");
    }
    return state;
  };
  const persist = (state: OpenFileState): void => {
    if (state.mode !== "read") {
      files.set(state.path, gdDecodeUtf8(state.bytes));
    }
  };
  const writeBytes = (state: OpenFileState, incoming: readonly number[]): void => {
    let index = 0;
    for (const byte of incoming) {
      const target = state.offset + index;
      if (target < state.bytes.length) {
        state.bytes[target] = byte;
      } else {
        while (state.bytes.length < target) {
          state.bytes.push(0);
        }
        state.bytes.push(byte);
      }
      index += 1;
    }
    state.offset += incoming.length;
    persist(state);
  };
  const resolveInDir = (state: OpenDirState, path: string): string => {
    const direct = normalizePath(path);
    if (path.startsWith("res://") || direct.startsWith("/")) {
      return gdNormalizeDirPath(direct);
    }
    if (state.path === "") {
      return gdNormalizeDirPath(direct);
    }
    return gdNormalizeDirPath(`${state.path}/${direct}`);
  };
  const childrenOf = (base: string): { readonly files: string[]; readonly dirs: string[] } => {
    const prefix = base === "" ? "" : `${base}/`;
    const fileNames: string[] = [];
    for (const key of files.keys()) {
      if (!key.startsWith(prefix)) {
        continue;
      }
      const rest = key.slice(prefix.length);
      if (rest !== "" && !rest.includes("/")) {
        fileNames.push(rest);
      }
    }
    const dirNames = new Set<string>();
    for (const dir of dirs) {
      if (dir === base || !dir.startsWith(prefix)) {
        continue;
      }
      const rest = dir.slice(prefix.length);
      if (rest !== "" && !rest.includes("/")) {
        dirNames.add(rest);
      }
    }
    for (const key of files.keys()) {
      if (!key.startsWith(prefix)) {
        continue;
      }
      const rest = key.slice(prefix.length);
      const slash = rest.indexOf("/");
      if (slash > 0) {
        dirNames.add(rest.slice(0, slash));
      }
    }
    return { files: fileNames.sort(), dirs: [...dirNames].sort() };
  };

  return {
    exists(path: string): boolean {
      requireFilesystem();
      return files.has(normalizePath(path));
    },
    list(path: string): readonly string[] {
      requireFilesystem();
      const base = gdNormalizeDirPath(path);
      const children = childrenOf(base === "/" ? "" : base);
      return [...children.files, ...children.dirs].sort();
    },
    open(path: string, mode: GdFileMode): GdFileHandle | null {
      requireFilesystem();
      const normalized = normalizePath(path);
      if ((mode === "read" || mode === "read_write") && !files.has(normalized)) {
        return null;
      }
      if (mode === "write") {
        files.set(normalized, "");
        registerParents(normalized);
      }
      const handle = nextHandle;
      nextHandle += 1;
      const text = files.get(normalized) ?? "";
      openFiles.set(handle, {
        requested: path,
        path: normalized,
        mode,
        bytes: gdEncodeUtf8(text),
        offset: 0,
        eof: false,
        error: 0,
      });
      return handle;
    },
    readAll(handle: GdFileHandle | null): string {
      requireFilesystem();
      const state = stateOf(handle);
      if (state.mode === "write") {
        throw new TypeError("cannot read from a write-only file");
      }
      const offset = state.offset;
      state.eof = false;
      state.error = 0;
      const text = gdDecodeUtf8(state.bytes);
      state.offset = offset;
      return text;
    },
    readLine(handle: GdFileHandle | null): string {
      requireFilesystem();
      const state = stateOf(handle);
      if (state.mode === "write") {
        throw new TypeError("cannot read from a write-only file");
      }
      if (state.offset >= state.bytes.length) {
        state.eof = true;
        state.error = GD_ERR_FILE_EOF;
        return "";
      }
      const collected: number[] = [];
      let index = state.offset;
      while (index < state.bytes.length) {
        const byte = state.bytes[index] ?? 0;
        index += 1;
        if (byte === 0) {
          break;
        }
        if (byte === 0x0d) {
          if (index < state.bytes.length && state.bytes[index] === 0x0a) {
            index += 1;
          }
          break;
        }
        if (byte === 0x0a) {
          break;
        }
        collected.push(byte);
      }
      if (index >= state.bytes.length && (state.bytes[state.bytes.length - 1] ?? 0) !== 0x0a) {
        state.eof = true;
        state.error = GD_ERR_FILE_EOF;
      }
      state.offset = index;
      return gdDecodeUtf8(collected);
    },
    storeString(handle: GdFileHandle | null, text: string): void {
      requireFilesystem();
      const state = stateOf(handle);
      if (state.mode === "read") {
        throw new TypeError("cannot write to a read-only file");
      }
      writeBytes(state, gdEncodeUtf8(text));
    },
    close(handle: GdFileHandle | null): void {
      requireFilesystem();
      const state = stateOf(handle);
      persist(state);
      if (handle !== null) {
        openFiles.delete(handle);
      }
    },
    getSize(path: string): number {
      requireFilesystem();
      const normalized = normalizePath(path);
      const text = files.get(normalized);
      if (text === undefined) {
        return -1;
      }
      return gdEncodeUtf8(text).length;
    },
    getLength(handle: GdFileHandle | null): number {
      requireFilesystem();
      return stateOf(handle).bytes.length;
    },
    eofReached(handle: GdFileHandle | null): boolean {
      requireFilesystem();
      return stateOf(handle).eof;
    },
    seek(handle: GdFileHandle | null, position: number): void {
      requireFilesystem();
      const state = stateOf(handle);
      if (!Number.isInteger(position) || position < 0) {
        return;
      }
      state.offset = position;
      state.eof = false;
    },
    seekEnd(handle: GdFileHandle | null, position: number): void {
      requireFilesystem();
      const state = stateOf(handle);
      const target = state.bytes.length + Math.trunc(position);
      if (!Number.isFinite(target) || target < 0) {
        return;
      }
      state.offset = target;
      state.eof = false;
    },
    getPosition(handle: GdFileHandle | null): number {
      requireFilesystem();
      return stateOf(handle).offset;
    },
    flush(handle: GdFileHandle | null): void {
      requireFilesystem();
      const state = stateOf(handle);
      persist(state);
    },
    getError(handle: GdFileHandle | null): number {
      requireFilesystem();
      return stateOf(handle).error;
    },
    isOpen(handle: GdFileHandle | null): boolean {
      requireFilesystem();
      return handle !== null && openFiles.has(handle);
    },
    getPath(handle: GdFileHandle | null): string {
      requireFilesystem();
      return stateOf(handle).requested;
    },
    getPathAbsolute(handle: GdFileHandle | null): string {
      requireFilesystem();
      const path = stateOf(handle).path;
      return path.startsWith("/") ? path : `/${path}`;
    },
    storeLine(handle: GdFileHandle | null, line: string): boolean {
      requireFilesystem();
      const state = stateOf(handle);
      if (state.mode === "read") {
        throw new TypeError("cannot write to a read-only file");
      }
      writeBytes(state, gdEncodeUtf8(`${line}\n`));
      return true;
    },
    readCsvLine(handle: GdFileHandle | null, delim: string): readonly string[] {
      requireFilesystem();
      const state = stateOf(handle);
      if (delim.length !== 1 || delim === '"') {
        throw new RangeError("CSV delimiter must be a single non-quote character");
      }
      let line = "";
      for (;;) {
        if (state.eof) {
          break;
        }
        line += `${this.readLine(handle)}\n`;
        let quotes = 0;
        for (let index = 0; index < line.length; index += 1) {
          if (line.charAt(index) === '"') {
            quotes += 1;
          }
        }
        if (quotes % 2 === 0) {
          break;
        }
      }
      if (line.length > 0) {
        line = line.slice(0, -1);
      }
      const fields: string[] = [];
      let current = "";
      let inQuote = false;
      for (let index = 0; index < line.length; index += 1) {
        const ch = line.charAt(index);
        if (!inQuote && ch === delim) {
          fields.push(current);
          current = "";
        } else if (ch === '"') {
          if (inQuote && line.charAt(index + 1) === '"') {
            current += '"';
            index += 1;
          } else {
            inQuote = !inQuote;
          }
        } else {
          current += ch;
        }
      }
      fields.push(current);
      return fields;
    },
    storeCsvLine(handle: GdFileHandle | null, values: readonly string[], delim: string): boolean {
      requireFilesystem();
      if (delim.length !== 1) {
        return false;
      }
      let line = "";
      for (let index = 0; index < values.length; index += 1) {
        let value = values[index] ?? "";
        if (value.includes('"') || value.includes(delim) || value.includes("\n")) {
          value = `"${value.replace(/"/g, '""')}"`;
        }
        if (index < values.length - 1) {
          value += delim;
        }
        line += value;
      }
      return this.storeLine(handle, line);
    },
    openDir(path: string): GdDirHandle | null {
      requireFilesystem();
      const normalized = gdNormalizeDirPath(path);
      if (!dirs.has(normalized) && normalized !== "") {
        lastDirOpenError = GD_ERR_INVALID_PARAMETER;
        return null;
      }
      lastDirOpenError = 0;
      const handle = nextHandle;
      nextHandle += 1;
      const requested = gdStripTrailingDirSlash(path);
      openDirs.set(handle, { requested, path: normalized });
      return handle;
    },
    getDirOpenError(): number {
      requireFilesystem();
      return lastDirOpenError;
    },
    currentIsDir(handle: GdDirHandle | null): boolean {
      requireFilesystem();
      dirStateOf(handle);
      // Godot reports whether the entry returned by the last get_next() is a
      // directory; directory iteration is outside the supported whitelist.
      return false;
    },
    dirExists(handle: GdDirHandle | null, path: string): boolean {
      requireFilesystem();
      const state = dirStateOf(handle);
      const resolved = resolveInDir(state, path);
      return resolved === "" || dirs.has(resolved);
    },
    dirFileExists(handle: GdDirHandle | null, path: string): boolean {
      requireFilesystem();
      const state = dirStateOf(handle);
      return files.has(resolveInDir(state, path));
    },
    makeDir(handle: GdDirHandle | null, path: string): number {
      requireFilesystem();
      const state = dirStateOf(handle);
      const resolved = resolveInDir(state, path);
      if (resolved === "" || dirs.has(resolved) || files.has(resolved)) {
        return GD_ERR_ALREADY_EXISTS;
      }
      const parent = gdDirectoryParent(resolved);
      if (parent !== "" && !dirs.has(parent)) {
        return GD_ERR_CANT_CREATE;
      }
      dirs.add(resolved);
      return 0;
    },
    makeDirRecursive(handle: GdDirHandle | null, path: string): number {
      requireFilesystem();
      const state = dirStateOf(handle);
      const resolved = resolveInDir(state, path);
      if (resolved === "") {
        return 0;
      }
      const segments = resolved.split("/");
      let current = "";
      for (const segment of segments) {
        if (segment === "") {
          continue;
        }
        current = current === "" ? segment : `${current}/${segment}`;
        if (files.has(current)) {
          return GD_ERR_CANT_CREATE;
        }
        dirs.add(current);
      }
      return 0;
    },
    removeEntry(handle: GdDirHandle | null, path: string): number {
      requireFilesystem();
      const state = dirStateOf(handle);
      const resolved = resolveInDir(state, path);
      if (files.has(resolved)) {
        files.delete(resolved);
        return 0;
      }
      if (resolved !== "" && dirs.has(resolved)) {
        const children = childrenOf(resolved);
        if (children.files.length > 0 || children.dirs.length > 0) {
          return GD_ERR_FAILED;
        }
        dirs.delete(resolved);
        return 0;
      }
      return GD_ERR_FAILED;
    },
    renameEntry(handle: GdDirHandle | null, from: string, to: string): number {
      requireFilesystem();
      const state = dirStateOf(handle);
      const source = resolveInDir(state, from);
      const target = resolveInDir(state, to);
      if (files.has(source)) {
        const content = files.get(source) ?? "";
        if (dirs.has(target)) {
          return GD_ERR_FAILED;
        }
        files.set(target, content);
        registerParents(target);
        files.delete(source);
        return 0;
      }
      if (source !== "" && dirs.has(source)) {
        const prefix = `${source}/`;
        const movedFiles: [string, string][] = [];
        for (const [key, value] of files.entries()) {
          if (key.startsWith(prefix)) {
            movedFiles.push([key, value]);
          }
        }
        const movedDirs: string[] = [];
        for (const dir of dirs) {
          if (dir === source || dir.startsWith(prefix)) {
            movedDirs.push(dir);
          }
        }
        for (const [key] of movedFiles) {
          files.delete(key);
        }
        for (const dir of movedDirs) {
          dirs.delete(dir);
        }
        for (const [key, value] of movedFiles) {
          const renamed = `${target}${key.slice(source.length)}`;
          files.set(renamed, value);
          registerParents(renamed);
        }
        for (const dir of movedDirs) {
          const renamed = `${target}${dir.slice(source.length)}`;
          dirs.add(renamed);
        }
        registerParents(target);
        return 0;
      }
      return GD_ERR_FAILED;
    },
    listFiles(handle: GdDirHandle | null): readonly string[] {
      requireFilesystem();
      return childrenOf(dirStateOf(handle).path).files;
    },
    listDirs(handle: GdDirHandle | null): readonly string[] {
      requireFilesystem();
      return childrenOf(dirStateOf(handle).path).dirs;
    },
    getCurrentDir(handle: GdDirHandle | null, includeDrive: boolean): string {
      requireFilesystem();
      void includeDrive;
      return dirStateOf(handle).requested;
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
  const ticksMsecValue = config.ticksMsec ?? 0;
  const features = new Set(config.features ?? []);
  const systemDirs = config.systemDirs ?? {};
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
      return ticksMsecValue;
    },
    ticksUsec(): number {
      requireClock();
      return config.ticksUsec ?? ticksMsecValue * 1000;
    },
    unixTime(): number {
      requireClock();
      return config.unixTime ?? 0;
    },
    getVersion(): string {
      requireEnvironment();
      return config.osVersion ?? "Unknown";
    },
    getVersionAlias(): string {
      requireEnvironment();
      return config.osVersionAlias ?? "Unknown";
    },
    isDebugBuild(): boolean {
      requireEnvironment();
      return config.osDebugBuild ?? false;
    },
    getProcessorCount(): number {
      requireEnvironment();
      return config.processorCount ?? 1;
    },
    getLocale(): string {
      requireEnvironment();
      return config.locale ?? "en";
    },
    getLocaleLanguage(): string {
      requireEnvironment();
      return config.localeLanguage ?? "en";
    },
    getTempDir(): string {
      requireEnvironment();
      return config.tempDir ?? "";
    },
    getUserDataDir(): string {
      requireEnvironment();
      return config.userDataDir ?? "";
    },
    getCacheDir(): string {
      requireEnvironment();
      return config.cacheDir ?? "";
    },
    getConfigDir(): string {
      requireEnvironment();
      return config.configDir ?? "";
    },
    getSystemDir(dir: number, sharedStorage: boolean): string {
      requireEnvironment();
      void sharedStorage;
      return systemDirs[String(dir)] ?? "";
    },
    hasFeature(tag: string): boolean {
      requireEnvironment();
      return features.has(tag);
    },
    timeZoneBias(): number {
      requireClock();
      return config.timeZoneBias ?? 0;
    },
    timeZoneName(): string {
      requireClock();
      return config.timeZoneName ?? "UTC";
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

function gdRotl32(value: number, bits: number): number {
  return ((value << bits) | (value >>> (32 - bits))) | 0;
}

function gdRotr32(value: number, bits: number): number {
  return ((value >>> bits) | (value << (32 - bits))) | 0;
}

function gdHexLower(bytes: readonly number[]): string {
  const digits = "0123456789abcdef";
  let text = "";
  for (const byte of bytes) {
    text += (digits[(byte >> 4) & 0x0f] ?? "0") + (digits[byte & 0x0f] ?? "0");
  }
  return text;
}

function gdHashPadBigEndian(input: readonly number[]): number[] {
  const out: number[] = [];
  for (const byte of input) out.push(byte);
  out.push(0x80);
  while (out.length % 64 !== 56) out.push(0);
  const bitLength = input.length * 8;
  const high = Math.floor(bitLength / 4294967296) >>> 0;
  const low = bitLength % 4294967296;
  out.push((high >>> 24) & 0xff, (high >>> 16) & 0xff, (high >>> 8) & 0xff, high & 0xff);
  out.push((low >>> 24) & 0xff, (low >>> 16) & 0xff, (low >>> 8) & 0xff, low & 0xff);
  return out;
}

function gdHashPadLittleEndian(input: readonly number[]): number[] {
  const out: number[] = [];
  for (const byte of input) out.push(byte);
  out.push(0x80);
  while (out.length % 64 !== 56) out.push(0);
  const bitLength = input.length * 8;
  const high = Math.floor(bitLength / 4294967296) >>> 0;
  const low = bitLength % 4294967296;
  out.push(low & 0xff, (low >>> 8) & 0xff, (low >>> 16) & 0xff, (low >>> 24) & 0xff);
  out.push(high & 0xff, (high >>> 8) & 0xff, (high >>> 16) & 0xff, (high >>> 24) & 0xff);
  return out;
}

const GD_MD5_K: readonly number[] = [
  0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
  0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
  0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
  0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
  0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
  0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
  0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1,
  0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391,
];
const GD_MD5_S: readonly number[] = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];

function gdMd5Bytes(input: readonly number[]): number[] {
  const padded = gdHashPadLittleEndian(input);
  let a0 = 0x67452301 | 0;
  let b0 = 0xefcdab89 | 0;
  let c0 = 0x98badcfe | 0;
  let d0 = 0x10325476 | 0;
  const words: number[] = [];
  for (let offset = 0; offset < padded.length; offset += 64) {
    words.length = 0;
    for (let index = 0; index < 16; index += 1) {
      const base = offset + index * 4;
      const value =
        ((padded[base] ?? 0) | ((padded[base + 1] ?? 0) << 8) | ((padded[base + 2] ?? 0) << 16) | ((padded[base + 3] ?? 0) << 24)) | 0;
      words.push(value);
    }
    let a = a0;
    let b = b0;
    let c = c0;
    let d = d0;
    for (let index = 0; index < 64; index += 1) {
      let f: number;
      let g: number;
      if (index < 16) {
        f = (b & c) | (~b & d);
        g = index;
      } else if (index < 32) {
        f = (d & b) | (~d & c);
        g = (5 * index + 1) % 16;
      } else if (index < 48) {
        f = b ^ c ^ d;
        g = (3 * index + 5) % 16;
      } else {
        f = c ^ (b | ~d);
        g = (7 * index) % 16;
      }
      const k = GD_MD5_K[index] ?? 0;
      const rotate = GD_MD5_S[index] ?? 7;
      const combined = (a + f + k + (words[g] ?? 0)) | 0;
      const rotated = gdRotl32(combined, rotate);
      const nextB = (b + rotated) | 0;
      a = d;
      d = c;
      c = b;
      b = nextB;
    }
    a0 = (a0 + a) | 0;
    b0 = (b0 + b) | 0;
    c0 = (c0 + c) | 0;
    d0 = (d0 + d) | 0;
  }
  const result: number[] = [];
  for (const word of [a0, b0, c0, d0]) {
    result.push(word & 0xff, (word >>> 8) & 0xff, (word >>> 16) & 0xff, (word >>> 24) & 0xff);
  }
  return result;
}

function gdSha1Bytes(input: readonly number[]): number[] {
  const padded = gdHashPadBigEndian(input);
  let h0 = 0x67452301 | 0;
  let h1 = 0xefcdab89 | 0;
  let h2 = 0x98badcfe | 0;
  let h3 = 0x10325476 | 0;
  let h4 = 0xc3d2e1f0 | 0;
  const words: number[] = [];
  for (let offset = 0; offset < padded.length; offset += 64) {
    words.length = 0;
    for (let index = 0; index < 16; index += 1) {
      const base = offset + index * 4;
      const value =
        (((padded[base] ?? 0) << 24) |
          ((padded[base + 1] ?? 0) << 16) |
          ((padded[base + 2] ?? 0) << 8) |
          (padded[base + 3] ?? 0)) | 0;
      words.push(value);
    }
    for (let index = 16; index < 80; index += 1) {
      const value = gdRotl32(
        (words[index - 3] ?? 0) ^ (words[index - 8] ?? 0) ^ (words[index - 14] ?? 0) ^ (words[index - 16] ?? 0),
        1,
      );
      words.push(value);
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    for (let index = 0; index < 80; index += 1) {
      let f: number;
      let k: number;
      if (index < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (index < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (index < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }
      const temp = (gdRotl32(a, 5) + f + e + k + (words[index] ?? 0)) | 0;
      e = d;
      d = c;
      c = gdRotl32(b, 30);
      b = a;
      a = temp;
    }
    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
  }
  const result: number[] = [];
  for (const word of [h0, h1, h2, h3, h4]) {
    result.push((word >>> 24) & 0xff, (word >>> 16) & 0xff, (word >>> 8) & 0xff, word & 0xff);
  }
  return result;
}

const GD_SHA256_K: readonly number[] = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function gdSha256Bytes(input: readonly number[]): number[] {
  const padded = gdHashPadBigEndian(input);
  let h0 = 0x6a09e667 | 0;
  let h1 = 0xbb67ae85 | 0;
  let h2 = 0x3c6ef372 | 0;
  let h3 = 0xa54ff53a | 0;
  let h4 = 0x510e527f | 0;
  let h5 = 0x9b05688c | 0;
  let h6 = 0x1f83d9ab | 0;
  let h7 = 0x5be0cd19 | 0;
  const words: number[] = [];
  for (let offset = 0; offset < padded.length; offset += 64) {
    words.length = 0;
    for (let index = 0; index < 16; index += 1) {
      const base = offset + index * 4;
      const value =
        (((padded[base] ?? 0) << 24) |
          ((padded[base + 1] ?? 0) << 16) |
          ((padded[base + 2] ?? 0) << 8) |
          (padded[base + 3] ?? 0)) | 0;
      words.push(value);
    }
    for (let index = 16; index < 64; index += 1) {
      const w15 = words[index - 15] ?? 0;
      const w2 = words[index - 2] ?? 0;
      const s0 = gdRotr32(w15, 7) ^ gdRotr32(w15, 18) ^ (w15 >>> 3);
      const s1 = gdRotr32(w2, 17) ^ gdRotr32(w2, 19) ^ (w2 >>> 10);
      const value = ((words[index - 16] ?? 0) + s0 + (words[index - 7] ?? 0) + s1) | 0;
      words.push(value);
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;
    for (let index = 0; index < 64; index += 1) {
      const S1 = gdRotr32(e, 6) ^ gdRotr32(e, 11) ^ gdRotr32(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + (GD_SHA256_K[index] ?? 0) + (words[index] ?? 0)) | 0;
      const S0 = gdRotr32(a, 2) ^ gdRotr32(a, 13) ^ gdRotr32(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }
    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
    h5 = (h5 + f) | 0;
    h6 = (h6 + g) | 0;
    h7 = (h7 + h) | 0;
  }
  const result: number[] = [];
  for (const word of [h0, h1, h2, h3, h4, h5, h6, h7]) {
    result.push((word >>> 24) & 0xff, (word >>> 16) & 0xff, (word >>> 8) & 0xff, word & 0xff);
  }
  return result;
}

export function gdStringMd5Bytes(value: string): number[] {
  return gdMd5Bytes(gdEncodeUtf8(value));
}

export function gdStringMd5Text(value: string): string {
  return gdHexLower(gdStringMd5Bytes(value));
}

export function gdStringSha1Bytes(value: string): number[] {
  return gdSha1Bytes(gdEncodeUtf8(value));
}

export function gdStringSha1Text(value: string): string {
  return gdHexLower(gdStringSha1Bytes(value));
}

export function gdStringSha256Bytes(value: string): number[] {
  return gdSha256Bytes(gdEncodeUtf8(value));
}

export function gdStringSha256Text(value: string): string {
  return gdHexLower(gdStringSha256Bytes(value));
}

function gdReadFileText(host: Host, path: string): string | undefined {
  const handle = host.fs.open(path, "read");
  if (handle === null) {
    return undefined;
  }
  const text = host.fs.readAll(handle);
  host.fs.close(handle);
  return text;
}

export function gdFileMd5Text(host: Host, path: string): string {
  const text = gdReadFileText(host, path);
  if (text === undefined) {
    return "";
  }
  return gdStringMd5Text(text);
}

export function gdFileSha256Text(host: Host, path: string): string {
  const text = gdReadFileText(host, path);
  if (text === undefined) {
    return "";
  }
  return gdStringSha256Text(text);
}

function gdCharsOf(value: string): string[] {
  const chars: string[] = [];
  let index = 0;
  while (index < value.length) {
    const point = value.codePointAt(index) ?? 0;
    if (point > 0xffff) {
      const adjusted = point - 0x10000;
      chars.push(String.fromCharCode(0xd800 + (adjusted >> 10), 0xdc00 + (adjusted & 0x3ff)));
      index += 2;
    } else {
      chars.push(String.fromCharCode(point));
      index += 1;
    }
  }
  return chars;
}

function gdCharIsUpper(ch: string): boolean {
  return ch.toLowerCase() !== ch && ch.toUpperCase() === ch;
}

function gdCharIsLower(ch: string): boolean {
  return ch.toUpperCase() !== ch && ch.toLowerCase() === ch;
}

function gdCharIsDigit(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return code >= 0x30 && code <= 0x39;
}

function gdCharIsWhitespace(ch: string): boolean {
  return (
    ch === " " ||
    ch === "\t" ||
    ch === "\n" ||
    ch === "\r" ||
    ch === "\v" ||
    ch === "\f" ||
    ch === "\u00a0"
  );
}

function gdSeparateCompoundWords(value: string): string {
  const chars = gdCharsOf(value);
  const count = chars.length;
  if (count === 0) {
    return "";
  }
  let start = 0;
  let output = "";
  let prevUpper = gdCharIsUpper(chars[0] ?? "");
  let prevLower = gdCharIsLower(chars[0] ?? "");
  let prevDigit = gdCharIsDigit(chars[0] ?? "");
  for (let index = 1; index < count; index += 1) {
    const current = chars[index] ?? "";
    const currentUpper = gdCharIsUpper(current);
    const currentLower = gdCharIsLower(current);
    const currentDigit = gdCharIsDigit(current);
    const nextLower = index + 1 < count ? gdCharIsLower(chars[index + 1] ?? "") : false;
    const condA = prevLower && currentUpper;
    const condB = (prevUpper || prevDigit) && currentUpper && nextLower;
    const condC = prevDigit && currentLower && nextLower;
    const condD = (prevUpper || prevLower) && currentDigit;
    if (condA || condB || condC || condD) {
      output += chars.slice(start, index).join("") + " ";
      start = index;
    }
    prevUpper = currentUpper;
    prevLower = currentLower;
    prevDigit = currentDigit;
  }
  output += chars.slice(start, count).join("");
  const converted: string[] = [];
  for (const ch of gdCharsOf(output)) {
    converted.push(gdCharIsWhitespace(ch) || ch === "_" || ch === "-" ? " " : ch);
  }
  return converted.join("").toLowerCase();
}

function gdCaseWords(value: string): string[] {
  const separated = gdSeparateCompoundWords(value).trim();
  if (separated.length === 0) {
    return [];
  }
  return separated.split(" ");
}

export function gdStringToCamelCase(value: string): string {
  const words = gdCaseWords(value);
  let result = "";
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index] ?? "";
    if (word.length === 0) {
      continue;
    }
    const first = word.charAt(0);
    const rest = word.slice(1);
    result += (index === 0 ? first.toLowerCase() : first.toUpperCase()) + rest;
  }
  return result;
}

export function gdStringToPascalCase(value: string): string {
  const words = gdCaseWords(value);
  let result = "";
  for (const word of words) {
    if (word.length === 0) {
      continue;
    }
    result += word.charAt(0).toUpperCase() + word.slice(1);
  }
  return result;
}

export function gdStringToSnakeCase(value: string): string {
  return gdSeparateCompoundWords(value).split(" ").join("_");
}

export function gdStringToKebabCase(value: string): string {
  return gdSeparateCompoundWords(value).split(" ").join("-");
}

export function gdStringCapitalize(value: string): string {
  const words = gdCaseWords(value);
  const parts: string[] = [];
  for (const word of words) {
    if (word.length === 0) {
      continue;
    }
    parts.push(word.charAt(0).toUpperCase() + word.slice(1));
  }
  return parts.join(" ");
}

export function gdStringIsValidInt(value: string): boolean {
  const length = value.length;
  if (length === 0) {
    return false;
  }
  let from = 0;
  if (length !== 1 && (value.charAt(0) === "+" || value.charAt(0) === "-")) {
    from += 1;
  }
  for (let index = from; index < length; index += 1) {
    if (!gdCharIsDigit(value.charAt(index))) {
      return false;
    }
  }
  return true;
}

export function gdStringIsValidFloat(value: string): boolean {
  const length = value.length;
  if (length === 0) {
    return false;
  }
  let from = 0;
  if (value.charAt(0) === "+" || value.charAt(0) === "-") {
    from += 1;
  }
  let exponentFound = false;
  let periodFound = false;
  let signFound = false;
  let exponentValuesFound = false;
  let numbersFound = false;
  for (let index = from; index < length; index += 1) {
    const ch = value.charAt(index);
    if (gdCharIsDigit(ch)) {
      if (exponentFound) {
        exponentValuesFound = true;
      } else {
        numbersFound = true;
      }
    } else if (numbersFound && !exponentFound && (ch === "e" || ch === "E")) {
      exponentFound = true;
    } else if (!periodFound && !exponentFound && ch === ".") {
      periodFound = true;
    } else if ((ch === "-" || ch === "+") && exponentFound && !exponentValuesFound && !signFound) {
      signFound = true;
    } else {
      return false;
    }
  }
  return numbersFound;
}

export function gdStringToWcharBuffer(value: string): number[] {
  return gdStringToUtf16Buffer(value);
}

export function gdStringHash(value: string): number {
  let hashValue = 5381;
  let index = 0;
  while (index < value.length) {
    const point = value.codePointAt(index) ?? 0;
    hashValue = ((hashValue << 5) + hashValue + point) >>> 0;
    index += point > 0xffff ? 2 : 1;
  }
  return hashValue;
}

export function gdStringToAsciiBuffer(value: string): number[] {
  const bytes: number[] = [];
  let index = 0;
  while (index < value.length) {
    const point = value.codePointAt(index) ?? 0;
    bytes.push(point <= 0x7f ? point : 0x20);
    index += point > 0xffff ? 2 : 1;
  }
  return bytes;
}

export function gdStringToUtf16Buffer(value: string): number[] {
  const bytes: number[] = [];
  let index = 0;
  while (index < value.length) {
    const point = value.codePointAt(index) ?? 0;
    if (point <= 0xffff) {
      bytes.push(point & 0xff, (point >>> 8) & 0xff);
    } else {
      const adjusted = point - 0x10000;
      const lead = 0xd800 + (adjusted >> 10);
      const trail = 0xdc00 + (adjusted & 0x3ff);
      bytes.push(lead & 0xff, (lead >>> 8) & 0xff, trail & 0xff, (trail >>> 8) & 0xff);
    }
    index += point > 0xffff ? 2 : 1;
  }
  return bytes;
}

export function gdStringToUtf32Buffer(value: string): number[] {
  const bytes: number[] = [];
  let index = 0;
  while (index < value.length) {
    const point = value.codePointAt(index) ?? 0;
    bytes.push(point & 0xff, (point >>> 8) & 0xff, (point >>> 16) & 0xff, (point >>> 24) & 0xff);
    index += point > 0xffff ? 2 : 1;
  }
  return bytes;
}

export function gdStringHexToInt(value: string): number {
  const length = value.length;
  if (length === 0) {
    return 0;
  }
  let index = 0;
  let negative = false;
  if (value.charAt(0) === "-") {
    negative = true;
    index += 1;
  }
  if (length > 2 && value.charAt(index) === "0" && value.charAt(index + 1).toLowerCase() === "x") {
    index += 2;
  }
  let hex = 0;
  while (index < length) {
    const ch = value.charAt(index).toLowerCase();
    const code = ch.charCodeAt(0);
    let digit: number;
    if (code >= 0x30 && code <= 0x39) {
      digit = code - 0x30;
    } else if (code >= 0x61 && code <= 0x66) {
      digit = code - 0x61 + 10;
    } else {
      return 0;
    }
    hex = hex * 16 + digit;
    if (!Number.isSafeInteger(hex)) {
      throw new RangeError("String.hex_to_int value is outside the safe integer range");
    }
    index += 1;
  }
  return negative ? -hex : hex;
}

export function gdStringBinToInt(value: string): number {
  const length = value.length;
  if (length === 0) {
    return 0;
  }
  let index = 0;
  let negative = false;
  if (value.charAt(0) === "-") {
    negative = true;
    index += 1;
  }
  if (length > 2 && value.charAt(index) === "0" && value.charAt(index + 1).toLowerCase() === "b") {
    index += 2;
  }
  let binary = 0;
  while (index < length) {
    const ch = value.charAt(index);
    if (ch !== "0" && ch !== "1") {
      return 0;
    }
    binary = binary * 2 + (ch === "1" ? 1 : 0);
    if (!Number.isSafeInteger(binary)) {
      throw new RangeError("String.bin_to_int value is outside the safe integer range");
    }
    index += 1;
  }
  return negative ? -binary : binary;
}

export function gdStringIsValidHexNumber(value: string, withPrefix = false): boolean {
  const length = value.length;
  if (length === 0) {
    return false;
  }
  let from = 0;
  if (length !== 1 && (value.charAt(0) === "+" || value.charAt(0) === "-")) {
    from += 1;
  }
  if (withPrefix) {
    if (length < 3) {
      return false;
    }
    if (value.charAt(from) !== "0" || value.charAt(from + 1) !== "x") {
      return false;
    }
    from += 2;
  }
  if (from === length) {
    return false;
  }
  for (let index = from; index < length; index += 1) {
    const code = value.charAt(index).charCodeAt(0);
    const valid =
      (code >= 0x30 && code <= 0x39) ||
      (code >= 0x41 && code <= 0x46) ||
      (code >= 0x61 && code <= 0x66);
    if (!valid) {
      return false;
    }
  }
  return true;
}

export function gdStringJoin(separator: string, parts: readonly string[]): string {
  let result = "";
  for (let index = 0; index < parts.length; index += 1) {
    if (index > 0) {
      result += separator;
    }
    result += parts[index] ?? "";
  }
  return result;
}

function gdStringCodePoints(value: string): number[] {
  const points: number[] = [];
  let index = 0;
  while (index < value.length) {
    const point = value.codePointAt(index) ?? 0;
    points.push(point);
    index += point > 0xffff ? 2 : 1;
  }
  return points;
}

function gdCodePointToString(point: number): string {
  if (point < 0 || point > 0x10ffff) {
    return "\ufffd";
  }
  if (point <= 0xffff) {
    return String.fromCharCode(point);
  }
  const adjusted = point - 0x10000;
  return String.fromCharCode(0xd800 + (adjusted >> 10), 0xdc00 + (adjusted & 0x3ff));
}

export function gdStringCEscape(value: string): string {
  let escaped = value.split("\\").join("\\\\");
  escaped = escaped.split("\u0007").join("\\a");
  escaped = escaped.split("\b").join("\\b");
  escaped = escaped.split("\f").join("\\f");
  escaped = escaped.split("\n").join("\\n");
  escaped = escaped.split("\r").join("\\r");
  escaped = escaped.split("\t").join("\\t");
  escaped = escaped.split("\u000b").join("\\v");
  escaped = escaped.split("'").join("\\'");
  escaped = escaped.split('"').join('\\"');
  return escaped;
}

export function gdStringCUnescape(value: string): string {
  let escaped = value.split("\\a").join("\u0007");
  escaped = escaped.split("\\b").join("\b");
  escaped = escaped.split("\\f").join("\f");
  escaped = escaped.split("\\n").join("\n");
  escaped = escaped.split("\\r").join("\r");
  escaped = escaped.split("\\t").join("\t");
  escaped = escaped.split("\\v").join("\u000b");
  escaped = escaped.split("\\'").join("'");
  escaped = escaped.split('\\"').join('"');
  escaped = escaped.split("\\\\").join("\\");
  return escaped;
}

export function gdStringJsonEscape(value: string): string {
  let escaped = value.split("\\").join("\\\\");
  escaped = escaped.split("\b").join("\\b");
  escaped = escaped.split("\f").join("\\f");
  escaped = escaped.split("\n").join("\\n");
  escaped = escaped.split("\r").join("\\r");
  escaped = escaped.split("\t").join("\\t");
  escaped = escaped.split("\u000b").join("\\v");
  escaped = escaped.split('"').join('\\"');
  return escaped;
}

export function gdStringXmlEscape(value: string, escapeQuotes = false): string {
  let escaped = value.split("&").join("&amp;");
  escaped = escaped.split("<").join("&lt;");
  escaped = escaped.split(">").join("&gt;");
  if (escapeQuotes) {
    escaped = escaped.split("'").join("&apos;");
    escaped = escaped.split('"').join("&quot;");
  }
  return escaped;
}

export function gdStringXmlUnescape(value: string): string {
  const chars = gdStringCodePoints(value);
  const remainingTotal = chars.length;
  const isDigit = (point: number): boolean => point >= 0x30 && point <= 0x39;
  const hexValue = (point: number): number => {
    if (point >= 0x30 && point <= 0x39) return point - 0x30;
    if (point >= 0x61 && point <= 0x66) return point - 0x61 + 10;
    if (point >= 0x41 && point <= 0x46) return point - 0x41 + 10;
    return -1;
  };
  const matches = (start: number, text: string): boolean => {
    if (start + text.length > remainingTotal) return false;
    for (let index = 0; index < text.length; index += 1) {
      if (chars[start + index] !== text.charCodeAt(index)) return false;
    }
    return true;
  };
  let result = "";
  let position = 0;
  while (position < remainingTotal) {
    if (chars[position] === 0x26) {
      const remaining = remainingTotal - position;
      let eat = 1;
      let output = 0x26;
      if (remaining >= 4 && chars[position + 1] === 0x23) {
        let c = 0;
        let overflow = false;
        if (chars[position + 2] === 0x78) {
          for (let j = 3; j < remaining; j += 1) {
            eat = j + 1;
            const ct = chars[position + j] ?? 0;
            if (ct === 0x3b) break;
            const hv = hexValue(ct);
            if (hv < 0) break;
            if (c > 0xffffffff / 16) {
              overflow = true;
              break;
            }
            c = c * 16 + hv;
          }
        } else {
          for (let j = 2; j < remaining; j += 1) {
            eat = j + 1;
            const ct = chars[position + j] ?? 0;
            if (ct === 0x3b || !isDigit(ct)) break;
          }
          if (eat > 0 && chars[position + eat - 1] === 0x3b) {
            let text = "";
            for (let j = 2; j < eat - 1; j += 1) {
              text += String.fromCharCode(chars[position + j] ?? 0);
            }
            const parsed = Number(text);
            if (text.length > 0 && parsed > 0 && parsed <= 0xffffffff) {
              c = parsed;
            } else {
              overflow = true;
            }
          }
        }
        if (c === 0 || overflow || chars[position + eat - 1] !== 0x3b) {
          eat = 1;
          output = 0x26;
        } else {
          output = c;
        }
      } else if (remaining >= 4 && matches(position + 1, "gt;")) {
        output = 0x3e;
        eat = 4;
      } else if (remaining >= 4 && matches(position + 1, "lt;")) {
        output = 0x3c;
        eat = 4;
      } else if (remaining >= 5 && matches(position + 1, "amp;")) {
        output = 0x26;
        eat = 5;
      } else if (remaining >= 6 && matches(position + 1, "quot;")) {
        output = 0x22;
        eat = 6;
      } else if (remaining >= 6 && matches(position + 1, "apos;")) {
        output = 0x27;
        eat = 6;
      }
      result += gdCodePointToString(output);
      position += eat;
    } else {
      result += gdCodePointToString(chars[position] ?? 0);
      position += 1;
    }
  }
  return result;
}

export function gdStringStripEscapes(value: string): string {
  let result = "";
  for (const point of gdStringCodePoints(value)) {
    if (point >= 32) {
      result += gdCodePointToString(point);
    }
  }
  return result;
}

export function gdStringContainsN(value: string, needle: string): boolean {
  return gdStringFindN(value, needle) !== -1;
}

export function gdStringFindN(value: string, needle: string, from = 0): number {
  const needleLength = needle.length;
  const length = value.length;
  let start = from;
  if (start < 0) {
    start = length - needleLength + start + 1;
  }
  if (start < 0 || start > length - needleLength || needleLength === 0) {
    return -1;
  }
  const loweredNeedle = needle.toLowerCase();
  for (let index = start; index <= length - needleLength; index += 1) {
    if (value.slice(index, index + needleLength).toLowerCase() === loweredNeedle) {
      return index;
    }
  }
  return -1;
}

export function gdStringReplaceN(value: string, key: string, replacement: string): string {
  if (key.length === 0 || value.length === 0) {
    return value;
  }
  const loweredValue = value.toLowerCase();
  const loweredKey = key.toLowerCase();
  const keyLength = key.length;
  const positions: number[] = [];
  let searchFrom = 0;
  for (;;) {
    const found = loweredValue.indexOf(loweredKey, searchFrom);
    if (found < 0) break;
    positions.push(found);
    searchFrom = found + keyLength;
  }
  if (positions.length === 0) {
    return value;
  }
  let result = "";
  let last = 0;
  for (const found of positions) {
    result += value.slice(last, found) + replacement;
    last = found + keyLength;
  }
  result += value.slice(last);
  return result;
}

export function gdStringRsplit(value: string, delimiter = "", allowEmpty = true, maxsplit = 0): string[] {
  const result: string[] = [];
  let remainingLength = value.length;
  const splitterLength = delimiter.length;
  for (;;) {
    if (remainingLength < splitterLength || (maxsplit > 0 && maxsplit === result.length)) {
      if (allowEmpty || remainingLength > 0) {
        result.push(value.slice(0, remainingLength));
      }
      break;
    }
    let leftEdge: number;
    if (splitterLength === 0) {
      leftEdge = remainingLength - 1;
      if (leftEdge === 0) {
        leftEdge -= 1;
      }
    } else {
      leftEdge = value.lastIndexOf(delimiter, remainingLength - splitterLength);
    }
    if (leftEdge < 0) {
      result.push(value.slice(0, remainingLength));
      break;
    }
    const substrStart = leftEdge + splitterLength;
    if (allowEmpty || substrStart < remainingLength) {
      result.push(value.slice(substrStart, remainingLength));
    }
    remainingLength = leftEdge;
  }
  result.reverse();
  return result;
}

export function gdStringGetSliceC(value: string, delimiter: number, slice: number): string {
  if (value.length === 0 || slice < 0) {
    return "";
  }
  const points = gdStringCodePoints(value);
  let count = 0;
  let prev = 0;
  for (let index = 0; index <= points.length; index += 1) {
    const atEnd = index === points.length;
    if (atEnd || points[index] === delimiter) {
      if (slice === count) {
        let result = "";
        for (let k = prev; k < index; k += 1) {
          result += gdCodePointToString(points[k] ?? 0);
        }
        return result;
      }
      if (atEnd) {
        return "";
      }
      count += 1;
      prev = index + 1;
    }
  }
  return "";
}

export function gdStringErase(value: string, position: number, chars = 1): string {
  if (position < 0 || chars < 0) {
    throw new RangeError("String.erase position and chars must be non-negative");
  }
  if (position >= value.length) {
    return value;
  }
  const before = value.slice(0, position);
  const rest = position + chars >= value.length ? "" : value.slice(position + chars);
  return before + rest;
}

export function gdStringInsert(value: string, position: number, what: string): string {
  if (what.length === 0 || position < 0) {
    return value;
  }
  const at = position > value.length ? value.length : position;
  return value.slice(0, at) + what + value.slice(at);
}

export function gdStringRemoveChar(value: string, what: number): string {
  if (what === 0) {
    return value;
  }
  return value.split(gdCodePointToString(what)).join("");
}

export function gdStringRemoveChars(value: string, chars: string): string {
  if (chars.length === 0 || value.length === 0) {
    return value;
  }
  const points = gdStringCodePoints(chars);
  let result = "";
  for (const point of gdStringCodePoints(value)) {
    let remove = false;
    for (const key of points) {
      if (key === point) {
        remove = true;
        break;
      }
    }
    if (!remove) {
      result += gdCodePointToString(point);
    }
  }
  return result;
}

export function gdStringReplaceChar(value: string, key: number, withChar: number): string {
  if (withChar === 0 || key === 0) {
    return value;
  }
  const from = gdCodePointToString(key);
  const to = gdCodePointToString(withChar);
  if (!value.includes(from)) {
    return value;
  }
  return value.split(from).join(to);
}

export function gdStringReplaceChars(value: string, keys: string, withChar: number): string {
  if (withChar === 0 || keys.length === 0 || value.length === 0) {
    return value;
  }
  const keyPoints = gdStringCodePoints(keys);
  const replacement = gdCodePointToString(withChar);
  let result = "";
  for (const point of gdStringCodePoints(value)) {
    let replace = false;
    for (const key of keyPoints) {
      if (key === point) {
        replace = true;
        break;
      }
    }
    result += replace ? replacement : gdCodePointToString(point);
  }
  return result;
}

export function gdStringChr(code: number): string {
  if (code === 0) {
    return "\ufffd";
  }
  return gdCodePointToString(code);
}

function gdPlainGrisuText(value: number): string {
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
  return negative ? "-" + body : body;
}

export function gdStringNumScientific(value: number): string {
  return gdPlainGrisuText(value);
}

function gdTrimFloatingZeros(text: string): string {
  if (!text.includes(".")) {
    return text;
  }
  let end = text.length;
  while (end > 0) {
    const ch = text.charAt(end - 1);
    if (ch === "0") {
      if (end >= 2 && text.charAt(end - 2) === ".") {
        break;
      }
      end -= 1;
    } else {
      break;
    }
  }
  return text.slice(0, end);
}

export function gdStringNum(value: number, decimals = -1): string {
  if (Number.isNaN(value)) {
    return "nan";
  }
  if (value === Number.POSITIVE_INFINITY) {
    return "inf";
  }
  if (value === Number.NEGATIVE_INFINITY) {
    return "-inf";
  }
  let places = decimals;
  if (places < 0) {
    places = 14;
    const abs = Math.abs(value);
    if (abs > 10) {
      places -= Math.floor(Math.log10(abs));
    }
  }
  if (places > 32) {
    places = 32;
  }
  if (places < 0) {
    places = 6;
  }
  const fixed = value.toFixed(places);
  return gdTrimFloatingZeros(fixed);
}

function gdIntegerToString(value: bigint, base: number, capitalize: boolean): string {
  if (base < 2 || base > 36) {
    throw new RangeError("String integer base must be between 2 and 36");
  }
  if (value === 0n) {
    return "0";
  }
  const negative = value < 0n;
  let current = negative ? -value : value;
  const digits = "0123456789" + (capitalize ? "ABCDEFGHIJKLMNOPQRSTUVWXYZ" : "abcdefghijklmnopqrstuvwxyz");
  const radix = BigInt(base);
  let result = "";
  while (current > 0n) {
    const remainder = Number(current % radix);
    result = digits.charAt(remainder) + result;
    current = current / radix;
  }
  return negative ? "-" + result : result;
}

export function gdStringNumInt64(value: number, base = 10, capitalize = false): string {
  return gdIntegerToString(BigInt(Math.trunc(value)), base, capitalize);
}

export function gdStringNumUint64(value: number, base = 10, capitalize = false): string {
  return gdIntegerToString(BigInt.asUintN(64, BigInt(Math.trunc(value))), base, capitalize);
}

function gdStringFoldEqual(left: number, right: number, caseSensitive: boolean): boolean {
  if (left === right) {
    return true;
  }
  if (caseSensitive) {
    return false;
  }
  return gdCodePointToString(left).toUpperCase() === gdCodePointToString(right).toUpperCase();
}

export function gdStringMatch(value: string, pattern: string, caseSensitive = true): boolean {
  if (pattern.length === 0 || value.length === 0) {
    return false;
  }
  const str = gdStringCodePoints(value);
  const pat = gdStringCodePoints(pattern);
  let p = 0;
  let s = 0;
  let star = -1;
  let matched = 0;
  while (s < str.length) {
    const currentPattern = p < pat.length ? (pat[p] ?? 0) : -1;
    const currentString = str[s] ?? 0;
    if (p < pat.length && currentPattern === 0x3f && currentString !== 0x2e) {
      p += 1;
      s += 1;
      continue;
    }
    if (p < pat.length && currentPattern !== 0x2a && gdStringFoldEqual(currentPattern, currentString, caseSensitive)) {
      p += 1;
      s += 1;
      continue;
    }
    if (p < pat.length && currentPattern === 0x2a) {
      star = p;
      p += 1;
      matched = s;
      continue;
    }
    if (star !== -1) {
      p = star + 1;
      matched += 1;
      s = matched;
      continue;
    }
    return false;
  }
  while (p < pat.length && pat[p] === 0x2a) {
    p += 1;
  }
  return p === pat.length;
}

export function gdStringBigrams(value: string): string[] {
  const points = gdStringCodePoints(value);
  if (points.length <= 1) {
    return [];
  }
  const result: string[] = [];
  for (let index = 0; index < points.length - 1; index += 1) {
    result.push(gdCodePointToString(points[index] ?? 0) + gdCodePointToString(points[index + 1] ?? 0));
  }
  return result;
}

export function gdStringDedent(value: string): string {
  let result = "";
  let indent = "";
  let hasIndent = false;
  let hasText = false;
  let lineStart = 0;
  let indentStop = -1;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code === 0x0a) {
      if (hasText) {
        result += value.slice(indentStop, index);
      }
      result += "\n";
      hasText = false;
      lineStart = index + 1;
      indentStop = -1;
    } else if (!hasText) {
      if (code > 32) {
        hasText = true;
        if (!hasIndent) {
          hasIndent = true;
          indent = value.slice(lineStart, index);
          indentStop = index;
        }
      }
      if (hasIndent && indentStop < 0) {
        const j = index - lineStart;
        if (j >= indent.length || value.charAt(j) !== indent.charAt(j)) {
          indentStop = index;
        }
      }
    }
  }
  if (hasText) {
    result += value.slice(indentStop);
  }
  return result;
}

export function gdStringIndent(value: string, prefix: string): string {
  let result = "";
  let lineStart = 0;
  for (let index = 0; index < value.length; index += 1) {
    if (value.charCodeAt(index) === 0x0a) {
      if (index === lineStart) {
        result += "\n";
      } else {
        result += prefix + value.slice(lineStart, index + 1);
      }
      lineStart = index + 1;
    }
  }
  if (lineStart !== value.length) {
    result += prefix + value.slice(lineStart);
  }
  return result;
}

function gdPadDecimalsText(value: string, digits: number): string {
  const dot = value.indexOf(".");
  if (dot < 0) {
    if (digits <= 0) {
      return value;
    }
    const base = value + ".";
    let result = base;
    for (let i = 0; i < digits; i += 1) {
      result += "0";
    }
    return result;
  }
  if (digits <= 0) {
    return value.slice(0, dot);
  }
  const existing = value.length - (dot + 1);
  if (existing > digits) {
    return value.slice(0, dot + digits + 1);
  }
  let result = value;
  const zeros = digits - existing;
  for (let i = 0; i < zeros; i += 1) {
    result += "0";
  }
  return result;
}

export function gdStringHumanizeSize(size: number): string {
  let magnitude = 0;
  let divisor = 1;
  while (size > divisor * 1024 && magnitude < 6) {
    divisor *= 1024;
    magnitude += 1;
  }
  if (magnitude === 0) {
    return gdIntegerToString(BigInt.asUintN(64, BigInt(Math.trunc(size))), 10, false) + " B";
  }
  const suffixes = ["", "KiB", "MiB", "GiB", "TiB", "PiB", "EiB"];
  const quotient = Math.trunc(size / divisor);
  let digits: number;
  if (quotient < 100) {
    digits = 2;
  } else if (quotient < 1024) {
    digits = 1;
  } else {
    digits = 0;
  }
  const scaled = size / divisor;
  return gdPadDecimalsText(gdStringNum(scaled), digits) + " " + (suffixes[magnitude] ?? "");
}

export function gdStringSimilarity(left: string, right: string): number {
  if (left === right) {
    return 1;
  }
  const first = gdStringCodePoints(left);
  const second = gdStringCodePoints(right);
  if (first.length < 2 || second.length < 2) {
    return 0;
  }
  const firstSize = first.length - 1;
  const secondSize = second.length - 1;
  let intersection = 0;
  for (let i = 0; i < firstSize; i += 1) {
    const a0 = first[i] ?? 0;
    const a1 = first[i + 1] ?? 0;
    for (let j = 0; j < secondSize; j += 1) {
      if (a0 === second[j] && a1 === second[j + 1]) {
        intersection += 1;
        break;
      }
    }
  }
  return Math.fround((2 * intersection) / (firstSize + secondSize));
}

export function gdStringIsSubsequenceOf(value: string, text: string, caseInsensitive = false): boolean {
  const source = gdStringCodePoints(value);
  if (source.length === 0) {
    return true;
  }
  const target = gdStringCodePoints(text);
  if (source.length > target.length) {
    return false;
  }
  let index = 0;
  for (const targetPoint of target) {
    const sourcePoint = source[index] ?? 0;
    const equal = caseInsensitive
      ? gdCodePointToString(sourcePoint).toLowerCase() === gdCodePointToString(targetPoint).toLowerCase()
      : sourcePoint === targetPoint;
    if (equal) {
      index += 1;
      if (index === source.length) {
        return true;
      }
    }
  }
  return false;
}

function gdAsciiAlnum(code: number): boolean {
  return (code >= 0x30 && code <= 0x39) || (code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a);
}

export function gdStringIsAbsolutePath(value: string): boolean {
  const length = value.length;
  if (length > 1) {
    const first = value.charAt(0);
    return first === "/" || first === "\\" || value.indexOf(":/") !== -1 || value.indexOf(":\\") !== -1;
  }
  if (length === 1) {
    const first = value.charAt(0);
    return first === "/" || first === "\\";
  }
  return false;
}

export function gdStringIsRelativePath(value: string): boolean {
  return !gdStringIsAbsolutePath(value);
}

function gdMaxPathSeparator(value: string): number {
  const slash = value.lastIndexOf("/");
  const backslash = value.lastIndexOf("\\");
  return slash > backslash ? slash : backslash;
}

export function gdStringGetFile(value: string): string {
  const sep = gdMaxPathSeparator(value);
  if (sep === -1) {
    return value;
  }
  return value.slice(sep + 1);
}

export function gdStringGetExtension(value: string): string {
  const pos = value.lastIndexOf(".");
  if (pos < 0 || pos < gdMaxPathSeparator(value)) {
    return "";
  }
  return value.slice(pos + 1);
}

export function gdStringGetBasename(value: string): string {
  const pos = value.lastIndexOf(".");
  if (pos < 0 || pos < gdMaxPathSeparator(value)) {
    return value;
  }
  return value.slice(0, pos);
}

export function gdStringGetBaseDir(value: string): string {
  let end = 0;
  let basepos = value.indexOf("://");
  if (basepos !== -1) {
    end = basepos + 3;
  }
  if (end === 0) {
    basepos = value.indexOf(":/");
    if (basepos === -1) {
      basepos = value.indexOf(":\\");
    }
    if (basepos !== -1) {
      end = basepos + 2;
    }
  }
  if (end === 0) {
    if (value.startsWith("//") || value.startsWith("\\\\")) {
      basepos = value.indexOf("/", 2);
      if (basepos === -1) {
        basepos = value.indexOf("\\", 2);
      }
      let servpos = value.indexOf("/", basepos + 1);
      if (servpos === -1) {
        servpos = value.indexOf("\\", basepos + 1);
      }
      if (servpos !== -1) {
        end = servpos + 1;
      }
    }
  }
  if (end === 0) {
    if (value.startsWith("/")) {
      end = 1;
    }
  }
  let rest: string;
  let base: string;
  if (end !== 0) {
    rest = value.slice(end);
    base = value.slice(0, end);
  } else {
    rest = value;
    base = "";
  }
  const sep = gdMaxPathSeparator(rest);
  if (sep === -1) {
    return base;
  }
  return base + rest.slice(0, sep);
}

export function gdStringPathJoin(value: string, file: string): string {
  if (value.length === 0) {
    return file;
  }
  if (value.charAt(value.length - 1) === "/" || (file.length > 0 && file.charAt(0) === "/")) {
    return value + file;
  }
  return value + "/" + file;
}

export function gdStringSimplifyPath(value: string): string {
  let s = value;
  let drive = "";
  let found = false;
  const protocolPos = s.indexOf("://");
  if (protocolPos > 0) {
    let onlyChars = true;
    for (let i = 0; i < protocolPos; i += 1) {
      if (!gdAsciiAlnum(s.charCodeAt(i))) {
        onlyChars = false;
        break;
      }
    }
    if (onlyChars) {
      found = true;
      drive = s.slice(0, protocolPos + 3);
      s = s.slice(protocolPos + 3);
    }
  }
  if (!found) {
    if (s.startsWith("//") || s.startsWith("\\\\")) {
      drive = s.slice(0, 2);
      s = s.slice(2);
    } else if (s.startsWith("/") || s.startsWith("\\")) {
      drive = s.slice(0, 1);
      s = s.slice(1);
    } else {
      let drivePos = s.indexOf(":/");
      if (drivePos === -1) {
        drivePos = s.indexOf(":\\");
      }
      if (drivePos !== -1 && drivePos < s.indexOf("/")) {
        drive = s.slice(0, drivePos + 2);
        s = s.slice(drivePos + 2);
      }
    }
  }
  s = s.split("\\").join("/");
  for (;;) {
    const compare = s.split("//").join("/");
    if (compare === s) {
      break;
    }
    s = compare;
  }
  const dirs: string[] = [];
  let from = 0;
  for (;;) {
    const slash = s.indexOf("/", from);
    const part = slash < 0 ? s.slice(from) : s.slice(from, slash);
    if (part.length > 0) {
      dirs.push(part);
    }
    if (slash < 0) {
      break;
    }
    from = slash + 1;
  }
  const absolutePath = gdStringIsAbsolutePath(value) && !value.startsWith("res://");
  for (let i = 0; i < dirs.length; i += 1) {
    const dir = dirs[i] ?? "";
    if (dir === ".") {
      dirs.splice(i, 1);
      i -= 1;
    } else if (dir === "..") {
      if (i !== 0 && dirs[i - 1] !== "..") {
        dirs.splice(i, 1);
        dirs.splice(i - 1, 1);
        i -= 2;
      } else if (absolutePath && i === 0) {
        dirs.splice(i, 1);
        i -= 1;
      }
    }
  }
  return drive + dirs.join("/");
}

export function gdStringValidateNodeName(value: string): string {
  const invalid = '".:%/@';
  let result = "";
  for (const ch of value) {
    result += invalid.includes(ch) ? "_" : ch;
  }
  return result;
}

const GD_INVALID_FILENAME_SET = ':/\\?*"|%<>';

export function gdStringIsValidFilename(value: string): boolean {
  const stripped = gdStringStripEdges(value, true, true);
  if (stripped !== value) {
    return false;
  }
  if (stripped.length === 0) {
    return false;
  }
  for (let i = 0; i < value.length; i += 1) {
    if (GD_INVALID_FILENAME_SET.includes(value.charAt(i))) {
      return false;
    }
  }
  return true;
}

export function gdStringValidateFilename(value: string): string {
  const stripped = gdStringStripEdges(value, true, true);
  let result = "";
  for (let i = 0; i < stripped.length; i += 1) {
    const ch = stripped.charAt(i);
    result += GD_INVALID_FILENAME_SET.includes(ch) ? "_" : ch;
  }
  return result;
}

function gdIsAsciiIdentifierChar(code: number): boolean {
  return (
    (code >= 0x30 && code <= 0x39) ||
    (code >= 0x41 && code <= 0x5a) ||
    (code >= 0x61 && code <= 0x7a) ||
    code === 0x5f
  );
}

export function gdStringIsValidAsciiIdentifier(value: string): boolean {
  const length = value.length;
  if (length === 0) {
    return false;
  }
  const code0 = value.charCodeAt(0);
  if (code0 >= 0x30 && code0 <= 0x39) {
    return false;
  }
  for (let i = 0; i < length; i += 1) {
    if (!gdIsAsciiIdentifierChar(value.charCodeAt(i))) {
      return false;
    }
  }
  return true;
}

export function gdStringIsValidHtmlColor(value: string): boolean {
  if (value.length === 0) {
    return false;
  }
  const start = value.charAt(0) === "#" ? 1 : 0;
  const digits = value.length - start;
  if (!(digits === 3 || digits === 4 || digits === 6 || digits === 8)) {
    return false;
  }
  for (let i = start; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    const valid =
      (code >= 0x30 && code <= 0x39) ||
      (code >= 0x41 && code <= 0x46) ||
      (code >= 0x61 && code <= 0x66);
    if (!valid) {
      return false;
    }
  }
  return true;
}

export function gdStringUriFileDecode(value: string): string {
  const src = gdEncodeUtf8(value);
  const out: number[] = [];
  const isDigit = (code: number): boolean => code >= 0x30 && code <= 0x39;
  const isUpper = (code: number): boolean => code >= 0x41 && code <= 0x5a;
  for (let i = 0; i < src.length; i += 1) {
    const current = src[i] ?? 0;
    if (current === 0x25 && i + 2 < src.length) {
      const ord1 = src[i + 1] ?? 0;
      if (isDigit(ord1) || isUpper(ord1)) {
        const ord2 = src[i + 2] ?? 0;
        if (isDigit(ord2) || isUpper(ord2)) {
          const hexText = String.fromCharCode(ord1, ord2);
          const parsed = parseInt(hexText, 16);
          out.push(parsed & 0xff);
          i += 2;
        }
      } else {
        out.push(current);
      }
    } else {
      out.push(current);
    }
  }
  return gdDecodeUtf8(out);
}

const GD_UNICODE_ID_START = /^\p{ID_Start}$/u;
const GD_UNICODE_ID_CONTINUE = /^\p{ID_Continue}$/u;

function gdFoldUpperPoint(point: number): number {
  const text = gdCodePointToString(point).toUpperCase();
  return text.length === 0 ? point : (text.codePointAt(0) ?? point);
}

function gdStringCaseCompare(value: string, other: string, caseInsensitive: boolean): number {
  const left = gdStringCodePoints(value);
  const right = gdStringCodePoints(other);
  if (left.length === 0 && right.length === 0) {
    return 0;
  }
  if (left.length === 0) {
    return -1;
  }
  if (right.length === 0) {
    return 1;
  }
  let index = 0;
  for (;;) {
    const a = index < left.length ? (left[index] ?? 0) : 0;
    const b = index < right.length ? (right[index] ?? 0) : 0;
    if (a === 0 && b === 0) {
      return 0;
    }
    if (a === 0) {
      return -1;
    }
    if (b === 0) {
      return 1;
    }
    const ac = caseInsensitive ? gdFoldUpperPoint(a) : a;
    const bc = caseInsensitive ? gdFoldUpperPoint(b) : b;
    if (ac < bc) {
      return -1;
    }
    if (ac > bc) {
      return 1;
    }
    index += 1;
  }
}

function gdIsAsciiDigitPoint(point: number): boolean {
  return point >= 0x30 && point <= 0x39;
}

class GdPointCursor {
  readonly points: readonly number[];
  position: number;

  constructor(points: readonly number[]) {
    this.points = points;
    this.position = 0;
  }

  at(index = this.position): number {
    return index >= 0 && index < this.points.length ? (this.points[index] ?? 0) : 0;
  }

  done(index = this.position): boolean {
    return index >= this.points.length;
  }
}

function gdNaturalCmpCommon(thisCursor: GdPointCursor, thatCursor: GdPointCursor): number {
  let thisSub = thisCursor.position;
  let thatSub = thatCursor.position;
  while (gdIsAsciiDigitPoint(thisCursor.at())) {
    thisCursor.position += 1;
  }
  while (gdIsAsciiDigitPoint(thatCursor.at())) {
    thatCursor.position += 1;
  }
  while (thisCursor.at(thisSub) === 0x30) {
    thisSub += 1;
  }
  while (thatCursor.at(thatSub) === 0x30) {
    thatSub += 1;
  }
  const thisLen = thisCursor.position - thisSub;
  const thatLen = thatCursor.position - thatSub;
  if (thisLen < thatLen) {
    return -1;
  }
  if (thisLen > thatLen) {
    return 1;
  }
  while (thisSub !== thisCursor.position && thatSub !== thatCursor.position) {
    const a = thisCursor.at(thisSub);
    const b = thatCursor.at(thatSub);
    if (a < b) {
      return -1;
    }
    if (a > b) {
      return 1;
    }
    thisSub += 1;
    thatSub += 1;
  }
  return 0;
}

function gdFileComparePrefix(a: GdPointCursor, b: GdPointCursor): number {
  while ((a.at() === 0x5f && !b.done()) || (!a.done() && b.at() === 0x5f)) {
    if (a.at() !== 0x5f) {
      return a.at() === 0x2e ? -1 : 1;
    }
    if (b.at() !== 0x5f) {
      return b.at() === 0x2e ? 1 : -1;
    }
    a.position += 1;
    b.position += 1;
  }
  return 0;
}

export function gdStringNaturalCompare(value: string, other: string, caseInsensitive: boolean, fileOrdering: boolean): number {
  if (fileOrdering) {
    const a = new GdPointCursor(gdStringCodePoints(value));
    const b = new GdPointCursor(gdStringCodePoints(other));
    const prefixResult = gdFileComparePrefix(a, b);
    if (prefixResult !== 0) {
      return prefixResult;
    }
    return gdNaturalComparePoints(a, b, caseInsensitive);
  }
  const a = new GdPointCursor(gdStringCodePoints(value));
  const b = new GdPointCursor(gdStringCodePoints(other));
  return gdNaturalComparePoints(a, b, caseInsensitive);
}

function gdNaturalComparePoints(startA: GdPointCursor, startB: GdPointCursor, caseInsensitive: boolean): number {
  const a = new GdPointCursor(startA.points);
  const b = new GdPointCursor(startB.points);
  a.position = startA.position;
  b.position = startB.position;
  while (a.at() === 0x2e || b.at() === 0x2e) {
    const ac = a.at();
    a.position += 1;
    if (ac !== 0x2e) {
      return 1;
    }
    const bc = b.at();
    b.position += 1;
    if (bc !== 0x2e) {
      return -1;
    }
    if (b.done()) {
      return 1;
    }
    if (a.done()) {
      return -1;
    }
  }
  while (!a.done()) {
    if (b.done()) {
      return 1;
    }
    if (gdIsAsciiDigitPoint(a.at())) {
      if (!gdIsAsciiDigitPoint(b.at())) {
        return -1;
      }
      const ret = gdNaturalCmpCommon(a, b);
      if (ret !== 0) {
        return ret;
      }
    } else if (gdIsAsciiDigitPoint(b.at())) {
      return 1;
    } else {
      const ac = caseInsensitive ? gdFoldUpperPoint(a.at()) : a.at();
      const bc = caseInsensitive ? gdFoldUpperPoint(b.at()) : b.at();
      if (ac < bc) {
        return -1;
      }
      if (ac > bc) {
        return 1;
      }
      a.position += 1;
      b.position += 1;
    }
  }
  if (!b.done()) {
    return -1;
  }
  return 0;
}

export function gdStringCaseCompareTo(value: string, other: string, caseInsensitive: boolean): number {
  return gdStringCaseCompare(value, other, caseInsensitive);
}

export function gdStringIsValidUnicodeIdentifier(value: string): boolean {
  const points = gdStringCodePoints(value);
  if (points.length === 0) {
    return false;
  }
  const first = points[0] ?? 0;
  if (first !== 0x5f && !GD_UNICODE_ID_START.test(gdCodePointToString(first))) {
    return false;
  }
  for (let index = 1; index < points.length; index += 1) {
    const point = points[index] ?? 0;
    if (point !== 0x5f && !GD_UNICODE_ID_CONTINUE.test(gdCodePointToString(point))) {
      return false;
    }
  }
  return true;
}

function gdParseIpv4From(value: string, start: number): boolean {
  const length = value.length;
  let cur = 0;
  let next = 0;
  let parsed = false;
  for (let index = start; index < length; index += 1) {
    const code = value.charCodeAt(index);
    if (code === 0x2e) {
      if (!parsed) {
        return false;
      }
      parsed = false;
      next = 0;
      cur += 1;
      if (cur > 3) {
        return false;
      }
    } else if (code >= 0x30 && code <= 0x39) {
      parsed = true;
      next = next * 10 + (code - 0x30);
      if (next > 255) {
        return false;
      }
    } else {
      return false;
    }
  }
  if (!parsed) {
    return false;
  }
  return parsed && cur === 3;
}

function gdParseIpv6(value: string): boolean {
  const length = value.length;
  const fields = [0, 0, 0, 0, 0, 0, 0, 0];
  let cur = 0;
  let shift = -1;
  for (let i = 0; i < length; i += 1) {
    for (let j = i; j < length; j += 1) {
      const code = value.charCodeAt(j);
      if (code === 0x3a) {
        if (j + 1 === length) {
          return false;
        }
        if (value.charCodeAt(j + 1) === 0x3a) {
          if (shift > -1) {
            return false;
          } else if (j === 0) {
            shift = cur;
          } else {
            shift = cur + 1;
          }
          j += 1;
        } else if (i === j) {
          return false;
        }
        i = j;
        break;
      }
      if (j - i > 3) {
        return false;
      }
      if (code >= 0x30 && code <= 0x39) {
        fields[cur] = (((fields[cur] ?? 0) << 4) | (code - 0x30)) & 0xffff;
      } else if (code >= 0x61 && code <= 0x66) {
        fields[cur] = (((fields[cur] ?? 0) << 4) | (10 + code - 0x61)) & 0xffff;
      } else if (code >= 0x41 && code <= 0x46) {
        fields[cur] = (((fields[cur] ?? 0) << 4) | (10 + code - 0x41)) & 0xffff;
      } else if (code === 0x2e) {
        if (cur < 1 || (fields[cur - 1] ?? 0) !== 0xffff) {
          return false;
        }
        if (shift < 0 && cur !== 6) {
          return false;
        }
        fields[cur] = 0;
        fields[cur - 1] = 0;
        while (cur > 0) {
          cur -= 1;
          if ((fields[cur] ?? 0) !== 0) {
            return false;
          }
        }
        fields[5] = 0xffff;
        return gdParseIpv4From(value, i);
      } else {
        return false;
      }
      if (j + 1 === length) {
        i = j;
      }
    }
    const current = fields[cur] ?? 0;
    fields[cur] = ((current & 0xff) << 8) | ((current >>> 8) & 0xff);
    cur += 1;
    if (cur > 8 || (cur === 8 && i + 1 !== length)) {
      return false;
    }
  }
  if (shift < 0) {
    return cur === 8;
  }
  if (shift > 7) {
    return false;
  }
  return true;
}

export function gdStringIsValidIpAddress(value: string): boolean {
  if (value.length < 40 && value.includes(":")) {
    return gdParseIpv6(value);
  }
  if (value.length < 16) {
    return gdParseIpv4From(value, 0);
  }
  return false;
}

export function gdStringUnicodeAt(value: string, at: number): number {
  if (at < 0 || at >= value.length) {
    throw new RangeError("String.unicode_at index out of range");
  }
  return value.codePointAt(at) ?? 0;
}

export function gdStringSplitFloats(value: string, delimiter: string, allowEmpty = true): number[] {
  if (delimiter.length === 0) {
    throw new RangeError("String.split_floats delimiter must not be empty");
  }
  const result: number[] = [];
  const length = value.length;
  if (length === 0) {
    return result;
  }
  let from = 0;
  for (;;) {
    let end = value.indexOf(delimiter, from);
    if (end < 0) {
      end = length;
    }
    if (allowEmpty || end > from) {
      result.push(gdStringToFloat(value.slice(from, end)));
    }
    if (end === length) {
      break;
    }
    from = end + delimiter.length;
  }
  return result;
}

export function gdStringHexDecode(value: string): number[] {
  if (value.length % 2 !== 0) {
    return [];
  }
  const digit = (ch: string): number => {
    const code = ch.charCodeAt(0);
    if (code >= 0x30 && code <= 0x39) return code - 0x30;
    if (code >= 0x41 && code <= 0x46) return code - 0x41 + 10;
    if (code >= 0x61 && code <= 0x66) return code - 0x61 + 10;
    return -1;
  };
  const bytes: number[] = [];
  for (let index = 0; index < value.length; index += 2) {
    const high = digit(value.charAt(index));
    const low = digit(value.charAt(index + 1));
    if (high < 0 || low < 0) {
      return [];
    }
    bytes.push(high * 16 + low);
  }
  return bytes;
}

export function gdStringToUtf8Buffer(value: string): number[] {
  return gdEncodeUtf8(value);
}

export function gdStringUriEncode(value: string): string {
  const bytes = gdEncodeUtf8(value);
  const hex = "0123456789ABCDEF";
  let result = "";
  for (const byte of bytes) {
    const unreserved =
      (byte >= 0x41 && byte <= 0x5a) ||
      (byte >= 0x61 && byte <= 0x7a) ||
      (byte >= 0x30 && byte <= 0x39) ||
      byte === 0x5f ||
      byte === 0x2e ||
      byte === 0x2d ||
      byte === 0x7e;
    if (unreserved) {
      result += String.fromCharCode(byte);
    } else {
      result += `%${hex[byte >> 4] ?? "0"}${hex[byte & 0x0f] ?? "0"}`;
    }
  }
  return result;
}

export function gdStringUriDecode(value: string): string {
  const bytes = gdEncodeUtf8(value);
  const out: number[] = [];
  const hexValue = (code: number): number => {
    if (code >= 0x30 && code <= 0x39) return code - 0x30;
    if (code >= 0x41 && code <= 0x46) return code - 0x41 + 10;
    return 0;
  };
  for (let index = 0; index < bytes.length; index += 1) {
    const byte = bytes[index] ?? 0;
    if (byte === 0x25 && index + 2 < bytes.length) {
      const first = bytes[index + 1] ?? 0;
      const second = bytes[index + 2] ?? 0;
      const firstOk = (first >= 0x30 && first <= 0x39) || (first >= 0x41 && first <= 0x5a);
      const secondOk = (second >= 0x30 && second <= 0x39) || (second >= 0x41 && second <= 0x5a);
      if (firstOk) {
        if (secondOk) {
          out.push(hexValue(first) * 16 + hexValue(second));
          index += 2;
        }
      } else {
        out.push(byte);
      }
    } else if (byte === 0x2b) {
      out.push(0x20);
    } else {
      out.push(byte);
    }
  }
  return gdDecodeUtf8(out);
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
