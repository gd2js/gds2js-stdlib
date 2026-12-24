import type { Host } from "@gds2js/runtime";
import { gdDatetimeDict, gdUnixToHms, gdUnixToYmd } from "./calendar.ts";
import { gdTimeDateDictFromUnix, gdTimeDateStringFromUnix, gdTimeDatetimeStringFromUnix, gdTimeTimeDictFromUnix, gdTimeTimeStringFromUnix } from "./unix.ts";
import { variantInt, variantString } from "../variant/constructors.ts";
import { GdDict } from "../variant/dict.ts";

function gdSystemUnix(host: Host, utc: boolean): number {
  const seconds = Math.floor(host.os.unixTime());
  if (utc) {
    return seconds;
  }
  return seconds + host.os.timeZoneBias() * 60;
}

export function gdTimeDatetimeDictFromSystem(host: Host, utc: boolean): GdDict {
  const unixTime = gdSystemUnix(host, utc);
  const dict = gdDatetimeDict(gdUnixToYmd(unixTime), gdUnixToHms(unixTime));
  dict.set("dst", false);
  return dict;
}

export function gdTimeDateDictFromSystem(host: Host, utc: boolean): GdDict {
  return gdTimeDateDictFromUnix(gdSystemUnix(host, utc));
}

export function gdTimeTimeDictFromSystem(host: Host, utc: boolean): GdDict {
  return gdTimeTimeDictFromUnix(gdSystemUnix(host, utc));
}

export function gdTimeDateStringFromSystem(host: Host, utc: boolean): string {
  return gdTimeDateStringFromUnix(gdSystemUnix(host, utc));
}

export function gdTimeTimeStringFromSystem(host: Host, utc: boolean): string {
  return gdTimeTimeStringFromUnix(gdSystemUnix(host, utc));
}

export function gdTimeDatetimeStringFromSystem(host: Host, utc: boolean, useSpace: boolean): string {
  return gdTimeDatetimeStringFromUnix(gdSystemUnix(host, utc), useSpace);
}

export function gdTimeZoneFromSystem(host: Host): GdDict {
  return new GdDict(
    [
      ["bias", variantInt(host.os.timeZoneBias())],
      ["name", variantString(host.os.timeZoneName())],
    ],
    undefined,
  );
}
