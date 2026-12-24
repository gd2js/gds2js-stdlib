import { gdCodePointToString, gdStringCodePoints } from "./escaping.ts";

export function gdStringContainsN(value: string, needle: string): boolean {
  return gdStringFindN(value, needle) !== -1;
}

export function gdStringFindN(value: string, needle: string, from = 0): number {
  const needleLength = needle.length;
  const length = value.length;
  let start = from;
  if (start < 0) {
    start = length - needleLength + start + 1;
  }
  if (start < 0 || start > length - needleLength || needleLength === 0) {
    return -1;
  }
  const loweredNeedle = needle.toLowerCase();
  for (let index = start; index <= length - needleLength; index += 1) {
    if (value.slice(index, index + needleLength).toLowerCase() === loweredNeedle) {
      return index;
    }
  }
  return -1;
}

export function gdStringReplaceN(value: string, key: string, replacement: string): string {
  if (key.length === 0 || value.length === 0) {
    return value;
  }
  const loweredValue = value.toLowerCase();
  const loweredKey = key.toLowerCase();
  const keyLength = key.length;
  const positions: number[] = [];
  let searchFrom = 0;
  for (;;) {
    const found = loweredValue.indexOf(loweredKey, searchFrom);
    if (found < 0) break;
    positions.push(found);
    searchFrom = found + keyLength;
  }
  if (positions.length === 0) {
    return value;
  }
  let result = "";
  let last = 0;
  for (const found of positions) {
    result += value.slice(last, found) + replacement;
    last = found + keyLength;
  }
  result += value.slice(last);
  return result;
}

export function gdStringRsplit(value: string, delimiter = "", allowEmpty = true, maxsplit = 0): string[] {
  const result: string[] = [];
  let remainingLength = value.length;
  const splitterLength = delimiter.length;
  for (;;) {
    if (remainingLength < splitterLength || (maxsplit > 0 && maxsplit === result.length)) {
      if (allowEmpty || remainingLength > 0) {
        result.push(value.slice(0, remainingLength));
      }
      break;
    }
    let leftEdge: number;
    if (splitterLength === 0) {
      leftEdge = remainingLength - 1;
      if (leftEdge === 0) {
        leftEdge -= 1;
      }
    } else {
      leftEdge = value.lastIndexOf(delimiter, remainingLength - splitterLength);
    }
    if (leftEdge < 0) {
      result.push(value.slice(0, remainingLength));
      break;
    }
    const substrStart = leftEdge + splitterLength;
    if (allowEmpty || substrStart < remainingLength) {
      result.push(value.slice(substrStart, remainingLength));
    }
    remainingLength = leftEdge;
  }
  result.reverse();
  return result;
}

export function gdStringGetSliceC(value: string, delimiter: number, slice: number): string {
  if (value.length === 0 || slice < 0) {
    return "";
  }
  const points = gdStringCodePoints(value);
  let count = 0;
  let prev = 0;
  for (let index = 0; index <= points.length; index += 1) {
    const atEnd = index === points.length;
    if (atEnd || points[index] === delimiter) {
      if (slice === count) {
        let result = "";
        for (let k = prev; k < index; k += 1) {
          result += gdCodePointToString(points[k] ?? 0);
        }
        return result;
      }
      if (atEnd) {
        return "";
      }
      count += 1;
      prev = index + 1;
    }
  }
  return "";
}

export function gdStringErase(value: string, position: number, chars = 1): string {
  if (position < 0 || chars < 0) {
    throw new RangeError("String.erase position and chars must be non-negative");
  }
  if (position >= value.length) {
    return value;
  }
  const before = value.slice(0, position);
  const rest = position + chars >= value.length ? "" : value.slice(position + chars);
  return before + rest;
}

export function gdStringInsert(value: string, position: number, what: string): string {
  if (what.length === 0 || position < 0) {
    return value;
  }
  const at = position > value.length ? value.length : position;
  return value.slice(0, at) + what + value.slice(at);
}

export function gdStringRemoveChar(value: string, what: number): string {
  if (what === 0) {
    return value;
  }
  return value.split(gdCodePointToString(what)).join("");
}

export function gdStringRemoveChars(value: string, chars: string): string {
  if (chars.length === 0 || value.length === 0) {
    return value;
  }
  const points = gdStringCodePoints(chars);
  let result = "";
  for (const point of gdStringCodePoints(value)) {
    let remove = false;
    for (const key of points) {
      if (key === point) {
        remove = true;
        break;
      }
    }
    if (!remove) {
      result += gdCodePointToString(point);
    }
  }
  return result;
}

export function gdStringReplaceChar(value: string, key: number, withChar: number): string {
  if (withChar === 0 || key === 0) {
    return value;
  }
  const from = gdCodePointToString(key);
  const to = gdCodePointToString(withChar);
  if (!value.includes(from)) {
    return value;
  }
  return value.split(from).join(to);
}

export function gdStringReplaceChars(value: string, keys: string, withChar: number): string {
  if (withChar === 0 || keys.length === 0 || value.length === 0) {
    return value;
  }
  const keyPoints = gdStringCodePoints(keys);
  const replacement = gdCodePointToString(withChar);
  let result = "";
  for (const point of gdStringCodePoints(value)) {
    let replace = false;
    for (const key of keyPoints) {
      if (key === point) {
        replace = true;
        break;
      }
    }
    result += replace ? replacement : gdCodePointToString(point);
  }
  return result;
}

export function gdStringChr(code: number): string {
  if (code === 0) {
    return "\ufffd";
  }
  return gdCodePointToString(code);
}
