import { HOST_NEWLINE } from "./numeric/format.ts";
import type { Host } from "./host/types.ts";

export function gdPrint(host: Host, parts: readonly string[]): void {
  const text = parts.join("").replace(/\r?\n/g, HOST_NEWLINE);
  host.print(text);
}

export function gdPrints(host: Host, parts: readonly string[]): void {
  host.print(parts.join(" ").replace(/\r?\n/g, HOST_NEWLINE));
}

export function gdPrintt(host: Host, parts: readonly string[]): void {
  host.print(parts.join("\t").replace(/\r?\n/g, HOST_NEWLINE));
}

export function gdPrintraw(host: Host, parts: readonly string[]): void {
  host.write(parts.join(""));
}

export function gdPrinterr(host: Host, parts: readonly string[]): void {
  host.eprint(parts.join("").replace(/\r?\n/g, HOST_NEWLINE));
}

export function gdAssert(condition: boolean): void {
  if (!condition) {
    throw new Error("assertion failed");
  }
}
