import { gdFloatRound, gdFormatFloat32, gdSnappedf } from "@gds2js/runtime";
import { GD_FLOAT_CMP_EPSILON, gdEqualApproxFloat, gdEqualApproxTolerance, gdFloatBezierDerivative, gdFloatBezierInterpolate, gdFloatCubicInterpolate, gdFloatCubicInterpolateInTime, gdFloatLerp, gdFposmodF32, gdMathClamp, gdMathSign, gdVec3Cross, gdVec3Dot, gdVec3RotatedBasis, gdVector3LengthSquared } from "./internal.ts";
import { GdVector2 } from "./vector2.ts";

export interface GdVector3Like {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export class GdVector3 {
  x: number;
  y: number;
  z: number;

  constructor(x: number | GdVector3Like = 0, y = 0, z = 0) {
    if (typeof x === "object") {
      this.x = Math.fround(x.x);
      this.y = Math.fround(x.y);
      this.z = Math.fround(x.z);
    } else {
      this.x = Math.fround(x);
      this.y = Math.fround(y);
      this.z = Math.fround(z);
    }
  }

  copy(): GdVector3 {
    return new GdVector3(this.x, this.y, this.z);
  }

  equals(other: GdVector3): boolean {
    return this.x === other.x && this.y === other.y && this.z === other.z;
  }

  add(other: GdVector3): GdVector3 {
    return new GdVector3(this.x + other.x, this.y + other.y, this.z + other.z);
  }

  sub(other: GdVector3): GdVector3 {
    return new GdVector3(this.x - other.x, this.y - other.y, this.z - other.z);
  }

  mul(other: GdVector3): GdVector3 {
    return new GdVector3(this.x * other.x, this.y * other.y, this.z * other.z);
  }

  divVec(other: GdVector3): GdVector3 {
    return new GdVector3(this.x / other.x, this.y / other.y, this.z / other.z);
  }

  scale(scalar: number): GdVector3 {
    return new GdVector3(this.x * scalar, this.y * scalar, this.z * scalar);
  }

  divScalar(scalar: number): GdVector3 {
    return new GdVector3(this.x / scalar, this.y / scalar, this.z / scalar);
  }

  negate(): GdVector3 {
    return new GdVector3(-this.x, -this.y, -this.z);
  }

  abs(): GdVector3 {
    return new GdVector3(Math.abs(this.x), Math.abs(this.y), Math.abs(this.z));
  }

  sign(): GdVector3 {
    return new GdVector3(gdMathSign(this.x), gdMathSign(this.y), gdMathSign(this.z));
  }

  min(other: GdVector3): GdVector3 {
    return new GdVector3(Math.min(this.x, other.x), Math.min(this.y, other.y), Math.min(this.z, other.z));
  }

  max(other: GdVector3): GdVector3 {
    return new GdVector3(Math.max(this.x, other.x), Math.max(this.y, other.y), Math.max(this.z, other.z));
  }

  clamp(boundsMin: GdVector3, boundsMax: GdVector3): GdVector3 {
    return new GdVector3(
      gdMathClamp(this.x, boundsMin.x, boundsMax.x),
      gdMathClamp(this.y, boundsMin.y, boundsMax.y),
      gdMathClamp(this.z, boundsMin.z, boundsMax.z),
    );
  }

  lengthSquared(): number {
    return gdVector3LengthSquared(this.x, this.y, this.z);
  }

  length(): number {
    return Math.fround(Math.sqrt(this.lengthSquared()));
  }

  distanceSquaredTo(other: GdVector3): number {
    const dx = Math.fround(other.x - this.x);
    const dy = Math.fround(other.y - this.y);
    const dz = Math.fround(other.z - this.z);
    return gdVector3LengthSquared(dx, dy, dz);
  }

  distanceTo(other: GdVector3): number {
    return Math.fround(Math.sqrt(this.distanceSquaredTo(other)));
  }

  maxAxisIndex(): number {
    return this.x < this.y ? (this.y < this.z ? 2 : 1) : this.x < this.z ? 2 : 0;
  }

  minAxisIndex(): number {
    return this.x < this.y ? (this.x < this.z ? 0 : 2) : this.y < this.z ? 1 : 2;
  }

  snapped(step: GdVector3): GdVector3 {
    return new GdVector3(gdSnappedf(this.x, step.x), gdSnappedf(this.y, step.y), gdSnappedf(this.z, step.z));
  }

  dot(other: GdVector3): number {
    return gdVec3Dot(this, other);
  }

  cross(other: GdVector3): GdVector3 {
    return gdVec3Cross(this, other);
  }

  normalized(): GdVector3 {
    const lengthSquared = gdVector3LengthSquared(this.x, this.y, this.z);
    if (lengthSquared === 0) {
      return new GdVector3(0, 0, 0);
    }
    const length = Math.fround(Math.sqrt(lengthSquared));
    return new GdVector3(this.x / length, this.y / length, this.z / length);
  }

  isNormalized(): boolean {
    return gdEqualApproxTolerance(this.lengthSquared(), 1, GD_FLOAT_CMP_EPSILON);
  }

  isEqualApprox(other: GdVector3): boolean {
    return gdEqualApproxFloat(this.x, other.x) && gdEqualApproxFloat(this.y, other.y) && gdEqualApproxFloat(this.z, other.z);
  }

  isFinite(): boolean {
    return Number.isFinite(this.x) && Number.isFinite(this.y) && Number.isFinite(this.z);
  }

  isZeroApprox(): boolean {
    return (
      Math.abs(this.x) < GD_FLOAT_CMP_EPSILON &&
      Math.abs(this.y) < GD_FLOAT_CMP_EPSILON &&
      Math.abs(this.z) < GD_FLOAT_CMP_EPSILON
    );
  }

  lerp(to: GdVector3, weight: number): GdVector3 {
    const w = Math.fround(weight);
    return new GdVector3(
      gdFloatLerp(this.x, to.x, w),
      gdFloatLerp(this.y, to.y, w),
      gdFloatLerp(this.z, to.z, w),
    );
  }

  clampf(minimum: number, maximum: number): GdVector3 {
    const low = Math.fround(minimum);
    const high = Math.fround(maximum);
    return new GdVector3(
      gdMathClamp(this.x, low, high),
      gdMathClamp(this.y, low, high),
      gdMathClamp(this.z, low, high),
    );
  }

  maxf(scalar: number): GdVector3 {
    const value = Math.fround(scalar);
    return new GdVector3(Math.max(this.x, value), Math.max(this.y, value), Math.max(this.z, value));
  }

  minf(scalar: number): GdVector3 {
    const value = Math.fround(scalar);
    return new GdVector3(Math.min(this.x, value), Math.min(this.y, value), Math.min(this.z, value));
  }

  snappedf(step: number): GdVector3 {
    const value = Math.fround(step);
    return new GdVector3(gdSnappedf(this.x, value), gdSnappedf(this.y, value), gdSnappedf(this.z, value));
  }

  floor(): GdVector3 {
    return new GdVector3(Math.floor(this.x), Math.floor(this.y), Math.floor(this.z));
  }

  ceil(): GdVector3 {
    return new GdVector3(Math.ceil(this.x), Math.ceil(this.y), Math.ceil(this.z));
  }

  round(): GdVector3 {
    return new GdVector3(gdFloatRound(this.x), gdFloatRound(this.y), gdFloatRound(this.z));
  }

  directionTo(to: GdVector3): GdVector3 {
    return new GdVector3(to.x - this.x, to.y - this.y, to.z - this.z).normalized();
  }

  angleTo(to: GdVector3): number {
    return Math.fround(Math.atan2(this.cross(to).length(), this.dot(to)));
  }

  signedAngleTo(to: GdVector3, axis: GdVector3): number {
    const crossTo = this.cross(to);
    const unsigned = Math.fround(Math.atan2(crossTo.length(), this.dot(to)));
    const sign = crossTo.dot(axis);
    return sign < 0 ? -unsigned : unsigned;
  }

  inverse(): GdVector3 {
    return new GdVector3(1 / this.x, 1 / this.y, 1 / this.z);
  }

  reflect(normal: GdVector3): GdVector3 {
    const scaled = normal.scale(2).scale(this.dot(normal));
    return scaled.sub(this);
  }

  project(to: GdVector3): GdVector3 {
    const ratio = Math.fround(this.dot(to) / to.lengthSquared());
    return to.scale(ratio);
  }

  slide(normal: GdVector3): GdVector3 {
    return this.sub(normal.scale(this.dot(normal)));
  }

  bounce(normal: GdVector3): GdVector3 {
    return this.reflect(normal).negate();
  }

  limitLength(length = 1): GdVector3 {
    const limit = Math.fround(length);
    const current = this.length();
    if (current > 0 && limit < current) {
      return this.divScalar(current).scale(limit);
    }
    return this.copy();
  }

  moveToward(to: GdVector3, delta: number): GdVector3 {
    const step = Math.fround(delta);
    const difference = to.sub(this);
    const length = difference.length();
    if (length <= step || length < GD_FLOAT_CMP_EPSILON) {
      return to.copy();
    }
    return this.add(difference.divScalar(length).scale(step));
  }

  posmod(modulus: number): GdVector3 {
    return new GdVector3(gdFposmodF32(this.x, modulus), gdFposmodF32(this.y, modulus), gdFposmodF32(this.z, modulus));
  }

  posmodv(modv: GdVector3): GdVector3 {
    return new GdVector3(gdFposmodF32(this.x, modv.x), gdFposmodF32(this.y, modv.y), gdFposmodF32(this.z, modv.z));
  }

  slerp(to: GdVector3, weight: number): GdVector3 {
    const w = Math.fround(weight);
    const startLengthSq = this.lengthSquared();
    const endLengthSq = to.lengthSquared();
    if (startLengthSq === 0 || endLengthSq === 0) {
      return this.lerp(to, w);
    }
    const axis = this.cross(to);
    const axisLengthSq = axis.lengthSquared();
    if (axisLengthSq === 0) {
      return this.lerp(to, w);
    }
    const normalizedAxis = axis.divScalar(Math.fround(Math.sqrt(axisLengthSq)));
    const startLength = Math.fround(Math.sqrt(startLengthSq));
    const resultLength = gdFloatLerp(startLength, Math.fround(Math.sqrt(endLengthSq)), w);
    const angle = this.angleTo(to);
    return gdVec3RotatedBasis(this, normalizedAxis, Math.fround(angle * w)).scale(Math.fround(resultLength / startLength));
  }

  rotated(axis: GdVector3, angle: number): GdVector3 {
    return gdVec3RotatedBasis(this, axis, angle);
  }

  cubicInterpolate(to: GdVector3, pre: GdVector3, post: GdVector3, weight: number): GdVector3 {
    const w = Math.fround(weight);
    return new GdVector3(
      gdFloatCubicInterpolate(this.x, to.x, pre.x, post.x, w),
      gdFloatCubicInterpolate(this.y, to.y, pre.y, post.y, w),
      gdFloatCubicInterpolate(this.z, to.z, pre.z, post.z, w),
    );
  }

  cubicInterpolateInTime(
    to: GdVector3,
    pre: GdVector3,
    post: GdVector3,
    weight: number,
    toTime: number,
    preTime: number,
    postTime: number,
  ): GdVector3 {
    const w = Math.fround(weight);
    const tt = Math.fround(toTime);
    const pt = Math.fround(preTime);
    const qt = Math.fround(postTime);
    return new GdVector3(
      gdFloatCubicInterpolateInTime(this.x, to.x, pre.x, post.x, w, tt, pt, qt),
      gdFloatCubicInterpolateInTime(this.y, to.y, pre.y, post.y, w, tt, pt, qt),
      gdFloatCubicInterpolateInTime(this.z, to.z, pre.z, post.z, w, tt, pt, qt),
    );
  }

  bezierInterpolate(control1: GdVector3, control2: GdVector3, end: GdVector3, t: number): GdVector3 {
    const time = Math.fround(t);
    return new GdVector3(
      gdFloatBezierInterpolate(this.x, control1.x, control2.x, end.x, time),
      gdFloatBezierInterpolate(this.y, control1.y, control2.y, end.y, time),
      gdFloatBezierInterpolate(this.z, control1.z, control2.z, end.z, time),
    );
  }

  bezierDerivative(control1: GdVector3, control2: GdVector3, end: GdVector3, t: number): GdVector3 {
    const time = Math.fround(t);
    return new GdVector3(
      gdFloatBezierDerivative(this.x, control1.x, control2.x, end.x, time),
      gdFloatBezierDerivative(this.y, control1.y, control2.y, end.y, time),
      gdFloatBezierDerivative(this.z, control1.z, control2.z, end.z, time),
    );
  }

  octahedronEncode(): GdVector2 {
    const length = Math.fround(Math.fround(Math.fround(Math.abs(this.x) + Math.abs(this.y)) + Math.abs(this.z)));
    const n = this.divScalar(length);
    let ox: number;
    let oy: number;
    if (n.z >= 0) {
      ox = n.x;
      oy = n.y;
    } else {
      ox = Math.fround(Math.fround(1 - Math.abs(n.y)) * (n.x >= 0 ? 1 : -1));
      oy = Math.fround(Math.fround(1 - Math.abs(n.x)) * (n.y >= 0 ? 1 : -1));
    }
    return new GdVector2(Math.fround(Math.fround(ox * 0.5) + 0.5), Math.fround(Math.fround(oy * 0.5) + 0.5));
  }

  lessThan(other: GdVector3): boolean {
    if (this.x !== other.x) return this.x < other.x;
    if (this.y !== other.y) return this.y < other.y;
    return this.z < other.z;
  }

  lessOrEqual(other: GdVector3): boolean {
    if (this.x !== other.x) return this.x < other.x;
    if (this.y !== other.y) return this.y < other.y;
    return this.z <= other.z;
  }

  greaterThan(other: GdVector3): boolean {
    if (this.x !== other.x) return this.x > other.x;
    if (this.y !== other.y) return this.y > other.y;
    return this.z > other.z;
  }

  greaterOrEqual(other: GdVector3): boolean {
    if (this.x !== other.x) return this.x > other.x;
    if (this.y !== other.y) return this.y > other.y;
    return this.z >= other.z;
  }

  toPrintString(): string {
    return `(${gdFormatFloat32(this.x)}, ${gdFormatFloat32(this.y)}, ${gdFormatFloat32(this.z)})`;
  }
}

export function gdVector3OctahedronDecode(oct: GdVector2): GdVector3 {
  const fx = Math.fround(Math.fround(oct.x * 2) - 1);
  const fy = Math.fround(Math.fround(oct.y * 2) - 1);
  const fz = Math.fround(Math.fround(1 - Math.abs(fx)) - Math.abs(fy));
  let tx = Math.fround(-fz);
  if (tx < 0) {
    tx = 0;
  }
  if (tx > 1) {
    tx = 1;
  }
  const t = Math.fround(tx);
  const nx = Math.fround(fx + (fx >= 0 ? -t : t));
  const ny = Math.fround(fy + (fy >= 0 ? -t : t));
  return new GdVector3(nx, ny, fz).normalized();
}
