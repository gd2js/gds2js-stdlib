import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { cpus, release, tmpdir } from "node:os";
import nodePath from "node:path";
import {
  createMemoryHost,
  HostCapabilityError,
  HOST_NEWLINE,
  type FileSystemPort,
  type GdDirHandle,
  type GdFileHandle,
  type GdFileMode,
  type Host,
  type HostCapabilities,
  type HostConfig,
  type HostSinks,
  type OsPort,
} from "@gds2js/runtime";

interface OpenFileState {
  readonly file: string;
  readonly requested: string;
  readonly mode: GdFileMode;
  bytes: number[];
  offset: number;
  eof: boolean;
  error: number;
}

interface OpenDirState {
  readonly requested: string;
  readonly real: string;
}

const ERR_FAILED = 1;
const ERR_FILE_EOF = 18;
const ERR_CANT_CREATE = 20;
const ERR_INVALID_PARAMETER = 31;
const ERR_ALREADY_EXISTS = 32;

function resolvePath(root: string | undefined, requested: string): string {
  const relative = requested.startsWith("res://") ? requested.slice("res://".length) : requested;
  return root === undefined ? relative : nodePath.join(root, relative);
}

function encodeUtf8(text: string): number[] {
  return [...Buffer.from(text, "utf8")];
}

function decodeUtf8(bytes: readonly number[]): string {
  return Buffer.from(bytes).toString("utf8");
}

function stripDirSuffix(path: string): string {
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

function createNodeFileSystem(config: HostConfig, capabilities: HostCapabilities): FileSystemPort {
  const requireFilesystem = (): void => {
    if (!capabilities.filesystem) {
      throw new HostCapabilityError("filesystem");
    }
  };
  const handles = new Map<GdFileHandle, OpenFileState>();
  const dirs = new Map<GdDirHandle, OpenDirState>();
  let nextHandle = 1;
  let lastDirOpenError = 0;
  const stateOf = (handle: GdFileHandle | null): OpenFileState => {
    if (handle === null) {
      throw new RangeError("invalid file handle");
    }
    const state = handles.get(handle);
    if (state === undefined) {
      throw new RangeError("invalid file handle");
    }
    return state;
  };
  const dirStateOf = (handle: GdDirHandle | null): OpenDirState => {
    if (handle === null) {
      throw new RangeError("invalid directory handle");
    }
    const state = dirs.get(handle);
    if (state === undefined) {
      throw new RangeError("invalid directory handle");
    }
    return state;
  };
  const persist = (state: OpenFileState): void => {
    if (state.mode !== "read") {
      writeFileSync(state.file, Buffer.from(state.bytes));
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
  const resolveChild = (state: OpenDirState, path: string): { readonly real: string; readonly display: string } => {
    if (path.startsWith("res://") || path.startsWith("/") || /^[A-Za-z]:[\\/]/.test(path)) {
      const display = path.startsWith("res://") ? stripDirSuffix(path) : stripDirSuffix(path);
      return { real: resolvePath(config.root, stripDirSuffix(path)), display };
    }
    return {
      real: nodePath.join(state.real, path),
      display: state.requested === "" ? stripDirSuffix(path) : `${state.requested}/${stripDirSuffix(path)}`,
    };
  };
  const listDirEntries = (real: string): { readonly files: string[]; readonly dirs: string[] } => {
    if (!existsSync(real) || !statSync(real).isDirectory()) {
      return { files: [], dirs: [] };
    }
    const entries = readdirSync(real, { withFileTypes: true });
    const files: string[] = [];
    const directories: string[] = [];
    for (const entry of entries) {
      if (entry.isDirectory()) {
        directories.push(entry.name);
      } else {
        files.push(entry.name);
      }
    }
    files.sort();
    directories.sort();
    return { files, dirs: directories };
  };
  return {
    exists(requested: string): boolean {
      requireFilesystem();
      const file = resolvePath(config.root, requested);
      return existsSync(file) && statSync(file).isFile();
    },
    list(requested: string): readonly string[] {
      requireFilesystem();
      const entries = listDirEntries(resolvePath(config.root, stripDirSuffix(requested)));
      return [...entries.files, ...entries.dirs].sort();
    },
    open(requested: string, mode: GdFileMode): GdFileHandle | null {
      requireFilesystem();
      const file = resolvePath(config.root, requested);
      if (mode === "read" && !existsSync(file)) {
        return null;
      }
      if (mode === "read_write" && !existsSync(file)) {
        return null;
      }
      if (mode === "write") {
        writeFileSync(file, "");
      }
      const handle = nextHandle;
      nextHandle += 1;
      const text = existsSync(file) && mode !== "write" ? readFileSync(file, "utf8") : "";
      handles.set(handle, {
        file,
        requested,
        mode,
        bytes: encodeUtf8(text),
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
      const text = decodeUtf8(state.bytes);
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
        state.error = ERR_FILE_EOF;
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
        state.error = ERR_FILE_EOF;
      }
      state.offset = index;
      return decodeUtf8(collected);
    },
    storeString(handle: GdFileHandle | null, text: string): void {
      requireFilesystem();
      const state = stateOf(handle);
      if (state.mode === "read") {
        throw new TypeError("cannot write to a read-only file");
      }
      writeBytes(state, encodeUtf8(text));
    },
    close(handle: GdFileHandle | null): void {
      requireFilesystem();
      const state = stateOf(handle);
      persist(state);
      if (handle !== null) {
        handles.delete(handle);
      }
    },
    getSize(path: string): number {
      requireFilesystem();
      const file = resolvePath(config.root, path);
      if (!existsSync(file) || !statSync(file).isFile()) {
        return -1;
      }
      return statSync(file).size;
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
      persist(stateOf(handle));
    },
    getError(handle: GdFileHandle | null): number {
      requireFilesystem();
      return stateOf(handle).error;
    },
    isOpen(handle: GdFileHandle | null): boolean {
      requireFilesystem();
      return handle !== null && handles.has(handle);
    },
    getPath(handle: GdFileHandle | null): string {
      requireFilesystem();
      return stateOf(handle).requested;
    },
    getPathAbsolute(handle: GdFileHandle | null): string {
      requireFilesystem();
      return nodePath.resolve(stateOf(handle).file);
    },
    storeLine(handle: GdFileHandle | null, line: string): boolean {
      requireFilesystem();
      const state = stateOf(handle);
      if (state.mode === "read") {
        throw new TypeError("cannot write to a read-only file");
      }
      writeBytes(state, encodeUtf8(`${line}\n`));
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
      const display = stripDirSuffix(path);
      const real = resolvePath(config.root, display);
      if (!existsSync(real) || !statSync(real).isDirectory()) {
        lastDirOpenError = ERR_INVALID_PARAMETER;
        return null;
      }
      lastDirOpenError = 0;
      const handle = nextHandle;
      nextHandle += 1;
      dirs.set(handle, { requested: display, real });
      return handle;
    },
    getDirOpenError(): number {
      requireFilesystem();
      return lastDirOpenError;
    },
    currentIsDir(handle: GdDirHandle | null): boolean {
      requireFilesystem();
      dirStateOf(handle);
      return false;
    },
    dirExists(handle: GdDirHandle | null, path: string): boolean {
      requireFilesystem();
      const target = resolveChild(dirStateOf(handle), path).real;
      return existsSync(target) && statSync(target).isDirectory();
    },
    dirFileExists(handle: GdDirHandle | null, path: string): boolean {
      requireFilesystem();
      const target = resolveChild(dirStateOf(handle), path).real;
      return existsSync(target) && statSync(target).isFile();
    },
    makeDir(handle: GdDirHandle | null, path: string): number {
      requireFilesystem();
      const target = resolveChild(dirStateOf(handle), path).real;
      if (existsSync(target)) {
        return ERR_ALREADY_EXISTS;
      }
      const parent = nodePath.dirname(target);
      if (!existsSync(parent)) {
        return ERR_CANT_CREATE;
      }
      try {
        mkdirSync(target);
      } catch {
        return ERR_CANT_CREATE;
      }
      return 0;
    },
    makeDirRecursive(handle: GdDirHandle | null, path: string): number {
      requireFilesystem();
      const target = resolveChild(dirStateOf(handle), path).real;
      try {
        mkdirSync(target, { recursive: true });
      } catch {
        return ERR_CANT_CREATE;
      }
      return 0;
    },
    removeEntry(handle: GdDirHandle | null, path: string): number {
      requireFilesystem();
      const target = resolveChild(dirStateOf(handle), path).real;
      if (!existsSync(target)) {
        return ERR_FAILED;
      }
      try {
        if (statSync(target).isDirectory()) {
          rmdirSync(target);
        } else {
          unlinkSync(target);
        }
      } catch {
        return ERR_FAILED;
      }
      return 0;
    },
    renameEntry(handle: GdDirHandle | null, from: string, to: string): number {
      requireFilesystem();
      const state = dirStateOf(handle);
      const source = resolveChild(state, from).real;
      const target = resolveChild(state, to).real;
      if (!existsSync(source)) {
        return ERR_FAILED;
      }
      try {
        renameSync(source, target);
      } catch {
        return ERR_FAILED;
      }
      return 0;
    },
    listFiles(handle: GdDirHandle | null): readonly string[] {
      requireFilesystem();
      return listDirEntries(dirStateOf(handle).real).files;
    },
    listDirs(handle: GdDirHandle | null): readonly string[] {
      requireFilesystem();
      return listDirEntries(dirStateOf(handle).real).dirs;
    },
    getCurrentDir(handle: GdDirHandle | null, includeDrive: boolean): string {
      requireFilesystem();
      void includeDrive;
      return dirStateOf(handle).requested;
    },
  };
}

function platformName(): string {
  if (process.platform === "win32") return "Windows";
  if (process.platform === "darwin") return "macOS";
  return "Linux";
}

function createNodeOsPort(config: HostConfig, capabilities: HostCapabilities): OsPort {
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
  const startedAt = Date.now();
  const features = new Set(config.features ?? [process.platform === "win32" ? "windows" : process.platform === "darwin" ? "macos" : "linuxbsd", "pc"]);
  return {
    getName(): string {
      requireEnvironment();
      return config.osName ?? platformName();
    },
    getEnvironment(key: string): string {
      requireEnvironment();
      return (config.env ?? process.env)[key] ?? "";
    },
    hasEnvironment(key: string): boolean {
      requireEnvironment();
      return Object.prototype.hasOwnProperty.call(config.env ?? process.env, key);
    },
    ticksMsec(): number {
      requireClock();
      return config.ticksMsec ?? Date.now() - startedAt;
    },
    ticksUsec(): number {
      requireClock();
      return config.ticksUsec ?? (Date.now() - startedAt) * 1000;
    },
    unixTime(): number {
      requireClock();
      return config.unixTime ?? Date.now() / 1000;
    },
    getVersion(): string {
      requireEnvironment();
      return config.osVersion ?? "Unknown";
    },
    getVersionAlias(): string {
      requireEnvironment();
      return config.osVersionAlias ?? release();
    },
    isDebugBuild(): boolean {
      requireEnvironment();
      return config.osDebugBuild ?? false;
    },
    getProcessorCount(): number {
      requireEnvironment();
      return config.processorCount ?? cpus().length;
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
      return config.tempDir ?? tmpdir();
    },
    getUserDataDir(): string {
      requireEnvironment();
      return config.userDataDir ?? tmpdir();
    },
    getCacheDir(): string {
      requireEnvironment();
      return config.cacheDir ?? tmpdir();
    },
    getConfigDir(): string {
      requireEnvironment();
      return config.configDir ?? tmpdir();
    },
    getSystemDir(dir: number, sharedStorage: boolean): string {
      requireEnvironment();
      void sharedStorage;
      return config.systemDirs?.[String(dir)] ?? "";
    },
    hasFeature(tag: string): boolean {
      requireEnvironment();
      return features.has(tag);
    },
    timeZoneBias(): number {
      requireClock();
      return config.timeZoneBias ?? -new Date().getTimezoneOffset();
    },
    timeZoneName(): string {
      requireClock();
      return config.timeZoneName ?? "UTC";
    },
  };
}

/** Node adapter. Fixture-backed configs use the same memory ports as web/scriptc. */
export function createNodeHost(config: HostConfig = {}, sinks?: HostSinks): Host {
  const effectiveSinks: HostSinks = sinks ?? {
    print: (line: string): void => {
      process.stdout.write(line + HOST_NEWLINE);
    },
    write: (text: string): void => {
      process.stdout.write(text);
    },
    eprint: (line: string): void => {
      process.stderr.write(line + HOST_NEWLINE);
    },
  };
  if (config.files !== undefined || config.fs !== undefined || config.os !== undefined) {
    return createMemoryHost(config, effectiveSinks);
  }
  const capabilities: HostCapabilities = {
    filesystem: config.capabilities?.filesystem ?? true,
    environment: config.capabilities?.environment ?? true,
    clock: config.capabilities?.clock ?? true,
  };
  return {
    capabilities,
    fs: config.fs ?? createNodeFileSystem(config, capabilities),
    os: config.os ?? createNodeOsPort(config, capabilities),
    print(line: string): void {
      effectiveSinks.print?.(line);
    },
    write(text: string): void {
      if (effectiveSinks.write !== undefined) {
        effectiveSinks.write(text);
        return;
      }
      effectiveSinks.print?.(text);
    },
    eprint(line: string): void {
      effectiveSinks.eprint?.(line);
    },
  };
}
