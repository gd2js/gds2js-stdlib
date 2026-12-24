import { gdFormatInt, gdInt32, gdSnappedi } from "@gds2js/runtime";
import { gdInt32Mul, gdMathClamp, gdMathSign } from "./internal.ts";
import { GdVector4 } from "./vector4.ts";
import type { GdVector4Like } from "./vector4.ts";

export class GdVector4i {
  x: number;
  y: number;
  z: number;
  w: number;

  constructor(x: number | GdVector4Like = 0, y = 0, z = 0, w = 0) {
    if (typeof x === "object") {
      this.x = gdInt32(x.x);
      this.y = gdInt32(x.y);
      this.z = gdInt32(x.z);
      this.w = gdInt32(x.w);
    } else {
      this.x = gdInt32(x);
      this.y = gdInt32(y);
      this.z = gdInt32(z);
      this.w = gdInt32(w);
    }
  }

  copy(): GdVector4i {
    return new GdVector4i(this.x, this.y, this.z, this.w);
  }

  equals(other: GdVector4i): boolean {
    return this.x === other.x && this.y === other.y && this.z === other.z && this.w === other.w;
  }

  add(other: GdVector4i): GdVector4i {
    return new GdVector4i(this.x + other.x, this.y + other.y, this.z + other.z, this.w + other.w);
  }

  sub(other: GdVector4i): GdVector4i {
    return new GdVector4i(this.x - other.x, this.y - other.y, this.z - other.z, this.w - other.w);
  }

  mul(other: GdVector4i): GdVector4i {
    return new GdVector4i(
      gdInt32Mul(this.x, other.x),
      gdInt32Mul(this.y, other.y),
      gdInt32Mul(this.z, other.z),
      gdInt32Mul(this.w, other.w),
    );
  }

  divVec(other: GdVector4i): GdVector4i {
    if (other.x === 0 || other.y === 0 || other.z === 0 || other.w === 0) {
      throw new RangeError("Vector4i division by zero");
    }
    return new GdVector4i(
      Math.trunc(this.x / other.x),
      Math.trunc(this.y / other.y),
      Math.trunc(this.z / other.z),
      Math.trunc(this.w / other.w),
    );
  }

  scaleInt(scalar: number): GdVector4i {
    return new GdVector4i(
      gdInt32Mul(this.x, scalar),
      gdInt32Mul(this.y, scalar),
      gdInt32Mul(this.z, scalar),
      gdInt32Mul(this.w, scalar),
    );
  }

  scaleFloat(scalar: number): GdVector4 {
    const factor = Math.fround(scalar);
    return new GdVector4(this.x * factor, this.y * factor, this.z * factor, this.w * factor);
  }

  divInt(scalar: number): GdVector4i {
    if (scalar === 0) {
      throw new RangeError("Vector4i division by zero");
    }
    return new GdVector4i(
      Math.trunc(this.x / scalar),
      Math.trunc(this.y / scalar),
      Math.trunc(this.z / scalar),
      Math.trunc(this.w / scalar),
    );
  }

  divFloat(scalar: number): GdVector4 {
    const divisor = Math.fround(scalar);
    return new GdVector4(this.x / divisor, this.y / divisor, this.z / divisor, this.w / divisor);
  }

  negate(): GdVector4i {
    return new GdVector4i(-this.x, -this.y, -this.z, -this.w);
  }

  abs(): GdVector4i {
    return new GdVector4i(Math.abs(this.x), Math.abs(this.y), Math.abs(this.z), Math.abs(this.w));
  }

  sign(): GdVector4i {
    return new GdVector4i(gdMathSign(this.x), gdMathSign(this.y), gdMathSign(this.z), gdMathSign(this.w));
  }

  min(other: GdVector4i): GdVector4i {
    return new GdVector4i(
      Math.min(this.x, other.x),
      Math.min(this.y, other.y),
      Math.min(this.z, other.z),
      Math.min(this.w, other.w),
    );
  }

  max(other: GdVector4i): GdVector4i {
    return new GdVector4i(
      Math.max(this.x, other.x),
      Math.max(this.y, other.y),
      Math.max(this.z, other.z),
      Math.max(this.w, other.w),
    );
  }

  mini(withValue: number): GdVector4i {
    return new GdVector4i(
      Math.min(this.x, withValue),
      Math.min(this.y, withValue),
      Math.min(this.z, withValue),
      Math.min(this.w, withValue),
    );
  }

  maxi(withValue: number): GdVector4i {
    return new GdVector4i(
      Math.max(this.x, withValue),
      Math.max(this.y, withValue),
      Math.max(this.z, withValue),
      Math.max(this.w, withValue),
    );
  }

  clamp(boundsMin: GdVector4i, boundsMax: GdVector4i): GdVector4i {
    return new GdVector4i(
      gdMathClamp(this.x, boundsMin.x, boundsMax.x),
      gdMathClamp(this.y, boundsMin.y, boundsMax.y),
      gdMathClamp(this.z, boundsMin.z, boundsMax.z),
      gdMathClamp(this.w, boundsMin.w, boundsMax.w),
    );
  }

  clampi(boundsMin: number, boundsMax: number): GdVector4i {
    return new GdVector4i(
      gdMathClamp(this.x, boundsMin, boundsMax),
      gdMathClamp(this.y, boundsMin, boundsMax),
      gdMathClamp(this.z, boundsMin, boundsMax),
      gdMathClamp(this.w, boundsMin, boundsMax),
    );
  }

  private safeSquared(value: number): number {
    if (!Number.isSafeInteger(value)) {
      throw new RangeError("Vector4i squared length exceeds the safe integer range");
    }
    return value;
  }

  lengthSquared(): number {
    return this.safeSquared(this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w);
  }

  length(): number {
    return Math.sqrt(this.lengthSquared());
  }

  distanceSquaredTo(other: GdVector4i): number {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    const dz = this.z - other.z;
    const dw = this.w - other.w;
    return this.safeSquared(dx * dx + dy * dy + dz * dz + dw * dw);
  }

  distanceTo(other: GdVector4i): number {
    return Math.sqrt(this.distanceSquaredTo(other));
  }

  maxAxisIndex(): number {
    let index = 0;
    let best = this.x;
    if (this.y > best) {
      best = this.y;
      index = 1;
    }
    if (this.z > best) {
      best = this.z;
      index = 2;
    }
    if (this.w > best) {
      index = 3;
    }
    return index;
  }

  minAxisIndex(): number {
    let index = 0;
    let best = this.x;
    if (this.y <= best) {
      best = this.y;
      index = 1;
    }
    if (this.z <= best) {
      best = this.z;
      index = 2;
    }
    if (this.w <= best) {
      index = 3;
    }
    return index;
  }

  snapped(step: GdVector4i): GdVector4i {
    return new GdVector4i(
      gdSnappedi(this.x, step.x),
      gdSnappedi(this.y, step.y),
      gdSnappedi(this.z, step.z),
      gdSnappedi(this.w, step.w),
    );
  }

  snappedi(step: number): GdVector4i {
    return new GdVector4i(
      gdSnappedi(this.x, step),
      gdSnappedi(this.y, step),
      gdSnappedi(this.z, step),
      gdSnappedi(this.w, step),
    );
  }

  lessThan(other: GdVector4i): boolean {
    if (this.x !== other.x) return this.x < other.x;
    if (this.y !== other.y) return this.y < other.y;
    if (this.z !== other.z) return this.z < other.z;
    return this.w < other.w;
  }

  lessOrEqual(other: GdVector4i): boolean {
    if (this.x !== other.x) return this.x < other.x;
    if (this.y !== other.y) return this.y < other.y;
    if (this.z !== other.z) return this.z < other.z;
    return this.w <= other.w;
  }

  greaterThan(other: GdVector4i): boolean {
    if (this.x !== other.x) return this.x > other.x;
    if (this.y !== other.y) return this.y > other.y;
    if (this.z !== other.z) return this.z > other.z;
    return this.w > other.w;
  }

  greaterOrEqual(other: GdVector4i): boolean {
    if (this.x !== other.x) return this.x > other.x;
    if (this.y !== other.y) return this.y > other.y;
    if (this.z !== other.z) return this.z > other.z;
    return this.w >= other.w;
  }

  toPrintString(): string {
    return `(${gdFormatInt(this.x)}, ${gdFormatInt(this.y)}, ${gdFormatInt(this.z)}, ${gdFormatInt(this.w)})`;
  }
}
