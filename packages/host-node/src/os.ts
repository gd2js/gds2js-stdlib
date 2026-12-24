import { HostCapabilityError } from "@gds2js/runtime";
import { cpus, release, tmpdir } from "node:os";
import type { HostCapabilities, HostConfig, OsPort } from "@gds2js/runtime";

function platformName(): string {
  if (process.platform === "win32") return "Windows";
  if (process.platform === "darwin") return "macOS";
  return "Linux";
}

export function createNodeOsPort(config: HostConfig, capabilities: HostCapabilities): OsPort {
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
