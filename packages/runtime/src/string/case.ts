function gdCharsOf(value: string): string[] {
  const chars: string[] = [];
  let index = 0;
  while (index < value.length) {
    const point = value.codePointAt(index) ?? 0;
    if (point > 0xffff) {
      const adjusted = point - 0x10000;
      chars.push(String.fromCharCode(0xd800 + (adjusted >> 10), 0xdc00 + (adjusted & 0x3ff)));
      index += 2;
    } else {
      chars.push(String.fromCharCode(point));
      index += 1;
    }
  }
  return chars;
}

function gdCharIsUpper(ch: string): boolean {
  return ch.toLowerCase() !== ch && ch.toUpperCase() === ch;
}

function gdCharIsLower(ch: string): boolean {
  return ch.toUpperCase() !== ch && ch.toLowerCase() === ch;
}

export function gdCharIsDigit(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return code >= 0x30 && code <= 0x39;
}

function gdCharIsWhitespace(ch: string): boolean {
  return (
    ch === " " ||
    ch === "\t" ||
    ch === "\n" ||
    ch === "\r" ||
    ch === "\v" ||
    ch === "\f" ||
    ch === "\u00a0"
  );
}

function gdSeparateCompoundWords(value: string): string {
  const chars = gdCharsOf(value);
  const count = chars.length;
  if (count === 0) {
    return "";
  }
  let start = 0;
  let output = "";
  let prevUpper = gdCharIsUpper(chars[0] ?? "");
  let prevLower = gdCharIsLower(chars[0] ?? "");
  let prevDigit = gdCharIsDigit(chars[0] ?? "");
  for (let index = 1; index < count; index += 1) {
    const current = chars[index] ?? "";
    const currentUpper = gdCharIsUpper(current);
    const currentLower = gdCharIsLower(current);
    const currentDigit = gdCharIsDigit(current);
    const nextLower = index + 1 < count ? gdCharIsLower(chars[index + 1] ?? "") : false;
    const condA = prevLower && currentUpper;
    const condB = (prevUpper || prevDigit) && currentUpper && nextLower;
    const condC = prevDigit && currentLower && nextLower;
    const condD = (prevUpper || prevLower) && currentDigit;
    if (condA || condB || condC || condD) {
      output += chars.slice(start, index).join("") + " ";
      start = index;
    }
    prevUpper = currentUpper;
    prevLower = currentLower;
    prevDigit = currentDigit;
  }
  output += chars.slice(start, count).join("");
  const converted: string[] = [];
  for (const ch of gdCharsOf(output)) {
    converted.push(gdCharIsWhitespace(ch) || ch === "_" || ch === "-" ? " " : ch);
  }
  return converted.join("").toLowerCase();
}

function gdCaseWords(value: string): string[] {
  const separated = gdSeparateCompoundWords(value).trim();
  if (separated.length === 0) {
    return [];
  }
  return separated.split(" ");
}

export function gdStringToCamelCase(value: string): string {
  const words = gdCaseWords(value);
  let result = "";
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index] ?? "";
    if (word.length === 0) {
      continue;
    }
    const first = word.charAt(0);
    const rest = word.slice(1);
    result += (index === 0 ? first.toLowerCase() : first.toUpperCase()) + rest;
  }
  return result;
}

export function gdStringToPascalCase(value: string): string {
  const words = gdCaseWords(value);
  let result = "";
  for (const word of words) {
    if (word.length === 0) {
      continue;
    }
    result += word.charAt(0).toUpperCase() + word.slice(1);
  }
  return result;
}

export function gdStringToSnakeCase(value: string): string {
  return gdSeparateCompoundWords(value).split(" ").join("_");
}

export function gdStringToKebabCase(value: string): string {
  return gdSeparateCompoundWords(value).split(" ").join("-");
}

export function gdStringCapitalize(value: string): string {
  const words = gdCaseWords(value);
  const parts: string[] = [];
  for (const word of words) {
    if (word.length === 0) {
      continue;
    }
    parts.push(word.charAt(0).toUpperCase() + word.slice(1));
  }
  return parts.join(" ");
}
