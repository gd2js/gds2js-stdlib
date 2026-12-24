import { gdFloatRound, gdFormatFloat32, gdSnappedf } from "@gds2js/runtime";
import { GD_FLOAT_CMP_EPSILON, gdEqualApproxFloat, gdEqualApproxTolerance, gdFloatCubicInterpolate, gdFloatCubicInterpolateInTime, gdFloatLerp, gdFposmodF32, gdMathClamp, gdMathSign, gdVector4Dot, gdVector4LengthSquared } from "./internal.ts";

export interface GdVector4Like {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;
}

export class GdVector4 {
  x: number;
  y: number;
  z: number;
  w: number;

  constructor(x: number | GdVector4Like = 0, y = 0, z = 0, w = 0) {
    if (typeof x === "object") {
      this.x = Math.fround(x.x);
      this.y = Math.fround(x.y);
      this.z = Math.fround(x.z);
      this.w = Math.fround(x.w);
    } else {
      this.x = Math.fround(x);
      this.y = Math.fround(y);
      this.z = Math.fround(z);
      this.w = Math.fround(w);
    }
  }

  copy(): GdVector4 {
    return new GdVector4(this.x, this.y, this.z, this.w);
  }

  equals(other: GdVector4): boolean {
    return this.x === other.x && this.y === other.y && this.z === other.z && this.w === other.w;
  }

  add(other: GdVector4): GdVector4 {
    return new GdVector4(this.x + other.x, this.y + other.y, this.z + other.z, this.w + other.w);
  }

  sub(other: GdVector4): GdVector4 {
    return new GdVector4(this.x - other.x, this.y - other.y, this.z - other.z, this.w - other.w);
  }

  mul(other: GdVector4): GdVector4 {
    return new GdVector4(this.x * other.x, this.y * other.y, this.z * other.z, this.w * other.w);
  }

  divVec(other: GdVector4): GdVector4 {
    return new GdVector4(this.x / other.x, this.y / other.y, this.z / other.z, this.w / other.w);
  }

  scale(scalar: number): GdVector4 {
    return new GdVector4(this.x * scalar, this.y * scalar, this.z * scalar, this.w * scalar);
  }

  divScalar(scalar: number): GdVector4 {
    return new GdVector4(this.x / scalar, this.y / scalar, this.z / scalar, this.w / scalar);
  }

  negate(): GdVector4 {
    return new GdVector4(-this.x, -this.y, -this.z, -this.w);
  }

  abs(): GdVector4 {
    return new GdVector4(Math.abs(this.x), Math.abs(this.y), Math.abs(this.z), Math.abs(this.w));
  }

  sign(): GdVector4 {
    return new GdVector4(gdMathSign(this.x), gdMathSign(this.y), gdMathSign(this.z), gdMathSign(this.w));
  }

  min(other: GdVector4): GdVector4 {
    return new GdVector4(
      Math.min(this.x, other.x),
      Math.min(this.y, other.y),
      Math.min(this.z, other.z),
      Math.min(this.w, other.w),
    );
  }

  max(other: GdVector4): GdVector4 {
    return new GdVector4(
      Math.max(this.x, other.x),
      Math.max(this.y, other.y),
      Math.max(this.z, other.z),
      Math.max(this.w, other.w),
    );
  }

  clamp(boundsMin: GdVector4, boundsMax: GdVector4): GdVector4 {
    return new GdVector4(
      gdMathClamp(this.x, boundsMin.x, boundsMax.x),
      gdMathClamp(this.y, boundsMin.y, boundsMax.y),
      gdMathClamp(this.z, boundsMin.z, boundsMax.z),
      gdMathClamp(this.w, boundsMin.w, boundsMax.w),
    );
  }

  lengthSquared(): number {
    return gdVector4LengthSquared(this.x, this.y, this.z, this.w);
  }

  length(): number {
    return Math.fround(Math.sqrt(this.lengthSquared()));
  }

  distanceSquaredTo(other: GdVector4): number {
    const dx = Math.fround(other.x - this.x);
    const dy = Math.fround(other.y - this.y);
    const dz = Math.fround(other.z - this.z);
    const dw = Math.fround(other.w - this.w);
    return gdVector4LengthSquared(dx, dy, dz, dw);
  }

  distanceTo(other: GdVector4): number {
    return Math.fround(Math.sqrt(this.distanceSquaredTo(other)));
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

  snapped(step: GdVector4): GdVector4 {
    return new GdVector4(
      gdSnappedf(this.x, step.x),
      gdSnappedf(this.y, step.y),
      gdSnappedf(this.z, step.z),
      gdSnappedf(this.w, step.w),
    );
  }

  dot(other: GdVector4): number {
    return gdVector4Dot(this, other);
  }

  normalized(): GdVector4 {
    const lengthSquared = gdVector4LengthSquared(this.x, this.y, this.z, this.w);
    if (lengthSquared === 0) {
      return new GdVector4(0, 0, 0, 0);
    }
    const length = Math.fround(Math.sqrt(lengthSquared));
    return new GdVector4(this.x / length, this.y / length, this.z / length, this.w / length);
  }

  isNormalized(): boolean {
    return gdEqualApproxTolerance(this.lengthSquared(), 1, GD_FLOAT_CMP_EPSILON);
  }

  isEqualApprox(other: GdVector4): boolean {
    return (
      gdEqualApproxFloat(this.x, other.x) &&
      gdEqualApproxFloat(this.y, other.y) &&
      gdEqualApproxFloat(this.z, other.z) &&
      gdEqualApproxFloat(this.w, other.w)
    );
  }

  isFinite(): boolean {
    return (
      Number.isFinite(this.x) && Number.isFinite(this.y) && Number.isFinite(this.z) && Number.isFinite(this.w)
    );
  }

  isZeroApprox(): boolean {
    return (
      Math.abs(this.x) < GD_FLOAT_CMP_EPSILON &&
      Math.abs(this.y) < GD_FLOAT_CMP_EPSILON &&
      Math.abs(this.z) < GD_FLOAT_CMP_EPSILON &&
      Math.abs(this.w) < GD_FLOAT_CMP_EPSILON
    );
  }

  lerp(to: GdVector4, weight: number): GdVector4 {
    const w = Math.fround(weight);
    return new GdVector4(
      gdFloatLerp(this.x, to.x, w),
      gdFloatLerp(this.y, to.y, w),
      gdFloatLerp(this.z, to.z, w),
      gdFloatLerp(this.w, to.w, w),
    );
  }

  clampf(minimum: number, maximum: number): GdVector4 {
    const low = Math.fround(minimum);
    const high = Math.fround(maximum);
    return new GdVector4(
      gdMathClamp(this.x, low, high),
      gdMathClamp(this.y, low, high),
      gdMathClamp(this.z, low, high),
      gdMathClamp(this.w, low, high),
    );
  }

  maxf(scalar: number): GdVector4 {
    const value = Math.fround(scalar);
    return new GdVector4(
      Math.max(this.x, value),
      Math.max(this.y, value),
      Math.max(this.z, value),
      Math.max(this.w, value),
    );
  }

  minf(scalar: number): GdVector4 {
    const value = Math.fround(scalar);
    return new GdVector4(
      Math.min(this.x, value),
      Math.min(this.y, value),
      Math.min(this.z, value),
      Math.min(this.w, value),
    );
  }

  snappedf(step: number): GdVector4 {
    const value = Math.fround(step);
    return new GdVector4(
      gdSnappedf(this.x, value),
      gdSnappedf(this.y, value),
      gdSnappedf(this.z, value),
      gdSnappedf(this.w, value),
    );
  }

  floor(): GdVector4 {
    return new GdVector4(Math.floor(this.x), Math.floor(this.y), Math.floor(this.z), Math.floor(this.w));
  }

  ceil(): GdVector4 {
    return new GdVector4(Math.ceil(this.x), Math.ceil(this.y), Math.ceil(this.z), Math.ceil(this.w));
  }

  round(): GdVector4 {
    return new GdVector4(gdFloatRound(this.x), gdFloatRound(this.y), gdFloatRound(this.z), gdFloatRound(this.w));
  }

  directionTo(to: GdVector4): GdVector4 {
    return new GdVector4(to.x - this.x, to.y - this.y, to.z - this.z, to.w - this.w).normalized();
  }

  inverse(): GdVector4 {
    return new GdVector4(1 / this.x, 1 / this.y, 1 / this.z, 1 / this.w);
  }

  posmod(modulus: number): GdVector4 {
    return new GdVector4(
      gdFposmodF32(this.x, modulus),
      gdFposmodF32(this.y, modulus),
      gdFposmodF32(this.z, modulus),
      gdFposmodF32(this.w, modulus),
    );
  }

  posmodv(modv: GdVector4): GdVector4 {
    return new GdVector4(
      gdFposmodF32(this.x, modv.x),
      gdFposmodF32(this.y, modv.y),
      gdFposmodF32(this.z, modv.z),
      gdFposmodF32(this.w, modv.w),
    );
  }

  cubicInterpolate(to: GdVector4, pre: GdVector4, post: GdVector4, weight: number): GdVector4 {
    const w = Math.fround(weight);
    return new GdVector4(
      gdFloatCubicInterpolate(this.x, to.x, pre.x, post.x, w),
      gdFloatCubicInterpolate(this.y, to.y, pre.y, post.y, w),
      gdFloatCubicInterpolate(this.z, to.z, pre.z, post.z, w),
      gdFloatCubicInterpolate(this.w, to.w, pre.w, post.w, w),
    );
  }

  cubicInterpolateInTime(
    to: GdVector4,
    pre: GdVector4,
    post: GdVector4,
    weight: number,
    toTime: number,
    preTime: number,
    postTime: number,
  ): GdVector4 {
    const w = Math.fround(weight);
    const tt = Math.fround(toTime);
    const pt = Math.fround(preTime);
    const qt = Math.fround(postTime);
    return new GdVector4(
      gdFloatCubicInterpolateInTime(this.x, to.x, pre.x, post.x, w, tt, pt, qt),
      gdFloatCubicInterpolateInTime(this.y, to.y, pre.y, post.y, w, tt, pt, qt),
      gdFloatCubicInterpolateInTime(this.z, to.z, pre.z, post.z, w, tt, pt, qt),
      gdFloatCubicInterpolateInTime(this.w, to.w, pre.w, post.w, w, tt, pt, qt),
    );
  }

  lessThan(other: GdVector4): boolean {
    if (this.x !== other.x) return this.x < other.x;
    if (this.y !== other.y) return this.y < other.y;
    if (this.z !== other.z) return this.z < other.z;
    return this.w < other.w;
  }

  lessOrEqual(other: GdVector4): boolean {
    if (this.x !== other.x) return this.x < other.x;
    if (this.y !== other.y) return this.y < other.y;
    if (this.z !== other.z) return this.z < other.z;
    return this.w <= other.w;
  }

  greaterThan(other: GdVector4): boolean {
    if (this.x !== other.x) return this.x > other.x;
    if (this.y !== other.y) return this.y > other.y;
    if (this.z !== other.z) return this.z > other.z;
    return this.w > other.w;
  }

  greaterOrEqual(other: GdVector4): boolean {
    if (this.x !== other.x) return this.x > other.x;
    if (this.y !== other.y) return this.y > other.y;
    if (this.z !== other.z) return this.z > other.z;
    return this.w >= other.w;
  }

  toPrintString(): string {
    return `(${gdFormatFloat32(this.x)}, ${gdFormatFloat32(this.y)}, ${gdFormatFloat32(this.z)}, ${gdFormatFloat32(this.w)})`;
  }
}
