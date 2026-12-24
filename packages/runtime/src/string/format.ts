function gdPlainGrisuText(value: number): string {
  if (Number.isNaN(value)) {
    return "nan";
  }
  if (value === Number.POSITIVE_INFINITY) {
    return "inf";
  }
  if (value === Number.NEGATIVE_INFINITY) {
    return "-inf";
  }
  if (value === 0) {
    return "0";
  }
  const negative = value < 0;
  const abs = negative ? -value : value;
  const text = String(abs);
  let mantissa = text;
  let exponentPart = 0;
  const eIndex = text.indexOf("e");
  if (eIndex >= 0) {
    mantissa = text.slice(0, eIndex);
    exponentPart = Number(text.slice(eIndex + 1));
  }
  const dotIndex = mantissa.indexOf(".");
  const intPart = dotIndex >= 0 ? mantissa.slice(0, dotIndex) : mantissa;
  const fracPart = dotIndex >= 0 ? mantissa.slice(dotIndex + 1) : "";
  let digits = intPart + fracPart;
  let leadingZeros = 0;
  while (leadingZeros < digits.length - 1 && digits.charAt(leadingZeros) === "0") {
    leadingZeros += 1;
  }
  digits = digits.slice(leadingZeros);
  const decimalExponent = intPart.length - 1 - leadingZeros + exponentPart;
  let body: string;
  if (decimalExponent < -4 || decimalExponent >= 15) {
    let trimmed = digits;
    while (trimmed.length > 1 && trimmed.charAt(trimmed.length - 1) === "0") {
      trimmed = trimmed.slice(0, trimmed.length - 1);
    }
    const head = trimmed.charAt(0);
    const tail = trimmed.slice(1);
    const exponentSign = decimalExponent < 0 ? "-" : "+";
    let exponentDigits = String(Math.abs(decimalExponent));
    while (exponentDigits.length < 2) {
      exponentDigits = "0" + exponentDigits;
    }
    body = (tail.length > 0 ? head + "." + tail : head) + "e" + exponentSign + exponentDigits;
  } else if (decimalExponent >= digits.length - 1) {
    body = digits + "0".repeat(decimalExponent - (digits.length - 1));
  } else if (decimalExponent >= 0) {
    body = digits.slice(0, decimalExponent + 1) + "." + digits.slice(decimalExponent + 1);
  } else {
    body = "0." + "0".repeat(-decimalExponent - 1) + digits;
  }
  return negative ? "-" + body : body;
}

export function gdStringNumScientific(value: number): string {
  return gdPlainGrisuText(value);
}

function gdTrimFloatingZeros(text: string): string {
  if (!text.includes(".")) {
    return text;
  }
  let end = text.length;
  while (end > 0) {
    const ch = text.charAt(end - 1);
    if (ch === "0") {
      if (end >= 2 && text.charAt(end - 2) === ".") {
        break;
      }
      end -= 1;
    } else {
      break;
    }
  }
  return text.slice(0, end);
}

export function gdStringNum(value: number, decimals = -1): string {
  if (Number.isNaN(value)) {
    return "nan";
  }
  if (value === Number.POSITIVE_INFINITY) {
    return "inf";
  }
  if (value === Number.NEGATIVE_INFINITY) {
    return "-inf";
  }
  let places = decimals;
  if (places < 0) {
    places = 14;
    const abs = Math.abs(value);
    if (abs > 10) {
      places -= Math.floor(Math.log10(abs));
    }
  }
  if (places > 32) {
    places = 32;
  }
  if (places < 0) {
    places = 6;
  }
  const fixed = value.toFixed(places);
  return gdTrimFloatingZeros(fixed);
}

export function gdIntegerToString(value: bigint, base: number, capitalize: boolean): string {
  if (base < 2 || base > 36) {
    throw new RangeError("String integer base must be between 2 and 36");
  }
  if (value === 0n) {
    return "0";
  }
  const negative = value < 0n;
  let current = negative ? -value : value;
  const digits = "0123456789" + (capitalize ? "ABCDEFGHIJKLMNOPQRSTUVWXYZ" : "abcdefghijklmnopqrstuvwxyz");
  const radix = BigInt(base);
  let result = "";
  while (current > 0n) {
    const remainder = Number(current % radix);
    result = digits.charAt(remainder) + result;
    current = current / radix;
  }
  return negative ? "-" + result : result;
}

export function gdStringNumInt64(value: number, base = 10, capitalize = false): string {
  return gdIntegerToString(BigInt(Math.trunc(value)), base, capitalize);
}

export function gdStringNumUint64(value: number, base = 10, capitalize = false): string {
  return gdIntegerToString(BigInt.asUintN(64, BigInt(Math.trunc(value))), base, capitalize);
}
