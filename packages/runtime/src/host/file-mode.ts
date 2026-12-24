import type { GdFileMode } from "./types.ts";

export function gdFileMode(value: number): GdFileMode {
  switch (value) {
    case 1:
      return "read";
    case 2:
      return "write";
    case 3:
      return "read_write";
    default:
      throw new TypeError(`unsupported FileAccess mode ${String(value)}`);
  }
}
