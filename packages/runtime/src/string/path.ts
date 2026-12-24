import { gdStringStripEdges } from "./core.ts";

function gdAsciiAlnum(code: number): boolean {
  return (code >= 0x30 && code <= 0x39) || (code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a);
}

export function gdStringIsAbsolutePath(value: string): boolean {
  const length = value.length;
  if (length > 1) {
    const first = value.charAt(0);
    return first === "/" || first === "\\" || value.indexOf(":/") !== -1 || value.indexOf(":\\") !== -1;
  }
  if (length === 1) {
    const first = value.charAt(0);
    return first === "/" || first === "\\";
  }
  return false;
}

export function gdStringIsRelativePath(value: string): boolean {
  return !gdStringIsAbsolutePath(value);
}

function gdMaxPathSeparator(value: string): number {
  const slash = value.lastIndexOf("/");
  const backslash = value.lastIndexOf("\\");
  return slash > backslash ? slash : backslash;
}

export function gdStringGetFile(value: string): string {
  const sep = gdMaxPathSeparator(value);
  if (sep === -1) {
    return value;
  }
  return value.slice(sep + 1);
}

export function gdStringGetExtension(value: string): string {
  const pos = value.lastIndexOf(".");
  if (pos < 0 || pos < gdMaxPathSeparator(value)) {
    return "";
  }
  return value.slice(pos + 1);
}

export function gdStringGetBasename(value: string): string {
  const pos = value.lastIndexOf(".");
  if (pos < 0 || pos < gdMaxPathSeparator(value)) {
    return value;
  }
  return value.slice(0, pos);
}

export function gdStringGetBaseDir(value: string): string {
  let end = 0;
  let basepos = value.indexOf("://");
  if (basepos !== -1) {
    end = basepos + 3;
  }
  if (end === 0) {
    basepos = value.indexOf(":/");
    if (basepos === -1) {
      basepos = value.indexOf(":\\");
    }
    if (basepos !== -1) {
      end = basepos + 2;
    }
  }
  if (end === 0) {
    if (value.startsWith("//") || value.startsWith("\\\\")) {
      basepos = value.indexOf("/", 2);
      if (basepos === -1) {
        basepos = value.indexOf("\\", 2);
      }
      let servpos = value.indexOf("/", basepos + 1);
      if (servpos === -1) {
        servpos = value.indexOf("\\", basepos + 1);
      }
      if (servpos !== -1) {
        end = servpos + 1;
      }
    }
  }
  if (end === 0) {
    if (value.startsWith("/")) {
      end = 1;
    }
  }
  let rest: string;
  let base: string;
  if (end !== 0) {
    rest = value.slice(end);
    base = value.slice(0, end);
  } else {
    rest = value;
    base = "";
  }
  const sep = gdMaxPathSeparator(rest);
  if (sep === -1) {
    return base;
  }
  return base + rest.slice(0, sep);
}

export function gdStringPathJoin(value: string, file: string): string {
  if (value.length === 0) {
    return file;
  }
  if (value.charAt(value.length - 1) === "/" || (file.length > 0 && file.charAt(0) === "/")) {
    return value + file;
  }
  return value + "/" + file;
}

export function gdStringSimplifyPath(value: string): string {
  let s = value;
  let drive = "";
  let found = false;
  const protocolPos = s.indexOf("://");
  if (protocolPos > 0) {
    let onlyChars = true;
    for (let i = 0; i < protocolPos; i += 1) {
      if (!gdAsciiAlnum(s.charCodeAt(i))) {
        onlyChars = false;
        break;
      }
    }
    if (onlyChars) {
      found = true;
      drive = s.slice(0, protocolPos + 3);
      s = s.slice(protocolPos + 3);
    }
  }
  if (!found) {
    if (s.startsWith("//") || s.startsWith("\\\\")) {
      drive = s.slice(0, 2);
      s = s.slice(2);
    } else if (s.startsWith("/") || s.startsWith("\\")) {
      drive = s.slice(0, 1);
      s = s.slice(1);
    } else {
      let drivePos = s.indexOf(":/");
      if (drivePos === -1) {
        drivePos = s.indexOf(":\\");
      }
      if (drivePos !== -1 && drivePos < s.indexOf("/")) {
        drive = s.slice(0, drivePos + 2);
        s = s.slice(drivePos + 2);
      }
    }
  }
  s = s.split("\\").join("/");
  for (;;) {
    const compare = s.split("//").join("/");
    if (compare === s) {
      break;
    }
    s = compare;
  }
  const dirs: string[] = [];
  let from = 0;
  for (;;) {
    const slash = s.indexOf("/", from);
    const part = slash < 0 ? s.slice(from) : s.slice(from, slash);
    if (part.length > 0) {
      dirs.push(part);
    }
    if (slash < 0) {
      break;
    }
    from = slash + 1;
  }
  const absolutePath = gdStringIsAbsolutePath(value) && !value.startsWith("res://");
  for (let i = 0; i < dirs.length; i += 1) {
    const dir = dirs[i] ?? "";
    if (dir === ".") {
      dirs.splice(i, 1);
      i -= 1;
    } else if (dir === "..") {
      if (i !== 0 && dirs[i - 1] !== "..") {
        dirs.splice(i, 1);
        dirs.splice(i - 1, 1);
        i -= 2;
      } else if (absolutePath && i === 0) {
        dirs.splice(i, 1);
        i -= 1;
      }
    }
  }
  return drive + dirs.join("/");
}

export function gdStringValidateNodeName(value: string): string {
  const invalid = '".:%/@';
  let result = "";
  for (const ch of value) {
    result += invalid.includes(ch) ? "_" : ch;
  }
  return result;
}

const GD_INVALID_FILENAME_SET = ':/\\?*"|%<>';

export function gdStringIsValidFilename(value: string): boolean {
  const stripped = gdStringStripEdges(value, true, true);
  if (stripped !== value) {
    return false;
  }
  if (stripped.length === 0) {
    return false;
  }
  for (let i = 0; i < value.length; i += 1) {
    if (GD_INVALID_FILENAME_SET.includes(value.charAt(i))) {
      return false;
    }
  }
  return true;
}

export function gdStringValidateFilename(value: string): string {
  const stripped = gdStringStripEdges(value, true, true);
  let result = "";
  for (let i = 0; i < stripped.length; i += 1) {
    const ch = stripped.charAt(i);
    result += GD_INVALID_FILENAME_SET.includes(ch) ? "_" : ch;
  }
  return result;
}
