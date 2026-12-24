import { createMemoryFileSystem, resolveCapabilities } from "./memory-fs.ts";
import { createOsPort } from "./memory-os.ts";
import type { Host, HostConfig, HostSinks } from "./types.ts";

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
