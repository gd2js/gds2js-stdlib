import { gdCharIsDigit } from "./case.ts";
import { GD_UNICODE_ID_CONTINUE, GD_UNICODE_ID_START } from "./collation.ts";
import { gdCodePointToString, gdStringCodePoints } from "./escaping.ts";

export function gdStringIsValidInt(value: string): boolean {
  const length = value.length;
  if (length === 0) {
    return false;
  }
  let from = 0;
  if (length !== 1 && (value.charAt(0) === "+" || value.charAt(0) === "-")) {
    from += 1;
  }
  for (let index = from; index < length; index += 1) {
    if (!gdCharIsDigit(value.charAt(index))) {
      return false;
    }
  }
  return true;
}

export function gdStringIsValidFloat(value: string): boolean {
  const length = value.length;
  if (length === 0) {
    return false;
  }
  let from = 0;
  if (value.charAt(0) === "+" || value.charAt(0) === "-") {
    from += 1;
  }
  let exponentFound = false;
  let periodFound = false;
  let signFound = false;
  let exponentValuesFound = false;
  let numbersFound = false;
  for (let index = from; index < length; index += 1) {
    const ch = value.charAt(index);
    if (gdCharIsDigit(ch)) {
      if (exponentFound) {
        exponentValuesFound = true;
      } else {
        numbersFound = true;
      }
    } else if (numbersFound && !exponentFound && (ch === "e" || ch === "E")) {
      exponentFound = true;
    } else if (!periodFound && !exponentFound && ch === ".") {
      periodFound = true;
    } else if ((ch === "-" || ch === "+") && exponentFound && !exponentValuesFound && !signFound) {
      signFound = true;
    } else {
      return false;
    }
  }
  return numbersFound;
}

function gdIsAsciiIdentifierChar(code: number): boolean {
  return (
    (code >= 0x30 && code <= 0x39) ||
    (code >= 0x41 && code <= 0x5a) ||
    (code >= 0x61 && code <= 0x7a) ||
    code === 0x5f
  );
}

export function gdStringIsValidAsciiIdentifier(value: string): boolean {
  const length = value.length;
  if (length === 0) {
    return false;
  }
  const code0 = value.charCodeAt(0);
  if (code0 >= 0x30 && code0 <= 0x39) {
    return false;
  }
  for (let i = 0; i < length; i += 1) {
    if (!gdIsAsciiIdentifierChar(value.charCodeAt(i))) {
      return false;
    }
  }
  return true;
}

export function gdStringIsValidHtmlColor(value: string): boolean {
  if (value.length === 0) {
    return false;
  }
  const start = value.charAt(0) === "#" ? 1 : 0;
  const digits = value.length - start;
  if (!(digits === 3 || digits === 4 || digits === 6 || digits === 8)) {
    return false;
  }
  for (let i = start; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    const valid =
      (code >= 0x30 && code <= 0x39) ||
      (code >= 0x41 && code <= 0x46) ||
      (code >= 0x61 && code <= 0x66);
    if (!valid) {
      return false;
    }
  }
  return true;
}

export function gdStringIsValidUnicodeIdentifier(value: string): boolean {
  const points = gdStringCodePoints(value);
  if (points.length === 0) {
    return false;
  }
  const first = points[0] ?? 0;
  if (first !== 0x5f && !GD_UNICODE_ID_START.test(gdCodePointToString(first))) {
    return false;
  }
  for (let index = 1; index < points.length; index += 1) {
    const point = points[index] ?? 0;
    if (point !== 0x5f && !GD_UNICODE_ID_CONTINUE.test(gdCodePointToString(point))) {
      return false;
    }
  }
  return true;
}

function gdParseIpv4From(value: string, start: number): boolean {
  const length = value.length;
  let cur = 0;
  let next = 0;
  let parsed = false;
  for (let index = start; index < length; index += 1) {
    const code = value.charCodeAt(index);
    if (code === 0x2e) {
      if (!parsed) {
        return false;
      }
      parsed = false;
      next = 0;
      cur += 1;
      if (cur > 3) {
        return false;
      }
    } else if (code >= 0x30 && code <= 0x39) {
      parsed = true;
      next = next * 10 + (code - 0x30);
      if (next > 255) {
        return false;
      }
    } else {
      return false;
    }
  }
  if (!parsed) {
    return false;
  }
  return parsed && cur === 3;
}

function gdParseIpv6(value: string): boolean {
  const length = value.length;
  const fields = [0, 0, 0, 0, 0, 0, 0, 0];
  let cur = 0;
  let shift = -1;
  for (let i = 0; i < length; i += 1) {
    for (let j = i; j < length; j += 1) {
      const code = value.charCodeAt(j);
      if (code === 0x3a) {
        if (j + 1 === length) {
          return false;
        }
        if (value.charCodeAt(j + 1) === 0x3a) {
          if (shift > -1) {
            return false;
          } else if (j === 0) {
            shift = cur;
          } else {
            shift = cur + 1;
          }
          j += 1;
        } else if (i === j) {
          return false;
        }
        i = j;
        break;
      }
      if (j - i > 3) {
        return false;
      }
      if (code >= 0x30 && code <= 0x39) {
        fields[cur] = (((fields[cur] ?? 0) << 4) | (code - 0x30)) & 0xffff;
      } else if (code >= 0x61 && code <= 0x66) {
        fields[cur] = (((fields[cur] ?? 0) << 4) | (10 + code - 0x61)) & 0xffff;
      } else if (code >= 0x41 && code <= 0x46) {
        fields[cur] = (((fields[cur] ?? 0) << 4) | (10 + code - 0x41)) & 0xffff;
      } else if (code === 0x2e) {
        if (cur < 1 || (fields[cur - 1] ?? 0) !== 0xffff) {
          return false;
        }
        if (shift < 0 && cur !== 6) {
          return false;
        }
        fields[cur] = 0;
        fields[cur - 1] = 0;
        while (cur > 0) {
          cur -= 1;
          if ((fields[cur] ?? 0) !== 0) {
            return false;
          }
        }
        fields[5] = 0xffff;
        return gdParseIpv4From(value, i);
      } else {
        return false;
      }
      if (j + 1 === length) {
        i = j;
      }
    }
    const current = fields[cur] ?? 0;
    fields[cur] = ((current & 0xff) << 8) | ((current >>> 8) & 0xff);
    cur += 1;
    if (cur > 8 || (cur === 8 && i + 1 !== length)) {
      return false;
    }
  }
  if (shift < 0) {
    return cur === 8;
  }
  if (shift > 7) {
    return false;
  }
  return true;
}

export function gdStringIsValidIpAddress(value: string): boolean {
  if (value.length < 40 && value.includes(":")) {
    return gdParseIpv6(value);
  }
  if (value.length < 16) {
    return gdParseIpv4From(value, 0);
  }
  return false;
}
