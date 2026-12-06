import { createMemoryHost, type Host, type HostConfig, type HostSinks } from "@gds2js/runtime";

/**
 * scriptc adapter. It uses only the static, host-agnostic memory ports so the
 * generated module graph stays fixed and free of Node islands.
 */
export function createScriptcHost(config: HostConfig = {}, sinks: HostSinks = {}): Host {
  return createMemoryHost(config, sinks);
}
