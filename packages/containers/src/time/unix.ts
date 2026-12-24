import { GD_MONTH_DAYS_TABLE, GD_UNIX_EPOCH_YEAR, gdDateString, gdDatetimeDict, gdDatetimeString, gdIsLeapYear, gdTimeString, gdUnixToHms, gdUnixToYmd, gdYmdToDayNumber } from "./calendar.ts";
import { GdDict } from "../variant/dict.ts";

export function gdTimeUnixFromDatetimeDict(datetime: GdDict): number {
  if (datetime.size() === 0) {
    return 0;
  }
  const read = (key: string, fallback: number): number => {
    if (!datetime.has(key)) {
      return fallback;
    }
    const value = datetime.get(key);
    return typeof value === "number" ? value : fallback;
  };
  const year = read("year", GD_UNIX_EPOCH_YEAR);
  const month = read("month", 1);
  const day = read("day", 1);
  const hour = read("hour", 0);
  const minute = read("minute", 0);
  const second = read("second", 0);
  if (month < 1 || month > 12 || hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
    return 0;
  }
  const daysInMonth = GD_MONTH_DAYS_TABLE[gdIsLeapYear(year) ? 1 : 0]?.[month - 1] ?? 0;
  if (day < 1 || day > daysInMonth) {
    return 0;
  }
  const dayNumber = gdYmdToDayNumber(year, month, day);
  return dayNumber * 86400 + hour * 3600 + minute * 60 + second;
}

export function gdTimeDatetimeDictFromUnix(unixTime: number): GdDict {
  return gdDatetimeDict(gdUnixToYmd(unixTime), gdUnixToHms(unixTime));
}

export function gdTimeDateDictFromUnix(unixTime: number): GdDict {
  const ymd = gdUnixToYmd(unixTime);
  return new GdDict(
    [
      ["year", ymd.year],
      ["month", ymd.month],
      ["day", ymd.day],
      ["weekday", ymd.weekday],
    ],
    "int",
  );
}

export function gdTimeTimeDictFromUnix(unixTime: number): GdDict {
  const hms = gdUnixToHms(unixTime);
  return new GdDict(
    [
      ["hour", hms[0]],
      ["minute", hms[1]],
      ["second", hms[2]],
    ],
    "int",
  );
}

export function gdTimeDateStringFromUnix(unixTime: number): string {
  return gdDateString(gdUnixToYmd(unixTime));
}

export function gdTimeTimeStringFromUnix(unixTime: number): string {
  return gdTimeString(gdUnixToHms(unixTime));
}

export function gdTimeDatetimeStringFromUnix(unixTime: number, useSpace: boolean): string {
  return gdDatetimeString(gdUnixToYmd(unixTime), gdUnixToHms(unixTime), useSpace);
}
