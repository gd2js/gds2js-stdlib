import { gdFloatRound, gdFormatFloat32, gdFormatFloat32Trim, gdFormatInt, gdInt32, gdSnappedf, gdSnappedi } from "@gds2js/runtime";
import { GD_NAMED_COLORS } from "./color-names.ts";

function gdMathSign(value: number): number {
  return value > 0 ? 1 : value < 0 ? -1 : 0;
}

function gdMathClamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function gdInt32Mul(left: number, right: number): number {
  const low = (left & 0xffff) * right;
  const high = ((left >>> 16) * right) << 16;
  return (low + high) | 0;
}

function gdFloat32Mul(left: number, right: number): number {
  return Math.fround(left * right);
}

function gdVector2LengthSquared(x: number, y: number): number {
  return Math.fround(gdFloat32Mul(x, x) + gdFloat32Mul(y, y));
}

function gdVector3LengthSquared(x: number, y: number, z: number): number {
  const xx = gdFloat32Mul(x, x);
  const yy = gdFloat32Mul(y, y);
  const zz = gdFloat32Mul(z, z);
  return Math.fround(Math.fround(xx + yy) + zz);
}

function gdVector4LengthSquared(x: number, y: number, z: number, w: number): number {
  const xx = gdFloat32Mul(x, x);
  const yy = gdFloat32Mul(y, y);
  const zz = gdFloat32Mul(z, z);
  const ww = gdFloat32Mul(w, w);
  return Math.fround(Math.fround(Math.fround(xx + yy) + zz) + ww);
}

function gdVector4Dot(left: GdVector4, right: GdVector4): number {
  const xx = Math.fround(left.x * right.x);
  const yy = Math.fround(left.y * right.y);
  const zz = Math.fround(left.z * right.z);
  const ww = Math.fround(left.w * right.w);
  return Math.fround(Math.fround(Math.fround(xx + yy) + zz) + ww);
}

function gdFposmodF32(value: number, modulus: number): number {
  const mod = Math.fround(modulus);
  let result = Math.fround(value % mod);
  if ((result < 0 && mod > 0) || (result > 0 && mod < 0)) {
    result = Math.fround(result + mod);
  }
  return Math.fround(result + 0);
}

function gdFloatLerp(from: number, to: number, weight: number): number {
  const difference = Math.fround(to - from);
  const scaled = Math.fround(difference * weight);
  return Math.fround(from + scaled);
}

function gdFloatCubicInterpolate(from: number, to: number, pre: number, post: number, weight: number): number {
  const w = Math.fround(weight);
  const w2 = Math.fround(w * w);
  const w3 = Math.fround(w2 * w);
  const term0 = Math.fround(from * 2);
  const term1 = Math.fround(Math.fround(-pre + to) * w);
  const coefficient2 = Math.fround(
    Math.fround(Math.fround(Math.fround(2 * pre) - Math.fround(5 * from)) + Math.fround(4 * to)) - post,
  );
  const term2 = Math.fround(coefficient2 * w2);
  const coefficient3 = Math.fround(
    Math.fround(Math.fround(-pre + Math.fround(3 * from)) - Math.fround(3 * to)) + post,
  );
  const term3 = Math.fround(coefficient3 * w3);
  const sum = Math.fround(Math.fround(Math.fround(term0 + term1) + term2) + term3);
  return Math.fround(0.5 * sum);
}

function gdFloatCubicInterpolateInTime(
  from: number,
  to: number,
  pre: number,
  post: number,
  weight: number,
  toTime: number,
  preTime: number,
  postTime: number,
): number {
  const w = Math.fround(weight);
  const t = gdFloatLerp(0, toTime, w);
  const a1 = gdFloatLerp(
    pre,
    from,
    preTime === 0 ? 0 : Math.fround(Math.fround(t - preTime) / -preTime),
  );
  const a2 = gdFloatLerp(from, to, toTime === 0 ? 0.5 : Math.fround(t / toTime));
  const a3 = gdFloatLerp(
    to,
    post,
    Math.fround(postTime - toTime) === 0
      ? 1
      : Math.fround(Math.fround(t - toTime) / Math.fround(postTime - toTime)),
  );
  const b1 = gdFloatLerp(
    a1,
    a2,
    Math.fround(toTime - preTime) === 0
      ? 0
      : Math.fround(Math.fround(t - preTime) / Math.fround(toTime - preTime)),
  );
  const b2 = gdFloatLerp(a2, a3, postTime === 0 ? 1 : Math.fround(t / postTime));
  return gdFloatLerp(b1, b2, toTime === 0 ? 0.5 : Math.fround(t / toTime));
}

function gdFloatBezierInterpolate(start: number, control1: number, control2: number, end: number, t: number): number {
  const time = Math.fround(t);
  const omt = Math.fround(1 - time);
  const omt2 = Math.fround(omt * omt);
  const omt3 = Math.fround(omt2 * omt);
  const t2 = Math.fround(time * time);
  const t3 = Math.fround(t2 * time);
  const termA = Math.fround(start * omt3);
  const termB = Math.fround(Math.fround(Math.fround(control1 * omt2) * time) * 3);
  const termC = Math.fround(Math.fround(Math.fround(control2 * omt) * t2) * 3);
  const termD = Math.fround(end * t3);
  return Math.fround(Math.fround(Math.fround(termA + termB) + termC) + termD);
}

function gdFloatBezierDerivative(start: number, control1: number, control2: number, end: number, t: number): number {
  const time = Math.fround(t);
  const omt = Math.fround(1 - time);
  const omt2 = Math.fround(omt * omt);
  const t2 = Math.fround(time * time);
  const termA = Math.fround(Math.fround(Math.fround(control1 - start) * 3) * omt2);
  const termB = Math.fround(Math.fround(Math.fround(Math.fround(control2 - control1) * 6) * omt) * time);
  const termC = Math.fround(Math.fround(Math.fround(end - control2) * 3) * t2);
  return Math.fround(Math.fround(termA + termB) + termC);
}

export function gdVector2FromAngle(angle: number): GdVector2 {
  const a = Math.fround(angle);
  return new GdVector2(Math.cos(a), Math.sin(a));
}

function gdVec3RotatedBasis(value: GdVector3, axis: GdVector3, angle: number): GdVector3 {
  const a = Math.fround(angle);
  const axisSqX = Math.fround(axis.x * axis.x);
  const axisSqY = Math.fround(axis.y * axis.y);
  const axisSqZ = Math.fround(axis.z * axis.z);
  const cosine = Math.fround(Math.cos(a));
  const sine = Math.fround(Math.sin(a));
  const t = Math.fround(1 - cosine);
  const r00 = Math.fround(axisSqX + Math.fround(cosine * Math.fround(1 - axisSqX)));
  const r11 = Math.fround(axisSqY + Math.fround(cosine * Math.fround(1 - axisSqY)));
  const r22 = Math.fround(axisSqZ + Math.fround(cosine * Math.fround(1 - axisSqZ)));
  let xyzt = Math.fround(Math.fround(axis.x * axis.y) * t);
  let zyxs = Math.fround(axis.z * sine);
  const r01 = Math.fround(xyzt - zyxs);
  const r10 = Math.fround(xyzt + zyxs);
  xyzt = Math.fround(Math.fround(axis.x * axis.z) * t);
  zyxs = Math.fround(axis.y * sine);
  const r02 = Math.fround(xyzt + zyxs);
  const r20 = Math.fround(xyzt - zyxs);
  xyzt = Math.fround(Math.fround(axis.y * axis.z) * t);
  zyxs = Math.fround(axis.x * sine);
  const r12 = Math.fround(xyzt - zyxs);
  const r21 = Math.fround(xyzt + zyxs);
  const row0 = new GdVector3(r00, r01, r02);
  const row1 = new GdVector3(r10, r11, r12);
  const row2 = new GdVector3(r20, r21, r22);
  return new GdVector3(gdVec3Dot(row0, value), gdVec3Dot(row1, value), gdVec3Dot(row2, value));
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

const GD_FLOAT_CMP_EPSILON = Math.fround(0.00001);
const GD_QUAT_ALMOST_ONE = Math.fround(0.99999975);

function gdEqualApproxFloat(left: number, right: number): boolean {
  if (left === right) {
    return true;
  }
  let tolerance = Math.fround(GD_FLOAT_CMP_EPSILON * Math.abs(left));
  if (tolerance < GD_FLOAT_CMP_EPSILON) {
    tolerance = GD_FLOAT_CMP_EPSILON;
  }
  return Math.abs(Math.fround(left - right)) < tolerance;
}

function gdEqualApproxTolerance(left: number, right: number, tolerance: number): boolean {
  if (left === right) {
    return true;
  }
  return Math.abs(Math.fround(left - right)) < tolerance;
}

function gdFloatAcos(value: number): number {
  if (value < -1) {
    return Math.fround(Math.PI);
  }
  if (value > 1) {
    return 0;
  }
  return Math.fround(Math.acos(value));
}

function gdVec3Dot(a: GdVector3, b: GdVector3): number {
  const xx = Math.fround(a.x * b.x);
  const yy = Math.fround(a.y * b.y);
  const zz = Math.fround(a.z * b.z);
  return Math.fround(Math.fround(xx + yy) + zz);
}

function gdVec3Cross(a: GdVector3, b: GdVector3): GdVector3 {
  return new GdVector3(
    Math.fround(Math.fround(a.y * b.z) - Math.fround(a.z * b.y)),
    Math.fround(Math.fround(a.z * b.x) - Math.fround(a.x * b.z)),
    Math.fround(Math.fround(a.x * b.y) - Math.fround(a.y * b.x)),
  );
}

function gdVec3Normalized(value: GdVector3): GdVector3 {
  const lengthSq = gdVector3LengthSquared(value.x, value.y, value.z);
  if (lengthSq === 0) {
    return new GdVector3(0, 0, 0);
  }
  const length = Math.fround(Math.sqrt(lengthSq));
  return new GdVector3(value.x / length, value.y / length, value.z / length);
}

function gdVec3AnyPerpendicular(normal: GdVector3): GdVector3 {
  const p1 = new GdVector3(1, 0, 0);
  const p2 = new GdVector3(0, 1, 0);
  let p = Math.abs(gdVec3Dot(normal, p1)) > Math.fround(0.99) ? p2 : p1;
  p = p.sub(normal.scale(gdVec3Dot(normal, p)));
  if (gdVector3LengthSquared(p.x, p.y, p.z) === 0) {
    return new GdVector3(0, 0, 0);
  }
  const length = Math.fround(Math.sqrt(gdVector3LengthSquared(p.x, p.y, p.z)));
  return new GdVector3(p.x / length, p.y / length, p.z / length);
}

function gdQuatDot(a: GdQuaternion, b: GdQuaternion): number {
  const xx = Math.fround(a.x * b.x);
  const yy = Math.fround(a.y * b.y);
  const zz = Math.fround(a.z * b.z);
  const ww = Math.fround(a.w * b.w);
  return Math.fround(Math.fround(Math.fround(xx + yy) + zz) + ww);
}

export class GdPlane {
  private _normal: GdVector3;
  d: number;

  constructor(
    a: number | GdVector3 | GdPlane = 0,
    b: number | GdVector3 = 0,
    c: number | GdVector3 = 0,
    d = 0,
  ) {
    if (a instanceof GdPlane) {
      this._normal = a._normal.copy();
      this.d = a.d;
      return;
    }
    if (typeof a === "number") {
      const by = typeof b === "number" ? b : 0;
      const cy = typeof c === "number" ? c : 0;
      this._normal = new GdVector3(a, by, cy);
      this.d = Math.fround(d);
      return;
    }
    // a is GdVector3
    if (typeof b === "number") {
      this._normal = new GdVector3(a.x, a.y, a.z);
      this.d = Math.fround(b);
      return;
    }
    if (b instanceof GdVector3) {
      if (c instanceof GdVector3) {
        const p1 = a;
        const p2 = b;
        const p3 = c;
        const normal = gdVec3Normalized(gdVec3Cross(p1.sub(p3), p1.sub(p2)));
        this._normal = normal;
        this.d = gdVec3Dot(normal, p1);
        return;
      }
      this._normal = new GdVector3(a.x, a.y, a.z);
      this.d = gdVec3Dot(this._normal, b);
      return;
    }
    this._normal = new GdVector3(a.x, a.y, a.z);
    this.d = 0;
  }

  get normal(): GdVector3 {
    return this._normal.copy();
  }

  set normal(value: GdVector3) {
    this._normal = new GdVector3(value.x, value.y, value.z);
  }

  get x(): number {
    return this._normal.x;
  }

  set x(value: number) {
    this._normal.x = Math.fround(value);
  }

  get y(): number {
    return this._normal.y;
  }

  set y(value: number) {
    this._normal.y = Math.fround(value);
  }

  get z(): number {
    return this._normal.z;
  }

  set z(value: number) {
    this._normal.z = Math.fround(value);
  }

  copy(): GdPlane {
    return new GdPlane(this._normal, this.d);
  }

  equals(other: GdPlane): boolean {
    return (
      this._normal.x === other._normal.x &&
      this._normal.y === other._normal.y &&
      this._normal.z === other._normal.z &&
      this.d === other.d
    );
  }

  negate(): GdPlane {
    const n = this._normal.negate();
    return new GdPlane(n, -this.d);
  }

  distanceTo(point: GdVector3): number {
    return Math.fround(gdVec3Dot(this._normal, point) - this.d);
  }

  getCenter(): GdVector3 {
    return new GdVector3(this._normal.x * this.d, this._normal.y * this.d, this._normal.z * this.d);
  }

  isPointOver(point: GdVector3): boolean {
    return gdVec3Dot(this._normal, point) > this.d;
  }

  hasPoint(point: GdVector3, tolerance = 0.00001): boolean {
    const limit = Math.fround(tolerance);
    return Math.abs(this.distanceTo(point)) <= limit;
  }

  intersect3(b: GdPlane, c: GdPlane): { readonly kind: "vector3"; readonly value: GdVector3 } | { readonly kind: "null" } {
    const n0 = this.normal;
    const n1 = b.normal;
    const n2 = c.normal;
    const cross01 = gdVec3Cross(n0, n1);
    const denom = gdVec3Dot(cross01, n2);
    if (Math.abs(denom) < GD_FLOAT_CMP_EPSILON) {
      return { kind: "null" };
    }
    const cross12 = gdVec3Cross(n1, n2);
    const cross20 = gdVec3Cross(n2, n0);
    const combined = cross12
      .scale(this.d)
      .add(cross20.scale(b.d))
      .add(cross01.scale(c.d));
    return { kind: "vector3", value: combined.divScalar(denom) };
  }

  intersectsRay(from: GdVector3, direction: GdVector3): { readonly kind: "vector3"; readonly value: GdVector3 } | { readonly kind: "null" } {
    const den = this.normal.dot(direction);
    if (Math.abs(den) < GD_FLOAT_CMP_EPSILON) {
      return { kind: "null" };
    }
    let dist = Math.fround(Math.fround(this.normal.dot(from) - this.d) / den);
    if (dist > GD_FLOAT_CMP_EPSILON) {
      return { kind: "null" };
    }
    dist = -dist;
    return { kind: "vector3", value: from.add(direction.scale(dist)) };
  }

  intersectsSegment(begin: GdVector3, end: GdVector3): { readonly kind: "vector3"; readonly value: GdVector3 } | { readonly kind: "null" } {
    const segment = begin.sub(end);
    const den = this.normal.dot(segment);
    if (Math.abs(den) < GD_FLOAT_CMP_EPSILON) {
      return { kind: "null" };
    }
    let dist = Math.fround(Math.fround(this.normal.dot(begin) - this.d) / den);
    if (dist < -GD_FLOAT_CMP_EPSILON || dist > Math.fround(1 + GD_FLOAT_CMP_EPSILON)) {
      return { kind: "null" };
    }
    dist = -dist;
    return { kind: "vector3", value: begin.add(segment.scale(dist)) };
  }

  isEqualApprox(other: GdPlane): boolean {
    return (
      gdEqualApproxFloat(this._normal.x, other._normal.x) &&
      gdEqualApproxFloat(this._normal.y, other._normal.y) &&
      gdEqualApproxFloat(this._normal.z, other._normal.z) &&
      gdEqualApproxFloat(this.d, other.d)
    );
  }

  isFinite(): boolean {
    return (
      Number.isFinite(this._normal.x) &&
      Number.isFinite(this._normal.y) &&
      Number.isFinite(this._normal.z) &&
      Number.isFinite(this.d)
    );
  }

  normalized(): GdPlane {
    const length = Math.fround(Math.sqrt(gdVector3LengthSquared(this._normal.x, this._normal.y, this._normal.z)));
    if (length === 0) {
      return new GdPlane();
    }
    return new GdPlane(this._normal.x / length, this._normal.y / length, this._normal.z / length, this.d / length);
  }

  project(point: GdVector3): GdVector3 {
    return point.sub(this._normal.scale(this.distanceTo(point)));
  }

  toPrintString(): string {
    return `[N: ${this._normal.toPrintString()}, D: ${gdFormatFloat32Trim(this.d)}]`;
  }
}

export class GdQuaternion {
  x: number;
  y: number;
  z: number;
  w: number;

  constructor(a: number | GdQuaternion | GdVector3 = 0, b: number | GdVector3 = 0, c?: number, d?: number) {
    this.x = 0;
    this.y = 0;
    this.z = 0;
    this.w = 1;
    if (a instanceof GdQuaternion) {
      this.x = Math.fround(a.x);
      this.y = Math.fround(a.y);
      this.z = Math.fround(a.z);
      this.w = Math.fround(a.w);
      return;
    }
    if (a instanceof GdVector3) {
      if (b instanceof GdVector3) {
        const n0 = gdVec3Normalized(a);
        const n1 = gdVec3Normalized(b);
        const dot = gdVec3Dot(n0, n1);
        if (Math.abs(dot) > GD_QUAT_ALMOST_ONE) {
          if (dot >= 0) {
            this.x = 0;
            this.y = 0;
            this.z = 0;
            this.w = 1;
            return;
          }
          const axis = gdVec3AnyPerpendicular(n0);
          this.x = axis.x;
          this.y = axis.y;
          this.z = axis.z;
          this.w = 0;
        } else {
          const cross = gdVec3Cross(n0, n1);
          const s = Math.fround(Math.sqrt(Math.fround(Math.fround(1 + dot) * 2)));
          const rs = Math.fround(1 / s);
          this.x = Math.fround(cross.x * rs);
          this.y = Math.fround(cross.y * rs);
          this.z = Math.fround(cross.z * rs);
          this.w = Math.fround(s * 0.5);
        }
        this.normalizeInPlace();
        return;
      }
      if (typeof b === "number") {
        const axis = a;
        const length = Math.fround(Math.sqrt(gdVector3LengthSquared(axis.x, axis.y, axis.z)));
        if (length === 0) {
          this.x = 0;
          this.y = 0;
          this.z = 0;
          this.w = 0;
          return;
        }
        const angle = Math.fround(b);
        const half = Math.fround(angle * 0.5);
        const sinAngle = Math.fround(Math.sin(half));
        const cosAngle = Math.fround(Math.cos(half));
        const s = Math.fround(sinAngle / length);
        this.x = Math.fround(axis.x * s);
        this.y = Math.fround(axis.y * s);
        this.z = Math.fround(axis.z * s);
        this.w = cosAngle;
        return;
      }
    }
    if (typeof a === "number" && typeof b === "number" && c !== undefined && d !== undefined) {
      this.x = Math.fround(a);
      this.y = Math.fround(b);
      this.z = Math.fround(c);
      this.w = Math.fround(d);
    }
  }

  private normalizeInPlace(): void {
    const length = Math.fround(Math.sqrt(gdQuatDot(this, this)));
    const inverse = Math.fround(1 / length);
    this.x = Math.fround(this.x * inverse);
    this.y = Math.fround(this.y * inverse);
    this.z = Math.fround(this.z * inverse);
    this.w = Math.fround(this.w * inverse);
  }

  copy(): GdQuaternion {
    return new GdQuaternion(this.x, this.y, this.z, this.w);
  }

  equals(other: GdQuaternion): boolean {
    return this.x === other.x && this.y === other.y && this.z === other.z && this.w === other.w;
  }

  add(other: GdQuaternion): GdQuaternion {
    return new GdQuaternion(this.x + other.x, this.y + other.y, this.z + other.z, this.w + other.w);
  }

  sub(other: GdQuaternion): GdQuaternion {
    return new GdQuaternion(this.x - other.x, this.y - other.y, this.z - other.z, this.w - other.w);
  }

  mul(other: GdQuaternion): GdQuaternion {
    const xx = Math.fround(
      Math.fround(
        Math.fround(Math.fround(this.w * other.x) + Math.fround(this.x * other.w)) +
          Math.fround(this.y * other.z),
      ) - Math.fround(this.z * other.y),
    );
    const yy = Math.fround(
      Math.fround(
        Math.fround(Math.fround(this.w * other.y) + Math.fround(this.y * other.w)) +
          Math.fround(this.z * other.x),
      ) - Math.fround(this.x * other.z),
    );
    const zz = Math.fround(
      Math.fround(
        Math.fround(Math.fround(this.w * other.z) + Math.fround(this.z * other.w)) +
          Math.fround(this.x * other.y),
      ) - Math.fround(this.y * other.x),
    );
    const ww = Math.fround(
      Math.fround(
        Math.fround(Math.fround(this.w * other.w) - Math.fround(this.x * other.x)) -
          Math.fround(this.y * other.y),
      ) - Math.fround(this.z * other.z),
    );
    return new GdQuaternion(xx, yy, zz, ww);
  }

  mulVector(point: GdVector3): GdVector3 {
    return this.xform(point, false);
  }

  mulVectorInverse(point: GdVector3): GdVector3 {
    return this.xform(point, true);
  }

  private xform(point: GdVector3, inverted: boolean): GdVector3 {
    const ux = inverted ? -this.x : this.x;
    const uy = inverted ? -this.y : this.y;
    const uz = inverted ? -this.z : this.z;
    const uw = this.w;
    const u = new GdVector3(ux, uy, uz);
    const uv = gdVec3Cross(u, point);
    const first = uv.scale(uw);
    const second = gdVec3Cross(u, uv);
    const combined = first.add(second).scale(2);
    return point.add(combined);
  }

  scale(scalar: number): GdQuaternion {
    const factor = Math.fround(scalar);
    return new GdQuaternion(this.x * factor, this.y * factor, this.z * factor, this.w * factor);
  }

  divScalar(scalar: number): GdQuaternion {
    const divisor = Math.fround(scalar);
    const inverse = Math.fround(1 / divisor);
    return new GdQuaternion(this.x * inverse, this.y * inverse, this.z * inverse, this.w * inverse);
  }

  negate(): GdQuaternion {
    return new GdQuaternion(-this.x, -this.y, -this.z, -this.w);
  }

  dot(other: GdQuaternion): number {
    return gdQuatDot(this, other);
  }

  lengthSquared(): number {
    return gdQuatDot(this, this);
  }

  length(): number {
    return Math.fround(Math.sqrt(this.lengthSquared()));
  }

  normalized(): GdQuaternion {
    return this.divScalar(this.length());
  }

  isNormalized(): boolean {
    return gdEqualApproxTolerance(this.lengthSquared(), 1, GD_FLOAT_CMP_EPSILON);
  }

  isEqualApprox(other: GdQuaternion): boolean {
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

  inverse(): GdQuaternion {
    return new GdQuaternion(-this.x, -this.y, -this.z, this.w);
  }

  angleTo(other: GdQuaternion): number {
    const d = gdQuatDot(this, other);
    const dd = Math.fround(d * d);
    const value = Math.fround(Math.fround(dd * 2) - 1);
    return gdFloatAcos(value);
  }

  getAngle(): number {
    return Math.fround(2 * gdFloatAcos(this.w));
  }

  getAxis(): GdVector3 {
    if (Math.abs(this.w) > 1 - 0.00001) {
      return new GdVector3(this.x, this.y, this.z);
    }
    const oneMinusW2 = Math.fround(1 - Math.fround(this.w * this.w));
    const r = Math.fround(1 / Math.fround(Math.sqrt(oneMinusW2)));
    return new GdVector3(this.x * r, this.y * r, this.z * r);
  }

  getEuler(order = 2): GdVector3 {
    return gdQuatGetEuler(this, order);
  }

  sphericalCubicInterpolate(
    to: GdQuaternion,
    preA: GdQuaternion,
    postB: GdQuaternion,
    weight: number,
  ): GdQuaternion {
    return gdQuaternionSphericalCubic(this, to, preA, postB, weight, false, 0, 0, 0);
  }

  sphericalCubicInterpolateInTime(
    to: GdQuaternion,
    preA: GdQuaternion,
    postB: GdQuaternion,
    weight: number,
    toTime: number,
    preTime: number,
    postTime: number,
  ): GdQuaternion {
    return gdQuaternionSphericalCubic(
      this,
      to,
      preA,
      postB,
      weight,
      true,
      Math.fround(toTime),
      Math.fround(preTime),
      Math.fround(postTime),
    );
  }

  log(): GdQuaternion {
    const srcV = this.getAxis().scale(this.getAngle());
    return new GdQuaternion(srcV.x, srcV.y, srcV.z, 0);
  }

  exp(): GdQuaternion {
    let v = new GdVector3(this.x, this.y, this.z);
    const theta = v.length();
    v = v.normalized();
    if (theta < GD_FLOAT_CMP_EPSILON || !v.isNormalized()) {
      return new GdQuaternion(0, 0, 0, 1);
    }
    return new GdQuaternion(v, theta);
  }

  slerpni(to: GdQuaternion, weight: number): GdQuaternion {
    const w = Math.fround(weight);
    const cosine = gdQuatDot(this, to);
    if (Math.abs(cosine) > Math.fround(0.9999)) {
      return this.copy();
    }
    const theta = Math.fround(Math.acos(cosine));
    const sinT = Math.fround(1 / Math.fround(Math.sin(theta)));
    const newFactor = Math.fround(Math.fround(Math.sin(Math.fround(w * theta))) * sinT);
    const invFactor = Math.fround(Math.fround(Math.sin(Math.fround(Math.fround(1 - w) * theta))) * sinT);
    return new GdQuaternion(
      Math.fround(Math.fround(invFactor * this.x) + Math.fround(newFactor * to.x)),
      Math.fround(Math.fround(invFactor * this.y) + Math.fround(newFactor * to.y)),
      Math.fround(Math.fround(invFactor * this.z) + Math.fround(newFactor * to.z)),
      Math.fround(Math.fround(invFactor * this.w) + Math.fround(newFactor * to.w)),
    );
  }

  slerp(to: GdQuaternion, weight: number): GdQuaternion {
    const wgt = Math.fround(weight);
    let cosom = gdQuatDot(this, to);
    let target = to;
    if (cosom < 0) {
      cosom = -cosom;
      target = to.negate();
    }
    let scale0: number;
    let scale1: number;
    if (Math.fround(1 - cosom) > 0.00001) {
      const omega = gdFloatAcos(cosom);
      const sinom = Math.fround(Math.sin(omega));
      scale0 = Math.fround(Math.sin((1.0 - wgt) * omega) / sinom);
      scale1 = Math.fround(Math.sin(wgt * omega) / sinom);
    } else {
      scale0 = Math.fround(1 - wgt);
      scale1 = wgt;
    }
    return new GdQuaternion(
      Math.fround(Math.fround(scale0 * this.x) + Math.fround(scale1 * target.x)),
      Math.fround(Math.fround(scale0 * this.y) + Math.fround(scale1 * target.y)),
      Math.fround(Math.fround(scale0 * this.z) + Math.fround(scale1 * target.z)),
      Math.fround(Math.fround(scale0 * this.w) + Math.fround(scale1 * target.w)),
    );
  }

  toPrintString(): string {
    return `(${gdFormatFloat32Trim(this.x)}, ${gdFormatFloat32Trim(this.y)}, ${gdFormatFloat32Trim(this.z)}, ${gdFormatFloat32Trim(this.w)})`;
  }
}

export interface GdRectSource {
  getPosition(): GdVectorLike;
  getSize(): GdVectorLike;
}

export class GdRect2 {
  private px: number;
  private py: number;
  private sw: number;
  private sh: number;

  constructor(a: number | GdVectorLike | GdRectSource = 0, b?: number | GdVectorLike, c = 0, d = 0) {
    if (typeof a === "object") {
      if (b !== undefined && typeof b === "object") {
        const position = a as GdVectorLike;
        this.px = Math.fround(position.x);
        this.py = Math.fround(position.y);
        this.sw = Math.fround(b.x);
        this.sh = Math.fround(b.y);
      } else {
        const source = a as GdRectSource;
        const position = source.getPosition();
        const size = source.getSize();
        this.px = Math.fround(position.x);
        this.py = Math.fround(position.y);
        this.sw = Math.fround(size.x);
        this.sh = Math.fround(size.y);
      }
    } else {
      this.px = Math.fround(a);
      this.py = Math.fround(typeof b === "number" ? b : 0);
      this.sw = Math.fround(c);
      this.sh = Math.fround(d);
    }
  }

  copy(): GdRect2 {
    return new GdRect2(this.px, this.py, this.sw, this.sh);
  }

  equals(other: GdRect2): boolean {
    return this.px === other.px && this.py === other.py && this.sw === other.sw && this.sh === other.sh;
  }

  getPosition(): GdVector2 {
    return new GdVector2(this.px, this.py);
  }

  getSize(): GdVector2 {
    return new GdVector2(this.sw, this.sh);
  }

  getEnd(): GdVector2 {
    return new GdVector2(this.px + this.sw, this.py + this.sh);
  }

  setPosition(value: GdVectorLike): void {
    this.px = Math.fround(value.x);
    this.py = Math.fround(value.y);
  }

  setSize(value: GdVectorLike): void {
    this.sw = Math.fround(value.x);
    this.sh = Math.fround(value.y);
  }

  setEnd(value: GdVectorLike): void {
    this.sw = Math.fround(value.x - this.px);
    this.sh = Math.fround(value.y - this.py);
  }

  setPositionX(value: number): void {
    this.px = Math.fround(value);
  }

  setPositionY(value: number): void {
    this.py = Math.fround(value);
  }

  setSizeX(value: number): void {
    this.sw = Math.fround(value);
  }

  setSizeY(value: number): void {
    this.sh = Math.fround(value);
  }

  setEndX(value: number): void {
    this.sw = Math.fround(value - this.px);
  }

  setEndY(value: number): void {
    this.sh = Math.fround(value - this.py);
  }

  abs(): GdRect2 {
    const rect = this.copy();
    if (rect.sw < 0) {
      rect.px = Math.fround(rect.px + rect.sw);
      rect.sw = Math.abs(rect.sw);
    }
    if (rect.sh < 0) {
      rect.py = Math.fround(rect.py + rect.sh);
      rect.sh = Math.abs(rect.sh);
    }
    return rect;
  }

  encloses(other: GdRect2): boolean {
    return (
      other.px >= this.px &&
      other.py >= this.py &&
      Math.fround(other.px + other.sw) <= Math.fround(this.px + this.sw) &&
      Math.fround(other.py + other.sh) <= Math.fround(this.py + this.sh)
    );
  }

  expand(to: GdVector2): GdRect2 {
    const begX = Math.min(this.px, to.x);
    const begY = Math.min(this.py, to.y);
    const endX = Math.max(Math.fround(this.px + this.sw), to.x);
    const endY = Math.max(Math.fround(this.py + this.sh), to.y);
    return new GdRect2(begX, begY, Math.fround(endX - begX), Math.fround(endY - begY));
  }

  getArea(): number {
    return Math.fround(this.sw * this.sh);
  }

  getCenter(): GdVector2 {
    return new GdVector2(this.px + Math.fround(this.sw * 0.5), this.py + Math.fround(this.sh * 0.5));
  }

  grow(amount: number): GdRect2 {
    const by = Math.fround(amount);
    const rect = this.copy();
    rect.px = Math.fround(rect.px - by);
    rect.py = Math.fround(rect.py - by);
    rect.sw = Math.fround(Math.fround(rect.sw + by) + by);
    rect.sh = Math.fround(Math.fround(rect.sh + by) + by);
    return rect;
  }

  growIndividual(left: number, top: number, right: number, bottom: number): GdRect2 {
    const l = Math.fround(left);
    const t = Math.fround(top);
    const r = Math.fround(right);
    const b = Math.fround(bottom);
    const rect = this.copy();
    rect.px = Math.fround(rect.px - l);
    rect.py = Math.fround(rect.py - t);
    rect.sw = Math.fround(Math.fround(rect.sw + l) + r);
    rect.sh = Math.fround(Math.fround(rect.sh + t) + b);
    return rect;
  }

  growSide(side: number, amount: number): GdRect2 {
    const by = Math.fround(amount);
    const rect = this.copy();
    if (side === 0) {
      rect.px = Math.fround(rect.px - by);
      rect.sw = Math.fround(rect.sw + by);
    } else if (side === 1) {
      rect.py = Math.fround(rect.py - by);
      rect.sh = Math.fround(rect.sh + by);
    } else if (side === 2) {
      rect.sw = Math.fround(rect.sw + by);
    } else if (side === 3) {
      rect.sh = Math.fround(rect.sh + by);
    }
    return rect;
  }

  hasArea(): boolean {
    return this.sw > 0 && this.sh > 0;
  }

  hasPoint(point: GdVector2): boolean {
    if (point.x < this.px) return false;
    if (point.y < this.py) return false;
    if (point.x >= Math.fround(this.px + this.sw)) return false;
    if (point.y >= Math.fround(this.py + this.sh)) return false;
    return true;
  }

  intersects(other: GdRect2, includeBorders = false): boolean {
    const thisEndX = Math.fround(this.px + this.sw);
    const thisEndY = Math.fround(this.py + this.sh);
    const otherEndX = Math.fround(other.px + other.sw);
    const otherEndY = Math.fround(other.py + other.sh);
    if (includeBorders) {
      if (this.px > otherEndX) return false;
      if (this.py > otherEndY) return false;
      if (thisEndX < other.px) return false;
      if (thisEndY < other.py) return false;
    } else {
      if (this.px >= otherEndX) return false;
      if (this.py >= otherEndY) return false;
      if (thisEndX <= other.px) return false;
      if (thisEndY <= other.py) return false;
    }
    return true;
  }

  intersection(other: GdRect2): GdRect2 {
    if (!this.intersects(other, false)) {
      return new GdRect2();
    }
    const minX = Math.max(this.px, other.px);
    const minY = Math.max(this.py, other.py);
    const endX = Math.min(Math.fround(this.px + this.sw), Math.fround(other.px + other.sw));
    const endY = Math.min(Math.fround(this.py + this.sh), Math.fround(other.py + other.sh));
    return new GdRect2(minX, minY, Math.fround(endX - minX), Math.fround(endY - minY));
  }

  merge(other: GdRect2): GdRect2 {
    const begX = Math.min(this.px, other.px);
    const begY = Math.min(this.py, other.py);
    const endX = Math.max(Math.fround(this.px + this.sw), Math.fround(other.px + other.sw));
    const endY = Math.max(Math.fround(this.py + this.sh), Math.fround(other.py + other.sh));
    return new GdRect2(begX, begY, Math.fround(endX - begX), Math.fround(endY - begY));
  }

  toPrintString(): string {
    return `[P: ${this.getPosition().toPrintString()}, S: ${this.getSize().toPrintString()}]`;
  }
}

export class GdRect2i {
  private px: number;
  private py: number;
  private sw: number;
  private sh: number;

  constructor(a: number | GdVectorLike | GdRectSource = 0, b?: number | GdVectorLike, c = 0, d = 0) {
    if (typeof a === "object") {
      if (b !== undefined && typeof b === "object") {
        const position = a as GdVectorLike;
        this.px = gdInt32(position.x);
        this.py = gdInt32(position.y);
        this.sw = gdInt32(b.x);
        this.sh = gdInt32(b.y);
      } else {
        const source = a as GdRectSource;
        const position = source.getPosition();
        const size = source.getSize();
        this.px = gdInt32(position.x);
        this.py = gdInt32(position.y);
        this.sw = gdInt32(size.x);
        this.sh = gdInt32(size.y);
      }
    } else {
      this.px = gdInt32(a);
      this.py = gdInt32(typeof b === "number" ? b : 0);
      this.sw = gdInt32(c);
      this.sh = gdInt32(d);
    }
  }

  copy(): GdRect2i {
    return new GdRect2i(this.px, this.py, this.sw, this.sh);
  }

  equals(other: GdRect2i): boolean {
    return this.px === other.px && this.py === other.py && this.sw === other.sw && this.sh === other.sh;
  }

  getPosition(): GdVector2i {
    return new GdVector2i(this.px, this.py);
  }

  getSize(): GdVector2i {
    return new GdVector2i(this.sw, this.sh);
  }

  getEnd(): GdVector2i {
    return new GdVector2i(this.px + this.sw, this.py + this.sh);
  }

  setPosition(value: GdVectorLike): void {
    this.px = gdInt32(value.x);
    this.py = gdInt32(value.y);
  }

  setSize(value: GdVectorLike): void {
    this.sw = gdInt32(value.x);
    this.sh = gdInt32(value.y);
  }

  setEnd(value: GdVectorLike): void {
    this.sw = gdInt32(gdInt32(value.x) - this.px);
    this.sh = gdInt32(gdInt32(value.y) - this.py);
  }

  setPositionX(value: number): void {
    this.px = gdInt32(value);
  }

  setPositionY(value: number): void {
    this.py = gdInt32(value);
  }

  setSizeX(value: number): void {
    this.sw = gdInt32(value);
  }

  setSizeY(value: number): void {
    this.sh = gdInt32(value);
  }

  setEndX(value: number): void {
    this.sw = gdInt32(gdInt32(value) - this.px);
  }

  setEndY(value: number): void {
    this.sh = gdInt32(gdInt32(value) - this.py);
  }

  private endX(): number {
    return gdInt32(this.px + this.sw);
  }

  private endY(): number {
    return gdInt32(this.py + this.sh);
  }

  abs(): GdRect2i {
    const rect = this.copy();
    if (rect.sw < 0) {
      rect.px = gdInt32(rect.px + rect.sw);
      rect.sw = gdInt32(Math.abs(rect.sw));
    }
    if (rect.sh < 0) {
      rect.py = gdInt32(rect.py + rect.sh);
      rect.sh = gdInt32(Math.abs(rect.sh));
    }
    return rect;
  }

  encloses(other: GdRect2i): boolean {
    return (
      other.px >= this.px &&
      other.py >= this.py &&
      other.endX() <= this.endX() &&
      other.endY() <= this.endY()
    );
  }

  expand(to: GdVector2i): GdRect2i {
    const begX = Math.min(this.px, to.x);
    const begY = Math.min(this.py, to.y);
    const endX = Math.max(this.endX(), to.x);
    const endY = Math.max(this.endY(), to.y);
    return new GdRect2i(begX, begY, gdInt32(endX - begX), gdInt32(endY - begY));
  }

  getArea(): number {
    return gdInt32Mul(this.sw, this.sh);
  }

  getCenter(): GdVector2i {
    return new GdVector2i(gdInt32(this.px + Math.trunc(this.sw / 2)), gdInt32(this.py + Math.trunc(this.sh / 2)));
  }

  grow(amount: number): GdRect2i {
    const by = gdInt32(amount);
    const rect = this.copy();
    rect.px = gdInt32(rect.px - by);
    rect.py = gdInt32(rect.py - by);
    rect.sw = gdInt32(gdInt32(rect.sw + by) + by);
    rect.sh = gdInt32(gdInt32(rect.sh + by) + by);
    return rect;
  }

  growIndividual(left: number, top: number, right: number, bottom: number): GdRect2i {
    const l = gdInt32(left);
    const t = gdInt32(top);
    const r = gdInt32(right);
    const b = gdInt32(bottom);
    const rect = this.copy();
    rect.px = gdInt32(rect.px - l);
    rect.py = gdInt32(rect.py - t);
    rect.sw = gdInt32(gdInt32(rect.sw + l) + r);
    rect.sh = gdInt32(gdInt32(rect.sh + t) + b);
    return rect;
  }

  growSide(side: number, amount: number): GdRect2i {
    const by = gdInt32(amount);
    const rect = this.copy();
    if (side === 0) {
      rect.px = gdInt32(rect.px - by);
      rect.sw = gdInt32(rect.sw + by);
    } else if (side === 1) {
      rect.py = gdInt32(rect.py - by);
      rect.sh = gdInt32(rect.sh + by);
    } else if (side === 2) {
      rect.sw = gdInt32(rect.sw + by);
    } else if (side === 3) {
      rect.sh = gdInt32(rect.sh + by);
    }
    return rect;
  }

  hasArea(): boolean {
    return this.sw > 0 && this.sh > 0;
  }

  hasPoint(point: GdVector2i): boolean {
    if (point.x < this.px) return false;
    if (point.y < this.py) return false;
    if (point.x >= this.endX()) return false;
    if (point.y >= this.endY()) return false;
    return true;
  }

  intersects(other: GdRect2i): boolean {
    if (this.px >= other.endX()) return false;
    if (this.py >= other.endY()) return false;
    if (this.endX() <= other.px) return false;
    if (this.endY() <= other.py) return false;
    return true;
  }

  intersection(other: GdRect2i): GdRect2i {
    if (!this.intersects(other)) {
      return new GdRect2i();
    }
    const minX = Math.max(this.px, other.px);
    const minY = Math.max(this.py, other.py);
    const endX = Math.min(this.endX(), other.endX());
    const endY = Math.min(this.endY(), other.endY());
    return new GdRect2i(minX, minY, gdInt32(endX - minX), gdInt32(endY - minY));
  }

  merge(other: GdRect2i): GdRect2i {
    const begX = Math.min(this.px, other.px);
    const begY = Math.min(this.py, other.py);
    const endX = Math.max(this.endX(), other.endX());
    const endY = Math.max(this.endY(), other.endY());
    return new GdRect2i(begX, begY, gdInt32(endX - begX), gdInt32(endY - begY));
  }

  toPrintString(): string {
    return `[P: ${this.getPosition().toPrintString()}, S: ${this.getSize().toPrintString()}]`;
  }
}


function gdColorNum(value: number): string {
  const x = Math.fround(value);
  if (Number.isNaN(x)) return "nan";
  if (x === Number.POSITIVE_INFINITY) return "inf";
  if (x === Number.NEGATIVE_INFINITY) return "-inf";
  let text = x.toFixed(4).replace(/0+$/, "");
  if (text.endsWith(".")) text += "0";
  return text;
}

function gdCol4(ch: string): number {
  if (ch.length === 0) return -1;
  const code = ch.charCodeAt(0);
  if (code >= 48 && code <= 57) return code - 48;
  if (code >= 97 && code <= 102) return code - 87;
  if (code >= 65 && code <= 70) return code - 55;
  return -1;
}

function gdCol8Pair(text: string, at: number): number {
  const high = gdCol4(text.charAt(at));
  const low = gdCol4(text.charAt(at + 1));
  if (high < 0 || low < 0) return -1;
  return high * 16 + low;
}

function gdColorHtmlIsValid(text: string): boolean {
  if (text.length === 0) return false;
  const start = text.charAt(0) === "#" ? 1 : 0;
  const digits = text.length - start;
  if (digits !== 3 && digits !== 4 && digits !== 6 && digits !== 8) return false;
  for (let index = start; index < text.length; index += 1) {
    if (gdCol4(text.charAt(index)) < 0) return false;
  }
  return true;
}

function gdColorHtmlComponents(text: string): readonly [number, number, number, number] {
  if (text.length === 0) return [0, 0, 0, 1];
  const start = text.charAt(0) === "#" ? 1 : 0;
  const digits = text.length - start;
  if (digits === 3 || digits === 4) {
    const d0 = gdCol4(text.charAt(start));
    const d1 = gdCol4(text.charAt(start + 1));
    const d2 = gdCol4(text.charAt(start + 2));
    const d3 = digits === 4 ? gdCol4(text.charAt(start + 3)) : 15;
    if (d0 < 0 || d1 < 0 || d2 < 0 || d3 < 0) return [0, 0, 0, 1];
    return [d0 / 15, d1 / 15, d2 / 15, d3 / 15];
  }
  if (digits === 6 || digits === 8) {
    const r8 = gdCol8Pair(text, start);
    const g8 = gdCol8Pair(text, start + 2);
    const b8 = gdCol8Pair(text, start + 4);
    const a8 = digits === 8 ? gdCol8Pair(text, start + 6) : 255;
    if (r8 < 0 || g8 < 0 || b8 < 0 || a8 < 0) return [0, 0, 0, 1];
    return [r8 / 255, g8 / 255, b8 / 255, a8 / 255];
  }
  return [0, 0, 0, 1];
}

function gdColorLookupNamed(text: string): number | undefined {
  let normalized = "";
  for (let index = 0; index < text.length; index += 1) {
    const ch = text.charAt(index);
    if (ch === " " || ch === "-" || ch === "_" || ch === "'" || ch === ".") {
      continue;
    }
    normalized += ch;
  }
  return GD_NAMED_COLORS[normalized.toUpperCase()];
}

function gdColorFromRgba32(value: number): GdColor {
  const p = ((value % 4294967296) + 4294967296) % 4294967296;
  const r = Math.floor(p / 16777216) % 256;
  const g = Math.floor(p / 65536) % 256;
  const b = Math.floor(p / 256) % 256;
  const a = Math.floor(p) % 256;
  return new GdColor(r / 255, g / 255, b / 255, a / 255);
}

export interface GdColorLike {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

const gdOkF = (value: number): number => Math.fround(value);
const gdOkAdd = (a: number, b: number): number => Math.fround(a + b);
const gdOkSub = (a: number, b: number): number => Math.fround(a - b);
const gdOkMul = (a: number, b: number): number => Math.fround(a * b);
const gdOkDiv = (a: number, b: number): number => Math.fround(a / b);
const GD_OK_PI = Math.fround(3.14159265358979323846);

function gdOkMax(a: number, b: number): number {
  return a > b ? a : b;
}

function gdOkMin(a: number, b: number): number {
  return a < b ? a : b;
}

function gdOkSrgbTransfer(a: number): number {
  if (Math.fround(0.0031308) >= a) {
    return gdOkMul(Math.fround(12.92), a);
  }
  const powered = gdOkF(Math.pow(a, Math.fround(0.4166666666666667)));
  return gdOkSub(gdOkMul(Math.fround(1.055), powered), Math.fround(0.055));
}

function gdOkOklabToLinearSrgb(L: number, a: number, b: number): readonly [number, number, number] {
  const l_ = gdOkAdd(gdOkAdd(L, gdOkMul(Math.fround(0.3963377774), a)), gdOkMul(Math.fround(0.2158037573), b));
  const m_ = gdOkSub(gdOkSub(L, gdOkMul(Math.fround(0.1055613458), a)), gdOkMul(Math.fround(0.0638541728), b));
  const s_ = gdOkSub(gdOkSub(L, gdOkMul(Math.fround(0.0894841775), a)), gdOkMul(Math.fround(1.291485548), b));
  const l = gdOkMul(gdOkMul(l_, l_), l_);
  const m = gdOkMul(gdOkMul(m_, m_), m_);
  const s = gdOkMul(gdOkMul(s_, s_), s_);
  const r = gdOkAdd(
    gdOkAdd(gdOkMul(Math.fround(4.0767416621), l), gdOkMul(Math.fround(-3.3077115913), m)),
    gdOkMul(Math.fround(0.2309699292), s),
  );
  const g = gdOkAdd(
    gdOkAdd(gdOkMul(Math.fround(-1.2684380046), l), gdOkMul(Math.fround(2.6097574011), m)),
    gdOkMul(Math.fround(-0.3413193965), s),
  );
  const bl = gdOkAdd(
    gdOkAdd(gdOkMul(Math.fround(-0.0041960863), l), gdOkMul(Math.fround(-0.7034186147), m)),
    gdOkMul(Math.fround(1.707614701), s),
  );
  return [r, g, bl];
}

function gdOkComputeMaxSaturation(a: number, b: number): number {
  let k0: number;
  let k1: number;
  let k2: number;
  let k3: number;
  let k4: number;
  let wl: number;
  let wm: number;
  let ws: number;
  const redTest = gdOkAdd(gdOkMul(Math.fround(-1.88170328), a), gdOkMul(Math.fround(-0.80936493), b));
  const greenTest = gdOkAdd(gdOkMul(Math.fround(1.81444104), a), gdOkMul(Math.fround(-1.19445276), b));
  if (redTest > 1) {
    k0 = Math.fround(1.19086277);
    k1 = Math.fround(1.76576728);
    k2 = Math.fround(0.59662641);
    k3 = Math.fround(0.75515197);
    k4 = Math.fround(0.56771245);
    wl = Math.fround(4.0767416621);
    wm = Math.fround(-3.3077115913);
    ws = Math.fround(0.2309699292);
  } else if (greenTest > 1) {
    k0 = Math.fround(0.73956515);
    k1 = Math.fround(-0.45954404);
    k2 = Math.fround(0.08285427);
    k3 = Math.fround(0.1254107);
    k4 = Math.fround(0.14503204);
    wl = Math.fround(-1.2684380046);
    wm = Math.fround(2.6097574011);
    ws = Math.fround(-0.3413193965);
  } else {
    k0 = Math.fround(1.35733652);
    k1 = Math.fround(-0.00915799);
    k2 = Math.fround(-1.1513021);
    k3 = Math.fround(-0.50559606);
    k4 = Math.fround(0.00692167);
    wl = Math.fround(-0.0041960863);
    wm = Math.fround(-0.7034186147);
    ws = Math.fround(1.707614701);
  }
  let S = gdOkAdd(
    gdOkAdd(gdOkAdd(k0, gdOkMul(k1, a)), gdOkMul(k2, b)),
    gdOkAdd(gdOkMul(gdOkMul(k3, a), a), gdOkMul(gdOkMul(k4, a), b)),
  );
  const kL = gdOkAdd(gdOkMul(Math.fround(0.3963377774), a), gdOkMul(Math.fround(0.2158037573), b));
  const kM = gdOkSub(gdOkMul(Math.fround(-0.1055613458), a), gdOkMul(Math.fround(0.0638541728), b));
  const kS = gdOkSub(gdOkMul(Math.fround(-0.0894841775), a), gdOkMul(Math.fround(1.291485548), b));
  {
    const l_ = gdOkAdd(1, gdOkMul(S, kL));
    const m_ = gdOkAdd(1, gdOkMul(S, kM));
    const s_ = gdOkAdd(1, gdOkMul(S, kS));
    const l = gdOkMul(gdOkMul(l_, l_), l_);
    const m = gdOkMul(gdOkMul(m_, m_), m_);
    const s = gdOkMul(gdOkMul(s_, s_), s_);
    const lDS = gdOkMul(gdOkMul(3, kL), gdOkMul(l_, l_));
    const mDS = gdOkMul(gdOkMul(3, kM), gdOkMul(m_, m_));
    const sDS = gdOkMul(gdOkMul(3, kS), gdOkMul(s_, s_));
    const lDS2 = gdOkMul(gdOkMul(gdOkMul(6, kL), kL), l_);
    const mDS2 = gdOkMul(gdOkMul(gdOkMul(6, kM), kM), m_);
    const sDS2 = gdOkMul(gdOkMul(gdOkMul(6, kS), kS), s_);
    const f = gdOkAdd(gdOkAdd(gdOkMul(wl, l), gdOkMul(wm, m)), gdOkMul(ws, s));
    const f1 = gdOkAdd(gdOkAdd(gdOkMul(wl, lDS), gdOkMul(wm, mDS)), gdOkMul(ws, sDS));
    const f2 = gdOkAdd(gdOkAdd(gdOkMul(wl, lDS2), gdOkMul(wm, mDS2)), gdOkMul(ws, sDS2));
    S = gdOkSub(S, gdOkDiv(gdOkMul(f, f1), gdOkSub(gdOkMul(f1, f1), gdOkMul(gdOkMul(Math.fround(0.5), f), f2))));
  }
  return S;
}

interface GdOkCusp {
  readonly L: number;
  readonly C: number;
}

function gdOkFindCusp(a: number, b: number): GdOkCusp {
  const sCusp = gdOkComputeMaxSaturation(a, b);
  const rgb = gdOkOklabToLinearSrgb(1, gdOkMul(sCusp, a), gdOkMul(sCusp, b));
  const peak = gdOkMax(gdOkMax(rgb[0], rgb[1]), rgb[2]);
  const lCusp = gdOkF(Math.cbrt(gdOkDiv(1, peak)));
  return { L: lCusp, C: gdOkMul(lCusp, sCusp) };
}

function gdOkFindGamutIntersection(
  a: number,
  b: number,
  L1: number,
  C1: number,
  L0: number,
  cusp: GdOkCusp,
): number {
  let t: number;
  const lowerTest = gdOkSub(gdOkMul(gdOkSub(L1, L0), cusp.C), gdOkMul(gdOkSub(cusp.L, L0), C1));
  if (lowerTest <= 0) {
    t = gdOkDiv(
      gdOkMul(cusp.C, L0),
      gdOkAdd(gdOkMul(C1, cusp.L), gdOkMul(cusp.C, gdOkSub(L0, L1))),
    );
  } else {
    t = gdOkDiv(
      gdOkMul(cusp.C, gdOkSub(L0, 1)),
      gdOkAdd(gdOkMul(C1, gdOkSub(cusp.L, 1)), gdOkMul(cusp.C, gdOkSub(L0, L1))),
    );
    const dL = gdOkSub(L1, L0);
    const dC = C1;
    const kL = gdOkAdd(gdOkMul(Math.fround(0.3963377774), a), gdOkMul(Math.fround(0.2158037573), b));
    const kM = gdOkSub(gdOkMul(Math.fround(-0.1055613458), a), gdOkMul(Math.fround(0.0638541728), b));
    const kS = gdOkSub(gdOkMul(Math.fround(-0.0894841775), a), gdOkMul(Math.fround(1.291485548), b));
    const lDt = gdOkAdd(dL, gdOkMul(dC, kL));
    const mDt = gdOkAdd(dL, gdOkMul(dC, kM));
    const sDt = gdOkAdd(dL, gdOkMul(dC, kS));
    const L = gdOkAdd(gdOkMul(L0, gdOkSub(1, t)), gdOkMul(t, L1));
    const C = gdOkMul(t, C1);
    const l_ = gdOkAdd(L, gdOkMul(C, kL));
    const m_ = gdOkAdd(L, gdOkMul(C, kM));
    const s_ = gdOkAdd(L, gdOkMul(C, kS));
    const l = gdOkMul(gdOkMul(l_, l_), l_);
    const m = gdOkMul(gdOkMul(m_, m_), m_);
    const s = gdOkMul(gdOkMul(s_, s_), s_);
    const ldt = gdOkMul(gdOkMul(3, lDt), gdOkMul(l_, l_));
    const mdt = gdOkMul(gdOkMul(3, mDt), gdOkMul(m_, m_));
    const sdt = gdOkMul(gdOkMul(3, sDt), gdOkMul(s_, s_));
    const ldt2 = gdOkMul(gdOkMul(gdOkMul(6, lDt), lDt), l_);
    const mdt2 = gdOkMul(gdOkMul(gdOkMul(6, mDt), mDt), m_);
    const sdt2 = gdOkMul(gdOkMul(gdOkMul(6, sDt), sDt), s_);
    const r = gdOkSub(
      gdOkAdd(
        gdOkAdd(gdOkMul(Math.fround(4.0767416621), l), gdOkMul(Math.fround(-3.3077115913), m)),
        gdOkMul(Math.fround(0.2309699292), s),
      ),
      1,
    );
    const r1 = gdOkAdd(
      gdOkAdd(gdOkMul(Math.fround(4.0767416621), ldt), gdOkMul(Math.fround(-3.3077115913), mdt)),
      gdOkMul(Math.fround(0.2309699292), sdt),
    );
    const r2 = gdOkAdd(
      gdOkAdd(gdOkMul(Math.fround(4.0767416621), ldt2), gdOkMul(Math.fround(-3.3077115913), mdt2)),
      gdOkMul(Math.fround(0.2309699292), sdt2),
    );
    const uR = gdOkDiv(r1, gdOkSub(gdOkMul(r1, r1), gdOkMul(gdOkMul(Math.fround(0.5), r), r2)));
    let tR = gdOkMul(gdOkSub(0, r), uR);
    const g = gdOkSub(
      gdOkAdd(
        gdOkAdd(gdOkMul(Math.fround(-1.2684380046), l), gdOkMul(Math.fround(2.6097574011), m)),
        gdOkMul(Math.fround(-0.3413193965), s),
      ),
      1,
    );
    const g1 = gdOkAdd(
      gdOkAdd(gdOkMul(Math.fround(-1.2684380046), ldt), gdOkMul(Math.fround(2.6097574011), mdt)),
      gdOkMul(Math.fround(-0.3413193965), sdt),
    );
    const g2 = gdOkAdd(
      gdOkAdd(gdOkMul(Math.fround(-1.2684380046), ldt2), gdOkMul(Math.fround(2.6097574011), mdt2)),
      gdOkMul(Math.fround(-0.3413193965), sdt2),
    );
    const uG = gdOkDiv(g1, gdOkSub(gdOkMul(g1, g1), gdOkMul(gdOkMul(Math.fround(0.5), g), g2)));
    let tG = gdOkMul(gdOkSub(0, g), uG);
    const bl = gdOkSub(
      gdOkAdd(
        gdOkAdd(gdOkMul(Math.fround(-0.0041960863), l), gdOkMul(Math.fround(-0.7034186147), m)),
        gdOkMul(Math.fround(1.707614701), s),
      ),
      1,
    );
    const b1 = gdOkAdd(
      gdOkAdd(gdOkMul(Math.fround(-0.0041960863), ldt), gdOkMul(Math.fround(-0.7034186147), mdt)),
      gdOkMul(Math.fround(1.707614701), sdt),
    );
    const b2 = gdOkAdd(
      gdOkAdd(gdOkMul(Math.fround(-0.0041960863), ldt2), gdOkMul(Math.fround(-0.7034186147), mdt2)),
      gdOkMul(Math.fround(1.707614701), sdt2),
    );
    const uB = gdOkDiv(b1, gdOkSub(gdOkMul(b1, b1), gdOkMul(gdOkMul(Math.fround(0.5), bl), b2)));
    let tB = gdOkMul(gdOkSub(0, bl), uB);
    tR = uR >= 0 ? tR : Number.MAX_VALUE;
    tG = uG >= 0 ? tG : Number.MAX_VALUE;
    tB = uB >= 0 ? tB : Number.MAX_VALUE;
    t = gdOkAdd(t, gdOkMin(tR, gdOkMin(tG, tB)));
  }
  return t;
}

function gdOkToeInv(x: number): number {
  const k1 = Math.fround(0.206);
  const k2 = Math.fround(0.03);
  const k3 = Math.fround(gdOkDiv(gdOkAdd(1, k1), gdOkAdd(1, k2)));
  return gdOkDiv(
    gdOkAdd(gdOkMul(x, x), gdOkMul(k1, x)),
    gdOkMul(k3, gdOkAdd(x, k2)),
  );
}

function gdOkGetStMid(a: number, b: number): readonly [number, number] {
  const innerS = gdOkAdd(
    gdOkAdd(Math.fround(7.4477897), gdOkMul(Math.fround(4.1590124), b)),
    gdOkMul(
      a,
      gdOkAdd(
        gdOkAdd(Math.fround(-2.19557347), gdOkMul(Math.fround(1.75198401), b)),
        gdOkMul(
          a,
          gdOkAdd(
            gdOkAdd(Math.fround(-2.13704948), gdOkMul(Math.fround(-10.02301043), b)),
            gdOkMul(
              a,
              gdOkAdd(
                gdOkAdd(Math.fround(-4.24894561), gdOkMul(Math.fround(5.38770819), b)),
                gdOkMul(Math.fround(4.69891013), a),
              ),
            ),
          ),
        ),
      ),
    ),
  );
  const S = gdOkAdd(Math.fround(0.11516993), gdOkDiv(1, innerS));
  const innerT = gdOkAdd(
    gdOkAdd(Math.fround(1.6132032), gdOkMul(Math.fround(-0.68124379), b)),
    gdOkMul(
      a,
      gdOkAdd(
        gdOkAdd(Math.fround(0.40370612), gdOkMul(Math.fround(0.90148123), b)),
        gdOkMul(
          a,
          gdOkAdd(
            gdOkAdd(Math.fround(-0.27087943), gdOkMul(Math.fround(0.6122399), b)),
            gdOkMul(
              a,
              gdOkAdd(
                gdOkAdd(Math.fround(0.00299215), gdOkMul(Math.fround(-0.45399568), b)),
                gdOkMul(Math.fround(-0.14661872), a),
              ),
            ),
          ),
        ),
      ),
    ),
  );
  const T = gdOkAdd(Math.fround(0.11239642), gdOkDiv(1, innerT));
  return [S, T];
}

interface GdOkCs {
  readonly c0: number;
  readonly cMid: number;
  readonly cMax: number;
}

function gdOkGetCs(L: number, a: number, b: number): GdOkCs {
  const cusp = gdOkFindCusp(a, b);
  const cMax = gdOkFindGamutIntersection(a, b, L, 1, L, cusp);
  const stMaxS = gdOkDiv(cusp.C, cusp.L);
  const stMaxT = gdOkDiv(cusp.C, gdOkSub(1, cusp.L));
  const k = gdOkDiv(
    cMax,
    gdOkMin(gdOkMul(L, stMaxS), gdOkMul(gdOkSub(1, L), stMaxT)),
  );
  const stMid = gdOkGetStMid(a, b);
  const cA = gdOkMul(L, stMid[0]);
  const cB = gdOkMul(gdOkSub(1, L), stMid[1]);
  const cA2 = gdOkMul(cA, cA);
  const cB2 = gdOkMul(cB, cB);
  const cA4 = gdOkMul(cA2, cA2);
  const cB4 = gdOkMul(cB2, cB2);
  const cMid = gdOkMul(
    gdOkMul(Math.fround(0.9), k),
    gdOkF(Math.sqrt(gdOkF(Math.sqrt(gdOkDiv(1, gdOkAdd(gdOkDiv(1, cA4), gdOkDiv(1, cB4))))))),
  );
  const c0A = gdOkMul(L, Math.fround(0.4));
  const c0B = gdOkMul(gdOkSub(1, L), Math.fround(0.8));
  const c0 = gdOkF(
    Math.sqrt(
      gdOkDiv(1, gdOkAdd(gdOkDiv(1, gdOkMul(c0A, c0A)), gdOkDiv(1, gdOkMul(c0B, c0B)))),
    ),
  );
  return { c0, cMid, cMax };
}

function gdOkHslToSrgb(h: number, s: number, l: number): readonly [number, number, number] {
  if (l === 1) {
    return [1, 1, 1];
  }
  if (l === 0) {
    return [0, 0, 0];
  }
  const angle = gdOkMul(gdOkMul(2, GD_OK_PI), h);
  const a_ = gdOkF(Math.cos(angle));
  const b_ = gdOkF(Math.sin(angle));
  const L = gdOkToeInv(l);
  const cs = gdOkGetCs(L, a_, b_);
  const mid = Math.fround(0.8);
  const midInv = Math.fround(1.25);
  let C: number;
  if (s < mid) {
    const t = gdOkMul(midInv, s);
    const k1 = gdOkMul(mid, cs.c0);
    const k2 = gdOkSub(1, gdOkDiv(k1, cs.cMid));
    C = gdOkDiv(gdOkMul(t, k1), gdOkSub(1, gdOkMul(k2, t)));
  } else {
    const t = gdOkDiv(gdOkSub(s, mid), gdOkSub(1, mid));
    const k0 = cs.cMid;
    const k1 = gdOkDiv(
      gdOkMul(
        gdOkMul(
          gdOkMul(gdOkMul(gdOkSub(1, mid), cs.cMid), cs.cMid),
          midInv,
        ),
        midInv,
      ),
      cs.c0,
    );
    const k2 = gdOkSub(1, gdOkDiv(k1, gdOkSub(cs.cMax, cs.cMid)));
    C = gdOkAdd(k0, gdOkDiv(gdOkMul(t, k1), gdOkSub(1, gdOkMul(k2, t))));
  }
  const rgb = gdOkOklabToLinearSrgb(L, gdOkMul(C, a_), gdOkMul(C, b_));
  return [
    gdOkSrgbTransfer(rgb[0]),
    gdOkSrgbTransfer(rgb[1]),
    gdOkSrgbTransfer(rgb[2]),
  ];
}

function gdColorChannelByte(value: number): number {
  const scaled = Math.fround(value * Math.fround(255));
  const rounded = scaled < 0 ? -Math.floor(-scaled + 0.5) : Math.floor(scaled + 0.5);
  return ((rounded % 256) + 256) % 256;
}

function gdColorChannelWord(value: number): bigint {
  const scaled = Math.fround(value * Math.fround(65535));
  const rounded = scaled < 0 ? -Math.floor(-scaled + 0.5) : Math.floor(scaled + 0.5);
  return BigInt(((rounded % 65536) + 65536) % 65536);
}

function gdColorSafeInt64(value: bigint): number {
  let signed = value;
  if (signed >= 18446744073709551616n) {
    signed = signed % 18446744073709551616n;
  }
  if (signed >= 9223372036854775808n) {
    signed -= 18446744073709551616n;
  }
  if (signed > 9007199254740991n || signed < -9007199254740991n) {
    throw new RangeError("64-bit color value exceeds the safe integer range");
  }
  return Number(signed);
}

export class GdColor {
  r: number;
  g: number;
  b: number;
  a: number;

  constructor();
  constructor(code: string, alpha?: number);
  constructor(from: GdColorLike, alpha?: number);
  constructor(r: number, g: number, b: number, a?: number);
  constructor(a: number | string | GdColorLike = 0, b?: number | string | GdColorLike, c = 0, d = 1) {
    if (typeof a === "string") {
      const parsed = GdColor.fromString(a, new GdColor());
      this.r = parsed.r;
      this.g = parsed.g;
      this.b = parsed.b;
      this.a = typeof b === "number" ? Math.fround(b) : parsed.a;
    } else if (typeof a === "object") {
      this.r = Math.fround(a.r);
      this.g = Math.fround(a.g);
      this.b = Math.fround(a.b);
      this.a = typeof b === "number" ? Math.fround(b) : Math.fround(a.a);
    } else {
      this.r = Math.fround(a);
      this.g = Math.fround(typeof b === "number" ? b : 0);
      this.b = Math.fround(c);
      this.a = Math.fround(d);
    }
  }

  static hex(value: number): GdColor {
    return gdColorFromRgba32(value);
  }

  static hex64(value: number): GdColor {
    let p = value;
    if (p < 0) {
      p += 18446744073709551616;
    }
    const a16 = p % 65536;
    p = Math.floor(p / 65536);
    const b16 = p % 65536;
    p = Math.floor(p / 65536);
    const g16 = p % 65536;
    p = Math.floor(p / 65536);
    const r16 = p % 65536;
    return new GdColor(r16 / 65535, g16 / 65535, b16 / 65535, a16 / 65535);
  }

  static html(text: string): GdColor {
    if (!gdColorHtmlIsValid(text)) {
      return new GdColor();
    }
    const parts = gdColorHtmlComponents(text);
    return new GdColor(parts[0], parts[1], parts[2], parts[3]);
  }

  static fromString(text: string, defaultValue: GdColor): GdColor {
    if (gdColorHtmlIsValid(text)) {
      return GdColor.html(text);
    }
    const named = gdColorLookupNamed(text);
    if (named === undefined) {
      return defaultValue.copy();
    }
    return gdColorFromRgba32(named);
  }

  static fromRgba8(r8: number, g8: number, b8: number, a8 = 255): GdColor {
    return new GdColor(r8 / 255, g8 / 255, b8 / 255, a8 / 255);
  }

  static htmlIsValid(text: string): boolean {
    return gdColorHtmlIsValid(text);
  }

  static fromHsv(h: number, s: number, v: number, alpha = 1): GdColor {
    const alphaF = Math.fround(alpha);
    const sF = Math.fround(s);
    const vF = Math.fround(v);
    let hF = Math.fround(h);
    if (sF === 0) {
      return new GdColor(vF, vF, vF, alphaF);
    }
    hF = Math.fround(hF * 6);
    hF = Math.fround(hF % 6);
    const sector = Math.floor(hF);
    const f = Math.fround(hF - sector);
    const p = Math.fround(vF * Math.fround(1 - sF));
    const q = Math.fround(vF * Math.fround(1 - Math.fround(sF * f)));
    const t = Math.fround(vF * Math.fround(1 - Math.fround(sF * Math.fround(1 - f))));
    if (sector === 0) {
      return new GdColor(vF, t, p, alphaF);
    }
    if (sector === 1) {
      return new GdColor(q, vF, p, alphaF);
    }
    if (sector === 2) {
      return new GdColor(p, vF, t, alphaF);
    }
    if (sector === 3) {
      return new GdColor(p, q, vF, alphaF);
    }
    if (sector === 4) {
      return new GdColor(t, p, vF, alphaF);
    }
    return new GdColor(vF, p, q, alphaF);
  }

  static fromRgbe9995(rgbe: number): GdColor {
    let value = Math.trunc(rgbe) % 4294967296;
    if (value < 0) {
      value += 4294967296;
    }
    const r = value % 512;
    const g = Math.floor(value / 512) % 512;
    const b = Math.floor(value / 262144) % 512;
    const e = Math.floor(value / 134217728) % 32;
    const exponent = Math.fround(Math.fround(e - 15) - 9);
    const m = Math.fround(Math.pow(2, exponent));
    return new GdColor(Math.fround(r * m), Math.fround(g * m), Math.fround(b * m), 1);
  }

  static fromOkHsl(h: number, s: number, l: number, alpha = 1): GdColor {
    const hF = Math.fround(h);
    const sF = Math.fround(s);
    const lF = Math.fround(l);
    const rgb = gdOkHslToSrgb(hF, sF, lF);
    const clamp01 = (value: number): number => gdMathClamp(Math.fround(value), 0, 1);
    return new GdColor(clamp01(rgb[0]), clamp01(rgb[1]), clamp01(rgb[2]), clamp01(alpha));
  }

  copy(): GdColor {
    return new GdColor(this.r, this.g, this.b, this.a);
  }

  equals(other: GdColor): boolean {
    return this.r === other.r && this.g === other.g && this.b === other.b && this.a === other.a;
  }

  add(other: GdColor): GdColor {
    return new GdColor(this.r + other.r, this.g + other.g, this.b + other.b, this.a + other.a);
  }

  sub(other: GdColor): GdColor {
    return new GdColor(this.r - other.r, this.g - other.g, this.b - other.b, this.a - other.a);
  }

  mul(other: GdColor): GdColor {
    return new GdColor(this.r * other.r, this.g * other.g, this.b * other.b, this.a * other.a);
  }

  divVec(other: GdColor): GdColor {
    return new GdColor(this.r / other.r, this.g / other.g, this.b / other.b, this.a / other.a);
  }

  scale(scalar: number): GdColor {
    const s = Math.fround(scalar);
    return new GdColor(this.r * s, this.g * s, this.b * s, this.a * s);
  }

  divScalar(scalar: number): GdColor {
    const s = Math.fround(scalar);
    return new GdColor(this.r / s, this.g / s, this.b / s, this.a / s);
  }

  negate(): GdColor {
    return new GdColor(1 - this.r, 1 - this.g, 1 - this.b, 1 - this.a);
  }

  blend(over: GdColor): GdColor {
    const sa = Math.fround(1 - over.a);
    const alpha = Math.fround(Math.fround(this.a * sa) + over.a);
    if (alpha === 0) {
      return new GdColor(0, 0, 0, 0);
    }
    const channel = (src: number, dst: number): number => {
      const left = Math.fround(Math.fround(src * this.a) * sa);
      const right = Math.fround(dst * over.a);
      return Math.fround(Math.fround(left + right) / alpha);
    };
    return new GdColor(channel(this.r, over.r), channel(this.g, over.g), channel(this.b, over.b), alpha);
  }

  clamp(boundsMin?: GdColor, boundsMax?: GdColor): GdColor {
    const min = boundsMin ?? new GdColor(0, 0, 0, 0);
    const max = boundsMax ?? new GdColor(1, 1, 1, 1);
    return new GdColor(
      gdMathClamp(this.r, min.r, max.r),
      gdMathClamp(this.g, min.g, max.g),
      gdMathClamp(this.b, min.b, max.b),
      gdMathClamp(this.a, min.a, max.a),
    );
  }

  darkened(amount: number): GdColor {
    const amt = Math.fround(amount);
    const factor = Math.fround(1 - amt);
    return new GdColor(
      Math.fround(this.r * factor),
      Math.fround(this.g * factor),
      Math.fround(this.b * factor),
      this.a,
    );
  }

  lightened(amount: number): GdColor {
    const amt = Math.fround(amount);
    const channel = (c: number): number => Math.fround(c + Math.fround(Math.fround(1 - c) * amt));
    return new GdColor(channel(this.r), channel(this.g), channel(this.b), this.a);
  }

  inverted(): GdColor {
    return new GdColor(1 - this.r, 1 - this.g, 1 - this.b, this.a);
  }

  lerp(to: GdColor, weight: number): GdColor {
    const w = Math.fround(weight);
    const channel = (from: number, target: number): number =>
      Math.fround(from + Math.fround(w * Math.fround(target - from)));
    return new GdColor(channel(this.r, to.r), channel(this.g, to.g), channel(this.b, to.b), channel(this.a, to.a));
  }

  srgbToLinear(): GdColor {
    const convert = (c: number): number => {
      if (c < Math.fround(0.04045)) {
        return Math.fround(c * Math.fround(1 / 12.92));
      }
      const base = Math.fround((c + 0.055) * (1 / 1.055));
      return Math.fround(Math.pow(base, Math.fround(2.4)));
    };
    return new GdColor(convert(this.r), convert(this.g), convert(this.b), this.a);
  }

  linearToSrgb(): GdColor {
    const convert = (c: number): number => {
      if (c < Math.fround(0.0031308)) {
        return Math.fround(Math.fround(12.92) * c);
      }
      return Math.fround(1.055 * Math.pow(c, Math.fround(1 / Math.fround(2.4))) - 0.055);
    };
    return new GdColor(convert(this.r), convert(this.g), convert(this.b), this.a);
  }

  getLuminance(): number {
    const rr = Math.fround(Math.fround(0.2126) * this.r);
    const gg = Math.fround(Math.fround(0.7152) * this.g);
    const bb = Math.fround(Math.fround(0.0722) * this.b);
    return Math.fround(Math.fround(rr + gg) + bb);
  }

  toHtml(withAlpha = true): string {
    const digits = "0123456789abcdef";
    const byte = (value: number): string => {
      const scaled = Math.fround(value * Math.fround(255));
      const rounded = scaled < 0 ? -Math.floor(-scaled + 0.5) : Math.floor(scaled + 0.5);
      let clamped = rounded;
      if (clamped < 0) clamped = 0;
      if (clamped > 255) clamped = 255;
      return `${digits.charAt(Math.floor(clamped / 16))}${digits.charAt(clamped % 16)}`;
    };
    const rgb = `${byte(this.r)}${byte(this.g)}${byte(this.b)}`;
    return withAlpha ? `${rgb}${byte(this.a)}` : rgb;
  }

  isEqualApprox(other: GdColor): boolean {
    return (
      gdEqualApproxFloat(this.r, other.r) &&
      gdEqualApproxFloat(this.g, other.g) &&
      gdEqualApproxFloat(this.b, other.b) &&
      gdEqualApproxFloat(this.a, other.a)
    );
  }

  toRgba32(): number {
    return (
      gdColorChannelByte(this.r) * 16777216 +
      gdColorChannelByte(this.g) * 65536 +
      gdColorChannelByte(this.b) * 256 +
      gdColorChannelByte(this.a)
    );
  }

  toArgb32(): number {
    return (
      gdColorChannelByte(this.a) * 16777216 +
      gdColorChannelByte(this.r) * 65536 +
      gdColorChannelByte(this.g) * 256 +
      gdColorChannelByte(this.b)
    );
  }

  toAbgr32(): number {
    return (
      gdColorChannelByte(this.a) * 16777216 +
      gdColorChannelByte(this.b) * 65536 +
      gdColorChannelByte(this.g) * 256 +
      gdColorChannelByte(this.r)
    );
  }

  toRgba64(): number {
    const r = gdColorChannelWord(this.r);
    const g = gdColorChannelWord(this.g);
    const b = gdColorChannelWord(this.b);
    const a = gdColorChannelWord(this.a);
    return gdColorSafeInt64(r * 281474976710656n + g * 4294967296n + b * 65536n + a);
  }

  toArgb64(): number {
    const r = gdColorChannelWord(this.r);
    const g = gdColorChannelWord(this.g);
    const b = gdColorChannelWord(this.b);
    const a = gdColorChannelWord(this.a);
    return gdColorSafeInt64(a * 281474976710656n + r * 4294967296n + g * 65536n + b);
  }

  toAbgr64(): number {
    const r = gdColorChannelWord(this.r);
    const g = gdColorChannelWord(this.g);
    const b = gdColorChannelWord(this.b);
    const a = gdColorChannelWord(this.a);
    return gdColorSafeInt64(a * 281474976710656n + b * 4294967296n + g * 65536n + r);
  }

  toPrintString(): string {
    return `(${gdColorNum(this.r)}, ${gdColorNum(this.g)}, ${gdColorNum(this.b)}, ${gdColorNum(this.a)})`;
  }
}

export function gdQuaternionFromEuler(euler: GdVector3): GdQuaternion {
  const halfA1 = Math.fround(euler.y * 0.5);
  const halfA2 = Math.fround(euler.x * 0.5);
  const halfA3 = Math.fround(euler.z * 0.5);
  const cosA1 = Math.fround(Math.cos(halfA1));
  const sinA1 = Math.fround(Math.sin(halfA1));
  const cosA2 = Math.fround(Math.cos(halfA2));
  const sinA2 = Math.fround(Math.sin(halfA2));
  const cosA3 = Math.fround(Math.cos(halfA3));
  const sinA3 = Math.fround(Math.sin(halfA3));
  const term = (a: number, b: number, c: number): number => Math.fround(Math.fround(a * b) * c);
  return new GdQuaternion(
    Math.fround(term(sinA1, cosA2, sinA3) + term(cosA1, sinA2, cosA3)),
    Math.fround(term(sinA1, cosA2, cosA3) - term(cosA1, sinA2, sinA3)),
    Math.fround(term(-sinA1, sinA2, cosA3) + term(cosA1, cosA2, sinA3)),
    Math.fround(term(sinA1, sinA2, sinA3) + term(cosA1, cosA2, cosA3)),
  );
}

function gdBasisFromQuaternionRows(q: GdQuaternion): number[] {
  const d = gdQuatDot(q, q);
  const scale = Math.fround(2 / d);
  const xs = Math.fround(q.x * scale);
  const ys = Math.fround(q.y * scale);
  const zs = Math.fround(q.z * scale);
  const wx = Math.fround(q.w * xs);
  const wy = Math.fround(q.w * ys);
  const wz = Math.fround(q.w * zs);
  const xx = Math.fround(q.x * xs);
  const xy = Math.fround(q.x * ys);
  const xz = Math.fround(q.x * zs);
  const yy = Math.fround(q.y * ys);
  const yz = Math.fround(q.y * zs);
  const zz = Math.fround(q.z * zs);
  return [
    Math.fround(1 - Math.fround(yy + zz)),
    Math.fround(xy - wz),
    Math.fround(xz + wy),
    Math.fround(xy + wz),
    Math.fround(1 - Math.fround(xx + zz)),
    Math.fround(yz - wx),
    Math.fround(xz - wy),
    Math.fround(yz + wx),
    Math.fround(1 - Math.fround(xx + yy)),
  ];
}

function gdBasisColumn(rows: readonly number[], column: number): GdVector3 {
  return new GdVector3(rows[column] ?? 0, rows[3 + column] ?? 0, rows[6 + column] ?? 0);
}

function gdBasisSignbit(value: number): boolean {
  return value < 0 || Object.is(value, -0);
}

function gdQuatRotationQuaternion(q: GdQuaternion): GdQuaternion {
  const rows = gdBasisFromQuaternionRows(q);
  let x = gdBasisColumn(rows, 0);
  let y = gdBasisColumn(rows, 1);
  let z = gdBasisColumn(rows, 2);
  x = x.normalized();
  y = y.sub(x.scale(x.dot(y))).normalized();
  z = z.sub(x.scale(x.dot(z))).sub(y.scale(y.dot(z))).normalized();
  const m = [x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z];
  const r00 = m[0] ?? 0;
  const r01 = m[1] ?? 0;
  const r02 = m[2] ?? 0;
  const r10 = m[3] ?? 0;
  const r11 = m[4] ?? 0;
  const r12 = m[5] ?? 0;
  const r20 = m[6] ?? 0;
  const r21 = m[7] ?? 0;
  const r22 = m[8] ?? 0;
  const d1 = Math.fround(Math.fround(r11 * r22) - Math.fround(r21 * r12));
  const d2 = Math.fround(Math.fround(r01 * r22) - Math.fround(r21 * r02));
  const d3 = Math.fround(Math.fround(r01 * r12) - Math.fround(r11 * r02));
  const determinant = Math.fround(
    Math.fround(Math.fround(r00 * d1) - Math.fround(r10 * d2)) + Math.fround(r20 * d3),
  );
  let matrix = m;
  if (determinant < 0) {
    matrix = m.map((value) => Math.fround(-value));
  }
  const a00 = matrix[0] ?? 0;
  const a01 = matrix[1] ?? 0;
  const a02 = matrix[2] ?? 0;
  const a10 = matrix[3] ?? 0;
  const a11 = matrix[4] ?? 0;
  const a12 = matrix[5] ?? 0;
  const a20 = matrix[6] ?? 0;
  const a21 = matrix[7] ?? 0;
  const a22 = matrix[8] ?? 0;
  const trace = Math.fround(Math.fround(a00 + a11) + a22);
  const temp = [0, 0, 0, 0];
  if (trace > 0) {
    let s = Math.fround(Math.sqrt(Math.fround(trace + 1)));
    temp[3] = Math.fround(s * 0.5);
    s = Math.fround(0.5 / s);
    temp[0] = Math.fround(Math.fround(a21 - a12) * s);
    temp[1] = Math.fround(Math.fround(a02 - a20) * s);
    temp[2] = Math.fround(Math.fround(a10 - a01) * s);
  } else {
    const i = a00 < a11 ? (a11 < a22 ? 2 : 1) : a00 < a22 ? 2 : 0;
    const j = (i + 1) % 3;
    const k = (i + 2) % 3;
    const at = (row: number, column: number): number => matrix[row * 3 + column] ?? 0;
    let s = Math.fround(
      Math.fround(Math.fround(at(i, i) - at(j, j)) - at(k, k)) + 1,
    );
    s = Math.fround(Math.sqrt(s));
    temp[i] = Math.fround(s * 0.5);
    s = Math.fround(0.5 / s);
    temp[3] = Math.fround(Math.fround(at(k, j) - at(j, k)) * s);
    temp[j] = Math.fround(Math.fround(at(j, i) + at(i, j)) * s);
    temp[k] = Math.fround(Math.fround(at(k, i) + at(i, k)) * s);
  }
  return new GdQuaternion(temp[0] ?? 0, temp[1] ?? 0, temp[2] ?? 0, temp[3] ?? 0);
}

function gdQuaternionSphericalCubic(
  from: GdQuaternion,
  to: GdQuaternion,
  preA: GdQuaternion,
  postB: GdQuaternion,
  weight: number,
  inTime: boolean,
  toTime: number,
  preTime: number,
  postTime: number,
): GdQuaternion {
  let fromQ = gdQuatRotationQuaternion(from);
  let preQ = gdQuatRotationQuaternion(preA);
  let toQ = gdQuatRotationQuaternion(to);
  let postQ = gdQuatRotationQuaternion(postB);
  const flip1 = gdBasisSignbit(fromQ.dot(preQ));
  if (flip1) preQ = preQ.negate();
  const flip2 = gdBasisSignbit(fromQ.dot(toQ));
  if (flip2) toQ = toQ.negate();
  const flip3 = flip2 ? toQ.dot(postQ) <= 0 : gdBasisSignbit(toQ.dot(postQ));
  if (flip3) postQ = postQ.negate();
  const w = Math.fround(weight);
  const interpolate = (a: number, b: number, c: number, d: number): number =>
    inTime
      ? gdFloatCubicInterpolateInTime(a, b, c, d, w, toTime, preTime, postTime)
      : gdFloatCubicInterpolate(a, b, c, d, w);
  let lnFrom = new GdQuaternion(0, 0, 0, 0);
  let lnTo = fromQ.inverse().mul(toQ).log();
  let lnPre = fromQ.inverse().mul(preQ).log();
  let lnPost = fromQ.inverse().mul(postQ).log();
  let ln = new GdQuaternion(0, 0, 0, 0);
  ln.x = interpolate(lnFrom.x, lnTo.x, lnPre.x, lnPost.x);
  ln.y = interpolate(lnFrom.y, lnTo.y, lnPre.y, lnPost.y);
  ln.z = interpolate(lnFrom.z, lnTo.z, lnPre.z, lnPost.z);
  const q1 = fromQ.mul(ln.exp());
  lnFrom = toQ.inverse().mul(fromQ).log();
  lnTo = new GdQuaternion(0, 0, 0, 0);
  lnPre = toQ.inverse().mul(preQ).log();
  lnPost = toQ.inverse().mul(postQ).log();
  ln = new GdQuaternion(0, 0, 0, 0);
  ln.x = interpolate(lnFrom.x, lnTo.x, lnPre.x, lnPost.x);
  ln.y = interpolate(lnFrom.y, lnTo.y, lnPre.y, lnPost.y);
  ln.z = interpolate(lnFrom.z, lnTo.z, lnPre.z, lnPost.z);
  const q2 = toQ.mul(ln.exp());
  return q1.slerp(q2, w);
}

function gdQuatGetEuler(q: GdQuaternion, order: number): GdVector3 {
  const d = gdQuatDot(q, q);
  const scale = Math.fround(2 / d);
  const xs = Math.fround(q.x * scale);
  const ys = Math.fround(q.y * scale);
  const zs = Math.fround(q.z * scale);
  const wx = Math.fround(q.w * xs);
  const wy = Math.fround(q.w * ys);
  const wz = Math.fround(q.w * zs);
  const xx = Math.fround(q.x * xs);
  const xy = Math.fround(q.x * ys);
  const xz = Math.fround(q.x * zs);
  const yy = Math.fround(q.y * ys);
  const yz = Math.fround(q.y * zs);
  const zz = Math.fround(q.z * zs);
  const r00 = Math.fround(1 - Math.fround(yy + zz));
  const r01 = Math.fround(xy - wz);
  const r02 = Math.fround(xz + wy);
  const r10 = Math.fround(xy + wz);
  const r11 = Math.fround(1 - Math.fround(xx + zz));
  const r12 = Math.fround(yz - wx);
  const r20 = Math.fround(xz - wy);
  const r21 = Math.fround(yz + wx);
  const r22 = Math.fround(1 - Math.fround(xx + yy));
  const epsilon = Math.fround(0.00000025);
  const limit = Math.fround(1 - epsilon);
  if (order === 0) {
    const sy = r02;
    if (sy < limit) {
      if (sy > -limit) {
        if (r10 === 0 && r01 === 0 && r12 === 0 && r21 === 0 && r11 === 1) {
          return new GdVector3(0, Math.fround(Math.atan2(r02, r00)), 0);
        }
        return new GdVector3(
          Math.fround(Math.atan2(-r12, r22)),
          Math.fround(Math.asin(sy)),
          Math.fround(Math.atan2(-r01, r00)),
        );
      }
      return new GdVector3(Math.fround(Math.atan2(r21, r11)), Math.fround(-Math.PI / 2), 0);
    }
    return new GdVector3(Math.fround(Math.atan2(r21, r11)), Math.fround(Math.PI / 2), 0);
  }
  if (order === 1) {
    const sz = r01;
    if (sz < limit) {
      if (sz > -limit) {
        return new GdVector3(
          Math.fround(Math.atan2(r21, r11)),
          Math.fround(Math.atan2(r02, r00)),
          Math.fround(Math.asin(-sz)),
        );
      }
      return new GdVector3(Math.fround(-Math.atan2(r12, r22)), 0, Math.fround(Math.PI / 2));
    }
    return new GdVector3(Math.fround(-Math.atan2(r12, r22)), 0, Math.fround(-Math.PI / 2));
  }
  if (order === 2) {
    const m12 = r12;
    if (m12 < limit) {
      if (m12 > -limit) {
        if (r10 === 0 && r01 === 0 && r02 === 0 && r20 === 0 && r00 === 1) {
          return new GdVector3(Math.fround(Math.atan2(-m12, r11)), 0, 0);
        }
        return new GdVector3(
          Math.fround(Math.asin(-m12)),
          Math.fround(Math.atan2(r02, r22)),
          Math.fround(Math.atan2(r10, r11)),
        );
      }
      return new GdVector3(Math.fround(Math.PI * 0.5), Math.fround(Math.atan2(r01, r00)), 0);
    }
    return new GdVector3(Math.fround(-Math.PI * 0.5), Math.fround(-Math.atan2(r01, r00)), 0);
  }
  if (order === 3) {
    const sz = r10;
    if (sz < limit) {
      if (sz > -limit) {
        return new GdVector3(
          Math.fround(Math.atan2(-r12, r11)),
          Math.fround(Math.atan2(-r20, r00)),
          Math.fround(Math.asin(sz)),
        );
      }
      return new GdVector3(Math.fround(Math.atan2(r21, r22)), 0, Math.fround(-Math.PI / 2));
    }
    return new GdVector3(Math.fround(Math.atan2(r21, r22)), 0, Math.fround(Math.PI / 2));
  }
  if (order === 4) {
    const sx = r21;
    if (sx < limit) {
      if (sx > -limit) {
        return new GdVector3(
          Math.fround(Math.asin(sx)),
          Math.fround(Math.atan2(-r20, r22)),
          Math.fround(Math.atan2(-r01, r11)),
        );
      }
      return new GdVector3(Math.fround(-Math.PI / 2), Math.fround(Math.atan2(r02, r00)), 0);
    }
    return new GdVector3(Math.fround(Math.PI / 2), Math.fround(Math.atan2(r02, r00)), 0);
  }
  if (order === 5) {
    const sy = r20;
    if (sy < limit) {
      if (sy > -limit) {
        return new GdVector3(
          Math.fround(Math.atan2(r21, r22)),
          Math.fround(Math.asin(-sy)),
          Math.fround(Math.atan2(r10, r00)),
        );
      }
      return new GdVector3(0, Math.fround(Math.PI / 2), Math.fround(-Math.atan2(r01, r11)));
    }
    return new GdVector3(0, Math.fround(-Math.PI / 2), Math.fround(-Math.atan2(r01, r11)));
  }
  return new GdVector3(0, 0, 0);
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
