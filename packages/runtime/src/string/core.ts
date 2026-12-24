export function gdStringLength(value: string): number {
  return value.length;
}

export function gdStringUpper(value: string): string {
  return value.toUpperCase();
}

export function gdStringLower(value: string): string {
  return value.toLowerCase();
}

export function gdStringSubstr(value: string, start: number, length: number): string {
  if (!Number.isInteger(start) || !Number.isInteger(length)) {
    throw new TypeError("String.substr expects int arguments");
  }
  const from = start < 0 ? Math.max(0, value.length + start) : Math.min(start, value.length);
  const end = length < 0 ? value.length : Math.min(value.length, from + length);
  return value.slice(from, Math.max(from, end));
}

export function gdStringReplace(value: string, from: string, to: string): string {
  return value.split(from).join(to);
}

export function gdStringFind(value: string, needle: string): number {
  return value.indexOf(needle);
}

export function gdStringContains(value: string, needle: string): boolean {
  return value.includes(needle);
}

function gdCountOccurrences(value: string, needle: string, from: number, to: number): number {
  if (needle === "") return 0;
  const start = Math.max(0, Math.min(from, value.length));
  const end = to === 0 ? value.length : Math.max(start, Math.min(to, value.length));
  const source = value.slice(start, end);
  if (source.length < needle.length) return 0;
  let count = 0;
  let offset = 0;
  for (;;) {
    const found = source.indexOf(needle, offset);
    if (found < 0) return count;
    count += 1;
    offset = found + needle.length;
  }
}

export function gdStringBeginsWith(value: string, prefix: string): boolean {
  return value.startsWith(prefix);
}

export function gdStringEndsWith(value: string, suffix: string): boolean {
  return value.endsWith(suffix);
}

export function gdStringCount(value: string, needle: string, from = 0, to = 0): number {
  return gdCountOccurrences(value, needle, from, to);
}

export function gdStringCountN(value: string, needle: string, from = 0, to = 0): number {
  return gdCountOccurrences(value.toLowerCase(), needle.toLowerCase(), from, to);
}

export function gdStringRfind(value: string, needle: string, from = -1): number {
  return value.lastIndexOf(needle, from < 0 ? value.length : Math.min(from, value.length));
}

export function gdStringRfindN(value: string, needle: string, from = -1): number {
  return gdStringRfind(value.toLowerCase(), needle.toLowerCase(), from);
}

export function gdStringGetSlice(value: string, delimiter: string, slice: number): string {
  const parts = value.split(delimiter);
  const index = slice < 0 ? parts.length + slice : slice;
  return parts[index] ?? "";
}

export function gdStringGetSliceCount(value: string, delimiter: string): number {
  return value.split(delimiter).length;
}

export function gdStringTrimPrefix(value: string, prefix: string): string {
  return value.startsWith(prefix) ? value.slice(prefix.length) : value;
}

export function gdStringTrimSuffix(value: string, suffix: string): string {
  return value.endsWith(suffix) ? value.slice(0, value.length - suffix.length) : value;
}

export function gdStringLeft(value: string, length: number): string {
  return length >= 0 ? value.slice(0, length) : value.slice(0, Math.max(0, value.length + length));
}

export function gdStringRight(value: string, length: number): string {
  return length >= 0 ? value.slice(Math.max(0, value.length - length)) : value.slice(Math.min(value.length, -length));
}

export function gdStringLpad(value: string, minLength: number, character: string): string {
  const missing = minLength - value.length;
  if (missing <= 0 || character === "") return value;
  return character.repeat(Math.ceil(missing / character.length)).slice(0, missing) + value;
}

export function gdStringRpad(value: string, minLength: number, character: string): string {
  const missing = minLength - value.length;
  if (missing <= 0 || character === "") return value;
  return value + character.repeat(Math.ceil(missing / character.length)).slice(0, missing);
}

export function gdStringStripEdges(value: string, left: boolean, right: boolean): string {
  let result = value;
  if (left) result = result.replace(/^\s+/, "");
  if (right) result = result.replace(/\s+$/, "");
  return result;
}

export function gdStringLstrip(value: string, chars: string): string {
  let start = 0;
  while (start < value.length && chars.includes(value.charAt(start))) start += 1;
  return value.slice(start);
}

export function gdStringRstrip(value: string, chars: string): string {
  let end = value.length;
  while (end > 0 && chars.includes(value.charAt(end - 1))) end -= 1;
  return value.slice(0, end);
}

export function gdStringPadDecimals(value: string, digits: number): string {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed.toFixed(digits) : value;
}

export function gdStringPadZeros(value: string, digits: number): string {
  const [integerPart, fractionPart] = value.split(".");
  if (integerPart === undefined) return value;
  const padded = integerPart.padStart(digits, "0");
  return fractionPart === undefined ? padded : `${padded}.${fractionPart}`;
}

export function gdStringRepeat(value: string, count: number): string {
  if (!Number.isInteger(count) || count < 0) throw new RangeError("String.repeat expects a non-negative int");
  return value.repeat(count);
}

export function gdStringReverse(value: string): string {
  return [...value].reverse().join("");
}

export function gdStringToInt(value: string): number {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function gdStringToFloat(value: string): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function gdStringIsEmpty(value: string): boolean {
  return value.length === 0;
}
