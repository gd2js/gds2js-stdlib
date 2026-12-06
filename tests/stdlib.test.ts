import { GdArray, GdDict, gdRange, variantInt, variantTypeCode } from "@gds2js/containers";
import { createNodeHost } from "@gds2js/host-node";
import { createScriptcHost } from "@gds2js/host-scriptc";
import { createWebHost } from "@gds2js/host-web";
import {
  createMemoryHost,
  gdFloatRound,
  gdFormatFloat,
  gdRandi,
  gdRandiRange,
  gdRandf,
  gdRandfRange,
  gdSeed,
  gdIntAdd,
  gdStringReplace,
  gdStringSubstr,
  HostCapabilityError,
  type Host,
  type HostConfig,
} from "@gds2js/runtime";
import { describe, expect, it } from "vitest";

describe("runtime contracts", () => {
  it("throws on unsafe integer arithmetic", () => {
    expect(() => gdIntAdd(Number.MAX_SAFE_INTEGER, 1)).toThrow(RangeError);
  });

  it("supports negative array indices and typed constraints", () => {
    const array = new GdArray([1, 2, 3], "int");
    expect(array.get(-1)).toBe(3);
    expect(() => array.append(1.5)).toThrow(TypeError);
  });

  it("keeps dictionary insertion order", () => {
    const dict = new GdDict([["a", 1], ["b", 2]]);
    expect(dict.keys()).toEqual(["a", "b"]);
  });

  it("formats float values inside containers", () => {
    expect(new GdArray([2], "float").toPrintString()).toBe("[2.0]");
    expect(new GdDict([["x", 2]], "float").toPrintString()).toBe('{ "x": 2.0 }');
  });

  it("rounds floats to the Godot 14-decimal contract", () => {
    expect(gdFormatFloat(0.1 + 0.2)).toBe("0.3");
    expect(gdFormatFloat(1 / 3)).toBe("0.33333333333333");
    expect(gdFormatFloat(-0)).toBe("0.0");
    expect(gdFormatFloat(1000000000000)).toBe("1000000000000.0");
    expect(gdFormatFloat(Number.NaN)).toBe("nan");
    expect(gdFormatFloat(Number.POSITIVE_INFINITY)).toBe("inf");
    expect(gdFormatFloat(Number.NEGATIVE_INFINITY)).toBe("-inf");
  });

  it("rounds half away from zero like Godot", () => {
    expect(gdFloatRound(2.5)).toBe(3);
    expect(gdFloatRound(-2.5)).toBe(-3);
    expect(gdFloatRound(2.4)).toBe(2);
    expect(gdFloatRound(-2.4)).toBe(-2);
  });

  it("matches Godot seeded PCG32 output", () => {
    gdSeed(1);
    expect([gdRandi(), gdRandi(), gdRandi()]).toEqual([1811587497, 683407368, 2033395789]);
    expect(gdFormatFloat(gdRandf())).toBe("0.55318969488144");
    expect(gdFormatFloat(gdRandf())).toBe("0.66899681091309");
    expect(gdRandiRange(0, 10)).toBe(4);
    expect(gdRandiRange(-5, 5)).toBe(4);
    expect(gdFormatFloat(gdRandfRange(0, 1))).toBe("0.1398450724678");
  });

  it("implements Godot String method semantics", () => {
    expect(gdStringSubstr("Abcba", 1, 3)).toBe("bcb");
    expect(gdStringReplace("Abcba", "b", "X")).toBe("AXcXa");
  });

  it("implements Godot range and type codes", () => {
    expect(gdRange(3, 0, -1).toPrintString()).toBe("[3, 2, 1]");
    expect(variantTypeCode(variantInt(1))).toBe(2);
  });

  it("quotes strings inside containers but not as scalar values", () => {
    expect(new GdArray(["a", "b"], "String").toPrintString()).toBe('["a", "b"]');
    expect(new GdDict([["a", "b"]], "String").toPrintString()).toBe('{ "a": "b" }');
  });

  it("returns a GdArray from Dictionary.values", () => {
    const dict = new GdDict([["a", 1], ["b", 2]], "int");
    expect(dict.values().toPrintString()).toBe("[1, 2]");
  });
});

describe("host adapters", () => {
  const config: HostConfig = {
    files: { "res://data.txt": "one\ntwo\n" },
    env: { GDS2JS_TEST: "p4" },
    osName: "Windows",
    ticksMsec: 1234,
    unixTime: 1700000000,
  };
  const adapters: readonly (readonly [string, (hostConfig: HostConfig) => Host])[] = [
    ["node", (hostConfig) => createNodeHost(hostConfig, { print: () => undefined, eprint: () => undefined })],
    ["web", (hostConfig) => createWebHost(hostConfig, { print: () => undefined, eprint: () => undefined })],
    ["scriptc", (hostConfig) => createScriptcHost(hostConfig, { print: () => undefined, eprint: () => undefined })],
  ];

  for (const [name, factory] of adapters) {
    it(`${name} adapter implements the same deterministic ports`, () => {
      const host = factory(config);
      expect(host.fs.exists("res://data.txt")).toBe(true);
      expect(host.fs.exists("res://missing.txt")).toBe(false);
      const handle = host.fs.open("res://data.txt", "read");
      expect(host.fs.readLine(handle)).toBe("one");
      expect(host.fs.readLine(handle)).toBe("two");
      expect(host.fs.readLine(handle)).toBe("");
      host.fs.close(handle);
      expect(host.os.getName()).toBe("Windows");
      expect(host.os.getEnvironment("GDS2JS_TEST")).toBe("p4");
      expect(host.os.hasEnvironment("GDS2JS_MISSING")).toBe(false);
      expect(host.os.ticksMsec()).toBe(1234);
      expect(host.os.unixTime()).toBe(1700000000);
    });
  }

  it("supports write mode on every adapter", () => {
    for (const [, factory] of adapters) {
      const host = factory(config);
      const handle = host.fs.open("res://out.txt", "write");
      host.fs.storeString(handle, "one\ntwo\n");
      host.fs.close(handle);
      const reader = host.fs.open("res://out.txt", "read");
      expect(host.fs.readAll(reader)).toBe("one\ntwo\n");
      host.fs.close(reader);
    }
  });

  it("throws capability errors instead of degrading silently", () => {
    const host = createMemoryHost({ capabilities: { filesystem: false, environment: false, clock: false } });
    expect(() => host.fs.exists("x")).toThrow(HostCapabilityError);
    expect(() => host.os.getName()).toThrow(HostCapabilityError);
    expect(() => host.os.ticksMsec()).toThrow(HostCapabilityError);
  });
});
