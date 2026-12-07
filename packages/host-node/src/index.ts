import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import nodePath from "node:path";
import {
  createMemoryHost,
  HostCapabilityError,
  HOST_NEWLINE,
  type FileSystemPort,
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
  readonly mode: GdFileMode;
  text: string;
  offset: number;
}

function resolvePath(root: string | undefined, requested: string): string {
  const relative = requested.startsWith("res://") ? requested.slice("res://".length) : requested;
  return root === undefined ? relative : nodePath.join(root, relative);
}

function createNodeFileSystem(config: HostConfig, capabilities: HostCapabilities): FileSystemPort {
  const requireFilesystem = (): void => {
    if (!capabilities.filesystem) {
      throw new HostCapabilityError("filesystem");
    }
  };
  const handles = new Map<GdFileHandle, OpenFileState>();
  let nextHandle = 1;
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
  return {
    exists(requested: string): boolean {
      requireFilesystem();
      return existsSync(resolvePath(config.root, requested));
    },
    list(requested: string): readonly string[] {
      requireFilesystem();
      return [...readdirSync(resolvePath(config.root, requested))].sort();
    },
    open(requested: string, mode: GdFileMode): GdFileHandle | null {
      requireFilesystem();
      const file = resolvePath(config.root, requested);
      if (mode === "read" && !existsSync(file)) {
        return null;
      }
      const text = existsSync(file) && mode !== "write" ? readFileSync(file, "utf8") : "";
      const handle = nextHandle;
      nextHandle += 1;
      handles.set(handle, { file, mode, text, offset: 0 });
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
        writeFileSync(state.file, state.text, "utf8");
      }
      if (handle !== null) {
        handles.delete(handle);
      }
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
    unixTime(): number {
      requireClock();
      return config.unixTime ?? Math.floor(Date.now() / 1000);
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
