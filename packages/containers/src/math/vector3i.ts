import { gdFormatInt, gdInt32, gdSnappedi } from "@gds2js/runtime";
import { gdInt32Mul, gdMathClamp, gdMathSign } from "./internal.ts";
import { GdVector3 } from "./vector3.ts";
import type { GdVector3Like } from "./vector3.ts";

export class GdVector3i {
  x: number;
  y: number;
  z: number;

  constructor(x: number | GdVector3Like = 0, y = 0, z = 0) {
    if (typeof x === "object") {
      this.x = gdInt32(x.x);
      this.y = gdInt32(x.y);
      this.z = gdInt32(x.z);
    } else {
      this.x = gdInt32(x);
      this.y = gdInt32(y);
      this.z = gdInt32(z);
    }
  }

  copy(): GdVector3i {
    return new GdVector3i(this.x, this.y, this.z);
  }

  equals(other: GdVector3i): boolean {
    return this.x === other.x && this.y === other.y && this.z === other.z;
  }

  add(other: GdVector3i): GdVector3i {
    return new GdVector3i(this.x + other.x, this.y + other.y, this.z + other.z);
  }

  sub(other: GdVector3i): GdVector3i {
    return new GdVector3i(this.x - other.x, this.y - other.y, this.z - other.z);
  }

  mul(other: GdVector3i): GdVector3i {
    return new GdVector3i(
      gdInt32Mul(this.x, other.x),
      gdInt32Mul(this.y, other.y),
      gdInt32Mul(this.z, other.z),
    );
  }

  divVec(other: GdVector3i): GdVector3i {
    if (other.x === 0 || other.y === 0 || other.z === 0) {
      throw new RangeError("Vector3i division by zero");
    }
    return new GdVector3i(
      Math.trunc(this.x / other.x),
      Math.trunc(this.y / other.y),
      Math.trunc(this.z / other.z),
    );
  }

  scaleInt(scalar: number): GdVector3i {
    return new GdVector3i(gdInt32Mul(this.x, scalar), gdInt32Mul(this.y, scalar), gdInt32Mul(this.z, scalar));
  }

  scaleFloat(scalar: number): GdVector3 {
    return new GdVector3(this.x * scalar, this.y * scalar, this.z * scalar);
  }

  divInt(scalar: number): GdVector3i {
    if (scalar === 0) {
      throw new RangeError("Vector3i division by zero");
    }
    return new GdVector3i(Math.trunc(this.x / scalar), Math.trunc(this.y / scalar), Math.trunc(this.z / scalar));
  }

  divFloat(scalar: number): GdVector3 {
    return new GdVector3(this.x / scalar, this.y / scalar, this.z / scalar);
  }

  negate(): GdVector3i {
    return new GdVector3i(-this.x, -this.y, -this.z);
  }

  abs(): GdVector3i {
    return new GdVector3i(Math.abs(this.x), Math.abs(this.y), Math.abs(this.z));
  }

  sign(): GdVector3i {
    return new GdVector3i(gdMathSign(this.x), gdMathSign(this.y), gdMathSign(this.z));
  }

  min(other: GdVector3i): GdVector3i {
    return new GdVector3i(Math.min(this.x, other.x), Math.min(this.y, other.y), Math.min(this.z, other.z));
  }

  max(other: GdVector3i): GdVector3i {
    return new GdVector3i(Math.max(this.x, other.x), Math.max(this.y, other.y), Math.max(this.z, other.z));
  }

  mini(withValue: number): GdVector3i {
    return new GdVector3i(
      Math.min(this.x, withValue),
      Math.min(this.y, withValue),
      Math.min(this.z, withValue),
    );
  }

  maxi(withValue: number): GdVector3i {
    return new GdVector3i(
      Math.max(this.x, withValue),
      Math.max(this.y, withValue),
      Math.max(this.z, withValue),
    );
  }

  clamp(boundsMin: GdVector3i, boundsMax: GdVector3i): GdVector3i {
    return new GdVector3i(
      gdMathClamp(this.x, boundsMin.x, boundsMax.x),
      gdMathClamp(this.y, boundsMin.y, boundsMax.y),
      gdMathClamp(this.z, boundsMin.z, boundsMax.z),
    );
  }

  clampi(boundsMin: number, boundsMax: number): GdVector3i {
    return new GdVector3i(
      gdMathClamp(this.x, boundsMin, boundsMax),
      gdMathClamp(this.y, boundsMin, boundsMax),
      gdMathClamp(this.z, boundsMin, boundsMax),
    );
  }

  private safeSquared(value: number): number {
    if (!Number.isSafeInteger(value)) {
      throw new RangeError("Vector3i squared length exceeds the safe integer range");
    }
    return value;
  }

  lengthSquared(): number {
    return this.safeSquared(this.x * this.x + this.y * this.y + this.z * this.z);
  }

  length(): number {
    return Math.sqrt(this.lengthSquared());
  }

  distanceSquaredTo(other: GdVector3i): number {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    const dz = this.z - other.z;
    return this.safeSquared(dx * dx + dy * dy + dz * dz);
  }

  distanceTo(other: GdVector3i): number {
    return Math.sqrt(this.distanceSquaredTo(other));
  }

  maxAxisIndex(): number {
    return this.x < this.y ? (this.y < this.z ? 2 : 1) : this.x < this.z ? 2 : 0;
  }

  minAxisIndex(): number {
    return this.x < this.y ? (this.x < this.z ? 0 : 2) : this.y < this.z ? 1 : 2;
  }

  snapped(step: GdVector3i): GdVector3i {
    return new GdVector3i(gdSnappedi(this.x, step.x), gdSnappedi(this.y, step.y), gdSnappedi(this.z, step.z));
  }

  snappedi(step: number): GdVector3i {
    return new GdVector3i(gdSnappedi(this.x, step), gdSnappedi(this.y, step), gdSnappedi(this.z, step));
  }

  lessThan(other: GdVector3i): boolean {
    if (this.x !== other.x) return this.x < other.x;
    if (this.y !== other.y) return this.y < other.y;
    return this.z < other.z;
  }

  lessOrEqual(other: GdVector3i): boolean {
    if (this.x !== other.x) return this.x < other.x;
    if (this.y !== other.y) return this.y < other.y;
    return this.z <= other.z;
  }

  greaterThan(other: GdVector3i): boolean {
    if (this.x !== other.x) return this.x > other.x;
    if (this.y !== other.y) return this.y > other.y;
    return this.z > other.z;
  }

  greaterOrEqual(other: GdVector3i): boolean {
    if (this.x !== other.x) return this.x > other.x;
    if (this.y !== other.y) return this.y > other.y;
    return this.z >= other.z;
  }

  toPrintString(): string {
    return `(${gdFormatInt(this.x)}, ${gdFormatInt(this.y)}, ${gdFormatInt(this.z)})`;
  }
}
