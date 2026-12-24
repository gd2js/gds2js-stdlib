import { HostCapabilityError } from "./types.ts";
import type { HostCapabilities, HostConfig, OsPort } from "./types.ts";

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
