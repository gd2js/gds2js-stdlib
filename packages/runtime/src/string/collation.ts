import { gdCodePointToString, gdStringCodePoints } from "./escaping.ts";

export const GD_UNICODE_ID_START = /^\p{ID_Start}$/u;

export const GD_UNICODE_ID_CONTINUE = /^\p{ID_Continue}$/u;

function gdFoldUpperPoint(point: number): number {
  const text = gdCodePointToString(point).toUpperCase();
  return text.length === 0 ? point : (text.codePointAt(0) ?? point);
}

function gdStringCaseCompare(value: string, other: string, caseInsensitive: boolean): number {
  const left = gdStringCodePoints(value);
  const right = gdStringCodePoints(other);
  if (left.length === 0 && right.length === 0) {
    return 0;
  }
  if (left.length === 0) {
    return -1;
  }
  if (right.length === 0) {
    return 1;
  }
  let index = 0;
  for (;;) {
    const a = index < left.length ? (left[index] ?? 0) : 0;
    const b = index < right.length ? (right[index] ?? 0) : 0;
    if (a === 0 && b === 0) {
      return 0;
    }
    if (a === 0) {
      return -1;
    }
    if (b === 0) {
      return 1;
    }
    const ac = caseInsensitive ? gdFoldUpperPoint(a) : a;
    const bc = caseInsensitive ? gdFoldUpperPoint(b) : b;
    if (ac < bc) {
      return -1;
    }
    if (ac > bc) {
      return 1;
    }
    index += 1;
  }
}

function gdIsAsciiDigitPoint(point: number): boolean {
  return point >= 0x30 && point <= 0x39;
}

class GdPointCursor {
  readonly points: readonly number[];
  position: number;

  constructor(points: readonly number[]) {
    this.points = points;
    this.position = 0;
  }

  at(index = this.position): number {
    return index >= 0 && index < this.points.length ? (this.points[index] ?? 0) : 0;
  }

  done(index = this.position): boolean {
    return index >= this.points.length;
  }
}

function gdNaturalCmpCommon(thisCursor: GdPointCursor, thatCursor: GdPointCursor): number {
  let thisSub = thisCursor.position;
  let thatSub = thatCursor.position;
  while (gdIsAsciiDigitPoint(thisCursor.at())) {
    thisCursor.position += 1;
  }
  while (gdIsAsciiDigitPoint(thatCursor.at())) {
    thatCursor.position += 1;
  }
  while (thisCursor.at(thisSub) === 0x30) {
    thisSub += 1;
  }
  while (thatCursor.at(thatSub) === 0x30) {
    thatSub += 1;
  }
  const thisLen = thisCursor.position - thisSub;
  const thatLen = thatCursor.position - thatSub;
  if (thisLen < thatLen) {
    return -1;
  }
  if (thisLen > thatLen) {
    return 1;
  }
  while (thisSub !== thisCursor.position && thatSub !== thatCursor.position) {
    const a = thisCursor.at(thisSub);
    const b = thatCursor.at(thatSub);
    if (a < b) {
      return -1;
    }
    if (a > b) {
      return 1;
    }
    thisSub += 1;
    thatSub += 1;
  }
  return 0;
}

function gdFileComparePrefix(a: GdPointCursor, b: GdPointCursor): number {
  while ((a.at() === 0x5f && !b.done()) || (!a.done() && b.at() === 0x5f)) {
    if (a.at() !== 0x5f) {
      return a.at() === 0x2e ? -1 : 1;
    }
    if (b.at() !== 0x5f) {
      return b.at() === 0x2e ? 1 : -1;
    }
    a.position += 1;
    b.position += 1;
  }
  return 0;
}

export function gdStringNaturalCompare(value: string, other: string, caseInsensitive: boolean, fileOrdering: boolean): number {
  if (fileOrdering) {
    const a = new GdPointCursor(gdStringCodePoints(value));
    const b = new GdPointCursor(gdStringCodePoints(other));
    const prefixResult = gdFileComparePrefix(a, b);
    if (prefixResult !== 0) {
      return prefixResult;
    }
    return gdNaturalComparePoints(a, b, caseInsensitive);
  }
  const a = new GdPointCursor(gdStringCodePoints(value));
  const b = new GdPointCursor(gdStringCodePoints(other));
  return gdNaturalComparePoints(a, b, caseInsensitive);
}

function gdNaturalComparePoints(startA: GdPointCursor, startB: GdPointCursor, caseInsensitive: boolean): number {
  const a = new GdPointCursor(startA.points);
  const b = new GdPointCursor(startB.points);
  a.position = startA.position;
  b.position = startB.position;
  while (a.at() === 0x2e || b.at() === 0x2e) {
    const ac = a.at();
    a.position += 1;
    if (ac !== 0x2e) {
      return 1;
    }
    const bc = b.at();
    b.position += 1;
    if (bc !== 0x2e) {
      return -1;
    }
    if (b.done()) {
      return 1;
    }
    if (a.done()) {
      return -1;
    }
  }
  while (!a.done()) {
    if (b.done()) {
      return 1;
    }
    if (gdIsAsciiDigitPoint(a.at())) {
      if (!gdIsAsciiDigitPoint(b.at())) {
        return -1;
      }
      const ret = gdNaturalCmpCommon(a, b);
      if (ret !== 0) {
        return ret;
      }
    } else if (gdIsAsciiDigitPoint(b.at())) {
      return 1;
    } else {
      const ac = caseInsensitive ? gdFoldUpperPoint(a.at()) : a.at();
      const bc = caseInsensitive ? gdFoldUpperPoint(b.at()) : b.at();
      if (ac < bc) {
        return -1;
      }
      if (ac > bc) {
        return 1;
      }
      a.position += 1;
      b.position += 1;
    }
  }
  if (!b.done()) {
    return -1;
  }
  return 0;
}

export function gdStringCaseCompareTo(value: string, other: string, caseInsensitive: boolean): number {
  return gdStringCaseCompare(value, other, caseInsensitive);
}
