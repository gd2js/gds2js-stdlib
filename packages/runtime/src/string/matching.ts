import { gdCodePointToString, gdStringCodePoints } from "./escaping.ts";
import { gdIntegerToString, gdStringNum } from "./format.ts";

function gdStringFoldEqual(left: number, right: number, caseSensitive: boolean): boolean {
  if (left === right) {
    return true;
  }
  if (caseSensitive) {
    return false;
  }
  return gdCodePointToString(left).toUpperCase() === gdCodePointToString(right).toUpperCase();
}

export function gdStringMatch(value: string, pattern: string, caseSensitive = true): boolean {
  if (pattern.length === 0 || value.length === 0) {
    return false;
  }
  const str = gdStringCodePoints(value);
  const pat = gdStringCodePoints(pattern);
  let p = 0;
  let s = 0;
  let star = -1;
  let matched = 0;
  while (s < str.length) {
    const currentPattern = p < pat.length ? (pat[p] ?? 0) : -1;
    const currentString = str[s] ?? 0;
    if (p < pat.length && currentPattern === 0x3f && currentString !== 0x2e) {
      p += 1;
      s += 1;
      continue;
    }
    if (p < pat.length && currentPattern !== 0x2a && gdStringFoldEqual(currentPattern, currentString, caseSensitive)) {
      p += 1;
      s += 1;
      continue;
    }
    if (p < pat.length && currentPattern === 0x2a) {
      star = p;
      p += 1;
      matched = s;
      continue;
    }
    if (star !== -1) {
      p = star + 1;
      matched += 1;
      s = matched;
      continue;
    }
    return false;
  }
  while (p < pat.length && pat[p] === 0x2a) {
    p += 1;
  }
  return p === pat.length;
}

export function gdStringBigrams(value: string): string[] {
  const points = gdStringCodePoints(value);
  if (points.length <= 1) {
    return [];
  }
  const result: string[] = [];
  for (let index = 0; index < points.length - 1; index += 1) {
    result.push(gdCodePointToString(points[index] ?? 0) + gdCodePointToString(points[index + 1] ?? 0));
  }
  return result;
}

export function gdStringDedent(value: string): string {
  let result = "";
  let indent = "";
  let hasIndent = false;
  let hasText = false;
  let lineStart = 0;
  let indentStop = -1;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code === 0x0a) {
      if (hasText) {
        result += value.slice(indentStop, index);
      }
      result += "\n";
      hasText = false;
      lineStart = index + 1;
      indentStop = -1;
    } else if (!hasText) {
      if (code > 32) {
        hasText = true;
        if (!hasIndent) {
          hasIndent = true;
          indent = value.slice(lineStart, index);
          indentStop = index;
        }
      }
      if (hasIndent && indentStop < 0) {
        const j = index - lineStart;
        if (j >= indent.length || value.charAt(j) !== indent.charAt(j)) {
          indentStop = index;
        }
      }
    }
  }
  if (hasText) {
    result += value.slice(indentStop);
  }
  return result;
}

export function gdStringIndent(value: string, prefix: string): string {
  let result = "";
  let lineStart = 0;
  for (let index = 0; index < value.length; index += 1) {
    if (value.charCodeAt(index) === 0x0a) {
      if (index === lineStart) {
        result += "\n";
      } else {
        result += prefix + value.slice(lineStart, index + 1);
      }
      lineStart = index + 1;
    }
  }
  if (lineStart !== value.length) {
    result += prefix + value.slice(lineStart);
  }
  return result;
}

function gdPadDecimalsText(value: string, digits: number): string {
  const dot = value.indexOf(".");
  if (dot < 0) {
    if (digits <= 0) {
      return value;
    }
    const base = value + ".";
    let result = base;
    for (let i = 0; i < digits; i += 1) {
      result += "0";
    }
    return result;
  }
  if (digits <= 0) {
    return value.slice(0, dot);
  }
  const existing = value.length - (dot + 1);
  if (existing > digits) {
    return value.slice(0, dot + digits + 1);
  }
  let result = value;
  const zeros = digits - existing;
  for (let i = 0; i < zeros; i += 1) {
    result += "0";
  }
  return result;
}

export function gdStringHumanizeSize(size: number): string {
  let magnitude = 0;
  let divisor = 1;
  while (size > divisor * 1024 && magnitude < 6) {
    divisor *= 1024;
    magnitude += 1;
  }
  if (magnitude === 0) {
    return gdIntegerToString(BigInt.asUintN(64, BigInt(Math.trunc(size))), 10, false) + " B";
  }
  const suffixes = ["", "KiB", "MiB", "GiB", "TiB", "PiB", "EiB"];
  const quotient = Math.trunc(size / divisor);
  let digits: number;
  if (quotient < 100) {
    digits = 2;
  } else if (quotient < 1024) {
    digits = 1;
  } else {
    digits = 0;
  }
  const scaled = size / divisor;
  return gdPadDecimalsText(gdStringNum(scaled), digits) + " " + (suffixes[magnitude] ?? "");
}

export function gdStringSimilarity(left: string, right: string): number {
  if (left === right) {
    return 1;
  }
  const first = gdStringCodePoints(left);
  const second = gdStringCodePoints(right);
  if (first.length < 2 || second.length < 2) {
    return 0;
  }
  const firstSize = first.length - 1;
  const secondSize = second.length - 1;
  let intersection = 0;
  for (let i = 0; i < firstSize; i += 1) {
    const a0 = first[i] ?? 0;
    const a1 = first[i + 1] ?? 0;
    for (let j = 0; j < secondSize; j += 1) {
      if (a0 === second[j] && a1 === second[j + 1]) {
        intersection += 1;
        break;
      }
    }
  }
  return Math.fround((2 * intersection) / (firstSize + secondSize));
}

export function gdStringIsSubsequenceOf(value: string, text: string, caseInsensitive = false): boolean {
  const source = gdStringCodePoints(value);
  if (source.length === 0) {
    return true;
  }
  const target = gdStringCodePoints(text);
  if (source.length > target.length) {
    return false;
  }
  let index = 0;
  for (const targetPoint of target) {
    const sourcePoint = source[index] ?? 0;
    const equal = caseInsensitive
      ? gdCodePointToString(sourcePoint).toLowerCase() === gdCodePointToString(targetPoint).toLowerCase()
      : sourcePoint === targetPoint;
    if (equal) {
      index += 1;
      if (index === source.length) {
        return true;
      }
    }
  }
  return false;
}
