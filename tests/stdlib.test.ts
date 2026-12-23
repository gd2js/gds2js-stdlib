import {
  GdArray,
  GdDict,
  GdPackedByteArray,
  GdPackedFloat32Array,
  GdPackedFloat64Array,
  GdPackedInt32Array,
  GdPackedInt64Array,
  GdPackedStringArray,
  GdPackedVector2Array,
  GdPackedVector3Array,
  GdPackedVector4Array,
  GdPackedColorArray,
  GdVector2,
  GdVector2i,
  GdColor,
  GdRect2,
  GdRect2i,
  GdVector3,
  GdVector3i,
  GdVector4,
  GdVector4i,
  GdPlane,
  GdQuaternion,
  gdQuaternionFromEuler,
  gdVector2FromAngle,
  gdVarToStr,
  gdStrToVar,
  gdVarToBytes,
  gdBytesToVar,
  gdHashValue,
  gdVector3OctahedronDecode,
  gdJsonParse,
  gdJsonStringify,
  gdRange,
  gdTimeDateStringFromUnix,
  gdTimeDateStringFromSystem,
  gdTimeDatetimeDictFromSystem,
  gdTimeDatetimeDictFromUnix,
  gdTimeDatetimeStringFromUnix,
  gdTimeTimeDictFromUnix,
  gdTimeTimeStringFromUnix,
  gdTimeUnixFromDatetimeDict,
  gdStringFormat,
  gdTimeZoneFromSystem,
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
  gdFormatFloat32,
  gdFormatFloat32Trim,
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
  gdStringHexDecode,
  gdStringJoin,
  gdStringSplitFloats,
  gdStringToUtf8Buffer,
  gdStringToCamelCase,
  gdStringToPascalCase,
  gdStringToSnakeCase,
  gdStringToKebabCase,
  gdStringCapitalize,
  gdStringIsValidInt,
  gdStringIsValidFloat,
  gdStringToWcharBuffer,
  gdStringCEscape,
  gdStringCUnescape,
  gdStringJsonEscape,
  gdStringXmlEscape,
  gdStringXmlUnescape,
  gdStringStripEscapes,
  gdStringContainsN,
  gdStringFindN,
  gdStringReplaceN,
  gdStringRsplit,
  gdStringGetSliceC,
  gdStringErase,
  gdStringInsert,
  gdStringRemoveChar,
  gdStringRemoveChars,
  gdStringReplaceChar,
  gdStringReplaceChars,
  gdStringChr,
  gdStringUnicodeAt,
  gdStringNum,
  gdStringNumInt64,
  gdStringNumUint64,
  gdStringNumScientific,
  gdStringMatch,
  gdStringBigrams,
  gdStringDedent,
  gdStringIndent,
  gdStringHumanizeSize,
  gdStringSimilarity,
  gdStringIsSubsequenceOf,
  gdStringGetBaseDir,
  gdStringGetBasename,
  gdStringGetExtension,
  gdStringGetFile,
  gdStringPathJoin,
  gdStringSimplifyPath,
  gdStringIsAbsolutePath,
  gdStringIsRelativePath,
  gdStringValidateNodeName,
  gdStringValidateFilename,
  gdStringIsValidFilename,
  gdStringIsValidAsciiIdentifier,
  gdStringIsValidHtmlColor,
  gdStringUriFileDecode,
  gdStringCaseCompareTo,
  gdStringNaturalCompare,
  gdStringIsValidUnicodeIdentifier,
  gdStringIsValidIpAddress,
  gdStringUriDecode,
  gdStringUriEncode,
  gdStringMd5Bytes,
  gdStringMd5Text,
  gdStringSha1Bytes,
  gdStringSha1Text,
  gdStringSha256Bytes,
  gdStringSha256Text,
  gdFileMd5Text,
  gdFileSha256Text,
  gdStringHash,
  gdStringHexToInt,
  gdStringBinToInt,
  gdStringIsValidHexNumber,
  gdStringToAsciiBuffer,
  gdStringToUtf16Buffer,
  gdStringToUtf32Buffer,
  gdPrintraw,
  gdPrinterr,
  gdPrints,
  gdPrintt,
  HostCapabilityError,
  type Host,
  type HostConfig,
} from "@gds2js/runtime";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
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

describe("P13b/P13c packed byte contracts", () => {
  it("supports the shared packed byte methods", () => {
    const values = new GdPackedByteArray([3, 1, 2]);
    values.sort();
    expect(values.toPrintString()).toBe("[1, 2, 3]");
    expect(values.append(4)).toBe(false);
    expect(values.bsearch(2)).toBe(1);
    expect(values.find(1)).toBe(0);
    expect(values.rfind(1)).toBe(0);
    expect(values.count(1)).toBe(1);
    expect(values.has(9)).toBe(false);
    expect(values.insert(0, 9)).toBe(0);
    expect(values.toPrintString()).toBe("[9, 1, 2, 3, 4]");
    expect(values.erase(9)).toBe(true);
    expect(values.slice(1, 3).toPrintString()).toBe("[2, 3]");
    expect(values.slice(-1).toPrintString()).toBe("[4]");
    values.reverse();
    expect(values.toPrintString()).toBe("[4, 3, 2, 1]");
    expect(values.resize(6)).toBe(0);
    expect(values.toPrintString()).toBe("[4, 3, 2, 1, 0, 0]");
    values.fill(255);
    expect(values.toPrintString()).toBe("[255, 255, 255, 255, 255, 255]");
    expect(values.concat(new GdPackedByteArray([1])).toPrintString()).toBe("[255, 255, 255, 255, 255, 255, 1]");
    const duplicate = values.duplicate();
    values.clear();
    expect(values.isEmpty()).toBe(true);
    expect(duplicate.size()).toBe(6);
  });

  it("encodes and decodes little-endian values", () => {
    const bytes = new GdPackedByteArray([0, 0, 0, 0, 0, 0]);
    bytes.encodeU16(0, 4660);
    bytes.encodeU32(2, 305419896);
    expect(bytes.toPrintString()).toBe("[52, 18, 120, 86, 52, 18]");
    expect(bytes.hexEncode()).toBe("341278563412");
    expect(bytes.decodeU16(0)).toBe(4660);
    expect(bytes.decodeU32(2)).toBe(305419896);
    const signed = new GdPackedByteArray([0, 0, 0, 0, 0, 0, 0, 0]);
    signed.encodeS32(0, -3);
    signed.encodeS32(4, -2147483648);
    expect(signed.decodeS32(0)).toBe(-3);
    expect(signed.decodeU32(0)).toBe(4294967293);
    expect(signed.decodeS32(4)).toBe(-2147483648);
    const wrapped = new GdPackedByteArray([0, 0, 0, 0]);
    wrapped.encodeU32(0, 4294967296);
    expect(wrapped.toPrintString()).toBe("[0, 0, 0, 0]");
    wrapped.encodeS8(0, -1);
    expect(wrapped.decodeS8(0)).toBe(-1);
    expect(wrapped.decodeU8(0)).toBe(255);
  });

  it("converts to and from strings and typed arrays", () => {
    expect(new GdPackedByteArray([104, 105, 195, 169]).getStringFromUtf8()).toBe("hié");
    expect(new GdPackedByteArray([240, 159, 152, 128]).getStringFromUtf8()).toBe("\u{1f600}");
    expect(new GdPackedByteArray([171, 205, 239]).hexEncode()).toBe("abcdef");
    expect(new GdPackedByteArray([1, 0, 0, 0, 2, 0, 0, 0]).toInt32Array().toPrintString()).toBe("[1, 2]");
    expect(new GdPackedByteArray([255, 255, 255, 255]).toInt32Array().toPrintString()).toBe("[-1]");
    expect(new GdPackedByteArray([0, 0, 128, 63]).toFloat32Array().toPrintString()).toBe("[1.0]");
    expect(new GdPackedFloat32Array([1.0, -2.5, 0.1]).toByteArray().toFloat32Array().toPrintString()).toBe(
      "[1.0, -2.5, 0.10000000149012]",
    );
  });

  it("rejects out-of-range offsets and partial to-array conversions", () => {
    const bytes = new GdPackedByteArray([1, 2]);
    expect(() => bytes.encodeU8(5, 9)).toThrow(RangeError);
    expect(() => bytes.decodeU16(1)).toThrow(RangeError);
    expect(() => bytes.decodeU32(0)).toThrow(RangeError);
    expect(() => bytes.toInt32Array()).toThrow(RangeError);
    expect(() => bytes.toFloat32Array()).toThrow(RangeError);
  });
});

describe("P13d float32 formatting and vector contracts", () => {
  it("formats float32 components like Godot", () => {
    expect(gdFormatFloat32(0.1)).toBe("0.1");
    expect(gdFormatFloat32(1234.5678)).toBe("1234.568");
    expect(gdFormatFloat32(999999.9)).toBe("1000000");
    expect(gdFormatFloat32(0.000123456)).toBe("0.000123");
    expect(gdFormatFloat32(2)).toBe("2.0");
    expect(gdFormatFloat32(Number.POSITIVE_INFINITY)).toBe("inf");
    expect(gdFormatFloat32(Number.NaN)).toBe("nan");
  });

  it("computes Vector2 in float32", () => {
    const v = new GdVector2(0.1, 0.2);
    expect(v.toPrintString()).toBe("(0.1, 0.2)");
    expect(v.x).toBe(Math.fround(0.1));
    expect(v.lengthSquared()).toBe(Math.fround(0.05000000447034836));
    expect(v.length()).toBe(Math.fround(Math.sqrt(v.lengthSquared())));
    expect(new GdVector2(3, 4).length()).toBe(5);
    expect(new GdVector2(1, 2).distanceTo(new GdVector2(4, 6))).toBe(5);
    expect(new GdVector2(1.5, -2.0).abs().toPrintString()).toBe("(1.5, 2.0)");
    expect(new GdVector2(-1.5, 0).sign().toPrintString()).toBe("(-1.0, 0.0)");
    expect(new GdVector2(5, -3).clamp(new GdVector2(2, 4), new GdVector2(-1, 0)).toPrintString()).toBe("(-1.0, 4.0)");
    expect(new GdVector2(1, 5).min(new GdVector2(3, 2)).toPrintString()).toBe("(1.0, 2.0)");
    expect(new GdVector2(1, 5).max(new GdVector2(3, 2)).toPrintString()).toBe("(3.0, 5.0)");
    expect(new GdVector2(2.3, 2.7).snapped(new GdVector2(0.5, 1.0)).toPrintString()).toBe("(2.5, 3.0)");
    expect(new GdVector2(1.25, -1.25).snapped(new GdVector2(0.5, 0.5)).toPrintString()).toBe("(1.5, -1.0)");
    expect(new GdVector2(1, 2).maxAxisIndex()).toBe(1);
    expect(new GdVector2(1, 1).minAxisIndex()).toBe(1);
  });

  it("supports Vector2 operators and value copies", () => {
    const a = new GdVector2(1.5, 2.5);
    expect(a.add(new GdVector2(1, 1)).toPrintString()).toBe("(2.5, 3.5)");
    expect(a.sub(new GdVector2(0.5, 0.5)).toPrintString()).toBe("(1.0, 2.0)");
    expect(a.scale(2).toPrintString()).toBe("(3.0, 5.0)");
    expect(a.divScalar(2).toPrintString()).toBe("(0.75, 1.25)");
    expect(new GdVector2(3, -4).negate().toPrintString()).toBe("(-3.0, 4.0)");
    expect(a.equals(new GdVector2(1.5, 2.5))).toBe(true);
    expect(a.lessThan(new GdVector2(1.5, 3))).toBe(true);
    expect(a.lessOrEqual(a)).toBe(true);
    expect(a.greaterThan(new GdVector2(1, 99))).toBe(true);
    expect(a.greaterOrEqual(a)).toBe(true);
    const copy = a.copy();
    copy.x = 9;
    expect(a.x).toBe(1.5);
    expect(new GdVector2(new GdVector2i(3, 4)).toPrintString()).toBe("(3.0, 4.0)");
  });

  it("supports Vector2i integer operations and conversions", () => {
    expect(new GdVector2i(1.9, -1.9).toPrintString()).toBe("(1, -1)");
    expect(new GdVector2i(new GdVector2(1.9, -1.9)).toPrintString()).toBe("(1, -1)");
    expect(new GdVector2i(3, -4).toPrintString()).toBe("(3, -4)");
    expect(new GdVector2i(2147483647, 2).scaleInt(2).toPrintString()).toBe("(-2, 4)");
    expect(new GdVector2i(7, -7).divVec(new GdVector2i(2, 2)).toPrintString()).toBe("(3, -3)");
    expect(new GdVector2i(3, -4).scaleFloat(2).toPrintString()).toBe("(6.0, -8.0)");
    expect(new GdVector2i(7, -4).divVec(new GdVector2i(2, 2)).toPrintString()).toBe("(3, -2)");
    expect(new GdVector2i(3, 4).length()).toBe(5);
    expect(new GdVector2i(3, 4).lengthSquared()).toBe(25);
    expect(new GdVector2i(1, 2).length()).toBe(Math.sqrt(5));
    expect(new GdVector2i(1, 2).distanceSquaredTo(new GdVector2i(4, 6))).toBe(25);
    expect(new GdVector2i(1, 2).distanceTo(new GdVector2i(4, 6))).toBe(5);
    expect(new GdVector2i(3, -4).mini(0).toPrintString()).toBe("(0, -4)");
    expect(new GdVector2i(3, -4).maxi(9).toPrintString()).toBe("(9, 9)");
    expect(new GdVector2i(9, -9).clampi(-1, 2).toPrintString()).toBe("(2, -1)");
    expect(new GdVector2i(5, 7).snappedi(2).toPrintString()).toBe("(6, 8)");
    expect(new GdVector2i(-5, -7).snapped(new GdVector2i(2, 4)).toPrintString()).toBe("(-4, -8)");
    expect(new GdVector2i(0, 0).sign().toPrintString()).toBe("(0, 0)");
  });

  it("rejects out-of-range and unsafe integer operations", () => {
    expect(() => new GdVector2i(1, 2).divInt(0)).toThrow(RangeError);
    expect(() => new GdVector2i(1, 2).divVec(new GdVector2i(0, 1))).toThrow(RangeError);
    expect(() => new GdVector2i(2147483647, 0).lengthSquared()).toThrow(RangeError);
    expect(() => new GdVector2i(0, 0).distanceSquaredTo(new GdVector2i(2147483647, 0))).toThrow(RangeError);
  });
});

describe("P13e Vector3 contracts", () => {
  it("computes Vector3 in float32 and converts", () => {
    const v = new GdVector3(0.1, 0.2, 0.3);
    expect(v.toPrintString()).toBe("(0.1, 0.2, 0.3)");
    expect(new GdVector3(new GdVector3i(1, 2, 3)).toPrintString()).toBe("(1.0, 2.0, 3.0)");
    expect(new GdVector3(1, 2, 2).length()).toBe(3);
    expect(new GdVector3(1, 1, 1).length()).toBe(Math.fround(Math.sqrt(new GdVector3(1, 1, 1).lengthSquared())));
    expect(new GdVector3(1, 1, 1).distanceTo(new GdVector3(2, 2, 2))).toBe(
      Math.fround(Math.sqrt(new GdVector3(1, 1, 1).distanceSquaredTo(new GdVector3(2, 2, 2)))),
    );
    expect(new GdVector3(3, 1, 2).maxAxisIndex()).toBe(0);
    expect(new GdVector3(3, 1, 2).minAxisIndex()).toBe(1);
    expect(new GdVector3(1, 1, 1).maxAxisIndex()).toBe(0);
    expect(new GdVector3(1, 1, 1).minAxisIndex()).toBe(2);
    expect(new GdVector3(1, 2, 2).maxAxisIndex()).toBe(1);
    expect(new GdVector3(2, 2, 1).minAxisIndex()).toBe(2);
    expect(new GdVector3(2.3, 2.7, -2.3).snapped(new GdVector3(0.5, 1, 0.5)).toPrintString()).toBe("(2.5, 3.0, -2.5)");
    expect(new GdVector3(1, 2, 1).lessThan(new GdVector3(1, 2, 2))).toBe(true);
    expect(new GdVector3(2, 0, 0).greaterThan(new GdVector3(1, 9, 9))).toBe(true);
    const copy = v.copy();
    copy.z = 9;
    expect(v.z).toBe(Math.fround(0.3));
  });

  it("supports Vector3i integer operations", () => {
    const i = new GdVector3i(3, -4, 5);
    expect(i.toPrintString()).toBe("(3, -4, 5)");
    expect(new GdVector3i(new GdVector3(1.9, -2.9, 3.1)).toPrintString()).toBe("(1, -2, 3)");
    expect(i.scaleInt(2).toPrintString()).toBe("(6, -8, 10)");
    expect(i.scaleFloat(2).toPrintString()).toBe("(6.0, -8.0, 10.0)");
    expect(i.divVec(new GdVector3i(2, 2, 2)).toPrintString()).toBe("(1, -2, 2)");
    expect(new GdVector3i(1, 2, 2).length()).toBe(3);
    expect(new GdVector3i(1, 2, 2).lengthSquared()).toBe(9);
    expect(new GdVector3i(1, 1, 1).distanceTo(new GdVector3i(2, 2, 2))).toBe(Math.sqrt(3));
    expect(new GdVector3i(1, 1, 1).distanceSquaredTo(new GdVector3i(2, 2, 2))).toBe(3);
    expect(new GdVector3i(1, 2, 2).maxAxisIndex()).toBe(1);
    expect(new GdVector3i(2, 2, 1).minAxisIndex()).toBe(2);
    expect(new GdVector3i(5, 7, 9).snappedi(2).toPrintString()).toBe("(6, 8, 10)");
    expect(new GdVector3i(5, -3, 0).clampi(0, 2).toPrintString()).toBe("(2, 0, 0)");
    expect(() => new GdVector3i(1, 2, 3).divInt(0)).toThrow(RangeError);
    expect(() => new GdVector3i(2147483647, 0, 0).lengthSquared()).toThrow(RangeError);
  });
});

describe("P13f rect contracts", () => {
  it("supports Rect2 fields, printing and geometry methods", () => {
    const r = new GdRect2(1, 2, 3, 4);
    expect(r.toPrintString()).toBe("[P: (1.0, 2.0), S: (3.0, 4.0)]");
    expect(r.getEnd().toPrintString()).toBe("(4.0, 6.0)");
    expect(r.getCenter().toPrintString()).toBe("(2.5, 4.0)");
    expect(r.getArea()).toBe(12);
    expect(r.hasArea()).toBe(true);
    expect(new GdRect2(1, 2, -3, -4).abs().toPrintString()).toBe("[P: (-2.0, -2.0), S: (3.0, 4.0)]");
    expect(r.hasPoint(new GdVector2(1, 2))).toBe(true);
    expect(r.hasPoint(new GdVector2(4, 6))).toBe(false);
    expect(r.grow(2).toPrintString()).toBe("[P: (-1.0, 0.0), S: (7.0, 8.0)]");
    expect(r.growIndividual(1, 2, 3, 4).toPrintString()).toBe("[P: (0.0, 0.0), S: (7.0, 10.0)]");
    expect(r.growSide(0, 1).toPrintString()).toBe("[P: (0.0, 2.0), S: (4.0, 4.0)]");
    expect(r.growSide(4, 1).toPrintString()).toBe("[P: (1.0, 2.0), S: (3.0, 4.0)]");
    expect(r.expand(new GdVector2(10, 20)).toPrintString()).toBe("[P: (1.0, 2.0), S: (9.0, 18.0)]");
    expect(new GdRect2(0, 0, 10, 10).encloses(new GdRect2(1, 1, 2, 2))).toBe(true);
    expect(new GdRect2(0, 0, 10, 10).encloses(new GdRect2(1, 1, 10, 2))).toBe(false);
    expect(new GdRect2(0, 0, 4, 4).intersects(new GdRect2(4, 4, 4, 4))).toBe(false);
    expect(new GdRect2(0, 0, 4, 4).intersects(new GdRect2(4, 4, 4, 4), true)).toBe(true);
    expect(new GdRect2(0, 0, 4, 4).intersection(new GdRect2(2, 2, 4, 4)).toPrintString()).toBe("[P: (2.0, 2.0), S: (2.0, 2.0)]");
    expect(new GdRect2(0, 0, 4, 4).intersection(new GdRect2(4, 4, 4, 4)).toPrintString()).toBe("[P: (0.0, 0.0), S: (0.0, 0.0)]");
    expect(new GdRect2(0, 0, 4, 4).merge(new GdRect2(6, 7, 1, 1)).toPrintString()).toBe("[P: (0.0, 0.0), S: (7.0, 8.0)]");
    expect(new GdRect2(new GdRect2i(1, 2, 3, 4)).toPrintString()).toBe("[P: (1.0, 2.0), S: (3.0, 4.0)]");
    r.setEnd(new GdVector2(10, 10));
    expect(r.getPosition().toPrintString()).toBe("(1.0, 2.0)");
    expect(r.getSize().toPrintString()).toBe("(9.0, 8.0)");
    r.setPosition(new GdVector2(5, 6));
    expect(r.getEnd().toPrintString()).toBe("(14.0, 14.0)");
    r.setEndX(12);
    expect(r.getSize().toPrintString()).toBe("(7.0, 8.0)");
    const copy = r.copy();
    copy.setPositionX(9);
    expect(r.getPosition().toPrintString()).toBe("(5.0, 6.0)");
  });

  it("supports Rect2i integer geometry and conversion", () => {
    const r = new GdRect2i(1, 2, 3, 4);
    expect(r.toPrintString()).toBe("[P: (1, 2), S: (3, 4)]");
    expect(new GdRect2i(new GdRect2(1.9, -2.9, 3.1, 4.8)).toPrintString()).toBe("[P: (1, -2), S: (3, 4)]");
    expect(r.getCenter().toPrintString()).toBe("(2, 4)");
    expect(new GdRect2i(2, 4, 5, 9).getCenter().toPrintString()).toBe("(4, 8)");
    expect(new GdRect2i(100000, 0, 100000, 100000).getArea()).toBe(1410065408);
    expect(new GdRect2i(0, 0, -3, 4).getArea()).toBe(-12);
    expect(r.grow(2).toPrintString()).toBe("[P: (-1, 0), S: (7, 8)]");
    expect(r.growIndividual(1, 2, 3, 4).toPrintString()).toBe("[P: (0, 0), S: (7, 10)]");
    expect(r.growSide(0, 1).toPrintString()).toBe("[P: (0, 2), S: (4, 4)]");
    expect(new GdRect2i(0, 0, 4, 4).intersects(new GdRect2i(4, 4, 4, 4))).toBe(false);
    expect(new GdRect2i(0, 0, 4, 4).intersection(new GdRect2i(2, 2, 4, 4)).toPrintString()).toBe("[P: (2, 2), S: (2, 2)]");
    expect(new GdRect2i(0, 0, 4, 4).merge(new GdRect2i(6, 7, 1, 1)).toPrintString()).toBe("[P: (0, 0), S: (7, 8)]");
    r.setEnd(new GdVector2i(10, 10));
    expect(r.getSize().toPrintString()).toBe("(9, 8)");
    r.setEndY(11);
    expect(r.getSize().toPrintString()).toBe("(9, 9)");
  });
});

describe("P13g Color contracts", () => {
  it("constructs and prints Color values", () => {
    expect(new GdColor().toPrintString()).toBe("(0.0, 0.0, 0.0, 1.0)");
    expect(new GdColor(1, 2, 3).toPrintString()).toBe("(1.0, 2.0, 3.0, 1.0)");
    expect(new GdColor(0.1, 0.2, 0.3, 0.4).toPrintString()).toBe("(0.1, 0.2, 0.3, 0.4)");
    expect(new GdColor("#12345678").toPrintString()).toBe("(0.0706, 0.2039, 0.3373, 0.4706)");
    expect(new GdColor("red", 0.5).toPrintString()).toBe("(1.0, 0.0, 0.0, 0.5)");
    expect(new GdColor(new GdColor(0.2, 0.4, 0.6, 0.8), 0.5).toPrintString()).toBe("(0.2, 0.4, 0.6, 0.5)");
    expect(new GdColor("nope").toPrintString()).toBe("(0.0, 0.0, 0.0, 1.0)");
    expect(new GdColor(0.2, 0.4, 0.6, 0.8).r).toBe(Math.fround(0.2));
  });

  it("supports static Color factories", () => {
    expect(GdColor.fromRgba8(255, 128, 0).toPrintString()).toBe("(1.0, 0.502, 0.0, 1.0)");
    expect(GdColor.fromRgba8(256, -1, 128).toPrintString()).toBe("(1.0039, -0.0039, 0.502, 1.0)");
    expect(GdColor.fromString("alice blue", new GdColor()).toPrintString()).toBe("(0.9412, 0.9725, 1.0, 1.0)");
    expect(GdColor.fromString("nope", new GdColor(0.1, 0.2, 0.3)).toPrintString()).toBe("(0.1, 0.2, 0.3, 1.0)");
    expect(GdColor.hex(0xff0000).toPrintString()).toBe("(0.0, 1.0, 0.0, 0.0)");
    expect(GdColor.hex64(0xff000080).toPrintString()).toBe("(0.0, 0.0, 0.9961, 0.002)");
    expect(GdColor.html("").toPrintString()).toBe("(0.0, 0.0, 0.0, 1.0)");
    expect(GdColor.html("#abc").toPrintString()).toBe("(0.6667, 0.7333, 0.8, 1.0)");
    expect(GdColor.html("#12").toPrintString()).toBe("(0.0, 0.0, 0.0, 1.0)");
  });

  it("supports Color operators and conversions", () => {
    const c = new GdColor(0.5, 0.25, 1.0, 0.75);
    expect(c.add(new GdColor(0.25, 0.5, 0, 0.25)).toPrintString()).toBe("(0.75, 0.75, 1.0, 1.0)");
    expect(c.sub(new GdColor(0.25, 0.5, 0, 0.25)).toPrintString()).toBe("(0.25, -0.25, 1.0, 0.5)");
    expect(c.mul(new GdColor(0.5, 0.5, 0.5, 0.5)).toPrintString()).toBe("(0.25, 0.125, 0.5, 0.375)");
    expect(c.scale(2).toPrintString()).toBe("(1.0, 0.5, 2.0, 1.5)");
    expect(c.divScalar(2).toPrintString()).toBe("(0.25, 0.125, 0.5, 0.375)");
    expect(c.negate().toPrintString()).toBe("(0.5, 0.75, 0.0, 0.25)");
    expect(c.equals(new GdColor(0.5, 0.25, 1.0, 0.75))).toBe(true);
    expect(new GdColor(1, 0, 0, 0.5).blend(new GdColor(0, 0, 1, 0.5)).toPrintString()).toBe("(0.3333, 0.0, 0.6667, 0.75)");
    expect(new GdColor(0.5, 0.5, 0.5, 0).blend(new GdColor(1, 0, 0, 0)).toPrintString()).toBe("(0.0, 0.0, 0.0, 0.0)");
  });

  it("supports Color adjustments", () => {
    expect(new GdColor(0.2, 0.5, 0.8, 0.5).lightened(0.25).toPrintString()).toBe("(0.4, 0.625, 0.85, 0.5)");
    expect(new GdColor(0.2, 0.5, 0.8, 0.5).darkened(0.25).toPrintString()).toBe("(0.15, 0.375, 0.6, 0.5)");
    expect(new GdColor(0.2, 0.5, 0.8, 0.5).inverted().toPrintString()).toBe("(0.8, 0.5, 0.2, 0.5)");
    expect(new GdColor(1, 0, 0, 1).lerp(new GdColor(0, 0, 1, 0), 0.25).toPrintString()).toBe("(0.75, 0.0, 0.25, 0.75)");
    expect(new GdColor(0.5, 0.2, 0.8, 0.4).srgbToLinear().toPrintString()).toBe("(0.214, 0.0331, 0.6038, 0.4)");
    expect(new GdColor(0.5, 0.2, 0.8, 0.4).linearToSrgb().toPrintString()).toBe("(0.7354, 0.4845, 0.9063, 0.4)");
    expect(new GdColor(1, 0, 0).getLuminance()).toBe(Math.fround(Math.fround(0.2126)));
    expect(new GdColor(1.5, -0.5, 0.5, 2.0).clamp().toPrintString()).toBe("(1.0, 0.0, 0.5, 1.0)");
    expect(new GdColor(1.5, -0.5, 0.5, 2.0).clamp(new GdColor(0, 0, 0, 0.5)).toPrintString()).toBe(
      "(1.0, 0.0, 0.5, 1.0)",
    );
  });

  it("serializes Color to HTML", () => {
    expect(new GdColor(1, 0.5, 0, 0.5).toHtml()).toBe("ff800080");
    expect(new GdColor(1, 0.5, 0, 0.5).toHtml(false)).toBe("ff8000");
    expect(new GdColor(0.5, 0.3, 0.1, 0.9).toHtml()).toBe("804d1ae6");
    expect(new GdColor(1.5, -0.5, 0.999, 0.0).toHtml()).toBe("ff00ff00");
    const copy = new GdColor(0.2, 0.4, 0.6);
    copy.r = 0.9;
    expect(new GdColor(0.2, 0.4, 0.6).r).toBe(Math.fround(0.2));
  });
});

describe("P14 host port contracts", () => {
  it("supports extended memory file operations", () => {
    const host = createMemoryHost({ files: { "res://data.txt": "alpha\nbeta\n", "res://csv.txt": "\"a,b\",c\nplain\r\nlast" } });
    expect(host.fs.getSize("res://data.txt")).toBe(11);
    expect(host.fs.getSize("res://missing.txt")).toBe(-1);
    const handle = host.fs.open("res://data.txt", "read");
    expect(host.fs.isOpen(handle)).toBe(true);
    expect(host.fs.getPath(handle)).toBe("res://data.txt");
    expect(host.fs.getPathAbsolute(handle)).toBe("/data.txt");
    expect(host.fs.getLength(handle)).toBe(11);
    expect(host.fs.getPosition(handle)).toBe(0);
    expect(host.fs.eofReached(handle)).toBe(false);
    expect(host.fs.getError(handle)).toBe(0);
    expect(host.fs.readLine(handle)).toBe("alpha");
    expect(host.fs.getPosition(handle)).toBe(6);
    expect(host.fs.readLine(handle)).toBe("beta");
    expect(host.fs.readLine(handle)).toBe("");
    expect(host.fs.eofReached(handle)).toBe(true);
    expect(host.fs.getError(handle)).toBe(18);
    host.fs.seek(handle, 6);
    expect(host.fs.getPosition(handle)).toBe(6);
    expect(host.fs.eofReached(handle)).toBe(false);
    expect(host.fs.getError(handle)).toBe(18);
    expect(host.fs.getPosition(handle)).toBe(6);
    expect(host.fs.readAll(handle)).toBe("alpha\nbeta\n");
    expect(host.fs.getError(handle)).toBe(0);
    host.fs.seekEnd(handle, -3);
    expect(host.fs.getPosition(handle)).toBe(8);
    host.fs.seek(handle, 100);
    expect(host.fs.getPosition(handle)).toBe(100);
    expect(host.fs.readLine(handle)).toBe("");
    expect(host.fs.eofReached(handle)).toBe(true);
    host.fs.flush(handle);
    host.fs.close(handle);
    const csv = host.fs.open("res://csv.txt", "read");
    expect(host.fs.readCsvLine(csv, ",")).toEqual(["a,b", "c"]);
    expect(host.fs.readCsvLine(csv, ",")).toEqual(["plain"]);
    expect(host.fs.readCsvLine(csv, ",")).toEqual(["last"]);
    expect(host.fs.readCsvLine(csv, ",")).toEqual([""]);
    host.fs.close(csv);
  });

  it("writes lines, CSV and overwrites in read_write mode", () => {
    const host = createMemoryHost({ files: { "res://out.txt": "hello world" } });
    const raw = host.fs.open("res://out.txt", "read_write");
    expect(host.fs.getLength(raw)).toBe(11);
    host.fs.seek(raw, 6);
    host.fs.storeString(raw, "there");
    host.fs.close(raw);
    const reread = host.fs.open("res://out.txt", "read");
    expect(host.fs.readAll(reread)).toBe("hello there");
    host.fs.close(reread);
    const writer = host.fs.open("res://lines.txt", "write");
    expect(host.fs.storeLine(writer, "line1")).toBe(true);
    expect(host.fs.storeLine(writer, "")).toBe(true);
    expect(host.fs.storeCsvLine(writer, ["a", "b,c", 'd"e'], ",")).toBe(true);
    expect(host.fs.storeCsvLine(writer, ["x", "y"], ";")).toBe(true);
    expect(host.fs.storeCsvLine(writer, [], ",")).toBe(true);
    host.fs.close(writer);
    const lines = host.fs.open("res://lines.txt", "read");
    expect(host.fs.readLine(lines)).toBe("line1");
    expect(host.fs.readLine(lines)).toBe("");
    expect(host.fs.readCsvLine(lines, ",")).toEqual(["a", "b,c", 'd"e']);
    expect(host.fs.readCsvLine(lines, ";")).toEqual(["x", "y"]);
    expect(host.fs.readCsvLine(lines, ",")).toEqual([""]);
    host.fs.close(lines);
  });

  it("supports directory handles and error codes", () => {
    const host = createMemoryHost({
      files: {
        "res://dir/Alpha.txt": "a",
        "res://dir/beta.txt": "b",
        "res://dir/sub/nested.txt": "n",
      },
    });
    expect(host.fs.openDir("res://missing")).toBeNull();
    expect(host.fs.getDirOpenError()).toBe(31);
    const dir = host.fs.openDir("res://dir");
    expect(host.fs.getDirOpenError()).toBe(0);
    expect(host.fs.getCurrentDir(dir, true)).toBe("res://dir");
    expect(host.fs.currentIsDir(dir)).toBe(false);
    expect(host.fs.listFiles(dir)).toEqual(["Alpha.txt", "beta.txt"]);
    expect(host.fs.listDirs(dir)).toEqual(["sub"]);
    expect(host.fs.dirExists(dir, "sub")).toBe(true);
    expect(host.fs.dirFileExists(dir, "beta.txt")).toBe(true);
    expect(host.fs.makeDir(dir, "newdir")).toBe(0);
    expect(host.fs.makeDir(dir, "newdir")).toBe(32);
    expect(host.fs.makeDir(dir, "nope/child")).toBe(20);
    expect(host.fs.makeDirRecursive(dir, "a/b/c")).toBe(0);
    expect(host.fs.listDirs(dir)).toEqual(["a", "newdir", "sub"]);
    expect(host.fs.renameEntry(dir, "beta.txt", "renamed.txt")).toBe(0);
    expect(host.fs.dirFileExists(dir, "beta.txt")).toBe(false);
    expect(host.fs.dirFileExists(dir, "renamed.txt")).toBe(true);
    expect(host.fs.renameEntry(dir, "missing.txt", "x.txt")).toBe(1);
    expect(host.fs.removeEntry(dir, "renamed.txt")).toBe(0);
    expect(host.fs.removeEntry(dir, "a")).toBe(1);
    expect(host.fs.removeEntry(dir, "newdir")).toBe(0);
    expect(host.fs.removeEntry(dir, "zzz")).toBe(1);
  });

  it("injects OS info and enforces capabilities", () => {
    const host = createMemoryHost({
      osVersion: "10.0.1",
      osVersionAlias: "11 (build 1)",
      osDebugBuild: true,
      processorCount: 4,
      locale: "zh_CN",
      localeLanguage: "zh",
      tempDir: "C:/Temp",
      userDataDir: "C:/UserData",
      cacheDir: "C:/Cache",
      configDir: "C:/Config",
      systemDirs: { "0": "C:/Desktop" },
      features: ["windows", "pc"],
      timeZoneBias: 480,
      timeZoneName: "Asia/Shanghai",
      unixTime: 1700000000,
      ticksMsec: 1234,
      ticksUsec: 1234567,
    });
    expect(host.os.getVersion()).toBe("10.0.1");
    expect(host.os.getVersionAlias()).toBe("11 (build 1)");
    expect(host.os.isDebugBuild()).toBe(true);
    expect(host.os.getProcessorCount()).toBe(4);
    expect(host.os.getLocale()).toBe("zh_CN");
    expect(host.os.getLocaleLanguage()).toBe("zh");
    expect(host.os.getTempDir()).toBe("C:/Temp");
    expect(host.os.getUserDataDir()).toBe("C:/UserData");
    expect(host.os.getCacheDir()).toBe("C:/Cache");
    expect(host.os.getConfigDir()).toBe("C:/Config");
    expect(host.os.getSystemDir(0, true)).toBe("C:/Desktop");
    expect(host.os.getSystemDir(2, true)).toBe("");
    expect(host.os.hasFeature("windows")).toBe(true);
    expect(host.os.hasFeature("nope")).toBe(false);
    expect(host.os.timeZoneBias()).toBe(480);
    expect(host.os.ticksUsec()).toBe(1234567);
    const locked = createMemoryHost({ capabilities: { filesystem: false, environment: false, clock: false } });
    expect(() => locked.fs.openDir("res://")).toThrow(HostCapabilityError);
    expect(() => locked.fs.getSize("x")).toThrow(HostCapabilityError);
    expect(() => locked.os.getVersion()).toThrow(HostCapabilityError);
    expect(() => locked.os.hasFeature("x")).toThrow(HostCapabilityError);
    expect(() => locked.os.ticksUsec()).toThrow(HostCapabilityError);
    expect(() => locked.os.timeZoneBias()).toThrow(HostCapabilityError);
  });

  it("converts Time values like Godot", () => {
    const dict = new GdDict(
      [
        ["year", 2024],
        ["month", 2],
        ["day", 29],
        ["hour", 12],
        ["minute", 30],
        ["second", 45],
      ],
      "int",
    );
    const unix = gdTimeUnixFromDatetimeDict(dict);
    expect(unix).toBe(1709209845);
    expect(gdTimeDatetimeDictFromUnix(unix).toPrintString()).toBe(
      '{ "year": 2024, "month": 2, "day": 29, "weekday": 4, "hour": 12, "minute": 30, "second": 45 }',
    );
    expect(gdTimeTimeDictFromUnix(unix).toPrintString()).toBe('{ "hour": 12, "minute": 30, "second": 45 }');
    expect(gdTimeDateStringFromUnix(unix)).toBe("2024-02-29");
    expect(gdTimeTimeStringFromUnix(unix)).toBe("12:30:45");
    expect(gdTimeDatetimeStringFromUnix(unix, false)).toBe("2024-02-29T12:30:45");
    expect(gdTimeDatetimeStringFromUnix(unix, true)).toBe("2024-02-29 12:30:45");
    expect(gdTimeUnixFromDatetimeDict(new GdDict([["month", 1], ["day", 2]], "int"))).toBe(86400);
    expect(gdTimeDatetimeDictFromUnix(-1).toPrintString()).toBe(
      '{ "year": 1969, "month": 12, "day": 31, "weekday": 3, "hour": 23, "minute": 59, "second": 59 }',
    );
    expect(gdTimeDateStringFromUnix(-86400)).toBe("1969-12-31");
    expect(gdTimeTimeStringFromUnix(-1)).toBe("23:59:59");
  });

  it("serves system Time values from HostConfig", () => {
    const host = createMemoryHost({ unixTime: 1700000000, timeZoneBias: 480, timeZoneName: "Asia/Shanghai" });
    expect(gdTimeDatetimeDictFromSystem(host, true).toPrintString()).toBe(
      '{ "year": 2023, "month": 11, "day": 14, "weekday": 2, "hour": 22, "minute": 13, "second": 20, "dst": false }',
    );
    expect(gdTimeDatetimeDictFromSystem(host, false).toPrintString()).toBe(
      '{ "year": 2023, "month": 11, "day": 15, "weekday": 3, "hour": 6, "minute": 13, "second": 20, "dst": false }',
    );
    expect(gdTimeDateStringFromSystem(host, true)).toBe("2023-11-14");
    expect(gdTimeZoneFromSystem(host).toPrintString()).toBe('{ "bias": 480, "name": "Asia/Shanghai" }');
  });

  it("keeps the Node adapter filesystem in sync with the memory host", () => {
    const root = mkdtempSync(path.join(tmpdir(), "gds2js-p14-"));
    try {
      const host = createNodeHost({ root });
      const writer = host.fs.open("res://note.txt", "write");
      host.fs.storeLine(writer, "one");
      host.fs.close(writer);
      expect(host.fs.getSize("res://note.txt")).toBe(4);
      const reader = host.fs.open("res://note.txt", "read");
      expect(host.fs.readLine(reader)).toBe("one");
      host.fs.close(reader);
      expect(host.fs.makeDirRecursive(host.fs.openDir("res://"), "sub/deep")).toBe(0);
      expect(host.fs.dirExists(host.fs.openDir("res://"), "sub/deep")).toBe(true);
      expect(host.os.getVersion().length).toBeGreaterThan(0);
      expect(host.os.getProcessorCount()).toBeGreaterThanOrEqual(1);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("P15 stdlib leftovers contracts", () => {
  it("supports PackedInt64Array and PackedFloat64Array", () => {
    const ints = new GdPackedInt64Array([3, 1, 2, 1]);
    ints.sort();
    expect(ints.toPrintString()).toBe("[1, 1, 2, 3]");
    expect(ints.bsearch(2)).toBe(2);
    expect(ints.bsearch(2, false)).toBe(3);
    ints.append(4);
    ints.appendArray(new GdPackedInt64Array([5, 6]));
    expect(ints.size()).toBe(7);
    expect(ints.toByteArray().values()).toEqual([
      1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0,
      5, 0, 0, 0, 0, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0,
    ]);
    expect(new GdPackedInt64Array([-1, 4294967296]).toByteArray().values()).toEqual([
      255, 255, 255, 255, 255, 255, 255, 255, 0, 0, 0, 0, 1, 0, 0, 0,
    ]);
    expect(new GdPackedInt64Array([1.9, -2.9]).values()).toEqual([1, -2]);
    expect(() => new GdPackedInt64Array([Math.pow(2, 60)])).toThrow(RangeError);
    const floats = new GdPackedFloat64Array([1, 2.5]);
    expect(floats.toPrintString()).toBe("[1.0, 2.5]");
    expect(floats.concat(new GdPackedFloat64Array([3])).toPrintString()).toBe("[1.0, 2.5, 3.0]");
    expect(floats.equals(new GdPackedFloat64Array([1.0, 2.5]))).toBe(true);
    expect(new GdPackedFloat64Array([1.5, -2.0]).toByteArray().values()).toEqual([
      0, 0, 0, 0, 0, 0, 248, 63, 0, 0, 0, 0, 0, 0, 0, 192,
    ]);
    expect(floats.slice(-1).toPrintString()).toBe("[2.5]");
  });

  it("supports String extension helpers", () => {
    expect(gdStringJoin("|", ["a", "b", "c"])).toBe("a|b|c");
    expect(gdStringJoin("", ["a", "b"])).toBe("ab");
    expect(gdStringJoin("|", [])).toBe("");
    expect(gdStringSplitFloats("1,2.5,-3.25,1e2", ",")).toEqual([1, 2.5, -3.25, 100]);
    expect(gdStringSplitFloats("", ",")).toEqual([]);
    expect(gdStringSplitFloats("1,,2", ",")).toEqual([1, 0, 2]);
    expect(gdStringSplitFloats("1,,2", ",", false)).toEqual([1, 2]);
    expect(gdStringSplitFloats("a::b::", "::")).toEqual([0, 0, 0]);
    expect(() => gdStringSplitFloats("a", "")).toThrow(RangeError);
    expect(gdStringHexDecode("414243")).toEqual([65, 66, 67]);
    expect(gdStringHexDecode("0aFF")).toEqual([10, 255]);
    expect(gdStringHexDecode("zz")).toEqual([]);
    expect(gdStringHexDecode("414")).toEqual([]);
    expect(gdStringToUtf8Buffer("héllo")).toEqual([104, 195, 169, 108, 108, 111]);
    expect(gdStringToUtf8Buffer("")).toEqual([]);
    expect(gdStringUriEncode("a b/c?d=e&f=g#h")).toBe("a%20b%2Fc%3Fd%3De%26f%3Dg%23h");
    expect(gdStringUriEncode("hello_world-1.2~3+4%5")).toBe("hello_world-1.2~3%2B4%255");
    expect(gdStringUriEncode("中文")).toBe("%E4%B8%AD%E6%96%87");
    expect(gdStringUriDecode("a%20b%2Fc%3Fd%E4%B8%AD")).toBe("a b/c?d中");
    expect(gdStringUriDecode("bad%zz")).toBe("bad%zz");
    expect(gdStringUriDecode("a+b")).toBe("a b");
  });

  it("supports Array search, custom sort and RNG helpers", () => {
    const array = new GdArray([10, 20, 20, 30, 40], "int");
    expect(array.bsearch(20)).toBe(1);
    expect(array.bsearch(20, false)).toBe(3);
    expect(array.bsearch(5)).toBe(0);
    expect(array.bsearch(50)).toBe(5);
    expect(array.bsearchCustom(20, (left, right) => Number(left) < Number(right))).toBe(1);
    const descending = new GdArray([3, 1, 4, 1, 5, 9, 2], "int");
    descending.sortCustom((left, right) => Number(left) > Number(right));
    expect(descending.toPrintString()).toBe("[9, 5, 4, 3, 2, 1, 1]");
    const values = new GdArray([1, 2, 3, 4, 5, 6], "int");
    gdSeed(12345);
    expect([values.pickRandom(), values.pickRandom(), values.pickRandom()]).toEqual([3, 2, 4]);
    gdSeed(12345);
    values.shuffle();
    expect(values.toPrintString()).toBe("[5, 1, 4, 2, 6, 3]");
    const empty = new GdArray([], "int");
    empty.shuffle();
    expect(() => empty.pickRandom()).toThrow(RangeError);
  });

  it("supports Dictionary get_or_add, merged, recursive_equal and duplicate_deep", () => {
    const dict = new GdDict([["a", 1], ["b", 2]], "int");
    expect(dict.getOrAdd("a", 9)).toBe(1);
    expect(dict.getOrAdd("c", 5)).toBe(5);
    expect(dict.toPrintString()).toBe('{ "a": 1, "b": 2, "c": 5 }');
    const other = new GdDict([["b", 20], ["d", 4]], "int");
    expect(dict.merged(other).toPrintString()).toBe('{ "a": 1, "b": 2, "c": 5, "d": 4 }');
    expect(dict.merged(other, true).toPrintString()).toBe('{ "a": 1, "b": 20, "c": 5, "d": 4 }');
    expect(dict.toPrintString()).toBe('{ "a": 1, "b": 2, "c": 5 }');
    expect(dict.recursiveEqual(new GdDict([["a", 1], ["b", 2], ["c", 5]], "int"), 5)).toBe(true);
    expect(dict.recursiveEqual(other, 5)).toBe(false);
    const deep = dict.duplicateDeep(2);
    expect(deep.toPrintString()).toBe('{ "a": 1, "b": 2, "c": 5 }');
    expect(deep.getOrAdd("z", 9)).toBe(9);
    expect(dict.has("z")).toBe(false);
  });
});

describe("P16 Vector4 contracts", () => {
  it("supports Vector4 and Vector4i operations", () => {
    const v = new GdVector4(1.5, -2.25, 3.0, 4.25);
    expect(v.toPrintString()).toBe("(1.5, -2.25, 3.0, 4.25)");
    expect(v.add(new GdVector4(1, 1, 1, 1)).toPrintString()).toBe("(2.5, -1.25, 4.0, 5.25)");
    expect(v.scale(2).toPrintString()).toBe("(3.0, -4.5, 6.0, 8.5)");
    expect(v.negate().toPrintString()).toBe("(-1.5, 2.25, -3.0, -4.25)");
    expect(v.length()).toBe(Math.fround(Math.sqrt(v.lengthSquared())));
    expect(new GdVector4(3, 0, 0, 4).length()).toBe(5);
    expect(new GdVector4(1, 2, 3, 4).distanceTo(new GdVector4(1, 2, 3, 4))).toBe(0);
    expect(new GdVector4(1, 2, 3, 4).maxAxisIndex()).toBe(3);
    expect(new GdVector4(1, 2, 3, 4).minAxisIndex()).toBe(0);
    expect(new GdVector4(1, 1, 1, 1).maxAxisIndex()).toBe(0);
    expect(new GdVector4(1, 1, 1, 1).minAxisIndex()).toBe(3);
    expect(new GdVector4(2, 2, 1, 2).maxAxisIndex()).toBe(0);
    expect(new GdVector4(2, 2, 1, 2).minAxisIndex()).toBe(2);
    expect(new GdVector4(1, 2, 3, 4).snapped(new GdVector4(0.5, 0.5, 0.5, 0.5)).toPrintString()).toBe("(1.0, 2.0, 3.0, 4.0)");
    const vi = new GdVector4i(3, -4, 5, -6);
    expect(vi.toPrintString()).toBe("(3, -4, 5, -6)");
    expect(vi.add(new GdVector4i(1, 2, 3, 4)).toPrintString()).toBe("(4, -2, 8, -2)");
    expect(vi.divVec(new GdVector4i(2, 2, 2, 2)).toPrintString()).toBe("(1, -2, 2, -3)");
    expect(vi.scaleInt(2).toPrintString()).toBe("(6, -8, 10, -12)");
    expect(vi.scaleFloat(2).toPrintString()).toBe("(6.0, -8.0, 10.0, -12.0)");
    expect(vi.scaleFloat(0.5).toPrintString()).toBe("(1.5, -2.0, 2.5, -3.0)");
    expect(vi.clampi(0, 4).toPrintString()).toBe("(3, 0, 4, 0)");
    expect(new GdVector4(new GdVector4i(1, 2, 3, 4)).toPrintString()).toBe("(1.0, 2.0, 3.0, 4.0)");
    expect(new GdVector4i(new GdVector4(1.9, -2.9, 3.1, 4.9)).toPrintString()).toBe("(1, -2, 3, 4)");
    expect(new GdVector4i(1, 2, 3, 1).maxAxisIndex()).toBe(2);
    expect(new GdVector4i(1, 1, 3, 2).minAxisIndex()).toBe(1);
    expect(() => new GdVector4i(2147483647, 0, 0, 0).lengthSquared()).toThrow(RangeError);
    expect(() => vi.divInt(0)).toThrow(RangeError);
  });
});

describe("P17 Plane and Quaternion contracts", () => {
  it("supports Plane operations and value semantics", () => {
    expect(gdFormatFloat32Trim(4)).toBe("4");
    expect(gdFormatFloat32Trim(2.5)).toBe("2.5");
    expect(gdFormatFloat32Trim(-0.57735)).toBe("-0.57735");
    const p = new GdPlane(3, 4, 0, 10);
    expect(p.toPrintString()).toBe("[N: (3.0, 4.0, 0.0), D: 10]");
    expect(p.normal.toPrintString()).toBe("(3.0, 4.0, 0.0)");
    expect(p.distanceTo(new GdVector3(0, 0, 0))).toBe(-10);
    expect(p.getCenter().toPrintString()).toBe("(30.0, 40.0, 0.0)");
    expect(p.normalized().toPrintString()).toBe("[N: (0.6, 0.8, 0.0), D: 2]");
    expect(p.project(new GdVector3(9, 9, 9)).toPrintString()).toBe("(-150.0, -203.0, 9.0)");
    expect(p.hasPoint(new GdVector3(2, 1, 0))).toBe(true);
    expect(p.hasPoint(new GdVector3(2, 0, 0), 0.000001)).toBe(false);
    expect(p.isPointOver(new GdVector3(2, 0, 0))).toBe(false);
    expect(p.isPointOver(new GdVector3(2, 2, 0))).toBe(true);
    expect(new GdPlane(new GdVector3(0, 0, 1), new GdVector3(0, 0, 5)).toPrintString()).toBe("[N: (0.0, 0.0, 1.0), D: 5]");
    expect(new GdPlane(new GdVector3(1, 0, 0), new GdVector3(0, 1, 0), new GdVector3(0, 0, 1)).toPrintString()).toBe(
      "[N: (-0.57735, -0.57735, -0.57735), D: -0.57735]",
    );
    expect(new GdPlane(1, 2, 3, 4).negate().toPrintString()).toBe("[N: (-1.0, -2.0, -3.0), D: -4]");
    const copy = new GdPlane(p);
    expect(copy.equals(new GdPlane(3, 4, 0, 10))).toBe(true);
    expect(new GdPlane(1, 2, 3, 4).isEqualApprox(new GdPlane(1, 2, 3, 4.00001))).toBe(true);
    expect(p.isFinite()).toBe(true);
    expect(new GdPlane(new GdVector3(Infinity, 0, 0), 0).isFinite()).toBe(false);
    const normal = p.normal;
    normal.x = 8;
    expect(p.normal.toPrintString()).toBe("(3.0, 4.0, 0.0)");
    p.x = 5;
    expect(p.normal.toPrintString()).toBe("(5.0, 4.0, 0.0)");
  });

  it("supports Quaternion operations and rotations", () => {
    const identity = new GdQuaternion();
    expect(identity.toPrintString()).toBe("(0, 0, 0, 1)");
    const q = new GdQuaternion(new GdVector3(0, 1, 0), 1);
    expect(q.toPrintString()).toBe("(0, 0.479426, 0, 0.877583)");
    expect(q.length()).toBeCloseTo(1, 6);
    expect(q.isNormalized()).toBe(true);
    const q2 = new GdQuaternion(new GdVector3(1, 0, 0), new GdVector3(0, 1, 0));
    expect(q2.toPrintString()).toBe("(0, 0, 0.707107, 0.707107)");
    expect(q.mulVector(new GdVector3(1, 0, 0)).toPrintString()).toBe("(0.540302, 0.0, -0.841471)");
    expect(q.mulVectorInverse(new GdVector3(1, 0, 0)).toPrintString()).toBe("(0.540302, 0.0, 0.841471)");
    expect(new GdQuaternion(1, 2, 3, 4).normalized().toPrintString()).toBe("(0.182574, 0.365148, 0.547723, 0.730297)");
    expect(q.getAxis().toPrintString()).toBe("(0.0, 1.0, 0.0)");
    expect(q.getAngle()).toBe(1);
    expect(q.angleTo(new GdQuaternion(new GdVector3(0, 1, 0), 2))).toBe(1);
    expect(q.dot(new GdQuaternion(new GdVector3(0, 1, 0), 2))).toBeCloseTo(0.87758255, 6);
    expect(q.slerp(new GdQuaternion(new GdVector3(0, 1, 0), 2), 0.5).toPrintString()).toBe("(0, 0.681639, 0, 0.731689)");
    expect(q.mul(q).toPrintString()).toBe("(0, 0.841471, 0, 0.540302)");
    expect(q.divScalar(2).toPrintString()).toBe("(0, 0.239713, 0, 0.438791)");
    expect(q.inverse().toPrintString()).toBe("(0, -0.479426, 0, 0.877583)");
    expect(new GdQuaternion(1, 2, 3, 4).isFinite()).toBe(true);
    expect(new GdQuaternion(Number.NaN, 0, 0, 1).isFinite()).toBe(false);
  });
});

describe("P18 packed math array contracts", () => {
  it("supports PackedVector2Array and PackedVector3Array", () => {
    const v2 = new GdPackedVector2Array([new GdVector2(3, 1), new GdVector2(1, 2), new GdVector2(2, 0)]);
    expect(v2.toPrintString()).toBe("[(3.0, 1.0), (1.0, 2.0), (2.0, 0.0)]");
    expect(v2.size()).toBe(3);
    const first = v2.get(0);
    first.x = 99;
    expect(v2.get(0).toPrintString()).toBe("(3.0, 1.0)");
    v2.sort();
    expect(v2.toPrintString()).toBe("[(1.0, 2.0), (2.0, 0.0), (3.0, 1.0)]");
    expect(v2.bsearch(new GdVector2(1, 2))).toBe(0);
    expect(v2.bsearch(new GdVector2(1, 2), false)).toBe(1);
    expect(v2.bsearch(new GdVector2(9, 9))).toBe(3);
    const value = new GdVector2(5, 5);
    v2.append(value);
    value.x = 77;
    expect(v2.get(3).toPrintString()).toBe("(5.0, 5.0)");
    v2.appendArray(new GdPackedVector2Array([new GdVector2(6, 6)]));
    expect(v2.erase(new GdVector2(5, 5))).toBe(true);
    expect(v2.has(new GdVector2(6, 6))).toBe(true);
    expect(v2.count(new GdVector2(1, 2))).toBe(1);
    expect(v2.find(new GdVector2(6, 6))).toBe(3);
    expect(v2.slice(1, 3).toPrintString()).toBe("[(2.0, 0.0), (3.0, 1.0)]");
    expect(v2.slice(-2).toPrintString()).toBe("[(3.0, 1.0), (6.0, 6.0)]");
    expect(new GdPackedVector2Array([new GdVector2(1, 2), new GdVector2(-3, 4)]).toByteArray().values()).toEqual([
      0, 0, 128, 63, 0, 0, 0, 64, 0, 0, 64, 192, 0, 0, 128, 64,
    ]);
    const defaults = new GdPackedVector2Array();
    defaults.resize(2);
    expect(defaults.toPrintString()).toBe("[(0.0, 0.0), (0.0, 0.0)]");
    expect(new GdPackedVector2Array([new GdVector2(1, 2)]).equals(new GdPackedVector2Array([new GdVector2(1, 2)]))).toBe(true);
    const v3 = new GdPackedVector3Array([new GdVector3(1, 2, 3)]);
    expect(v3.concat(new GdPackedVector3Array([new GdVector3(4, 5, 6)])).toPrintString()).toBe(
      "[(1.0, 2.0, 3.0), (4.0, 5.0, 6.0)]",
    );
    expect(v3.toByteArray().values()).toEqual([0, 0, 128, 63, 0, 0, 0, 64, 0, 0, 64, 64]);
    const sorted3 = new GdPackedVector3Array([new GdVector3(3, 1, 2), new GdVector3(1, 2, 3), new GdVector3(1, 1, 5)]);
    sorted3.sort();
    expect(sorted3.toPrintString()).toBe("[(1.0, 1.0, 5.0), (1.0, 2.0, 3.0), (3.0, 1.0, 2.0)]");
  });

  it("supports PackedVector4Array and PackedColorArray", () => {
    const v4 = new GdPackedVector4Array([new GdVector4(1, 2, 3, 4)]);
    expect(v4.toPrintString()).toBe("[(1.0, 2.0, 3.0, 4.0)]");
    expect(v4.toByteArray().values()).toEqual([0, 0, 128, 63, 0, 0, 0, 64, 0, 0, 64, 64, 0, 0, 128, 64]);
    const z4 = new GdPackedVector4Array();
    z4.resize(2);
    expect(z4.toPrintString()).toBe("[(0.0, 0.0, 0.0, 0.0), (0.0, 0.0, 0.0, 0.0)]");
    const c = new GdPackedColorArray([new GdColor(1, 0.5, 0, 1)]);
    expect(c.toPrintString()).toBe("[(1.0, 0.5, 0.0, 1.0)]");
    expect(c.toByteArray().values()).toEqual([0, 0, 128, 63, 0, 0, 0, 63, 0, 0, 0, 0, 0, 0, 128, 63]);
    const zc = new GdPackedColorArray();
    zc.resize(2);
    expect(zc.toPrintString()).toBe("[(0.0, 0.0, 0.0, 1.0), (0.0, 0.0, 0.0, 1.0)]");
    const colors = new GdPackedColorArray([
      new GdColor(0.5, 0.2, 0, 1),
      new GdColor(0.5, 0.1, 0, 1),
      new GdColor(0.5, 0.1, 0.5, 1),
      new GdColor(0.5, 0.1, 0.5, 0.5),
    ]);
    colors.sort();
    expect(colors.toPrintString()).toBe(
      "[(0.5, 0.1, 0.0, 1.0), (0.5, 0.1, 0.5, 0.5), (0.5, 0.1, 0.5, 1.0), (0.5, 0.2, 0.0, 1.0)]",
    );
    expect(colors.bsearch(new GdColor(0.5, 0.1, 0.5, 1))).toBe(2);
    expect(colors.bsearch(new GdColor(0.5, 0.1, 0.5, 1), false)).toBe(3);
    const el = colors.get(0);
    el.r = 0;
    expect(colors.get(0).toPrintString()).toBe("(0.5, 0.1, 0.0, 1.0)");
  });
});

describe("P19 hash contracts", () => {
  it("computes MD5, SHA1 and SHA256 like Godot", () => {
    expect(gdStringMd5Text("")).toBe("d41d8cd98f00b204e9800998ecf8427e");
    expect(gdStringMd5Text("abc")).toBe("900150983cd24fb0d6963f7d28e17f72");
    expect(gdStringMd5Text("hello world")).toBe("5eb63bbbe01eeed093cb22bb8f5acdc3");
    expect(gdStringMd5Text("héllo 中文")).toBe("62d47f4fce7b559706ce968eff013965");
    expect(gdStringMd5Bytes("abc")).toEqual([144, 1, 80, 152, 60, 210, 79, 176, 214, 150, 63, 125, 40, 225, 127, 114]);
    expect(gdStringSha1Text("")).toBe("da39a3ee5e6b4b0d3255bfef95601890afd80709");
    expect(gdStringSha1Text("abc")).toBe("a9993e364706816aba3e25717850c26c9cd0d89d");
    expect(gdStringSha1Bytes("abc")).toEqual([169, 153, 62, 54, 71, 6, 129, 106, 186, 62, 37, 113, 120, 80, 194, 108, 156, 208, 216, 157]);
    expect(gdStringSha256Text("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    expect(gdStringSha256Text("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(gdStringSha256Bytes("abc")).toEqual([
      186, 120, 22, 191, 143, 1, 207, 234, 65, 65, 64, 222, 93, 174, 34, 35, 176, 3, 97, 163, 150, 23, 122, 156, 180, 16, 255, 97, 242, 0,
      21, 173,
    ]);
    const long = "0123456789".repeat(13);
    expect(gdStringMd5Text(long)).toBe("a328d4ed33e094acb4f9835d4719c34c");
    expect(gdStringSha1Text(long)).toBe("032a5a330784f785f551d399c6d72e3f5104d7de");
    expect(gdStringSha256Text(long)).toBe("426f26da928927a3520b61ade620dc7c69ed4d315425929fa04d9a993a22a0f3");
  });

  it("hashes host files through the filesystem port", () => {
    const host = createMemoryHost({
      files: {
        "res://a.txt": "hello world",
        "res://empty.txt": "",
        "res://utf.txt": "héllo 中文\n",
      },
    });
    expect(gdFileMd5Text(host, "res://a.txt")).toBe("5eb63bbbe01eeed093cb22bb8f5acdc3");
    expect(gdFileMd5Text(host, "res://empty.txt")).toBe("d41d8cd98f00b204e9800998ecf8427e");
    expect(gdFileSha256Text(host, "res://a.txt")).toBe("b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9");
    expect(gdFileSha256Text(host, "res://utf.txt")).toBe(gdStringSha256Text("héllo 中文\n"));
    expect(gdFileMd5Text(host, "res://missing.txt")).toBe("");
  });
});

describe("P20 String.format contracts", () => {
  it("formats arrays and dictionaries like Godot", () => {
    const strs = new GdArray(["a", "b", "c"], "String");
    expect(gdStringFormat("{0} {1} {2}", strs)).toBe("a b c");
    expect(gdStringFormat("{} {} {}", strs, "{}")).toBe("a b c");
    expect(gdStringFormat("[{_}]", strs, "[{_}]")).toBe("[{_}]");
    expect(gdStringFormat("[{0}]", strs, "[{_}]")).toBe("a");
    expect(gdStringFormat("{2}-{0}", strs)).toBe("c-a");
    expect(gdStringFormat("no placeholder", strs)).toBe("no placeholder");
    const ints = new GdArray([2, -7], "int");
    expect(gdStringFormat("int {0} {1}", ints)).toBe("int 2 -7");
    const floats = new GdArray([0.1, 2.0, -1.5, 1000000.0], "float");
    expect(gdStringFormat("{0} {1} {2} {3}", floats)).toBe("0.1 2.0 -1.5 1000000.0");
    const bools = new GdArray([true, false], "bool");
    expect(gdStringFormat("{0} {1}", bools)).toBe("true false");
    const names = new GdDict([["name", "Bob"], ["city", "Tokyo"]], "String");
    expect(gdStringFormat("hi {name} in {city} / {name}", names)).toBe("hi Bob in Tokyo / Bob");
    expect(gdStringFormat("custom {a}", names, "[{_}]")).toBe("custom {a}");
    const nums = new GdDict([["x", 7], ["y", 30]], "int");
    expect(gdStringFormat("{x}/{y} no {z}", nums)).toBe("7/30 no {z}");
    const fnums = new GdDict([["v", 2.5], ["w", 2.0]], "float");
    expect(gdStringFormat("{v}|{w}", fnums)).toBe("2.5|2.0");
    const intKeys = new GdDict([[0, "zero"], [1, "one"]], "String");
    expect(gdStringFormat("{0}-{1}", intKeys)).toBe("zero-one");
    const single = new GdArray(["z"], "String");
    expect(gdStringFormat("{0}", single)).toBe("z");
    expect(gdStringFormat("{0}", single, "{}")).toBe("{0}");
  });
});

describe("P21 String encoding contracts", () => {
  it("hashes and encodes strings like Godot", () => {
    expect(gdStringHash("")).toBe(5381);
    expect(gdStringHash("abc")).toBe(193485963);
    expect(gdStringHash("hello world")).toBe(894552257);
    expect(gdStringHash("héllo 中文")).toBe(2315938545);
    expect(gdStringHash("a")).toBe(177670);
    expect(gdStringHash("ab")).toBe(5863208);
    expect(gdStringHash("😀")).toBe(306085);
    expect(gdStringToAsciiBuffer("abc")).toEqual([97, 98, 99]);
    expect(gdStringToAsciiBuffer("héllo")).toEqual([104, 32, 108, 108, 111]);
    expect(gdStringToAsciiBuffer("")).toEqual([]);
    expect(gdStringToUtf16Buffer("abc")).toEqual([97, 0, 98, 0, 99, 0]);
    expect(gdStringToUtf16Buffer("héllo")).toEqual([104, 0, 233, 0, 108, 0, 108, 0, 111, 0]);
    expect(gdStringToUtf16Buffer("😀")).toEqual([61, 216, 0, 222]);
    expect(gdStringToUtf16Buffer("")).toEqual([]);
    expect(gdStringToUtf32Buffer("abc")).toEqual([97, 0, 0, 0, 98, 0, 0, 0, 99, 0, 0, 0]);
    expect(gdStringToUtf32Buffer("héllo")).toEqual([104, 0, 0, 0, 233, 0, 0, 0, 108, 0, 0, 0, 108, 0, 0, 0, 111, 0, 0, 0]);
    expect(gdStringToUtf32Buffer("😀")).toEqual([0, 246, 1, 0]);
    expect(gdStringToUtf32Buffer("")).toEqual([]);
    expect(gdStringHexToInt("ff")).toBe(255);
    expect(gdStringHexToInt("0xFF")).toBe(255);
    expect(gdStringHexToInt("-0x10")).toBe(-16);
    expect(gdStringHexToInt("10")).toBe(16);
    expect(gdStringHexToInt("aBc")).toBe(2748);
    expect(gdStringHexToInt("-aBc")).toBe(-2748);
    expect(gdStringHexToInt("")).toBe(0);
    expect(gdStringHexToInt("zz")).toBe(0);
    expect(gdStringBinToInt("1010")).toBe(10);
    expect(gdStringBinToInt("0b101")).toBe(5);
    expect(gdStringBinToInt("-0B11")).toBe(-3);
    expect(gdStringBinToInt("0")).toBe(0);
    expect(gdStringBinToInt("")).toBe(0);
    expect(gdStringBinToInt("102")).toBe(0);
    expect(gdStringIsValidHexNumber("ff")).toBe(true);
    expect(gdStringIsValidHexNumber("0xff")).toBe(false);
    expect(gdStringIsValidHexNumber("0xff", true)).toBe(true);
    expect(gdStringIsValidHexNumber("ff", true)).toBe(false);
    expect(gdStringIsValidHexNumber("-1a")).toBe(true);
    expect(gdStringIsValidHexNumber("+1a")).toBe(true);
    expect(gdStringIsValidHexNumber("")).toBe(false);
    expect(gdStringIsValidHexNumber("gg")).toBe(false);
    expect(gdStringIsValidHexNumber("-")).toBe(false);
    expect(gdStringIsValidHexNumber("0Xff", true)).toBe(false);
  });
});

describe("P22 vector higher method contracts", () => {
  it("supports dot, cross, normalized, approx checks and scalar variants", () => {
    const v2 = new GdVector2(3, 4);
    expect(v2.dot(new GdVector2(1, 2))).toBe(11);
    expect(v2.cross(new GdVector2(1, 2))).toBe(2);
    expect(v2.normalized().toPrintString()).toBe("(0.6, 0.8)");
    expect(v2.isNormalized()).toBe(false);
    expect(new GdVector2(1, 0).isNormalized()).toBe(true);
    expect(v2.isEqualApprox(new GdVector2(3.000001, 4))).toBe(true);
    expect(v2.isFinite()).toBe(true);
    expect(new GdVector2(0, 0).isZeroApprox()).toBe(true);
    expect(v2.lerp(new GdVector2(5, 0), 0.25).toPrintString()).toBe("(3.5, 3.0)");
    expect(v2.clampf(0, 3.5).toPrintString()).toBe("(3.0, 3.5)");
    expect(v2.maxf(2).toPrintString()).toBe("(3.0, 4.0)");
    expect(v2.minf(2).toPrintString()).toBe("(2.0, 2.0)");
    expect(new GdVector2(2.3, -2.7).snappedf(0.5).toPrintString()).toBe("(2.5, -2.5)");
    const v3 = new GdVector3(1, 2, 3);
    expect(v3.dot(new GdVector3(4, -5, 6))).toBe(12);
    expect(v3.cross(new GdVector3(4, -5, 6)).toPrintString()).toBe("(27.0, 6.0, -13.0)");
    expect(v3.normalized().length()).toBeCloseTo(1, 6);
    expect(v3.isNormalized()).toBe(false);
    expect(new GdVector3(1, 0, 0).isNormalized()).toBe(true);
    expect(v3.lerp(new GdVector3(2, 4, 6), 0.5).toPrintString()).toBe("(1.5, 3.0, 4.5)");
    expect(v3.clampf(0, 2.5).toPrintString()).toBe("(1.0, 2.0, 2.5)");
    expect(new GdVector3(0, 0, 0).isZeroApprox()).toBe(true);
    expect(new GdVector3(Number.NaN, 0, 0).isFinite()).toBe(false);
    const v4 = new GdVector4(1, 2, 3, 4);
    expect(v4.dot(new GdVector4(4, -5, 6, 1))).toBe(16);
    expect(v4.normalized().length()).toBeCloseTo(1, 6);
    expect(v4.isNormalized()).toBe(false);
    expect(new GdVector4(1, 0, 0, 0).isNormalized()).toBe(true);
    expect(v4.lerp(new GdVector4(2, 4, 6, 8), 0.25).toPrintString()).toBe("(1.25, 2.5, 3.75, 5.0)");
    expect(v4.clampf(0, 2.5).toPrintString()).toBe("(1.0, 2.0, 2.5, 2.5)");
    expect(new GdVector4(2.3, -2.7, 1.2, 0.3).snappedf(0.5).toPrintString()).toBe("(2.5, -2.5, 1.0, 0.5)");
  });
});

describe("P23 String case and validator contracts", () => {
  it("converts case like Godot", () => {
    expect(gdStringToSnakeCase("hello world")).toBe("hello_world");
    expect(gdStringToKebabCase("Hello World")).toBe("hello-world");
    expect(gdStringToCamelCase("helloWorldTest")).toBe("helloWorldTest");
    expect(gdStringToPascalCase("HTTPServer2Test")).toBe("HttpServer2Test");
    expect(gdStringToCamelCase("XMLHttpRequest")).toBe("xmlHttpRequest");
    expect(gdStringToSnakeCase("foo_bar-baz")).toBe("foo_bar_baz");
    expect(gdStringToSnakeCase("  spaced  out  ")).toBe("__spaced__out__");
    expect(gdStringToCamelCase("  spaced  out  ")).toBe("spacedOut");
    expect(gdStringToPascalCase("  spaced  out  ")).toBe("SpacedOut");
    expect(gdStringCapitalize("  spaced  out  ")).toBe("Spaced Out");
    expect(gdStringSnakeCaseEmpty()).toBe("");
  });

  it("validates ints and floats and encodes wchar buffers", () => {
    expect(gdStringIsValidInt("123")).toBe(true);
    expect(gdStringIsValidInt("-45")).toBe(true);
    expect(gdStringIsValidInt("+7")).toBe(true);
    expect(gdStringIsValidInt("1.2")).toBe(false);
    expect(gdStringIsValidInt("abc")).toBe(false);
    expect(gdStringIsValidInt("")).toBe(false);
    expect(gdStringIsValidInt("-")).toBe(false);
    expect(gdStringIsValidInt("+")).toBe(false);
    expect(gdStringIsValidInt("12a")).toBe(false);
    expect(gdStringIsValidFloat("1.5")).toBe(true);
    expect(gdStringIsValidFloat("-1.5e3")).toBe(true);
    expect(gdStringIsValidFloat("1e-3")).toBe(true);
    expect(gdStringIsValidFloat("1E+3")).toBe(true);
    expect(gdStringIsValidFloat(".5")).toBe(true);
    expect(gdStringIsValidFloat("5.")).toBe(true);
    expect(gdStringIsValidFloat(".")).toBe(false);
    expect(gdStringIsValidFloat("e3")).toBe(false);
    expect(gdStringIsValidFloat("1e")).toBe(true);
    expect(gdStringIsValidFloat("1.2.3")).toBe(false);
    expect(gdStringIsValidFloat("")).toBe(false);
    expect(gdStringIsValidFloat("1e1.5")).toBe(false);
    expect(gdStringToWcharBuffer("abc")).toEqual([97, 0, 98, 0, 99, 0]);
    expect(gdStringToWcharBuffer("héllo")).toEqual([104, 0, 233, 0, 108, 0, 108, 0, 111, 0]);
    expect(gdStringToWcharBuffer("😀")).toEqual([61, 216, 0, 222]);
    expect(gdStringToWcharBuffer("")).toEqual([]);
  });
});

function gdStringSnakeCaseEmpty(): string {
  return gdStringToSnakeCase("");
}

describe("P24 vector geometry contracts", () => {
  it("supports rounding, direction, angles and reflection helpers", () => {
    const v2 = new GdVector2(3.5, -2.5);
    expect(v2.floor().toPrintString()).toBe("(3.0, -3.0)");
    expect(v2.ceil().toPrintString()).toBe("(4.0, -2.0)");
    expect(v2.round().toPrintString()).toBe("(4.0, -3.0)");
    expect(new GdVector2(-2.5, 2.5).round().toPrintString()).toBe("(-3.0, 3.0)");
    expect(v2.directionTo(new GdVector2(0, 0)).toPrintString()).toBe("(-0.813733, 0.581238)");
    expect(v2.directionTo(v2).toPrintString()).toBe("(0.0, 0.0)");
    expect(v2.angle()).toBe(Math.fround(Math.atan2(-2.5, 3.5)));
    expect(new GdVector2(1, 1).angleTo(new GdVector2(0, 1))).toBe(Math.fround(Math.PI / 4));
    expect(new GdVector2(1, 0).angleToPoint(new GdVector2(0, 1))).toBe(Math.fround(Math.atan2(1, -1)));
    expect(new GdVector2(3, 4).aspect()).toBe(0.75);
    expect(new GdVector2(1, 2).orthogonal().toPrintString()).toBe("(2.0, -1.0)");
    expect(new GdVector2(1, 0).rotated(0.5).toPrintString()).toBe("(0.877583, 0.479426)");
    expect(new GdVector2(1, -1).reflect(new GdVector2(0, 1)).toPrintString()).toBe("(-1.0, -1.0)");
    expect(new GdVector2(1, 2).project(new GdVector2(2, 1)).toPrintString()).toBe("(1.6, 0.8)");
    expect(new GdVector2(1, 2).slide(new GdVector2(0, 1)).toPrintString()).toBe("(1.0, 0.0)");
    expect(new GdVector2(1, 2).bounce(new GdVector2(0, 1)).toPrintString()).toBe("(1.0, -2.0)");
    expect(new GdVector2(3, 4).limitLength().toPrintString()).toBe("(0.6, 0.8)");
    expect(new GdVector2(3, 4).limitLength(2).toPrintString()).toBe("(1.2, 1.6)");
    expect(new GdVector2(3, 4).limitLength(10).toPrintString()).toBe("(3.0, 4.0)");
    expect(new GdVector2(0, 0).moveToward(new GdVector2(3, 4), 2).toPrintString()).toBe("(1.2, 1.6)");
    expect(new GdVector2(0, 0).moveToward(new GdVector2(3, 4), 10).toPrintString()).toBe("(3.0, 4.0)");
    expect(new GdVector2(-1.5, 2.5).posmod(1).toPrintString()).toBe("(0.5, 0.5)");
    expect(new GdVector2(-1.5, 2.5).posmodv(new GdVector2(1, 2)).toPrintString()).toBe("(0.5, 0.5)");
    const v3 = new GdVector3(1.5, -2.5, 3.5);
    expect(v3.floor().toPrintString()).toBe("(1.0, -3.0, 3.0)");
    expect(v3.round().toPrintString()).toBe("(2.0, -3.0, 4.0)");
    expect(v3.inverse().toPrintString()).toBe("(0.666667, -0.4, 0.285714)");
    expect(new GdVector3(1, 0, 0).angleTo(new GdVector3(0, 1, 0))).toBe(Math.fround(Math.PI / 2));
    expect(new GdVector3(1, 0, 0).signedAngleTo(new GdVector3(0, 1, 0), new GdVector3(0, 0, 1))).toBe(Math.fround(Math.PI / 2));
    expect(new GdVector3(1, 0, 0).signedAngleTo(new GdVector3(0, 1, 0), new GdVector3(0, 0, -1))).toBe(-Math.fround(Math.PI / 2));
    expect(new GdVector3(1, 2, 3).project(new GdVector3(0, 0, 2)).toPrintString()).toBe("(0.0, 0.0, 3.0)");
    expect(new GdVector3(1, 2, 3).slide(new GdVector3(0, 0, 1)).toPrintString()).toBe("(1.0, 2.0, 0.0)");
    expect(new GdVector3(1, 2, 3).bounce(new GdVector3(0, 0, 1)).toPrintString()).toBe("(1.0, 2.0, -3.0)");
    expect(new GdVector3(-1.5, 2.5, -3.5).posmod(1).toPrintString()).toBe("(0.5, 0.5, 0.5)");
    const v4 = new GdVector4(1.5, -2.5, 3.5, -0.5);
    expect(v4.round().toPrintString()).toBe("(2.0, -3.0, 4.0, -1.0)");
    expect(v4.inverse().toPrintString()).toBe("(0.666667, -0.4, 0.285714, -2.0)");
    expect(new GdVector4(-1.5, 2.5, -3.5, 4.5).posmod(1).toPrintString()).toBe("(0.5, 0.5, 0.5, 0.5)");
  });
});

describe("P25 quaternion extras contracts", () => {
  it("supports log, exp, slerpni and fromEuler", () => {
    const q = new GdQuaternion(1, 2, 3, 4).normalized();
    const logged = q.log();
    expect(logged.toPrintString()).toBe("(0.401982, 0.803965, 1.205947, 0)");
    expect(logged.exp().toPrintString()).toBe("(0.182574, 0.365148, 0.547723, 0.730297)");
    expect(new GdQuaternion(0, 0, 0, 5).exp().toPrintString()).toBe("(0, 0, 0, 1)");
    expect(new GdQuaternion(0.1, 0.2, 0.3, 0).exp().toPrintString()).toBe("(0.049709, 0.099418, 0.149127, 0.982551)");
    const a = new GdQuaternion(new GdVector3(1, 0, 0), 0.5);
    const b = new GdQuaternion(new GdVector3(0, 1, 0), 1.2);
    expect(a.slerpni(b, 0.25).toPrintString()).toBe("(0.19138, 0.15076, 0, 0.969869)");
    expect(a.slerpni(b, 0.75).toPrintString()).toBe("(0.066057, 0.43678, 0, 0.89714)");
    expect(a.slerpni(a, 0.5).toPrintString()).toBe("(0.247404, 0, 0, 0.968912)");
    expect(a.slerpni(a.negate(), 0.5).toPrintString()).toBe("(0.247404, 0, 0, 0.968912)");
    expect(gdQuaternionFromEuler(new GdVector3(0.3, 0.5, 0.7)).toPrintString()).toBe("(0.219896, 0.180146, 0.293777, 0.912627)");
    expect(gdQuaternionFromEuler(new GdVector3(0, 0, 0)).toPrintString()).toBe("(0, 0, 0, 1)");
    expect(gdQuaternionFromEuler(new GdVector3(1, -0.4, 2)).toPrintString()).toBe("(0.107162, -0.489582, 0.775202, 0.384561)");
  });
});

describe("P26 vector interpolation contracts", () => {
  it("supports slerp, cubic, bezier, axis rotation and fromAngle", () => {
    expect(gdVector2FromAngle(0.5).toPrintString()).toBe("(0.877583, 0.479426)");
    expect(gdVector2FromAngle(0).toPrintString()).toBe("(1.0, 0.0)");
    const a = new GdVector2(1, 0);
    const b = new GdVector2(0, 2);
    expect(a.slerp(b, 0.25).toPrintString()).toBe("(1.154849, 0.478354)");
    expect(a.slerp(b, 0.75).toPrintString()).toBe("(0.669696, 1.616789)");
    expect(new GdVector2(0, 0).slerp(b, 0.5).toPrintString()).toBe("(0.0, 1.0)");
    expect(a.cubicInterpolate(b, new GdVector2(2, 0), new GdVector2(0, 3), 0.3).toPrintString()).toBe(
      "(0.6685, 0.4845)",
    );
    expect(a.cubicInterpolateInTime(b, new GdVector2(2, 0), new GdVector2(0, 3), 0.4, 1, -1, 2).toPrintString()).toBe(
      "(0.552, 0.704)",
    );
    expect(a.bezierInterpolate(new GdVector2(2, 1), new GdVector2(1, 3), b, 0.3).toPrintString()).toBe(
      "(1.414, 1.062)",
    );
    expect(a.bezierDerivative(new GdVector2(2, 1), new GdVector2(1, 3), b, 0.3).toPrintString()).toBe(
      "(-0.06, 3.72)",
    );
    const c = new GdVector3(1, 0, 0);
    const d = new GdVector3(0, 1, 0);
    expect(c.rotated(new GdVector3(0, 0, 1), 0.5).toPrintString()).toBe("(0.877583, 0.479426, 0.0)");
    expect(new GdVector3(1, 2, 3).rotated(new GdVector3(0, 1, 0), 0.7).toPrintString()).toBe(
      "(2.697495, 2.0, 1.650309)",
    );
    expect(c.slerp(d, 0.25).toPrintString()).toBe("(0.92388, 0.382683, 0.0)");
    expect(new GdVector3(0, 0, 0).slerp(d, 0.5).toPrintString()).toBe("(0.0, 0.5, 0.0)");
    expect(c.slerp(c.scale(2), 0.5).toPrintString()).toBe("(1.5, 0.0, 0.0)");
    expect(c.cubicInterpolate(d, new GdVector3(0, 0, 1), new GdVector3(1, 1, 0), 0.3).toPrintString()).toBe(
      "(0.784, 0.258, -0.0735)",
    );
    expect(
      c.cubicInterpolateInTime(d, new GdVector3(0, 0, 1), new GdVector3(1, 1, 0), 0.4, 1, -1, 2).toPrintString(),
    ).toBe("(0.648, 0.376, -0.072)");
    expect(
      c.bezierInterpolate(new GdVector3(1, 2, 0), new GdVector3(2, 3, 1), d, 0.3).toPrintString(),
    ).toBe("(1.162, 1.476, 0.189)");
    expect(
      c.bezierDerivative(new GdVector3(1, 2, 0), new GdVector3(2, 3, 1), d, 0.3).toPrintString(),
    ).toBe("(0.72, 3.66, 0.99)");
    const v = new GdVector4(1, 2, 3, 4);
    const w = new GdVector4(2, 1, 0, 3);
    expect(
      v.cubicInterpolate(w, new GdVector4(0, 1, 1, 1), new GdVector4(2, 2, 2, 0), 0.3).toPrintString(),
    ).toBe("(1.3315, 1.784, 2.31, 4.057)");
    expect(
      v.cubicInterpolateInTime(w, new GdVector4(0, 1, 1, 1), new GdVector4(2, 2, 2, 0), 0.4, 1, -1, 2).toPrintString(),
    ).toBe("(1.448, 1.648, 1.92, 3.984)");
  });
});

describe("P27 plane intersection and octahedron contracts", () => {
  it("supports Plane intersection variants and octahedron encoding", () => {
    const p1 = new GdPlane(1, 0, 0, 0);
    const p2 = new GdPlane(0, 1, 0, 0);
    const p3 = new GdPlane(0, 0, 1, 0);
    const hit = p1.intersect3(p2, p3);
    expect(variantToPrint(hit)).toBe("(0.0, 0.0, 0.0)");
    expect(variantTypeCode(hit)).toBe(9);
    const miss = p1.intersect3(new GdPlane(1, 0, 0, 0), p3);
    expect(variantToPrint(miss)).toBe("<null>");
    expect(variantTypeCode(miss)).toBe(0);
    const q = new GdPlane(1, 2, 3, 4).normalized();
    const r = new GdPlane(-1, 0.5, 2, -3).normalized();
    const s = new GdPlane(2, -1, 1, 5).normalized();
    expect(variantToPrint(q.intersect3(r, s))).toBe("(3.0, 0.8, -0.2)");
    expect(variantToPrint(q.intersectsRay(new GdVector3(0, 0, 0), new GdVector3(1, 2, 3)))).toBe(
      "(0.285714, 0.571429, 0.857143)",
    );
    expect(variantToPrint(q.intersectsRay(new GdVector3(0, 0, 0), new GdVector3(0, 3, -2)))).toBe("<null>");
    expect(variantToPrint(q.intersectsSegment(new GdVector3(0, 0, 0), new GdVector3(1, 2, 3)))).toBe(
      "(0.285714, 0.571429, 0.857143)",
    );
    expect(variantToPrint(q.intersectsSegment(new GdVector3(0, 0, 0), new GdVector3(-1, -1, -1)))).toBe("<null>");
    expect(new GdVector3(1, 2, 3).octahedronEncode().toPrintString()).toBe("(0.583333, 0.666667)");
    expect(gdVector3OctahedronDecode(new GdVector2(0.5, 0.5)).toPrintString()).toBe("(0.0, 0.0, 1.0)");
    expect(new GdVector3(0.5, -0.25, -0.75).octahedronEncode().toPrintString()).toBe("(0.916667, 0.166667)");
    expect(gdVector3OctahedronDecode(new GdVector2(0.25, 0.75)).toPrintString()).toBe("(-0.707107, 0.707107, 0.0)");
  });
});

describe("P28 variant text serialization contracts", () => {
  it("serializes primitives and typed containers like Godot", () => {
    expect(gdVarToStr(null, "null")).toBe("null");
    expect(gdVarToStr(true, "bool")).toBe("true");
    expect(gdVarToStr(42, "int")).toBe("42");
    expect(gdVarToStr(1.5, "float")).toBe("1.5");
    expect(gdVarToStr(2.0, "float")).toBe("2.0");
    expect(gdVarToStr(0.1, "float")).toBe("0.1");
    expect(gdVarToStr(1.0 / 3.0, "float")).toBe("0.3333333333333333");
    expect(gdVarToStr(100.0, "float")).toBe("100.0");
    expect(gdVarToStr(1e20, "float")).toBe("1e+20");
    expect(gdVarToStr(1e-7, "float")).toBe("1e-07");
    expect(gdVarToStr(0.0001, "float")).toBe("0.0001");
    expect(gdVarToStr(123456789012345, "float")).toBe("123456789012345.0");
    expect(gdVarToStr(1234567890123456, "float")).toBe("1.234567890123456e+15");
    expect(gdVarToStr(Number.POSITIVE_INFINITY, "float")).toBe("inf");
    expect(gdVarToStr(Number.NEGATIVE_INFINITY, "float")).toBe("inf_neg");
    expect(gdVarToStr(Number.NaN, "float")).toBe("nan");
    expect(gdVarToStr("line1\nline2 \"q\" \\ sl", "String")).toBe('"line1\nline2 \\"q\\" \\\\ sl"');
    const ai = new GdArray([1, 2], "int");
    expect(gdVarToStr(ai, "array:int")).toBe("Array[int]([1, 2])");
    const af = new GdArray([1.5, 2.0, 0.1], "float");
    expect(gdVarToStr(af, "array:float")).toBe("Array[float]([1.5, 2.0, 0.1])");
    const ab = new GdArray([true, false], "bool");
    expect(gdVarToStr(ab, "array:bool")).toBe("Array[bool]([true, false])");
    const emptyArr = new GdArray([], "int");
    expect(gdVarToStr(emptyArr, "array:int")).toBe("Array[int]([])");
    const di = new GdDict([["b", 2], ["a", 1]], "int");
    expect(gdVarToStr(di, "dict:String:int")).toBe('Dictionary[String, int]({\n"a": 1,\n"b": 2\n})');
    const df = new GdDict([["a", 1.5], ["b", 2.0]], "float");
    expect(gdVarToStr(df, "dict:String:float")).toBe('Dictionary[String, float]({\n"a": 1.5,\n"b": 2.0\n})');
    const dn = new GdDict([[10, "ten"], [2, "two"], [1, "one"]], "String");
    expect(gdVarToStr(dn, "dict:int:String")).toBe('Dictionary[int, String]({\n1: "one",\n2: "two",\n10: "ten"\n})');
    const ed = new GdDict([], "int");
    expect(gdVarToStr(ed, "dict:String:int")).toBe("Dictionary[String, int]({})");
  });

  it("parses variant text and exposes array/dict variants", () => {
    expect(variantToPrint(gdStrToVar("42"))).toBe("42");
    expect(variantTypeCode(gdStrToVar("42"))).toBe(2);
    expect(variantTypeCode(gdStrToVar("1.5"))).toBe(3);
    expect(variantTypeCode(gdStrToVar("true"))).toBe(1);
    expect(variantTypeCode(gdStrToVar("null"))).toBe(0);
    expect(variantToPrint(gdStrToVar("\"hi\""))).toBe("hi");
    expect(variantTypeCode(gdStrToVar("\"hi\""))).toBe(4);
    expect(variantToPrint(gdStrToVar("[1, 2, 3]"))).toBe("[1, 2, 3]");
    expect(variantTypeCode(gdStrToVar("[1, 2, 3]"))).toBe(28);
    expect(variantToPrint(gdStrToVar("[\"a\", 2.5, false, null]"))).toBe('["a", 2.5, false, <null>]');
    expect(variantToPrint(gdStrToVar("{\"a\": 1, \"b\": [true, null]}"))).toBe('{ "a": 1, "b": [true, <null>] }');
    expect(variantTypeCode(gdStrToVar("{\"a\": 1}"))).toBe(27);
    expect(variantToPrint(gdStrToVar("Array[int]([1, 2])"))).toBe("[1, 2]");
    expect(variantToPrint(gdStrToVar("Dictionary[String, int]({\n\"x\": 5\n})"))).toBe('{ "x": 5 }');
    expect(variantToPrint(gdStrToVar("bad"))).toBe("<null>");
    expect(variantToPrint(gdStrToVar(""))).toBe("<null>");
    expect(variantToPrint(gdStrToVar("[1, 2"))).toBe("<null>");
    expect(variantToPrint(gdStrToVar("42 extra"))).toBe("42");
  });
});

describe("P29 variant binary serialization contracts", () => {
  it("encodes primitives and typed containers to bytes", () => {
    expect(gdVarToBytes(null, "null")).toEqual([0, 0, 0, 0]);
    expect(gdVarToBytes(true, "bool")).toEqual([1, 0, 0, 0, 1, 0, 0, 0]);
    expect(gdVarToBytes(false, "bool")).toEqual([1, 0, 0, 0, 0, 0, 0, 0]);
    expect(gdVarToBytes(42, "int")).toEqual([2, 0, 0, 0, 42, 0, 0, 0]);
    expect(gdVarToBytes(-7, "int")).toEqual([2, 0, 0, 0, 249, 255, 255, 255]);
    expect(gdVarToBytes(3000000000, "int")).toEqual([2, 0, 1, 0, 0, 94, 208, 178, 0, 0, 0, 0]);
    expect(gdVarToBytes(-3000000000, "int")).toEqual([2, 0, 1, 0, 0, 162, 47, 77, 255, 255, 255, 255]);
    expect(gdVarToBytes(0.1, "float")).toEqual([3, 0, 1, 0, 154, 153, 153, 153, 153, 153, 185, 63]);
    expect(gdVarToBytes(3.0, "float")).toEqual([3, 0, 0, 0, 0, 0, 64, 64]);
    expect(gdVarToBytes(1.5, "float")).toEqual([3, 0, 0, 0, 0, 0, 192, 63]);
    expect(gdVarToBytes("hé", "String")).toEqual([4, 0, 0, 0, 3, 0, 0, 0, 104, 195, 169, 0]);
    expect(gdVarToBytes("", "String")).toEqual([4, 0, 0, 0, 0, 0, 0, 0]);
    expect(gdVarToBytes("abcd", "String")).toEqual([4, 0, 0, 0, 4, 0, 0, 0, 97, 98, 99, 100]);
    const ai = new GdArray([1, 2], "int");
    expect(gdVarToBytes(ai, "array:int")).toEqual([
      28, 0, 1, 0, 2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0,
    ]);
    const af = new GdArray([1.5, 0.1], "float");
    expect(gdVarToBytes(af, "array:float")).toEqual([
      28, 0, 1, 0, 3, 0, 0, 0, 2, 0, 0, 0, 3, 0, 0, 0, 0, 0, 192, 63, 3, 0, 1, 0, 154, 153,
      153, 153, 153, 153, 185, 63,
    ]);
    const ab = new GdArray([true, false], "bool");
    expect(gdVarToBytes(ab, "array:bool")).toEqual([
      28, 0, 1, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0,
    ]);
    const di = new GdDict([["a", 1], ["bb", 2]], "int");
    expect(gdVarToBytes(di, "dict:String:int")).toEqual([
      27, 0, 5, 0, 4, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 4, 0, 0, 0, 1, 0, 0, 0, 97, 0, 0,
      0, 2, 0, 0, 0, 1, 0, 0, 0, 4, 0, 0, 0, 2, 0, 0, 0, 98, 98, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0,
    ]);
  });

  it("decodes bytes back to variant values", () => {
    expect(variantToPrint(gdBytesToVar(new GdPackedByteArray(gdVarToBytes(42, "int"))))).toBe("42");
    expect(variantTypeCode(gdBytesToVar(new GdPackedByteArray(gdVarToBytes(42, "int"))))).toBe(2);
    expect(variantToPrint(gdBytesToVar(new GdPackedByteArray(gdVarToBytes(0.1, "float"))))).toBe("0.1");
    expect(variantToPrint(gdBytesToVar(new GdPackedByteArray(gdVarToBytes(3000000000, "int"))))).toBe("3000000000");
    expect(variantToPrint(gdBytesToVar(new GdPackedByteArray(gdVarToBytes("hé", "String"))))).toBe("hé");
    expect(variantToPrint(gdBytesToVar(new GdPackedByteArray(gdVarToBytes(null, "null"))))).toBe("<null>");
    expect(variantTypeCode(gdBytesToVar(new GdPackedByteArray(gdVarToBytes(null, "null"))))).toBe(0);
    const ai = new GdArray([1, 2], "int");
    const decodedArray = gdBytesToVar(new GdPackedByteArray(gdVarToBytes(ai, "array:int")));
    expect(variantToPrint(decodedArray)).toBe("[1, 2]");
    expect(variantTypeCode(decodedArray)).toBe(28);
    const di = new GdDict([["a", 1], ["bb", 2]], "int");
    const decodedDict = gdBytesToVar(new GdPackedByteArray(gdVarToBytes(di, "dict:String:int")));
    expect(variantToPrint(decodedDict)).toBe('{ "a": 1, "bb": 2 }');
    expect(variantTypeCode(decodedDict)).toBe(27);
    const dn = new GdDict([[1, "one"], [10, "ten"]], "String");
    expect(variantToPrint(gdBytesToVar(new GdPackedByteArray(gdVarToBytes(dn, "dict:int:String"))))).toBe(
      '{ 1: "one", 10: "ten" }',
    );
    expect(variantToPrint(gdBytesToVar(new GdPackedByteArray([1, 2])))).toBe("<null>");
    expect(variantToPrint(gdBytesToVar(new GdPackedByteArray()))).toBe("<null>");
    expect(variantToPrint(gdBytesToVar(new GdPackedByteArray([3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])))).toBe("0.0");
  });
});

describe("P30 hash contracts", () => {
  it("hashes primitives, math values and containers like Godot", () => {
    expect(gdHashValue(null, "null")).toBe(0);
    expect(gdHashValue(true, "bool")).toBe(1);
    expect(gdHashValue(false, "bool")).toBe(0);
    expect(gdHashValue(42, "int")).toBe(2136435707);
    expect(gdHashValue(-7, "int")).toBe(2605947647);
    expect(gdHashValue(1.5, "float")).toBe(3990958085);
    expect(gdHashValue("", "String")).toBe(5381);
    expect(gdHashValue("abc", "String")).toBe(193485963);
    expect(gdHashValue("héllo 中文", "String")).toBe(2315938545);
    expect(gdHashValue(new GdVector2(1, 2), "vector2")).toBe(4195279070);
    expect(gdHashValue(new GdVector2i(1, 2), "vector2i")).toBe(1113364374);
    expect(gdHashValue(new GdVector3(1, 2, 3), "vector3")).toBe(2596169709);
    expect(gdHashValue(new GdVector3i(1, 2, 3), "vector3i")).toBe(293696066);
    expect(gdHashValue(new GdVector4(1, 2, 3, 4), "vector4")).toBe(3873189715);
    expect(gdHashValue(new GdVector4i(1, 2, 3, 4), "vector4i")).toBe(3206438488);
    expect(gdHashValue(new GdRect2(1, 2, 3, 4), "rect2")).toBe(3873189715);
    expect(gdHashValue(new GdRect2i(1, 2, 3, 4), "rect2i")).toBe(3206438488);
    expect(gdHashValue(new GdColor(0.5, 0.25, 0.75, 1), "color")).toBe(3741507625);
    expect(gdHashValue(new GdColor(0.5, 0.9, 0.75, 1), "color")).toBe(1866338441);
    expect(gdHashValue(new GdPlane(1, 2, 3, 4), "plane")).toBe(3873189715);
    expect(gdHashValue(new GdQuaternion(1, 2, 3, 4), "quaternion")).toBe(3873189715);
    expect(gdHashValue(new GdArray([1, 2], "int"), "array:int")).toBe(4002157302);
    expect(gdHashValue(new GdArray(["a", "b"], "String"), "array:String")).toBe(3977379819);
    expect(gdHashValue(new GdArray([], "int"), "array:int")).toBe(4100093049);
    expect(gdHashValue(new GdDict([["a", 1], ["b", 2]], "int"), "dict:String:int")).toBe(3047696024);
    expect(gdHashValue(new GdDict([["b", 2], ["a", 1]], "int"), "dict:String:int")).toBe(3651836896);
    expect(gdHashValue(new GdDict([], "int"), "dict:String:int")).toBe(2697048408);
    expect(gdHashValue(new GdPackedByteArray([1, 2]), "packed:byte")).toBe(1731339993);
    expect(gdHashValue(new GdPackedInt32Array([1, 2]), "packed:int32")).toBe(790755381);
    expect(gdHashValue(new GdPackedInt32Array(), "packed:int32")).toBe(546098158);
    expect(gdHashValue(new GdPackedFloat32Array([1.0, 2.0]), "packed:float32")).toBe(4195279070);
    expect(gdHashValue(new GdPackedStringArray(["a", "b"]), "packed:string")).toBe(3002377273);
    expect(gdHashValue(new GdPackedStringArray(), "packed:string")).toBe(133200997);
    expect(gdHashValue(new GdPackedVector2Array([new GdVector2(1, 2)]), "packed:vector2")).toBe(4195279070);
    expect(gdHashValue(new GdPackedColorArray([new GdColor(1, 0, 0, 1)]), "packed:color")).toBe(3403565064);
    expect(gdHashValue(new GdPackedFloat64Array([1.5]), "packed:float64")).toBe(4108298986);
    expect(gdHashValue(new GdPackedVector3Array([new GdVector3(1, 2, 3)]), "packed:vector3")).toBe(2596169709);
    expect(gdHashValue(new GdPackedVector4Array([new GdVector4(1, 2, 3, 4)]), "packed:vector4")).toBe(3873189715);
  });
});

describe("P31 quaternion euler contracts", () => {
  it("computes Euler angles in all orders", () => {
    const q = gdQuaternionFromEuler(new GdVector3(0.3, 0.5, 0.7)).normalized();
    expect(q.getEuler().toPrintString()).toBe("(0.3, 0.5, 0.7)");
    expect(q.getEuler(0).toPrintString()).toBe("(0.338888, 0.475758, 0.539938)");
    expect(q.getEuler(1).toPrintString()).toBe("(0.606797, 0.540923, 0.47461)");
    expect(q.getEuler(2).toPrintString()).toBe("(0.3, 0.5, 0.7)");
    expect(q.getEuler(3).toPrintString()).toBe("(0.384332, 0.256044, 0.66295)");
    expect(q.getEuler(4).toPrintString()).toBe("(0.531946, 0.233738, 0.55891)");
    expect(q.getEuler(5).toPrintString()).toBe("(0.544077, 0.200961, 0.679089)");
    expect(new GdQuaternion().getEuler().toPrintString()).toBe("(0.0, 0.0, 0.0)");
    expect(new GdQuaternion(new GdVector3(0, 1, 0), 1.2).getEuler().toPrintString()).toBe("(0.0, 1.2, 0.0)");
    expect(new GdQuaternion(new GdVector3(1, 0, 0), 0.5).getEuler().toPrintString()).toBe("(0.5, 0.0, 0.0)");
    expect(new GdQuaternion(new GdVector3(1, 0, 0), 0.5).getEuler(0).toPrintString()).toBe("(0.5, 0.0, 0.0)");
    expect(new GdQuaternion(new GdVector3(0, 1, 0), 0.5).getEuler().toPrintString()).toBe("(0.0, 0.5, 0.0)");
    expect(new GdQuaternion(new GdVector3(0, 1, 0), 0.5).getEuler(0).toPrintString()).toBe("(0.0, 0.5, 0.0)");
    expect(new GdQuaternion(new GdVector3(0, 0, 1), 0.8).getEuler().toPrintString()).toBe("(0.0, 0.0, 0.8)");
    expect(new GdQuaternion(new GdVector3(0, 0, 1), 0.8).getEuler(5).toPrintString()).toBe("(0.0, 0.0, 0.8)");
    const r = new GdQuaternion(new GdVector3(1, 2, 3).normalized(), 2.5).normalized();
    expect(r.getEuler(0).toPrintString()).toBe("(-1.043025, 0.783631, 2.822018)");
    expect(r.getEuler(1).toPrintString()).toBe("(1.869102, 2.331992, 0.224418)");
    expect(r.getEuler(2).toPrintString()).toBe("(-0.658549, 1.102844, 1.941524)");
    expect(r.getEuler(3).toPrintString()).toBe("(-2.008691, -3.043671, 0.828845)");
    expect(r.getEuler(4).toPrintString()).toBe("(1.199526, -0.183112, 2.481243)");
    expect(r.getEuler(5).toPrintString()).toBe("(1.20519, -0.066111, 2.310356)");
    const re = new GdQuaternion(new GdVector3(0, 1, 0), 1.57079632679).normalized();
    expect(re.getEuler().toPrintString()).toBe("(0.0, 1.570796, 0.0)");
    expect(re.getEuler(0).toPrintString()).toBe("(0.0, 1.570796, 0.0)");
  });
});

describe("P32 quaternion spline contracts", () => {
  it("interpolates spherical cubic quaternion splines", () => {
    const a = new GdQuaternion(new GdVector3(1, 0, 0), 0.3);
    const b = new GdQuaternion(new GdVector3(0, 1, 0), 0.9);
    const pre = new GdQuaternion(new GdVector3(0, 0, 1), 0.2);
    const post = new GdQuaternion(new GdVector3(1, 1, 0).normalized(), 0.5);
    expect(a.sphericalCubicInterpolate(b, pre, post, 0.0).toPrintString()).toBe("(0.149438, 0, 0, 0.988771)");
    expect(a.sphericalCubicInterpolate(b, pre, post, 0.25).toPrintString()).toBe("(0.12721, 0.097942, -0.007061, 0.987003)");
    expect(a.sphericalCubicInterpolate(b, pre, post, 0.5).toPrintString()).toBe("(0.07537, 0.2403, -0.00631, 0.967748)");
    expect(a.sphericalCubicInterpolate(b, pre, post, 1.0).toPrintString()).toBe("(0, 0.434966, 0, 0.900447)");
    expect(a.sphericalCubicInterpolateInTime(b, pre, post, 0.3, 1.0, -0.5, 1.5).toPrintString()).toBe(
      "(0.12965, 0.132639, -0.019694, 0.982451)",
    );
    expect(a.sphericalCubicInterpolateInTime(b, pre, post, 0.7, 1.0, 0.0, 2.0).toPrintString()).toBe(
      "(0.018098, 0.333678, 0.009155, 0.942469)",
    );
    expect(a.sphericalCubicInterpolate(b.negate(), pre.negate(), post, 0.4).toPrintString()).toBe(
      "(0.097911, 0.181807, -0.00725, 0.978421)",
    );
    const q1 = gdQuaternionFromEuler(new GdVector3(0.2, 0.4, 0.6));
    const q2 = gdQuaternionFromEuler(new GdVector3(-0.3, 0.8, 0.1));
    const qp = gdQuaternionFromEuler(new GdVector3(0.1, -0.2, 0.5));
    const qn = gdQuaternionFromEuler(new GdVector3(0.5, 0.2, -0.4));
    expect(q1.sphericalCubicInterpolate(q2, qp, qn, 0.35).toPrintString()).toBe(
      "(0.06239, 0.266168, 0.233294, 0.933185)",
    );
    expect(q1.sphericalCubicInterpolateInTime(q2, qp, qn, 0.6, 1.0, 0.0, 2.0).toPrintString()).toBe(
      "(-0.049319, 0.27254, 0.198898, 0.940068)",
    );
  });
});

describe("P33 string extra contracts", () => {
  it("supports escapes, case-insensitive search and string editing", () => {
    const s = "a\nb\tc\\d\"e'f";
    expect(gdStringCEscape(s)).toBe("a\\nb\\tc\\\\d\\\"e\\'f");
    expect(gdStringCUnescape("a\\nb\\tc\\\\d\\\"e\\'f")).toBe(s);
    expect(gdStringJsonEscape("line1\nline2\t\"q\" \\")).toBe("line1\\nline2\\t\\\"q\\\" \\\\");
    expect(gdStringXmlEscape("<a & b> 'q' \"x\"")).toBe("&lt;a &amp; b&gt; 'q' \"x\"");
    expect(gdStringXmlEscape("<a & b> 'q' \"x\"", true)).toBe("&lt;a &amp; b&gt; &apos;q&apos; &quot;x&quot;");
    expect(gdStringXmlUnescape("&lt;a&gt; &amp; &quot; &#65; &#x42; &#x1F600; &bogus; &#; &#x; &#0;")).toBe(
      '<a> & " A B 😀 &bogus; &#; &#x; &#0;',
    );
    expect(gdStringStripEscapes("a" + gdStringChr(1) + "b" + gdStringChr(31) + "c")).toBe("abc");
    expect(gdStringContainsN("Hello World", "world")).toBe(true);
    expect(gdStringContainsN("Hello World", "xyz")).toBe(false);
    expect(gdStringFindN("Hello World", "l")).toBe(2);
    expect(gdStringFindN("Hello World", "l", 4)).toBe(9);
    expect(gdStringFindN("Hello World", "L", 5)).toBe(9);
    expect(gdStringFindN("Hello World", "o", -4)).toBe(7);
    expect(gdStringReplaceN("Abc abc ABC", "abc", "x")).toBe("x x x");
    expect(gdStringRsplit("a,b,c,d", ",")).toEqual(["a", "b", "c", "d"]);
    expect(gdStringRsplit("a,b,c,d", ",", true, 2)).toEqual(["a,b", "c", "d"]);
    expect(gdStringRsplit("a,,b,", ",", false)).toEqual(["a", "b"]);
    expect(gdStringRsplit("abc", "")).toEqual(["a", "b", "c"]);
    expect(gdStringRsplit("a b  c", " ")).toEqual(["a", "b", "", "c"]);
    expect(gdStringRsplit("", ",")).toEqual([""]);
    expect(gdStringRsplit("abc", ",", false)).toEqual(["abc"]);
    expect(gdStringGetSliceC("a,b,c", 44, 1)).toBe("b");
    expect(gdStringGetSliceC("a,b,c", 44, 3)).toBe("");
    expect(gdStringGetSliceC("a,b,c", 44, -1)).toBe("");
    expect(gdStringGetSliceC("", 44, 0)).toBe("");
    expect(gdStringGetSliceC(",a,,b", 44, 2)).toBe("");
    expect(gdStringErase("abcdef", 2, 2)).toBe("abef");
    expect(gdStringErase("abcdef", 2)).toBe("abdef");
    expect(gdStringErase("abcdef", 10, 2)).toBe("abcdef");
    expect(gdStringInsert("abcdef", 2, "XY")).toBe("abXYcdef");
    expect(gdStringInsert("abcdef", 10, "XY")).toBe("abcdefXY");
    expect(gdStringInsert("abcdef", -1, "X")).toBe("abcdef");
    expect(gdStringRemoveChar("banana", 97)).toBe("bnn");
    expect(gdStringRemoveChars("banana", "an")).toBe("b");
    expect(gdStringRemoveChars("banana", "")).toBe("banana");
    expect(gdStringRemoveChar("banana", 120)).toBe("banana");
    expect(gdStringReplaceChar("banana", 97, 111)).toBe("bonono");
    expect(gdStringReplaceChars("banana", "an", 95)).toBe("b_____");
    expect(gdStringReplaceChars("banana", "", 95)).toBe("banana");
    expect(gdStringChr(65)).toBe("A");
    expect(gdStringChr(233)).toBe("é");
    expect(gdStringChr(128512)).toBe("😀");
    expect(gdStringUnicodeAt("héllo", 1)).toBe(233);
    expect(gdStringUnicodeAt("A", 0)).toBe(65);
    expect(gdStringUnicodeAt("😀", 0)).toBe(128512);
    expect(() => gdStringErase("abc", -1)).toThrow(RangeError);
    expect(() => gdStringUnicodeAt("abc", 5)).toThrow(RangeError);
  });
});

describe("P34 string numeric and match contracts", () => {
  it("formats numbers, matches wildcards and measures similarity", () => {
    expect(gdStringNum(3.14159, 2)).toBe("3.14");
    expect(gdStringNum(2.0)).toBe("2.0");
    expect(gdStringNum(1 / 3, 4)).toBe("0.3333");
    expect(gdStringNum(123.456, 0)).toBe("123");
    expect(gdStringNum(12.987654321)).toBe("12.987654321");
    expect(gdStringNum(0.000123456789)).toBe("0.000123456789");
    expect(gdStringNum(2.5, 0)).toBe("3");
    expect(gdStringNum(3.5, 0)).toBe("4");
    expect(gdStringNum(100.0, 2)).toBe("100.0");
    expect(gdStringNum(-2.5, 1)).toBe("-2.5");
    expect(gdStringNum(0.5, 0)).toBe("1");
    expect(gdStringNum(1.005, 2)).toBe("1.0");
    expect(gdStringNum(1.0000000000000002)).toBe("1.0");
    expect(gdStringNumInt64(255, 10)).toBe("255");
    expect(gdStringNumInt64(255, 16)).toBe("ff");
    expect(gdStringNumInt64(255, 16, true)).toBe("FF");
    expect(gdStringNumInt64(-255, 2)).toBe("-11111111");
    expect(gdStringNumInt64(0, 36)).toBe("0");
    expect(gdStringNumInt64(123456789, 36)).toBe("21i3v9");
    expect(() => gdStringNumInt64(10, 37)).toThrow(RangeError);
    expect(gdStringNumUint64(255, 16)).toBe("ff");
    expect(gdStringNumUint64(0, 2)).toBe("0");
    expect(gdStringNumUint64(42, 10, true)).toBe("42");
    expect(gdStringNumScientific(2.0)).toBe("2");
    expect(gdStringNumScientific(0.1)).toBe("0.1");
    expect(gdStringNumScientific(1e20)).toBe("1e+20");
    expect(gdStringNumScientific(1e-7)).toBe("1e-07");
    expect(gdStringNumScientific(0.0)).toBe("0");
    expect(gdStringNumScientific(-2.5)).toBe("-2.5");
    expect(gdStringNumScientific(1 / 3)).toBe("0.3333333333333333");
    expect(gdStringNumScientific(Number.POSITIVE_INFINITY)).toBe("inf");
    expect(gdStringNumScientific(Number.NEGATIVE_INFINITY)).toBe("-inf");
    expect(gdStringNumScientific(Number.NaN)).toBe("nan");
    expect(gdStringMatch("abc", "a*c", true)).toBe(true);
    expect(gdStringMatch("abc", "a?c", true)).toBe(true);
    expect(gdStringMatch("a.c", "a?c", true)).toBe(false);
    expect(gdStringMatch("abc", "A*C", true)).toBe(false);
    expect(gdStringMatch("abc", "A*C", false)).toBe(true);
    expect(gdStringMatch("", "*", true)).toBe(false);
    expect(gdStringMatch("*", "abc", true)).toBe(false);
    expect(gdStringMatch("abc", "", true)).toBe(false);
    expect(gdStringBigrams("abcd")).toEqual(["ab", "bc", "cd"]);
    expect(gdStringBigrams("a")).toEqual([]);
    expect(gdStringBigrams("")).toEqual([]);
    expect(gdStringDedent("    a\n      b\n    c\n")).toBe("a\n  b\nc\n");
    expect(gdStringDedent("  a\nb")).toBe("a\nb");
    expect(gdStringIndent("a\n\nb\n", "> ")).toBe("> a\n\n> b\n");
    expect(gdStringHumanizeSize(0)).toBe("0 B");
    expect(gdStringHumanizeSize(1023)).toBe("1023 B");
    expect(gdStringHumanizeSize(1024)).toBe("1024 B");
    expect(gdStringHumanizeSize(1025)).toBe("1.00 KiB");
    expect(gdStringHumanizeSize(1048576)).toBe("1024 KiB");
    expect(gdStringHumanizeSize(1536)).toBe("1.50 KiB");
    expect(gdStringIsSubsequenceOf("ace", "abcde", false)).toBe(true);
    expect(gdStringIsSubsequenceOf("acd", "abcde", false)).toBe(true);
    expect(gdStringIsSubsequenceOf("ACE", "abcde", false)).toBe(false);
    expect(gdStringIsSubsequenceOf("ace", "ABCDE", true)).toBe(true);
    expect(gdStringSimilarity("night", "nacht")).toBe(0.25);
    expect(gdStringSimilarity("abc", "abc")).toBe(1);
    expect(gdStringSimilarity("a", "a")).toBe(1);
    expect(gdStringSimilarity("abc", "xyz")).toBe(0);
  });
});

describe("P35 string path and validator contracts", () => {
  it("handles paths, filenames, identifiers and html colors", () => {
    expect(gdStringGetBaseDir("res://dir/file.txt")).toBe("res://dir");
    expect(gdStringGetBasename("res://dir/file.txt")).toBe("res://dir/file");
    expect(gdStringGetExtension("res://dir/file.txt")).toBe("txt");
    expect(gdStringGetFile("res://dir/file.txt")).toBe("file.txt");
    expect(gdStringGetBaseDir("/abs/path.tar.gz")).toBe("/abs");
    expect(gdStringGetExtension("a\\b\\c.txt")).toBe("txt");
    expect(gdStringGetFile("a\\b\\c.txt")).toBe("c.txt");
    expect(gdStringGetBaseDir("//server/share/file")).toBe("//server/share/");
    expect(gdStringGetBaseDir("user://a/b/")).toBe("user://a/b");
    expect(gdStringGetBasename(".hidden")).toBe("");
    expect(gdStringGetExtension(".hidden")).toBe("hidden");
    expect(gdStringPathJoin("res://a", "b")).toBe("res://a/b");
    expect(gdStringPathJoin("res://a/", "b")).toBe("res://a/b");
    expect(gdStringPathJoin("res://a", "/b")).toBe("res://a/b");
    expect(gdStringPathJoin("", "b")).toBe("b");
    expect(gdStringSimplifyPath("a/b/../c/./d//e")).toBe("a/c/d/e");
    expect(gdStringSimplifyPath("res://a/../b")).toBe("res://b");
    expect(gdStringSimplifyPath("http://host/x/../y")).toBe("http://host/y");
    expect(gdStringSimplifyPath("user://a/b/")).toBe("user://a/b");
    expect(gdStringSimplifyPath("a\\b\\c.txt")).toBe("a/b/c.txt");
    expect(gdStringIsAbsolutePath("res://dir/file.txt")).toBe(true);
    expect(gdStringIsAbsolutePath("dir/sub/file")).toBe(false);
    expect(gdStringIsAbsolutePath("C:/win/file")).toBe(true);
    expect(gdStringIsRelativePath("plain")).toBe(true);
    expect(gdStringValidateNodeName("a.b:c@d/e\"f%g")).toBe("a_b_c_d_e_f_g");
    expect(gdStringValidateFilename("  a:f  ")).toBe("a_f");
    expect(gdStringValidateFilename("a%f")).toBe("a_f");
    expect(gdStringIsValidFilename("file.txt")).toBe(true);
    expect(gdStringIsValidFilename("a/b")).toBe(false);
    expect(gdStringIsValidFilename(" a")).toBe(false);
    expect(gdStringIsValidFilename("")).toBe(false);
    expect(gdStringIsValidFilename("a:b")).toBe(false);
    expect(gdStringIsValidAsciiIdentifier("abc")).toBe(true);
    expect(gdStringIsValidAsciiIdentifier("_a1")).toBe(true);
    expect(gdStringIsValidAsciiIdentifier("1a")).toBe(false);
    expect(gdStringIsValidAsciiIdentifier("a b")).toBe(false);
    expect(gdStringIsValidAsciiIdentifier("héllo")).toBe(false);
    expect(gdStringIsValidHtmlColor("#fff")).toBe(true);
    expect(gdStringIsValidHtmlColor("fff")).toBe(true);
    expect(gdStringIsValidHtmlColor("#ffaa0088")).toBe(true);
    expect(gdStringIsValidHtmlColor("#abcd")).toBe(true);
    expect(gdStringIsValidHtmlColor("#12")).toBe(false);
    expect(gdStringIsValidHtmlColor("#gggggg")).toBe(false);
    expect(gdStringUriFileDecode("a%20b%2Fc")).toBe("a b/c");
    expect(gdStringUriFileDecode("a%2fb")).toBe("a2fb");
    expect(gdStringUriFileDecode("a+b")).toBe("a+b");
    expect(gdStringUriFileDecode("a%zzb")).toBe("a%zzb");
  });
});

describe("P36 string comparison and validator contracts", () => {
  it("compares strings and validates unicode identifiers and IP addresses", () => {
    expect(gdStringCaseCompareTo("abc", "abd", false)).toBe(-1);
    expect(gdStringCaseCompareTo("abc", "abc", false)).toBe(0);
    expect(gdStringCaseCompareTo("a", "", false)).toBe(1);
    expect(gdStringCaseCompareTo("A", "a", false)).toBe(-1);
    expect(gdStringCaseCompareTo("A", "a", true)).toBe(0);
    expect(gdStringCaseCompareTo("a10", "a2", false)).toBe(-1);
    expect(gdStringNaturalCompare("abc", "abd", false, false)).toBe(-1);
    expect(gdStringNaturalCompare("A", "a", false, false)).toBe(-1);
    expect(gdStringNaturalCompare("A", "a", true, false)).toBe(0);
    expect(gdStringNaturalCompare("a10", "a2", false, false)).toBe(1);
    expect(gdStringNaturalCompare("a01", "a1", false, false)).toBe(0);
    expect(gdStringNaturalCompare("a.b", "a", false, false)).toBe(1);
    expect(gdStringNaturalCompare("_a", "a", false, false)).toBe(-1);
    expect(gdStringNaturalCompare("_a", "a", true, false)).toBe(1);
    expect(gdStringNaturalCompare("_a", "a", false, true)).toBe(-1);
    expect(gdStringNaturalCompare("_a", "a", true, true)).toBe(-1);
    expect(gdStringNaturalCompare("a_b", "ab", true, true)).toBe(1);
    expect(gdStringNaturalCompare("file2", "file10", false, false)).toBe(-1);
    expect(gdStringNaturalCompare("File10", "file2", true, false)).toBe(1);
    expect(gdStringNaturalCompare("File10", "file2", false, true)).toBe(-1);
    expect(gdStringIsValidUnicodeIdentifier("$a")).toBe(false);
    expect(gdStringIsValidUnicodeIdentifier("_a")).toBe(true);
    expect(gdStringIsValidUnicodeIdentifier("é")).toBe(true);
    expect(gdStringIsValidUnicodeIdentifier("中")).toBe(true);
    expect(gdStringIsValidUnicodeIdentifier("a1")).toBe(true);
    expect(gdStringIsValidUnicodeIdentifier("1a")).toBe(false);
    expect(gdStringIsValidUnicodeIdentifier("a\u0301")).toBe(true);
    expect(gdStringIsValidUnicodeIdentifier("😀")).toBe(false);
    expect(gdStringIsValidUnicodeIdentifier("a-b")).toBe(false);
    expect(gdStringIsValidUnicodeIdentifier("A_b")).toBe(true);
    expect(gdStringIsValidUnicodeIdentifier("Ωmega")).toBe(true);
    expect(gdStringIsValidIpAddress("0.0.0.0")).toBe(true);
    expect(gdStringIsValidIpAddress("1.2.3.4")).toBe(true);
    expect(gdStringIsValidIpAddress("01.2.3.4")).toBe(true);
    expect(gdStringIsValidIpAddress("1.2.3.4.5")).toBe(false);
    expect(gdStringIsValidIpAddress(" 1.2.3.4")).toBe(false);
    expect(gdStringIsValidIpAddress("255.255.255.255")).toBe(true);
    expect(gdStringIsValidIpAddress("256.0.0.1")).toBe(false);
    expect(gdStringIsValidIpAddress("1.2.3")).toBe(false);
    expect(gdStringIsValidIpAddress("::")).toBe(true);
    expect(gdStringIsValidIpAddress("::1")).toBe(true);
    expect(gdStringIsValidIpAddress("fe80::1")).toBe(true);
    expect(gdStringIsValidIpAddress("2001:db8::1")).toBe(true);
    expect(gdStringIsValidIpAddress("::ffff:192.0.2.1")).toBe(true);
    expect(gdStringIsValidIpAddress("1:2:3:4:5:6:7:8")).toBe(true);
    expect(gdStringIsValidIpAddress("1:2:3:4:5:6:7:8:9")).toBe(false);
    expect(gdStringIsValidIpAddress("gggg::1")).toBe(false);
    expect(gdStringIsValidIpAddress("1::2::3")).toBe(false);
    expect(gdStringIsValidIpAddress("::ffff:999.1.1.1")).toBe(false);
    expect(gdStringIsValidIpAddress("fe80::1%eth0")).toBe(false);
  });
});

describe("P37 color contracts", () => {
  it("supports Color hsv/rgbe conversion and 32/64-bit packing", () => {
    const c = new GdColor(0.25, 0.5, 0.75, 1.0);
    expect(c.toRgba32()).toBe(1082179583);
    expect(c.toArgb32()).toBe(4282417343);
    expect(c.toAbgr32()).toBe(4290740288);
    const d = new GdColor(0.0001, 0.0001, 0.0001, 0.0001);
    expect(d.toRgba64()).toBe(1970354902204423);
    expect(d.toArgb64()).toBe(1970354902204423);
    expect(d.toAbgr64()).toBe(1970354902204423);
    expect(new GdColor(0, 0, 0, 0).toRgba64()).toBe(0);
    expect(new GdColor(1.0, 0.5, 0.2, 1.0).toRgba64()).toBe(-140736629309441);
    expect(new GdColor(0.1, 0.2, 0.3, 0.4).toRgba32()).toBe(439569766);
    expect(new GdColor(1.0, 1.0, 1.0, 1.0).toRgba32()).toBe(4294967295);
    expect(new GdColor(0.5, 0.5, 0.5, 0.5).toArgb32()).toBe(2155905152);
    expect(() => new GdColor(0.25, 0, 0, 1).toRgba64()).toThrow(RangeError);
    expect(GdColor.fromHsv(0.0, 0.0, 0.5).toPrintString()).toBe("(0.5, 0.5, 0.5, 1.0)");
    expect(GdColor.fromHsv(0.25, 1.0, 1.0).toPrintString()).toBe("(0.5, 1.0, 0.0, 1.0)");
    expect(GdColor.fromHsv(0.6, 0.4, 0.8, 0.5).toPrintString()).toBe("(0.48, 0.608, 0.8, 0.5)");
    expect(GdColor.fromHsv(-0.2, 0.7, 0.9).toPrintString()).toBe("(0.9, 0.27, 0.396, 1.0)");
    expect(GdColor.fromHsv(0.33, 0.5, 0.7).toPrintString()).toBe("(0.357, 0.7, 0.35, 1.0)");
    expect(GdColor.fromHsv(0.5, 1.0, 1.0).toPrintString()).toBe("(0.0, 1.0, 1.0, 1.0)");
    expect(GdColor.fromHsv(0.75, 0.8, 0.9, 0.3).toPrintString()).toBe("(0.54, 0.18, 0.9, 0.3)");
    expect(GdColor.fromHsv(1.25, 0.6, 0.4).toPrintString()).toBe("(0.28, 0.4, 0.16, 1.0)");
    expect(GdColor.fromRgbe9995(0).toPrintString()).toBe("(0.0, 0.0, 0.0, 1.0)");
    expect(GdColor.fromRgbe9995(0x8000).toPrintString()).toBe("(0.0, 0.0, 0.0, 1.0)");
    expect(GdColor.fromRgbe9995(0x7fc000).toPrintString()).toBe("(0.0, 0.0, 0.0, 1.0)");
    expect(GdColor.fromRgbe9995(4278190080).toPrintString()).toBe("(0.0, 0.0, 57344.0, 1.0)");
    expect(GdColor.fromRgbe9995(12345678).toPrintString()).toBe("(0.0, 0.0, 0.0, 1.0)");
    expect(GdColor.fromRgbe9995(0x3f800000).toPrintString()).toBe("(0.0, 0.0, 0.0037, 1.0)");
    expect(c.isEqualApprox(new GdColor(0.2500001, 0.5, 0.75, 1.0))).toBe(true);
    expect(c.isEqualApprox(new GdColor(0.26, 0.5, 0.75, 1.0))).toBe(false);
    expect(GdColor.htmlIsValid("#ff00aa")).toBe(true);
    expect(GdColor.htmlIsValid("nope")).toBe(false);
    expect(GdColor.htmlIsValid("fff")).toBe(true);
    expect(GdColor.htmlIsValid("#abcd")).toBe(true);
    expect(GdColor.htmlIsValid("#12")).toBe(false);
  });
});

describe("P38 hash variant contracts", () => {
  it("hashes Variant values from JSON, bytes and text", () => {
    expect(gdHashValue(gdJsonParse("null"), "Variant")).toBe(0);
    expect(gdHashValue(gdJsonParse("true"), "Variant")).toBe(1);
    expect(gdHashValue(gdJsonParse("12"), "Variant")).toBe(2077502818);
    expect(gdHashValue(gdJsonParse("1.5"), "Variant")).toBe(3990958085);
    expect(gdHashValue(gdJsonParse("\"hi\""), "Variant")).toBe(5863446);
    expect(gdHashValue(gdJsonParse("[1,2,3]"), "Variant")).toBe(521791999);
    expect(gdHashValue(gdJsonParse('{"a":1,"b":[true,null]}'), "Variant")).toBe(1835471524);
    expect(gdHashValue(gdJsonParse('{"x":1.25}'), "Variant")).toBe(3319032441);
    expect(gdHashValue(gdJsonParse("[]"), "Variant")).toBe(4100093049);
    expect(gdHashValue(gdJsonParse("{}"), "Variant")).toBe(2697048408);
    expect(gdHashValue(gdBytesToVar(new GdPackedByteArray(gdVarToBytes(42, "int"))), "Variant")).toBe(2136435707);
    expect(gdHashValue(gdBytesToVar(new GdPackedByteArray(gdVarToBytes(2.5, "float"))), "Variant")).toBe(2779676868);
    expect(gdHashValue(gdBytesToVar(new GdPackedByteArray(gdVarToBytes("hello", "String"))), "Variant")).toBe(261238937);
    expect(
      gdHashValue(
        gdBytesToVar(new GdPackedByteArray(gdVarToBytes(new GdArray([1, 2], "int"), "array:int"))),
        "Variant",
      ),
    ).toBe(4002157302);
    expect(
      gdHashValue(
        gdBytesToVar(
          new GdPackedByteArray(gdVarToBytes(new GdDict([["a", 1]], "int"), "dict:String:int")),
        ),
        "Variant",
      ),
    ).toBe(120477264);
    expect(gdHashValue(gdStrToVar('[1, true, "x"]'), "Variant")).toBe(1318096711);
    expect(gdHashValue(gdStrToVar('{"a": 1, "b": 2.5}'), "Variant")).toBe(297238577);
    expect(gdHashValue(gdJsonParse('{"k": [1, 2]}'), "Variant")).toBe(41503594);
    expect(
      gdHashValue(
        gdBytesToVar(new GdPackedByteArray(gdVarToBytes(new GdArray([3, 4, 5], "int"), "array:int"))),
        "Variant",
      ),
    ).toBe(1670014775);
  });
});

describe("P39 color okhsl contracts", () => {
  it("converts okhsl colors with gamut mapping and clamping", () => {
    expect(GdColor.fromOkHsl(0.0, 0.0, 0.0).toPrintString()).toBe("(0.0, 0.0, 0.0, 1.0)");
    expect(GdColor.fromOkHsl(0.0, 0.0, 1.0).toPrintString()).toBe("(1.0, 1.0, 1.0, 1.0)");
    expect(GdColor.fromOkHsl(0.0, 0.0, 0.5).toPrintString()).toBe("(0.4662, 0.4662, 0.4662, 1.0)");
    expect(GdColor.fromOkHsl(0.0, 1.0, 0.5).toPrintString()).toBe("(0.8419, 0.0, 0.4449, 1.0)");
    expect(GdColor.fromOkHsl(0.3333, 1.0, 0.5).toPrintString()).toBe("(0.4292, 0.5084, 0.0, 1.0)");
    expect(GdColor.fromOkHsl(0.6667, 1.0, 0.5).toPrintString()).toBe("(0.0, 0.4981, 0.7345, 1.0)");
    expect(GdColor.fromOkHsl(0.5, 0.5, 0.5, 0.25).toPrintString()).toBe("(0.2788, 0.5179, 0.4723, 0.25)");
    expect(GdColor.fromOkHsl(0.1, 0.8, 0.7).toPrintString()).toBe("(0.9496, 0.5463, 0.4373, 1.0)");
    expect(GdColor.fromOkHsl(0.9, 0.3, 0.2, 0.5).toPrintString()).toBe("(0.2194, 0.1548, 0.2246, 0.5)");
    expect(GdColor.fromOkHsl(-0.25, 0.6, 0.4).toPrintString()).toBe("(0.2659, 0.3444, 0.635, 1.0)");
    expect(GdColor.fromOkHsl(1.3, 0.9, 0.8).toPrintString()).toBe("(0.8241, 0.8072, 0.1453, 1.0)");
    expect(GdColor.fromOkHsl(0.2, 1.5, 0.5).toPrintString()).toBe("(0.6518, 0.4042, 0.0, 1.0)");
    expect(GdColor.fromOkHsl(0.2, 0.5, -0.5).toPrintString()).toBe("(0.0, 0.0, 0.0, 1.0)");
    expect(GdColor.fromOkHsl(0.25, 0.0, 0.5).toPrintString()).toBe("(0.4662, 0.4662, 0.4662, 1.0)");
    expect(GdColor.fromOkHsl(0.75, 1.0, 0.9).toPrintString()).toBe("(0.846, 0.8865, 1.0, 1.0)");
    expect(GdColor.fromOkHsl(0.4, 0.2, 0.6).toPrintString()).toBe("(0.5162, 0.5928, 0.5128, 1.0)");
  });
});

describe("P40 variant math contracts", () => {
  it("serializes math values as text and binary Variants", () => {
    const v2 = new GdVector2(1.5, -2.25);
    expect(gdVarToStr(v2, "vector2")).toBe("Vector2(1.5, -2.25)");
    expect(gdVarToBytes(v2, "vector2")).toEqual([5, 0, 0, 0, 0, 0, 192, 63, 0, 0, 16, 192]);
    expect(gdVarToStr(new GdVector3(0.123456789, 2, -3), "vector3")).toBe("Vector3(0.12345679, 2, -3)");
    expect(gdVarToStr(new GdVector2(1000000000000000.0, 10000000000000000.0), "vector2")).toBe("Vector2(1e+15, 1e+16)");
    expect(gdVarToStr(new GdVector2(0.0001, 0.00001), "vector2")).toBe("Vector2(0.0001, 1e-05)");
    expect(gdVarToStr(new GdColor(1, 0.5, 0, 1), "color")).toBe("Color(1, 0.5, 0, 1)");
    expect(gdVarToStr(new GdRect2(1.5, -2.5, 3.25, 4.75), "rect2")).toBe("Rect2(1.5, -2.5, 3.25, 4.75)");
    expect(gdVarToStr(new GdPlane(1, 2, 3, 4), "plane")).toBe("Plane(1, 2, 3, 4)");
    expect(gdVarToStr(new GdQuaternion(1, 2, 3, 4), "quaternion")).toBe("Quaternion(1, 2, 3, 4)");
    expect(gdVarToStr(new GdVector2i(3, -4), "vector2i")).toBe("Vector2i(3, -4)");
    expect(gdVarToStr(new GdRect2i(1, -2, 3, 4), "rect2i")).toBe("Rect2i(1, -2, 3, 4)");
    const decoded = gdStrToVar("Vector2(2.0, 3.0)");
    expect(decoded.kind).toBe("vector2");
    expect(variantToPrint(decoded)).toBe("(2.0, 3.0)");
    expect(variantTypeCode(decoded)).toBe(5);
    expect(variantTypeCode(gdStrToVar("Vector3(1, 2, 3)"))).toBe(9);
    expect(variantTypeCode(gdStrToVar("Color(1, 0, 0, 1)"))).toBe(20);
    expect(variantTypeCode(gdStrToVar("Plane(1, 2, 3, 4)"))).toBe(14);
    expect(variantTypeCode(gdStrToVar("Quaternion(1, 2, 3, 4)"))).toBe(15);
    expect(variantToPrint(gdStrToVar("Vector2i(2, 3)"))).toBe("(2, 3)");
    expect(gdStrToVar("Vector2(1)").kind).toBe("null");
    expect(gdStrToVar("Vector2(1, 2, 3)").kind).toBe("null");
    const bytes = new GdPackedByteArray(gdVarToBytes(v2, "vector2"));
    const round = gdBytesToVar(bytes);
    expect(round.kind).toBe("vector2");
    expect(variantToPrint(round)).toBe("(1.5, -2.25)");
    expect(variantTypeCode(round)).toBe(5);
    const rectRound = gdBytesToVar(new GdPackedByteArray(gdVarToBytes(new GdRect2(1.5, -2.5, 3.25, 4.75), "rect2")));
    expect(variantToPrint(rectRound)).toBe("[P: (1.5, -2.5), S: (3.25, 4.75)]");
    expect(variantTypeCode(rectRound)).toBe(7);
    const colorRound = gdBytesToVar(new GdPackedByteArray(gdVarToBytes(new GdColor(0.25, 0.5, 0.75, 1.0), "color")));
    expect(variantToPrint(colorRound)).toBe("(0.25, 0.5, 0.75, 1.0)");
    expect(variantTypeCode(colorRound)).toBe(20);
    const planeRound = gdBytesToVar(new GdPackedByteArray(gdVarToBytes(new GdPlane(1, 2, 3, 4), "plane")));
    expect(variantToPrint(planeRound)).toBe("[N: (1.0, 2.0, 3.0), D: 4]");
    expect(variantTypeCode(planeRound)).toBe(14);
    const quatRound = gdBytesToVar(
      new GdPackedByteArray(gdVarToBytes(new GdQuaternion(1, 2, 3, 4), "quaternion")),
    );
    expect(variantToPrint(quatRound)).toBe("(1, 2, 3, 4)");
    expect(variantTypeCode(quatRound)).toBe(15);
    expect(gdHashValue(gdStrToVar("Vector2(1.5, -2.25)"), "Variant")).toBe(1074381154);
    expect(gdHashValue(gdBytesToVar(bytes), "Variant")).toBe(1074381154);
    expect(gdHashValue(gdStrToVar("Color(1, 0.5, 0, 1)"), "Variant")).toBe(513672924);
  });
});

describe("P41 variant packed contracts", () => {
  it("serializes packed arrays as text and binary Variants", () => {
    const pb = new GdPackedByteArray([1, 2, 255]);
    expect(gdVarToStr(pb, "packed:byte")).toBe("PackedByteArray(1, 2, 255)");
    expect(gdVarToBytes(pb, "packed:byte")).toEqual([29, 0, 0, 0, 3, 0, 0, 0, 1, 2, 255, 0]);
    const pi = new GdPackedInt32Array([-1, 0, 42]);
    expect(gdVarToStr(pi, "packed:int32")).toBe("PackedInt32Array(-1, 0, 42)");
    expect(gdVarToBytes(pi, "packed:int32")).toEqual([
      30, 0, 0, 0, 3, 0, 0, 0, 255, 255, 255, 255, 0, 0, 0, 0, 42, 0, 0, 0,
    ]);
    const pl = new GdPackedInt64Array([-5, 123456]);
    expect(gdVarToStr(pl, "packed:int64")).toBe("PackedInt64Array(-5, 123456)");
    expect(gdVarToBytes(pl, "packed:int64")).toEqual([
      31, 0, 0, 0, 2, 0, 0, 0, 251, 255, 255, 255, 255, 255, 255, 255, 64, 226, 1, 0, 0, 0, 0, 0,
    ]);
    const pf = new GdPackedFloat32Array([1.5, 0.123456789, -2.0]);
    expect(gdVarToStr(pf, "packed:float32")).toBe("PackedFloat32Array(1.5, 0.12345679, -2)");
    expect(gdVarToBytes(pf, "packed:float32")).toEqual([
      32, 0, 0, 0, 3, 0, 0, 0, 0, 0, 192, 63, 234, 214, 252, 61, 0, 0, 0, 192,
    ]);
    const pd = new GdPackedFloat64Array([0.1, 2.5, 3.0]);
    expect(gdVarToStr(pd, "packed:float64")).toBe("PackedFloat64Array(0.1, 2.5, 3)");
    expect(gdVarToBytes(pd, "packed:float64")).toEqual([
      33, 0, 0, 0, 3, 0, 0, 0, 154, 153, 153, 153, 153, 153, 185, 63, 0, 0, 0, 0, 0, 0, 4, 64, 0, 0, 0, 0,
      0, 0, 8, 64,
    ]);
    const ps = new GdPackedStringArray(["a", "b c", "q\"x"]);
    expect(gdVarToStr(ps, "packed:string")).toBe('PackedStringArray("a", "b c", "q\\"x")');
    expect(gdVarToBytes(ps, "packed:string")).toEqual([
      34, 0, 0, 0, 3, 0, 0, 0, 2, 0, 0, 0, 97, 0, 0, 0, 4, 0, 0, 0, 98, 32, 99, 0, 4, 0, 0, 0, 113,
      34, 120, 0,
    ]);
    const pv2 = new GdPackedVector2Array([new GdVector2(1.5, -2.25), new GdVector2(3, 4)]);
    expect(gdVarToStr(pv2, "packed:vector2")).toBe("PackedVector2Array(1.5, -2.25, 3, 4)");
    expect(gdVarToBytes(pv2, "packed:vector2")).toEqual([
      35, 0, 0, 0, 2, 0, 0, 0, 0, 0, 192, 63, 0, 0, 16, 192, 0, 0, 64, 64, 0, 0, 128, 64,
    ]);
    const pv3 = new GdPackedVector3Array([new GdVector3(1, 2, 3.5)]);
    expect(gdVarToStr(pv3, "packed:vector3")).toBe("PackedVector3Array(1, 2, 3.5)");
    const pv4 = new GdPackedVector4Array([new GdVector4(1, 2, 3, 4.5)]);
    expect(gdVarToStr(pv4, "packed:vector4")).toBe("PackedVector4Array(1, 2, 3, 4.5)");
    expect(gdVarToBytes(pv4, "packed:vector4")[0]).toBe(38);
    const pc = new GdPackedColorArray([new GdColor(0.25, 0.5, 0.75, 1)]);
    expect(gdVarToStr(pc, "packed:color")).toBe("PackedColorArray(0.25, 0.5, 0.75, 1)");
    expect(gdVarToBytes(pc, "packed:color")[0]).toBe(37);
    expect(gdVarToStr(new GdPackedByteArray([]), "packed:byte")).toBe("PackedByteArray()");
    expect(gdVarToBytes(new GdPackedByteArray([]), "packed:byte")).toEqual([29, 0, 0, 0, 0, 0, 0, 0]);
    expect(gdVarToBytes(new GdPackedStringArray([]), "packed:string")).toEqual([34, 0, 0, 0, 0, 0, 0, 0]);
    const decoded = gdStrToVar("PackedByteArray(1, 2, 255)");
    expect(decoded.kind).toBe("packed");
    expect(variantToPrint(decoded)).toBe("[1, 2, 255]");
    expect(variantTypeCode(decoded)).toBe(29);
    expect(variantTypeCode(gdStrToVar('PackedStringArray("a")'))).toBe(34);
    expect(variantTypeCode(gdStrToVar("PackedColorArray(1, 0, 0, 1)"))).toBe(37);
    const pfDecoded = gdStrToVar("PackedFloat32Array(1.5, 0.12345679, -2)");
    expect(variantToPrint(pfDecoded)).toBe("[1.5, 0.12345679104328, -2.0]");
    expect(variantToPrint(gdStrToVar('PackedStringArray("a", "b c", "q\\"x")'))).toBe('["a", "b c", "q\\"x"]');
    expect(variantToPrint(gdStrToVar("PackedVector2Array(1.5, -2.25, 3, 4)"))).toBe("[(1.5, -2.25), (3.0, 4.0)]");
    expect(variantToPrint(gdStrToVar("PackedColorArray(0.25, 0.5, 0.75, 1)"))).toBe("[(0.25, 0.5, 0.75, 1.0)]");
    const roundByte = gdBytesToVar(new GdPackedByteArray(gdVarToBytes(pb, "packed:byte")));
    expect(variantToPrint(roundByte)).toBe("[1, 2, 255]");
    expect(variantTypeCode(roundByte)).toBe(29);
    const roundFloat = gdBytesToVar(new GdPackedByteArray(gdVarToBytes(pf, "packed:float32")));
    expect(variantToPrint(roundFloat)).toBe("[1.5, 0.12345679104328, -2.0]");
    expect(variantTypeCode(roundFloat)).toBe(32);
    const roundStrings = gdBytesToVar(new GdPackedByteArray(gdVarToBytes(ps, "packed:string")));
    expect(variantToPrint(roundStrings)).toBe('["a", "b c", "q\\"x"]');
    const roundVec2 = gdBytesToVar(new GdPackedByteArray(gdVarToBytes(pv2, "packed:vector2")));
    expect(variantToPrint(roundVec2)).toBe("[(1.5, -2.25), (3.0, 4.0)]");
    expect(variantTypeCode(roundVec2)).toBe(35);
    const roundVec3 = gdBytesToVar(new GdPackedByteArray(gdVarToBytes(pv3, "packed:vector3")));
    expect(variantToPrint(roundVec3)).toBe("[(1.0, 2.0, 3.5)]");
    const roundVec4 = gdBytesToVar(new GdPackedByteArray(gdVarToBytes(pv4, "packed:vector4")));
    expect(variantToPrint(roundVec4)).toBe("[(1.0, 2.0, 3.0, 4.5)]");
    expect(variantTypeCode(roundVec4)).toBe(38);
    const roundColor = gdBytesToVar(new GdPackedByteArray(gdVarToBytes(pc, "packed:color")));
    expect(variantToPrint(roundColor)).toBe("[(0.25, 0.5, 0.75, 1.0)]");
    expect(variantTypeCode(roundColor)).toBe(37);
    expect(gdHashValue(decoded, "Variant")).toBe(4224379023);
    expect(gdHashValue(roundByte, "Variant")).toBe(4224379023);
    expect(gdHashValue(pfDecoded, "Variant")).toBe(455304167);
  });
});

describe("P42 variant top-level contracts", () => {
  it("serializes top-level Variant values as construct text and binary", () => {
    const j1 = gdJsonParse('{"a": 1, "b": [true, null, "x"]}');
    expect(gdVarToStr(j1, "Variant")).toBe('{\n"a": 1.0,\n"b": [true, null, "x"]\n}');
    expect(gdVarToStr(gdJsonParse("[1, 2.5, \"hi\"]"), "Variant")).toBe('[1.0, 2.5, "hi"]');
    expect(gdVarToStr(gdJsonParse("1"), "Variant")).toBe("1.0");
    expect(gdVarToStr(gdJsonParse("1.5"), "Variant")).toBe("1.5");
    expect(gdVarToStr(gdJsonParse('"hi"'), "Variant")).toBe('"hi"');
    expect(gdVarToStr(gdJsonParse("true"), "Variant")).toBe("true");
    expect(gdVarToStr(gdJsonParse("null"), "Variant")).toBe("null");
    expect(gdVarToStr(gdJsonParse("[]"), "Variant")).toBe("[]");
    expect(gdVarToStr(gdJsonParse("{}"), "Variant")).toBe("{}");
    expect(gdVarToStr(gdJsonParse('{"o": {"x": 1, "y": [1, 2]}}'), "Variant")).toBe(
      '{\n"o": {\n"x": 1.0,\n"y": [1.0, 2.0]\n}\n}',
    );
    expect(gdVarToStr(gdStrToVar("Vector2(1, 2)"), "Variant")).toBe("Vector2(1, 2)");
    expect(gdVarToStr(gdStrToVar("PackedByteArray(1, 2)"), "Variant")).toBe("PackedByteArray(1, 2)");
    expect(gdVarToStr(gdStrToVar('[1, 2, true, null, "x"]'), "Variant")).toBe('[1, 2, true, null, "x"]');
    expect(gdVarToStr(gdStrToVar('{"a": 1, "b": [2, 3]}'), "Variant")).toBe('{\n"a": 1,\n"b": [2, 3]\n}');
    expect(gdVarToStr(gdJsonParse("[true, false]"), "Variant")).toBe("[true, false]");
    const j1Bytes = gdVarToBytes(j1, "Variant");
    expect(j1Bytes.slice(0, 12)).toEqual([27, 0, 0, 0, 2, 0, 0, 0, 4, 0, 0, 0]);
    const j2 = gdJsonParse('[1, 2.5, "hi"]');
    const j2Bytes = gdVarToBytes(j2, "Variant");
    expect(j2Bytes).toEqual([
      28, 0, 0, 0, 3, 0, 0, 0, 3, 0, 0, 0, 0, 0, 128, 63, 3, 0, 0, 0, 0, 0, 32, 64, 4, 0, 0, 0, 2,
      0, 0, 0, 104, 105, 0, 0,
    ]);
    expect(variantToPrint(gdBytesToVar(new GdPackedByteArray(j2Bytes)))).toBe('[1.0, 2.5, "hi"]');
    expect(gdVarToStr(gdBytesToVar(new GdPackedByteArray(j2Bytes)), "Variant")).toBe('[1.0, 2.5, "hi"]');
    const s1 = gdStrToVar("Vector2(1, 2)");
    expect(gdVarToBytes(s1, "Variant")).toEqual([5, 0, 0, 0, 0, 0, 128, 63, 0, 0, 0, 64]);
    expect(gdVarToStr(gdBytesToVar(new GdPackedByteArray(gdVarToBytes(s1, "Variant"))), "Variant")).toBe(
      "Vector2(1, 2)",
    );
    const sa = gdStrToVar('[1, 2, true, null, "x"]');
    expect(gdVarToStr(sa, "Variant")).toBe('[1, 2, true, null, "x"]');
    expect(gdVarToBytes(sa, "Variant").slice(0, 12)).toEqual([28, 0, 0, 0, 5, 0, 0, 0, 2, 0, 0, 0]);
    const sd = gdStrToVar('{"a": 1, "b": [2, 3]}');
    expect(gdVarToStr(sd, "Variant")).toBe('{\n"a": 1,\n"b": [2, 3]\n}');
    expect(gdVarToBytes(sd, "Variant").slice(0, 8)).toEqual([27, 0, 0, 0, 2, 0, 0, 0]);
    expect(gdBytesToVar(new GdPackedByteArray(gdVarToBytes(gdJsonParse("[true, false]"), "Variant"))).kind).toBe("array");
  });
});

describe("P43 packed byte contracts", () => {
  it("supports remaining PackedByteArray codecs and conversions", () => {
    const b = new GdPackedByteArray();
    b.resize(48);
    b.encodeFloat(0, 1.5);
    b.encodeFloat(4, -2.25);
    b.encodeDouble(8, 0.1);
    b.encodeHalf(16, 1.5);
    b.encodeHalf(18, 0.1);
    b.encodeHalf(20, -2.0);
    b.encodeS64(24, -5);
    b.encodeU64(32, 1234567890123);
    expect(b.decodeFloat(0)).toBe(1.5);
    expect(b.decodeFloat(4)).toBe(-2.25);
    expect(b.decodeDouble(8)).toBe(0.1);
    expect(b.decodeHalf(16)).toBe(1.5);
    expect(b.decodeHalf(18)).toBe(0.0999755859375);
    expect(b.decodeHalf(20)).toBe(-2);
    expect(b.decodeS64(24)).toBe(-5);
    expect(b.decodeU64(32)).toBe(1234567890123);
    const c = new GdPackedByteArray([1, 2, 3, 4, 5, 6, 7, 8]);
    c.bswap16(0, 4);
    expect(c.values()).toEqual([2, 1, 4, 3, 6, 5, 8, 7]);
    const c32 = new GdPackedByteArray([1, 2, 3, 4, 5, 6, 7, 8]);
    c32.bswap32(0, 2);
    expect(c32.values()).toEqual([4, 3, 2, 1, 8, 7, 6, 5]);
    const c64 = new GdPackedByteArray([1, 2, 3, 4, 5, 6, 7, 8]);
    c64.bswap64(0, 1);
    expect(c64.values()).toEqual([8, 7, 6, 5, 4, 3, 2, 1]);
    const cdef = new GdPackedByteArray([1, 2, 3, 4, 5, 6, 7, 8]);
    cdef.bswap16();
    expect(cdef.values()).toEqual([2, 1, 4, 3, 6, 5, 8, 7]);
    const coff = new GdPackedByteArray([1, 2, 3, 4, 5, 6, 7, 8]);
    coff.bswap16(2, 2);
    expect(coff.values()).toEqual([1, 2, 4, 3, 6, 5, 7, 8]);
    const neg = new GdPackedByteArray([255, 255, 255, 255, 255, 255, 255, 255]);
    expect(neg.decodeS64(0)).toBe(-1);
    expect(neg.decodeU64(0)).toBe(-1);
    expect(() => new GdPackedByteArray([0, 0, 0, 0, 0, 0, 0, 1]).decodeS64(0)).toThrow(RangeError);
    expect(() => c.bswap16(0, 99)).toThrow(RangeError);
    const s = new GdPackedByteArray([65, 66, 67]);
    expect(s.getStringFromAscii()).toBe("ABC");
    expect(s.getStringFromUtf16()).toBe("\u4241");
    expect(s.getStringFromUtf32()).toBe("");
    expect(s.getStringFromWchar()).toBe("\u4241");
    const u16 = new GdPackedByteArray([104, 0, 105, 0, 0, 0]);
    expect(u16.getStringFromUtf16()).toBe("hi");
    expect(u16.getStringFromWchar()).toBe("hi");
    const u32 = new GdPackedByteArray([104, 0, 0, 0, 105, 0, 0, 0]);
    expect(u32.getStringFromUtf32()).toBe("hi");
    expect(new GdPackedByteArray([65, 0, 66]).getStringFromAscii()).toBe("A");
    const f = new GdPackedByteArray();
    f.resize(16);
    f.encodeFloat(0, 1.0);
    f.encodeFloat(4, 2.0);
    f.encodeFloat(8, 3.0);
    f.encodeFloat(12, 4.0);
    expect(f.toFloat32Array().toPrintString()).toBe("[1.0, 2.0, 3.0, 4.0]");
    expect(f.toVector2Array().toPrintString()).toBe("[(1.0, 2.0), (3.0, 4.0)]");
    expect(f.toVector4Array().toPrintString()).toBe("[(1.0, 2.0, 3.0, 4.0)]");
    expect(f.toColorArray().toPrintString()).toBe("[(1.0, 2.0, 3.0, 4.0)]");
    const d = new GdPackedByteArray();
    d.resize(16);
    d.encodeDouble(0, 0.5);
    d.encodeDouble(8, 2.0);
    expect(d.toFloat64Array().toPrintString()).toBe("[0.5, 2.0]");
    const li = new GdPackedByteArray([1, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0]);
    expect(li.toInt64Array().toPrintString()).toBe("[1, 2]");
    const v3 = new GdPackedByteArray();
    v3.resize(24);
    v3.encodeFloat(0, 1.0);
    v3.encodeFloat(4, 2.0);
    v3.encodeFloat(8, 3.0);
    v3.encodeFloat(12, 4.0);
    v3.encodeFloat(16, 5.0);
    v3.encodeFloat(20, 6.0);
    expect(v3.toVector3Array().toPrintString()).toBe("[(1.0, 2.0, 3.0), (4.0, 5.0, 6.0)]");
    expect(() => f.toVector3Array()).toThrow(RangeError);
  });
});

describe("P44 packed byte variant contracts", () => {
  it("encodes and decodes embedded Variant bytes", () => {
    const v = new GdPackedByteArray();
    v.resize(64);
    const n1 = v.encodeVar(0, new GdVector2(1.5, -2.25), "vector2");
    const n2 = v.encodeVar(n1, "hi", "String");
    expect(n1).toBe(12);
    expect(n2).toBe(12);
    expect(variantToPrint(v.decodeVar(0))).toBe("(1.5, -2.25)");
    expect(variantToPrint(v.decodeVar(n1))).toBe("hi");
    expect(v.decodeVarSize(0)).toBe(12);
    expect(v.decodeVarSize(n1)).toBe(12);
    expect(v.hasEncodedVar(0)).toBe(true);
    expect(v.hasEncodedVar(n1)).toBe(true);
    const small = new GdPackedByteArray();
    small.resize(4);
    expect(small.encodeVar(0, "hello", "String")).toBe(-1);
    const b = new GdPackedByteArray();
    b.resize(64);
    expect(b.encodeVar(0, 42, "int")).toBe(8);
    expect(variantToPrint(b.decodeVar(0))).toBe("42");
    expect(b.decodeVarSize(0)).toBe(8);
    expect(b.hasEncodedVar(0)).toBe(true);
    const c = new GdPackedByteArray();
    c.resize(64);
    expect(c.encodeVar(0, 2.5, "float")).toBe(8);
    expect(variantToPrint(c.decodeVar(0))).toBe("2.5");
    expect(c.decodeVarSize(0)).toBe(8);
    const d = new GdPackedByteArray();
    d.resize(64);
    const json = gdJsonParse('{"a": 1}');
    expect(d.encodeVar(0, json, "Variant")).toBe(28);
    expect(variantToPrint(d.decodeVar(0))).toBe('{ "a": 1.0 }');
    expect(d.decodeVarSize(0)).toBe(28);
    expect(d.hasEncodedVar(0)).toBe(true);
    const e = new GdPackedByteArray();
    e.resize(64);
    expect(e.encodeVar(0, gdStrToVar("[1, 2, 3]"), "Variant")).toBe(32);
    expect(variantToPrint(e.decodeVar(0))).toBe("[1, 2, 3]");
    expect(e.decodeVarSize(0)).toBe(32);
    expect(v.hasEncodedVar(63)).toBe(false);
  });
});
