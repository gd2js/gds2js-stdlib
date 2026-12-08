import {
  GdArray,
  GdDict,
  GdPackedByteArray,
  GdPackedFloat32Array,
  GdPackedInt32Array,
  GdPackedStringArray,
  gdJsonParse,
  gdJsonStringify,
  gdRange,
  variantInt,
  variantToPrint,
  variantTypeCode,
} from "@gds2js/containers";
import { createNodeHost } from "@gds2js/host-node";
import { createScriptcHost } from "@gds2js/host-scriptc";
import { createWebHost } from "@gds2js/host-web";
import {
  createMemoryHost,
  gdFloatRound,
  gdFormatFloat,
  gdBezierInterpolate,
  gdCubicInterpolate,
  gdCubicInterpolateInTime,
  gdEase,
  gdFposmod,
  gdINF,
  gdInverseLerp,
  gdIsEqualApprox,
  gdIsZeroApprox,
  gdMoveToward,
  gdNAN,
  gdNearestPo2,
  gdPI,
  gdPingpong,
  gdPosmod,
  gdRandi,
  gdRandiRange,
  gdRandf,
  gdRandfRange,
  gdRandfn,
  gdSeed,
  gdSmoothstep,
  gdSnappedf,
  gdSnappedi,
  gdStepDecimals,
  gdTAU,
  gdWrap,
  gdWrapi,
  gdIntAdd,
  gdStringBeginsWith,
  gdStringCount,
  gdStringCountN,
  gdStringEndsWith,
  gdStringGetSlice,
  gdStringGetSliceCount,
  gdStringIsEmpty,
  gdStringLeft,
  gdStringLpad,
  gdStringLstrip,
  gdStringPadDecimals,
  gdStringPadZeros,
  gdStringRepeat,
  gdStringReplace,
  gdStringReverse,
  gdStringRight,
  gdStringRpad,
  gdStringRstrip,
  gdStringRfind,
  gdStringRfindN,
  gdStringStripEdges,
  gdStringSubstr,
  gdStringToFloat,
  gdStringToInt,
  gdStringTrimPrefix,
  gdStringTrimSuffix,
  gdPrintraw,
  gdPrinterr,
  gdPrints,
  gdPrintt,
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

describe("P10 scalar math contracts", () => {
  it("exposes Godot math constants", () => {
    expect(gdFormatFloat(gdPI)).toBe("3.14159265358979");
    expect(gdFormatFloat(gdTAU)).toBe("6.28318530717959");
    expect(gdFormatFloat(gdINF)).toBe("inf");
    expect(gdFormatFloat(gdNAN)).toBe("nan");
  });

  it("matches Godot snapped, modular and integer helpers", () => {
    expect(gdSnappedf(2.37, 0.25)).toBe(2.25);
    expect(gdSnappedi(7, 5)).toBe(5);
    expect(gdPosmod(-7, 3)).toBe(2);
    expect(gdFposmod(-7.5, 2)).toBe(0.5);
    expect(gdWrap(-1, 0, 5)).toBe(4);
    expect(gdWrapi(-1, 0, 5)).toBe(4);
    expect(gdNearestPo2(17)).toBe(32);
    expect(gdStepDecimals(0.00123)).toBe(3);
    expect(() => gdPosmod(1, 0)).toThrow(RangeError);
  });

  it("matches Godot approximation and interpolation helpers", () => {
    expect(gdIsEqualApprox(1, 1.000001)).toBe(true);
    expect(gdIsEqualApprox(1, 1.1)).toBe(false);
    expect(gdIsZeroApprox(0.000001)).toBe(true);
    expect(gdIsZeroApprox(0.1)).toBe(false);
    expect(gdInverseLerp(1, 3, 1.5)).toBe(0.25);
    expect(gdSmoothstep(0, 1, 0.25)).toBe(0.15625);
    expect(gdMoveToward(1, 3, 0.5)).toBe(1.5);
    expect(gdPingpong(7, 3)).toBe(1);
    expect(gdEase(0.5, 2)).toBe(0.25);
    expect(gdBezierInterpolate(0, 1, 2, 3, 0.5)).toBe(1.5);
    expect(gdCubicInterpolate(0, 1, 2, 3, 0.5)).toBe(0.25);
    expect(gdCubicInterpolateInTime(0, 1, 2, 3, 0.5, 1, -1, 2)).toBe(0.25);
  });

  it("matches Godot seeded randfn output", () => {
    gdSeed(1);
    expect(gdFormatFloat(gdRandfn(0, 1))).toBe("-0.72601215653536");
    expect(gdRandi()).toBe(3391941925);
  });
});

describe("P11 print family contracts", () => {
  it("formats prints, printt, printraw and printerr like Godot", () => {
    const output: string[] = [];
    const host = createMemoryHost({}, {
      print: (line: string): void => { output.push(line + "\r\n"); },
      write: (text: string): void => { output.push(text); },
      eprint: (line: string): void => { output.push(`ERR:${line}`); },
    });
    gdPrints(host, ["a", "1", "true"]);
    gdPrintt(host, ["a", "1", "true"]);
    gdPrintraw(host, ["a", "1", "true"]);
    gdPrinterr(host, ["boom", "1"]);
    expect(output.join("")).toBe("a 1 true\r\na\t1\ttrue\r\na1trueERR:boom1");
  });
});

describe("P11 String contracts", () => {
  it("matches Godot query methods", () => {
    const value = "abcabc";
    expect(gdStringBeginsWith(value, "abc")).toBe(true);
    expect(gdStringBeginsWith(value, "bc")).toBe(false);
    expect(gdStringEndsWith(value, "abc")).toBe(true);
    expect(gdStringCount(value, "a")).toBe(2);
    expect(gdStringCountN(value, "A")).toBe(2);
    expect(gdStringRfind(value, "a")).toBe(3);
    expect(gdStringRfindN(value, "B")).toBe(4);
    expect(gdStringGetSlice(value, "b", 1)).toBe("ca");
    expect(gdStringGetSliceCount(value, "b")).toBe(3);
  });

  it("matches Godot transform methods", () => {
    const value = "  hello world  ";
    expect(gdStringLeft(value, 5)).toBe("  hel");
    expect(gdStringRight(value, 5)).toBe("rld  ");
    expect(gdStringLpad("x", 3, "-")).toBe("--x");
    expect(gdStringRpad("x", 3, "-")).toBe("x--");
    expect(gdStringStripEdges(value, true, true)).toBe("hello world");
    expect(gdStringStripEdges(value, false, true)).toBe("  hello world");
    expect(gdStringLstrip("xxhellox", "x")).toBe("hellox");
    expect(gdStringRstrip("xxhellox", "x")).toBe("xxhello");
    expect(gdStringRepeat("ab", 3)).toBe("ababab");
    expect(gdStringReverse("abc")).toBe("cba");
    expect(gdStringTrimPrefix("a.b.c", "a.")).toBe("b.c");
    expect(gdStringTrimSuffix("a.b.c", ".c")).toBe("a.b");
  });

  it("matches Godot conversion helpers", () => {
    expect(gdStringToInt("42")).toBe(42);
    expect(gdStringToFloat("3.5")).toBe(3.5);
    expect(gdStringIsEmpty("")).toBe(true);
    expect(gdStringPadDecimals("1", 3)).toBe("1.000");
    expect(gdStringPadZeros("1", 3)).toBe("001");
    expect(gdStringPadDecimals("1.5", 4)).toBe("1.5000");
    expect(gdStringPadZeros("1.5", 4)).toBe("0001.5");
    expect(() => gdStringRepeat("a", -1)).toThrow(RangeError);
  });
});

describe("P12 Array contracts", () => {
  it("supports Godot front, insert and remove semantics", () => {
    const array = new GdArray([1, 2, 3], "int");
    array.pushFront(0);
    expect(array.popFront()).toBe(0);
    expect(array.insert(1, 9)).toBe(0);
    expect(array.toPrintString()).toBe("[1, 9, 2, 3]");
    array.removeAt(0);
    expect(array.toPrintString()).toBe("[9, 2, 3]");
    expect(() => array.removeAt(99)).toThrow(RangeError);
  });

  it("supports Godot fill, resize, count and rfind semantics", () => {
    const array = new GdArray([1, 2, 3], "int");
    array.fill(4);
    expect(array.resize(5)).toBe(0);
    expect(array.toPrintString()).toBe("[4, 4, 4, 0, 0]");
    expect(array.count(4)).toBe(3);
    expect(array.rfind(4)).toBe(2);
    expect(() => array.resize(-1)).toThrow(RangeError);
  });

  it("supports Godot slice, duplicate, append and min/max", () => {
    const array = new GdArray([4, 4, 4, 0, 0], "int");
    expect(array.slice(1, 4, 1).toPrintString()).toBe("[4, 4, 0]");
    expect(array.duplicate().toPrintString()).toBe("[4, 4, 4, 0, 0]");
    array.appendArray(new GdArray([7], "int"));
    expect(array.toPrintString()).toBe("[4, 4, 4, 0, 0, 7]");
    expect(array.isEmpty()).toBe(false);
    expect(array.min()).toBe(0);
    expect(array.max()).toBe(7);
    expect(() => new GdArray([], "int").min()).toThrow(RangeError);
  });
});

describe("P12 Dictionary contracts", () => {
  it("supports Godot merge semantics", () => {
    const dict = new GdDict([["a", 1], ["b", 2]]);
    dict.merge(new GdDict([["b", 3], ["c", 4]]));
    expect(dict.toPrintString()).toBe('{ "a": 1, "b": 2, "c": 4 }');
    dict.merge(new GdDict([["b", 9]]), true);
    expect(dict.get("b")).toBe(9);
  });

  it("supports Godot has_all, find_key and get default", () => {
    const dict = new GdDict([["a", 1], ["b", 2]]);
    expect(dict.hasAll(new GdArray(["a", "b"], "String"))).toBe(true);
    expect(dict.hasAll(new GdArray(["a", "z"], "String"))).toBe(false);
    expect(dict.findKey(2)).toBe("b");
    expect(dict.findKey(99)).toBe(null);
    expect(dict.get("z", -1)).toBe(-1);
  });

  it("supports Godot duplicate and clear", () => {
    const dict = new GdDict([["a", 1], ["b", 2]]);
    const copy = dict.duplicate();
    expect(copy.toPrintString()).toBe('{ "a": 1, "b": 2 }');
    dict.clear();
    expect(dict.toPrintString()).toBe("{  }");
    expect(dict.isEmpty()).toBe(true);
  });
});

describe("P12 Array Callable contracts", () => {
  it("supports Godot all, any and filter", () => {
    const array = new GdArray([1, 2, 3, 4], "int");
    const even = (value: number): boolean => value % 2 === 0;
    expect(array.all(even)).toBe(false);
    expect(array.any(even)).toBe(true);
    expect(array.filter(even).toPrintString()).toBe("[2, 4]");
  });

  it("supports Godot map and reduce", () => {
    const array = new GdArray([1, 2, 3, 4], "int");
    expect(array.map((value: number): number => value * 2).toPrintString()).toBe("[2, 4, 6, 8]");
    expect(array.reduce((accumulator: number, value: number): number => accumulator + value, 0)).toBe(10);
    expect(() => array.all(((value: number): number => value) as unknown as (value: number) => boolean)).toThrow(TypeError);
  });
});

describe("P12 JSON contracts", () => {
  it("stringifies with sorted keys by default", () => {
    const dict = new GdDict([["b", 2], ["a", 1]]);
    expect(gdJsonStringify(dict)).toBe('{"a":1,"b":2}');
  });

  it("parses JSON numbers as Godot floats", () => {
    const parsed = gdJsonParse('{"a":1,"b":[2,3]}');
    expect(variantToPrint(parsed)).toBe('{ "a": 1.0, "b": [2.0, 3.0] }');
  });

  it("throws on invalid JSON", () => {
    expect(() => gdJsonParse("{oops")).toThrow(SyntaxError);
  });
});

describe("P13 packed array contracts", () => {
  it("prints packed arrays like Godot", () => {
    expect(new GdPackedStringArray(["a", "b"]).toPrintString()).toBe('["a", "b"]');
    expect(new GdPackedInt32Array([1, 2, 3]).toPrintString()).toBe("[1, 2, 3]");
    expect(new GdPackedFloat32Array([1.5, 2.0, 0.1]).toPrintString()).toBe("[1.5, 2.0, 0.10000000149012]");
    expect(new GdPackedFloat32Array([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]).toPrintString()).toBe(
      "[nan, inf, -inf]",
    );
    expect(new GdPackedByteArray([256, -1, 255]).toPrintString()).toBe("[0, 255, 255]");
    expect(new GdPackedInt32Array().toPrintString()).toBe("[]");
  });

  it("matches Godot float32 rounding and int32 wrapping", () => {
    expect(new GdPackedFloat32Array([1 / 3]).toPrintString()).toBe("[0.33333334326744]");
    expect(new GdPackedFloat32Array([0.1 + 0.2]).toPrintString()).toBe("[0.30000001192093]");
    expect(new GdPackedInt32Array([2147483648]).toPrintString()).toBe("[-2147483648]");
    expect(new GdPackedInt32Array([1.9, -2.9]).toPrintString()).toBe("[1, -2]");
  });

  it("aliases on assignment like the pinned Godot build", () => {
    const source = new GdPackedInt32Array([1, 2]);
    const alias = source;
    alias.append(3);
    expect(source.toPrintString()).toBe("[1, 2, 3]");
  });

  it("honours the shared method whitelist", () => {
    const values = new GdPackedInt32Array([3, 1, 2]);
    values.sort();
    expect(values.toPrintString()).toBe("[1, 2, 3]");
    expect(values.bsearch(2)).toBe(1);
    expect(values.find(2)).toBe(1);
    expect(values.rfind(1)).toBe(0);
    expect(values.has(9)).toBe(false);
    expect(values.count(1)).toBe(1);
    expect(values.slice(1).toPrintString()).toBe("[2, 3]");
    expect(values.slice(-1).toPrintString()).toBe("[3]");
    expect(values.append(4)).toBe(false);
    expect(values.toPrintString()).toBe("[1, 2, 3, 4]");
    expect(values.erase(4)).toBe(true);
    expect(values.insert(1, 9)).toBe(0);
    expect(values.toPrintString()).toBe("[1, 9, 2, 3]");
    expect(values.insert(99, 9)).toBe(31);
    expect(values.resize(-1)).toBe(31);
    values.reverse();
    expect(values.toPrintString()).toBe("[3, 2, 9, 1]");
    const duplicate = values.duplicate();
    duplicate.clear();
    expect(duplicate.isEmpty()).toBe(true);
    expect(values.toPrintString()).toBe("[3, 2, 9, 1]");
    expect(values.equals(new GdPackedInt32Array([3, 2, 9, 1]))).toBe(true);
    expect(values.concat(new GdPackedInt32Array([7])).toPrintString()).toBe("[3, 2, 9, 1, 7]");
  });

  it("rejects out-of-range indices explicitly", () => {
    const values = new GdPackedStringArray(["a"]);
    expect(() => values.get(2)).toThrow(RangeError);
    expect(() => values.set(-2, "b")).toThrow(RangeError);
    expect(() => values.removeAt(1)).toThrow(RangeError);
  });

  it("encodes to bytes with Godot layout", () => {
    expect(new GdPackedStringArray(["a", "b"]).toByteArray().toPrintString()).toBe("[97, 0, 98, 0]");
    expect(new GdPackedStringArray(["é", ""]).toByteArray().toPrintString()).toBe("[195, 169, 0, 0]");
    expect(new GdPackedInt32Array([1, 2]).toByteArray().toPrintString()).toBe("[1, 0, 0, 0, 2, 0, 0, 0]");
    expect(new GdPackedInt32Array([-1]).toByteArray().toPrintString()).toBe("[255, 255, 255, 255]");
    expect(new GdPackedFloat32Array([1.0, 2.25]).toByteArray().toPrintString()).toBe("[0, 0, 128, 63, 0, 0, 16, 64]");
    expect(new GdPackedFloat32Array([0.1]).toByteArray().toPrintString()).toBe("[205, 204, 204, 61]");
    expect(new GdPackedFloat32Array([Number.NaN]).toByteArray().toPrintString()).toBe("[0, 0, 192, 127]");
  });
});

describe("P13 float formatting contracts", () => {
  it("matches Godot num_real decimals for both float64 and float32 values", () => {
    expect(gdFormatFloat(1 / 3)).toBe("0.33333333333333");
    expect(gdFormatFloat(1234.5678)).toBe("1234.5678");
    expect(gdFormatFloat(1234.5677490234375)).toBe("1234.56774902344");
    expect(gdFormatFloat(0.000123456004075706)).toBe("0.00012345600408");
    expect(gdFormatFloat(123456.7890625)).toBe("123456.7890625");
    expect(gdFormatFloat(2)).toBe("2.0");
    expect(gdFormatFloat(-0)).toBe("0.0");
    expect(gdFormatFloat(1e20)).toBe("100000000000000000000.0");
  });
});
