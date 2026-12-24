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
