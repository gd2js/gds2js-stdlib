import { gdFloatRound, gdFormatFloat32, gdSnappedf } from "@gds2js/runtime";
import { GD_FLOAT_CMP_EPSILON, gdEqualApproxFloat, gdEqualApproxTolerance, gdFloatBezierDerivative, gdFloatBezierInterpolate, gdFloatCubicInterpolate, gdFloatCubicInterpolateInTime, gdFloatLerp, gdFposmodF32, gdMathClamp, gdMathSign, gdVector2LengthSquared } from "./internal.ts";

export function gdVector2FromAngle(angle: number): GdVector2 {
  const a = Math.fround(angle);
  return new GdVector2(Math.cos(a), Math.sin(a));
}

export interface GdVectorLike {
  readonly x: number;
  readonly y: number;
}

export class GdVector2 {
  x: number;
  y: number;

  constructor(x: number | GdVectorLike = 0, y = 0) {
    if (typeof x === "object") {
      this.x = Math.fround(x.x);
      this.y = Math.fround(x.y);
    } else {
      this.x = Math.fround(x);
      this.y = Math.fround(y);
    }
  }

  copy(): GdVector2 {
    return new GdVector2(this.x, this.y);
  }

  equals(other: GdVector2): boolean {
    return this.x === other.x && this.y === other.y;
  }

  add(other: GdVector2): GdVector2 {
    return new GdVector2(this.x + other.x, this.y + other.y);
  }

  sub(other: GdVector2): GdVector2 {
    return new GdVector2(this.x - other.x, this.y - other.y);
  }

  mul(other: GdVector2): GdVector2 {
    return new GdVector2(this.x * other.x, this.y * other.y);
  }

  divVec(other: GdVector2): GdVector2 {
    return new GdVector2(this.x / other.x, this.y / other.y);
  }

  scale(scalar: number): GdVector2 {
    return new GdVector2(this.x * scalar, this.y * scalar);
  }

  divScalar(scalar: number): GdVector2 {
    return new GdVector2(this.x / scalar, this.y / scalar);
  }

  negate(): GdVector2 {
    return new GdVector2(-this.x, -this.y);
  }

  abs(): GdVector2 {
    return new GdVector2(Math.abs(this.x), Math.abs(this.y));
  }

  sign(): GdVector2 {
    return new GdVector2(gdMathSign(this.x), gdMathSign(this.y));
  }

  min(other: GdVector2): GdVector2 {
    return new GdVector2(Math.min(this.x, other.x), Math.min(this.y, other.y));
  }

  max(other: GdVector2): GdVector2 {
    return new GdVector2(Math.max(this.x, other.x), Math.max(this.y, other.y));
  }

  clamp(boundsMin: GdVector2, boundsMax: GdVector2): GdVector2 {
    return new GdVector2(
      gdMathClamp(this.x, boundsMin.x, boundsMax.x),
      gdMathClamp(this.y, boundsMin.y, boundsMax.y),
    );
  }

  lengthSquared(): number {
    return gdVector2LengthSquared(this.x, this.y);
  }

  length(): number {
    return Math.fround(Math.sqrt(this.lengthSquared()));
  }

  distanceSquaredTo(other: GdVector2): number {
    const dx = Math.fround(other.x - this.x);
    const dy = Math.fround(other.y - this.y);
    return gdVector2LengthSquared(dx, dy);
  }

  distanceTo(other: GdVector2): number {
    return Math.fround(Math.sqrt(this.distanceSquaredTo(other)));
  }

  maxAxisIndex(): number {
    return this.x < this.y ? 1 : 0;
  }

  minAxisIndex(): number {
    return this.x < this.y ? 0 : 1;
  }

  snapped(step: GdVector2): GdVector2 {
    return new GdVector2(gdSnappedf(this.x, step.x), gdSnappedf(this.y, step.y));
  }

  dot(other: GdVector2): number {
    const xx = Math.fround(this.x * other.x);
    const yy = Math.fround(this.y * other.y);
    return Math.fround(xx + yy);
  }

  cross(other: GdVector2): number {
    return Math.fround(Math.fround(this.x * other.y) - Math.fround(this.y * other.x));
  }

  normalized(): GdVector2 {
    const lengthSquared = gdVector2LengthSquared(this.x, this.y);
    if (lengthSquared === 0) {
      return new GdVector2(0, 0);
    }
    const length = Math.fround(Math.sqrt(lengthSquared));
    return new GdVector2(this.x / length, this.y / length);
  }

  isNormalized(): boolean {
    return gdEqualApproxTolerance(this.lengthSquared(), 1, GD_FLOAT_CMP_EPSILON);
  }

  isEqualApprox(other: GdVector2): boolean {
    return gdEqualApproxFloat(this.x, other.x) && gdEqualApproxFloat(this.y, other.y);
  }

  isFinite(): boolean {
    return Number.isFinite(this.x) && Number.isFinite(this.y);
  }

  isZeroApprox(): boolean {
    return Math.abs(this.x) < GD_FLOAT_CMP_EPSILON && Math.abs(this.y) < GD_FLOAT_CMP_EPSILON;
  }

  lerp(to: GdVector2, weight: number): GdVector2 {
    const w = Math.fround(weight);
    return new GdVector2(gdFloatLerp(this.x, to.x, w), gdFloatLerp(this.y, to.y, w));
  }

  clampf(minimum: number, maximum: number): GdVector2 {
    const low = Math.fround(minimum);
    const high = Math.fround(maximum);
    return new GdVector2(gdMathClamp(this.x, low, high), gdMathClamp(this.y, low, high));
  }

  maxf(scalar: number): GdVector2 {
    const value = Math.fround(scalar);
    return new GdVector2(Math.max(this.x, value), Math.max(this.y, value));
  }

  minf(scalar: number): GdVector2 {
    const value = Math.fround(scalar);
    return new GdVector2(Math.min(this.x, value), Math.min(this.y, value));
  }

  snappedf(step: number): GdVector2 {
    const value = Math.fround(step);
    return new GdVector2(gdSnappedf(this.x, value), gdSnappedf(this.y, value));
  }

  floor(): GdVector2 {
    return new GdVector2(Math.floor(this.x), Math.floor(this.y));
  }

  ceil(): GdVector2 {
    return new GdVector2(Math.ceil(this.x), Math.ceil(this.y));
  }

  round(): GdVector2 {
    return new GdVector2(gdFloatRound(this.x), gdFloatRound(this.y));
  }

  directionTo(to: GdVector2): GdVector2 {
    return new GdVector2(to.x - this.x, to.y - this.y).normalized();
  }

  angle(): number {
    return Math.fround(Math.atan2(this.y, this.x));
  }

  angleTo(to: GdVector2): number {
    return Math.fround(Math.atan2(this.cross(to), this.dot(to)));
  }

  angleToPoint(to: GdVector2): number {
    return new GdVector2(to.x - this.x, to.y - this.y).angle();
  }

  aspect(): number {
    return Math.fround(this.x / this.y);
  }

  orthogonal(): GdVector2 {
    return new GdVector2(this.y, -this.x);
  }

  rotated(angle: number): GdVector2 {
    const a = Math.fround(angle);
    const sine = Math.fround(Math.sin(a));
    const cosi = Math.fround(Math.cos(a));
    return new GdVector2(
      Math.fround(Math.fround(this.x * cosi) - Math.fround(this.y * sine)),
      Math.fround(Math.fround(this.x * sine) + Math.fround(this.y * cosi)),
    );
  }

  reflect(normal: GdVector2): GdVector2 {
    const scaled = normal.scale(2).scale(this.dot(normal));
    return scaled.sub(this);
  }

  project(to: GdVector2): GdVector2 {
    const ratio = Math.fround(this.dot(to) / to.lengthSquared());
    return to.scale(ratio);
  }

  slide(normal: GdVector2): GdVector2 {
    return this.sub(normal.scale(this.dot(normal)));
  }

  bounce(normal: GdVector2): GdVector2 {
    return this.reflect(normal).negate();
  }

  limitLength(length = 1): GdVector2 {
    const limit = Math.fround(length);
    const current = this.length();
    if (current > 0 && limit < current) {
      return this.divScalar(current).scale(limit);
    }
    return this.copy();
  }

  moveToward(to: GdVector2, delta: number): GdVector2 {
    const step = Math.fround(delta);
    const difference = to.sub(this);
    const length = difference.length();
    if (length <= step || length < GD_FLOAT_CMP_EPSILON) {
      return to.copy();
    }
    return this.add(difference.divScalar(length).scale(step));
  }

  posmod(modulus: number): GdVector2 {
    return new GdVector2(gdFposmodF32(this.x, modulus), gdFposmodF32(this.y, modulus));
  }

  posmodv(modv: GdVector2): GdVector2 {
    return new GdVector2(gdFposmodF32(this.x, modv.x), gdFposmodF32(this.y, modv.y));
  }

  slerp(to: GdVector2, weight: number): GdVector2 {
    const w = Math.fround(weight);
    const startLengthSq = this.lengthSquared();
    const endLengthSq = to.lengthSquared();
    if (startLengthSq === 0 || endLengthSq === 0) {
      return this.lerp(to, w);
    }
    const startLength = Math.fround(Math.sqrt(startLengthSq));
    const resultLength = gdFloatLerp(startLength, Math.fround(Math.sqrt(endLengthSq)), w);
    const angle = this.angleTo(to);
    return this.rotated(Math.fround(angle * w)).scale(Math.fround(resultLength / startLength));
  }

  cubicInterpolate(to: GdVector2, pre: GdVector2, post: GdVector2, weight: number): GdVector2 {
    const w = Math.fround(weight);
    return new GdVector2(
      gdFloatCubicInterpolate(this.x, to.x, pre.x, post.x, w),
      gdFloatCubicInterpolate(this.y, to.y, pre.y, post.y, w),
    );
  }

  cubicInterpolateInTime(
    to: GdVector2,
    pre: GdVector2,
    post: GdVector2,
    weight: number,
    toTime: number,
    preTime: number,
    postTime: number,
  ): GdVector2 {
    const w = Math.fround(weight);
    const tt = Math.fround(toTime);
    const pt = Math.fround(preTime);
    const qt = Math.fround(postTime);
    return new GdVector2(
      gdFloatCubicInterpolateInTime(this.x, to.x, pre.x, post.x, w, tt, pt, qt),
      gdFloatCubicInterpolateInTime(this.y, to.y, pre.y, post.y, w, tt, pt, qt),
    );
  }

  bezierInterpolate(control1: GdVector2, control2: GdVector2, end: GdVector2, t: number): GdVector2 {
    const time = Math.fround(t);
    return new GdVector2(
      gdFloatBezierInterpolate(this.x, control1.x, control2.x, end.x, time),
      gdFloatBezierInterpolate(this.y, control1.y, control2.y, end.y, time),
    );
  }

  bezierDerivative(control1: GdVector2, control2: GdVector2, end: GdVector2, t: number): GdVector2 {
    const time = Math.fround(t);
    return new GdVector2(
      gdFloatBezierDerivative(this.x, control1.x, control2.x, end.x, time),
      gdFloatBezierDerivative(this.y, control1.y, control2.y, end.y, time),
    );
  }

  lessThan(other: GdVector2): boolean {
    return this.x === other.x ? this.y < other.y : this.x < other.x;
  }

  lessOrEqual(other: GdVector2): boolean {
    return this.x === other.x ? this.y <= other.y : this.x < other.x;
  }

  greaterThan(other: GdVector2): boolean {
    return this.x === other.x ? this.y > other.y : this.x > other.x;
  }

  greaterOrEqual(other: GdVector2): boolean {
    return this.x === other.x ? this.y >= other.y : this.x > other.x;
  }

  toPrintString(): string {
    return `(${gdFormatFloat32(this.x)}, ${gdFormatFloat32(this.y)})`;
  }
}
