import { GdDict } from "../variant/dict.ts";

// ---------------------------------------------------------------------------
// P14 Time helpers (Godot 4.6 core/os/time.cpp semantics)
// ---------------------------------------------------------------------------

export const GD_MONTH_DAYS_TABLE: readonly (readonly number[])[] = [
  [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
  [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
];

export const GD_UNIX_EPOCH_YEAR = 1970;

const GD_WEEKDAY_THURSDAY = 4;

function gdTimeTruncDiv(value: number, divisor: number): number {
  return Math.trunc(value / divisor);
}

export function gdIsLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function gdTotalLeapDays(year: number): number {
  if (year > 0) {
    const previous = year - 1;
    return 1 + (gdTimeTruncDiv(previous, 4) - gdTimeTruncDiv(previous, 100) + gdTimeTruncDiv(previous, 400));
  }
  return gdTimeTruncDiv(year, 4) - gdTimeTruncDiv(year, 100) + gdTimeTruncDiv(year, 400);
}

function gdYearToDays(year: number): number {
  return year * 365 + gdTotalLeapDays(year);
}

function gdDaysToYear(days: number): number {
  let year = gdTimeTruncDiv(400 * days, gdYearToDays(400));
  if (year < 0) {
    year -= 1;
  }
  if (gdYearToDays(year) > days) {
    year -= 1;
  }
  if (gdYearToDays(year + 1) <= days) {
    year += 1;
  }
  return year;
}

function gdPosMod(value: number, modulo: number): number {
  const remainder = value % modulo;
  return remainder < 0 ? remainder + modulo : remainder;
}

interface GdTimeYmd {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly weekday: number;
  readonly dayNumber: number;
}

export function gdUnixToYmd(unixTime: number): GdTimeYmd {
  const dayNumber = Math.floor(unixTime / 86400);
  let dayOfYear = dayNumber + gdYearToDays(GD_UNIX_EPOCH_YEAR);
  const year = gdDaysToYear(dayOfYear);
  dayOfYear -= gdYearToDays(year);
  const leap = gdIsLeapYear(year) ? 1 : 0;
  let monthIndex = 0;
  for (;;) {
    const monthDays = GD_MONTH_DAYS_TABLE[leap]?.[monthIndex] ?? 0;
    if (dayOfYear < monthDays) {
      break;
    }
    dayOfYear -= monthDays;
    monthIndex += 1;
  }
  return {
    year,
    month: monthIndex + 1,
    day: dayOfYear + 1,
    weekday: gdPosMod(dayNumber + GD_WEEKDAY_THURSDAY, 7),
    dayNumber,
  };
}

export function gdUnixToHms(unixTime: number): readonly [number, number, number] {
  const dayClock = gdPosMod(unixTime, 86400);
  const second = dayClock % 60;
  const minute = Math.floor(dayClock / 60) % 60;
  const hour = Math.floor(dayClock / 3600);
  return [hour, minute, second];
}

function gdPadNumber(value: number, width: number): string {
  if (value < 0) {
    return `-${String(-value).padStart(width - 1, "0")}`;
  }
  return String(value).padStart(width, "0");
}

export function gdDatetimeString(ymd: GdTimeYmd, hms: readonly [number, number, number], useSpace: boolean): string {
  const separator = useSpace ? " " : "T";
  const date = `${gdPadNumber(ymd.year, 4)}-${gdPadNumber(ymd.month, 2)}-${gdPadNumber(ymd.day, 2)}`;
  const time = `${gdPadNumber(hms[0], 2)}:${gdPadNumber(hms[1], 2)}:${gdPadNumber(hms[2], 2)}`;
  return `${date}${separator}${time}`;
}

export function gdDateString(ymd: GdTimeYmd): string {
  return `${gdPadNumber(ymd.year, 4)}-${gdPadNumber(ymd.month, 2)}-${gdPadNumber(ymd.day, 2)}`;
}

export function gdTimeString(hms: readonly [number, number, number]): string {
  return `${gdPadNumber(hms[0], 2)}:${gdPadNumber(hms[1], 2)}:${gdPadNumber(hms[2], 2)}`;
}

export function gdYmdToDayNumber(year: number, month: number, day: number): number {
  let dayNumber = day - 1;
  const leap = gdIsLeapYear(year) ? 1 : 0;
  for (let index = 0; index < month - 1; index += 1) {
    dayNumber += GD_MONTH_DAYS_TABLE[leap]?.[index] ?? 0;
  }
  dayNumber += gdYearToDays(year);
  dayNumber -= gdYearToDays(GD_UNIX_EPOCH_YEAR);
  return dayNumber;
}

export function gdDatetimeDict(ymd: GdTimeYmd, hms: readonly [number, number, number]): GdDict {
  return new GdDict(
    [
      ["year", ymd.year],
      ["month", ymd.month],
      ["day", ymd.day],
      ["weekday", ymd.weekday],
      ["hour", hms[0]],
      ["minute", hms[1]],
      ["second", hms[2]],
    ],
    "int",
  );
}
