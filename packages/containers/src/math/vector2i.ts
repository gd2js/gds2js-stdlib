import { gdFormatInt, gdInt32, gdSnappedi } from "@gds2js/runtime";
import { gdInt32Mul, gdMathClamp, gdMathSign } from "./internal.ts";
import { GdVector2 } from "./vector2.ts";
import type { GdVectorLike } from "./vector2.ts";

export class GdVector2i {
  x: number;
  y: number;

  constructor(x: number | GdVectorLike = 0, y = 0) {
    if (typeof x === "object") {
      this.x = gdInt32(x.x);
      this.y = gdInt32(x.y);
    } else {
      this.x = gdInt32(x);
      this.y = gdInt32(y);
    }
  }

  copy(): GdVector2i {
    return new GdVector2i(this.x, this.y);
  }

  equals(other: GdVector2i): boolean {
    return this.x === other.x && this.y === other.y;
  }

  add(other: GdVector2i): GdVector2i {
    return new GdVector2i(this.x + other.x, this.y + other.y);
  }

  sub(other: GdVector2i): GdVector2i {
    return new GdVector2i(this.x - other.x, this.y - other.y);
  }

  mul(other: GdVector2i): GdVector2i {
    return new GdVector2i(gdInt32Mul(this.x, other.x), gdInt32Mul(this.y, other.y));
  }

  divVec(other: GdVector2i): GdVector2i {
    if (other.x === 0 || other.y === 0) {
      throw new RangeError("Vector2i division by zero");
    }
    return new GdVector2i(Math.trunc(this.x / other.x), Math.trunc(this.y / other.y));
  }

  scaleInt(scalar: number): GdVector2i {
    return new GdVector2i(gdInt32Mul(this.x, scalar), gdInt32Mul(this.y, scalar));
  }

  scaleFloat(scalar: number): GdVector2 {
    return new GdVector2(this.x * scalar, this.y * scalar);
  }

  divInt(scalar: number): GdVector2i {
    if (scalar === 0) {
      throw new RangeError("Vector2i division by zero");
    }
    return new GdVector2i(Math.trunc(this.x / scalar), Math.trunc(this.y / scalar));
  }

  divFloat(scalar: number): GdVector2 {
    return new GdVector2(this.x / scalar, this.y / scalar);
  }

  negate(): GdVector2i {
    return new GdVector2i(-this.x, -this.y);
  }

  abs(): GdVector2i {
    return new GdVector2i(Math.abs(this.x), Math.abs(this.y));
  }

  sign(): GdVector2i {
    return new GdVector2i(gdMathSign(this.x), gdMathSign(this.y));
  }

  min(other: GdVector2i): GdVector2i {
    return new GdVector2i(Math.min(this.x, other.x), Math.min(this.y, other.y));
  }

  max(other: GdVector2i): GdVector2i {
    return new GdVector2i(Math.max(this.x, other.x), Math.max(this.y, other.y));
  }

  mini(withValue: number): GdVector2i {
    return new GdVector2i(Math.min(this.x, withValue), Math.min(this.y, withValue));
  }

  maxi(withValue: number): GdVector2i {
    return new GdVector2i(Math.max(this.x, withValue), Math.max(this.y, withValue));
  }

  clamp(boundsMin: GdVector2i, boundsMax: GdVector2i): GdVector2i {
    return new GdVector2i(
      gdMathClamp(this.x, boundsMin.x, boundsMax.x),
      gdMathClamp(this.y, boundsMin.y, boundsMax.y),
    );
  }

  clampi(boundsMin: number, boundsMax: number): GdVector2i {
    return new GdVector2i(gdMathClamp(this.x, boundsMin, boundsMax), gdMathClamp(this.y, boundsMin, boundsMax));
  }

  private safeSquared(value: number): number {
    if (!Number.isSafeInteger(value)) {
      throw new RangeError("Vector2i squared length exceeds the safe integer range");
    }
    return value;
  }

  lengthSquared(): number {
    return this.safeSquared(this.x * this.x + this.y * this.y);
  }

  length(): number {
    return Math.sqrt(this.lengthSquared());
  }

  distanceSquaredTo(other: GdVector2i): number {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    return this.safeSquared(dx * dx + dy * dy);
  }

  distanceTo(other: GdVector2i): number {
    return Math.sqrt(this.distanceSquaredTo(other));
  }

  maxAxisIndex(): number {
    return this.x < this.y ? 1 : 0;
  }

  minAxisIndex(): number {
    return this.x < this.y ? 0 : 1;
  }

  snapped(step: GdVector2i): GdVector2i {
    return new GdVector2i(gdSnappedi(this.x, step.x), gdSnappedi(this.y, step.y));
  }

  snappedi(step: number): GdVector2i {
    return new GdVector2i(gdSnappedi(this.x, step), gdSnappedi(this.y, step));
  }

  lessThan(other: GdVector2i): boolean {
    return this.x === other.x ? this.y < other.y : this.x < other.x;
  }

  lessOrEqual(other: GdVector2i): boolean {
    return this.x === other.x ? this.y <= other.y : this.x < other.x;
  }

  greaterThan(other: GdVector2i): boolean {
    return this.x === other.x ? this.y > other.y : this.x > other.x;
  }

  greaterOrEqual(other: GdVector2i): boolean {
    return this.x === other.x ? this.y >= other.y : this.x > other.x;
  }

  toPrintString(): string {
    return `(${gdFormatInt(this.x)}, ${gdFormatInt(this.y)})`;
  }
}
