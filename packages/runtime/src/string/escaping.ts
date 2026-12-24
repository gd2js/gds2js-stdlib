export function gdStringCodePoints(value: string): number[] {
  const points: number[] = [];
  let index = 0;
  while (index < value.length) {
    const point = value.codePointAt(index) ?? 0;
    points.push(point);
    index += point > 0xffff ? 2 : 1;
  }
  return points;
}

export function gdCodePointToString(point: number): string {
  if (point < 0 || point > 0x10ffff) {
    return "\ufffd";
  }
  if (point <= 0xffff) {
    return String.fromCharCode(point);
  }
  const adjusted = point - 0x10000;
  return String.fromCharCode(0xd800 + (adjusted >> 10), 0xdc00 + (adjusted & 0x3ff));
}

export function gdStringCEscape(value: string): string {
  let escaped = value.split("\\").join("\\\\");
  escaped = escaped.split("\u0007").join("\\a");
  escaped = escaped.split("\b").join("\\b");
  escaped = escaped.split("\f").join("\\f");
  escaped = escaped.split("\n").join("\\n");
  escaped = escaped.split("\r").join("\\r");
  escaped = escaped.split("\t").join("\\t");
  escaped = escaped.split("\u000b").join("\\v");
  escaped = escaped.split("'").join("\\'");
  escaped = escaped.split('"').join('\\"');
  return escaped;
}

export function gdStringCUnescape(value: string): string {
  let escaped = value.split("\\a").join("\u0007");
  escaped = escaped.split("\\b").join("\b");
  escaped = escaped.split("\\f").join("\f");
  escaped = escaped.split("\\n").join("\n");
  escaped = escaped.split("\\r").join("\r");
  escaped = escaped.split("\\t").join("\t");
  escaped = escaped.split("\\v").join("\u000b");
  escaped = escaped.split("\\'").join("'");
  escaped = escaped.split('\\"').join('"');
  escaped = escaped.split("\\\\").join("\\");
  return escaped;
}

export function gdStringJsonEscape(value: string): string {
  let escaped = value.split("\\").join("\\\\");
  escaped = escaped.split("\b").join("\\b");
  escaped = escaped.split("\f").join("\\f");
  escaped = escaped.split("\n").join("\\n");
  escaped = escaped.split("\r").join("\\r");
  escaped = escaped.split("\t").join("\\t");
  escaped = escaped.split("\u000b").join("\\v");
  escaped = escaped.split('"').join('\\"');
  return escaped;
}

export function gdStringXmlEscape(value: string, escapeQuotes = false): string {
  let escaped = value.split("&").join("&amp;");
  escaped = escaped.split("<").join("&lt;");
  escaped = escaped.split(">").join("&gt;");
  if (escapeQuotes) {
    escaped = escaped.split("'").join("&apos;");
    escaped = escaped.split('"').join("&quot;");
  }
  return escaped;
}

export function gdStringXmlUnescape(value: string): string {
  const chars = gdStringCodePoints(value);
  const remainingTotal = chars.length;
  const isDigit = (point: number): boolean => point >= 0x30 && point <= 0x39;
  const hexValue = (point: number): number => {
    if (point >= 0x30 && point <= 0x39) return point - 0x30;
    if (point >= 0x61 && point <= 0x66) return point - 0x61 + 10;
    if (point >= 0x41 && point <= 0x46) return point - 0x41 + 10;
    return -1;
  };
  const matches = (start: number, text: string): boolean => {
    if (start + text.length > remainingTotal) return false;
    for (let index = 0; index < text.length; index += 1) {
      if (chars[start + index] !== text.charCodeAt(index)) return false;
    }
    return true;
  };
  let result = "";
  let position = 0;
  while (position < remainingTotal) {
    if (chars[position] === 0x26) {
      const remaining = remainingTotal - position;
      let eat = 1;
      let output = 0x26;
      if (remaining >= 4 && chars[position + 1] === 0x23) {
        let c = 0;
        let overflow = false;
        if (chars[position + 2] === 0x78) {
          for (let j = 3; j < remaining; j += 1) {
            eat = j + 1;
            const ct = chars[position + j] ?? 0;
            if (ct === 0x3b) break;
            const hv = hexValue(ct);
            if (hv < 0) break;
            if (c > 0xffffffff / 16) {
              overflow = true;
              break;
            }
            c = c * 16 + hv;
          }
        } else {
          for (let j = 2; j < remaining; j += 1) {
            eat = j + 1;
            const ct = chars[position + j] ?? 0;
            if (ct === 0x3b || !isDigit(ct)) break;
          }
          if (eat > 0 && chars[position + eat - 1] === 0x3b) {
            let text = "";
            for (let j = 2; j < eat - 1; j += 1) {
              text += String.fromCharCode(chars[position + j] ?? 0);
            }
            const parsed = Number(text);
            if (text.length > 0 && parsed > 0 && parsed <= 0xffffffff) {
              c = parsed;
            } else {
              overflow = true;
            }
          }
        }
        if (c === 0 || overflow || chars[position + eat - 1] !== 0x3b) {
          eat = 1;
          output = 0x26;
        } else {
          output = c;
        }
      } else if (remaining >= 4 && matches(position + 1, "gt;")) {
        output = 0x3e;
        eat = 4;
      } else if (remaining >= 4 && matches(position + 1, "lt;")) {
        output = 0x3c;
        eat = 4;
      } else if (remaining >= 5 && matches(position + 1, "amp;")) {
        output = 0x26;
        eat = 5;
      } else if (remaining >= 6 && matches(position + 1, "quot;")) {
        output = 0x22;
        eat = 6;
      } else if (remaining >= 6 && matches(position + 1, "apos;")) {
        output = 0x27;
        eat = 6;
      }
      result += gdCodePointToString(output);
      position += eat;
    } else {
      result += gdCodePointToString(chars[position] ?? 0);
      position += 1;
    }
  }
  return result;
}

export function gdStringStripEscapes(value: string): string {
  let result = "";
  for (const point of gdStringCodePoints(value)) {
    if (point >= 32) {
      result += gdCodePointToString(point);
    }
  }
  return result;
}
