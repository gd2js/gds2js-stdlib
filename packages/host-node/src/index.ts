import { createMemoryHost, HOST_NEWLINE } from "@gds2js/runtime";
import type { Host, HostCapabilities, HostConfig, HostSinks } from "@gds2js/runtime";
import { createNodeFileSystem } from "./filesystem.ts";
import { createNodeOsPort } from "./os.ts";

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
