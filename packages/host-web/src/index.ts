import { createMemoryHost, type Host, type HostConfig, type HostSinks } from "@gds2js/runtime";

/**
 * Browser adapter. The default filesystem is an in-memory port; an embedder
 * can inject an OPFS-backed FileSystemPort through `config.fs`. Capabilities
 * are explicit, so unavailable APIs fail loudly instead of degrading silently.
 */
export function createWebHost(config: HostConfig = {}, sinks: HostSinks = {}): Host {
  return createMemoryHost(config, sinks);
}
