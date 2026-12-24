import { HostCapabilityError } from "./types.ts";
import type { FileSystemPort, GdDirHandle, GdFileHandle, GdFileMode, HostCapabilities, HostConfig } from "./types.ts";

const DEFAULT_CAPABILITIES: HostCapabilities = { filesystem: true, environment: true, clock: true };

export function resolveCapabilities(config: HostConfig): HostCapabilities {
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

export function gdEncodeUtf8(text: string): number[] {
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

export function gdDecodeUtf8(bytes: readonly number[]): string {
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
