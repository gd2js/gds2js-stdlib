import { GdQuaternion } from "./quaternion.ts";
import { GdVector3 } from "./vector3.ts";
import { GdVector4 } from "./vector4.ts";

export function gdMathSign(value: number): number {
  return value > 0 ? 1 : value < 0 ? -1 : 0;
}

export function gdMathClamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export function gdInt32Mul(left: number, right: number): number {
  const low = (left & 0xffff) * right;
  const high = ((left >>> 16) * right) << 16;
  return (low + high) | 0;
}

function gdFloat32Mul(left: number, right: number): number {
  return Math.fround(left * right);
}

export function gdVector2LengthSquared(x: number, y: number): number {
  return Math.fround(gdFloat32Mul(x, x) + gdFloat32Mul(y, y));
}

export function gdVector3LengthSquared(x: number, y: number, z: number): number {
  const xx = gdFloat32Mul(x, x);
  const yy = gdFloat32Mul(y, y);
  const zz = gdFloat32Mul(z, z);
  return Math.fround(Math.fround(xx + yy) + zz);
}

export function gdVector4LengthSquared(x: number, y: number, z: number, w: number): number {
  const xx = gdFloat32Mul(x, x);
  const yy = gdFloat32Mul(y, y);
  const zz = gdFloat32Mul(z, z);
  const ww = gdFloat32Mul(w, w);
  return Math.fround(Math.fround(Math.fround(xx + yy) + zz) + ww);
}

export function gdVector4Dot(left: GdVector4, right: GdVector4): number {
  const xx = Math.fround(left.x * right.x);
  const yy = Math.fround(left.y * right.y);
  const zz = Math.fround(left.z * right.z);
  const ww = Math.fround(left.w * right.w);
  return Math.fround(Math.fround(Math.fround(xx + yy) + zz) + ww);
}

export function gdFposmodF32(value: number, modulus: number): number {
  const mod = Math.fround(modulus);
  let result = Math.fround(value % mod);
  if ((result < 0 && mod > 0) || (result > 0 && mod < 0)) {
    result = Math.fround(result + mod);
  }
  return Math.fround(result + 0);
}

export function gdFloatLerp(from: number, to: number, weight: number): number {
  const difference = Math.fround(to - from);
  const scaled = Math.fround(difference * weight);
  return Math.fround(from + scaled);
}

export function gdFloatCubicInterpolate(from: number, to: number, pre: number, post: number, weight: number): number {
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

export function gdFloatCubicInterpolateInTime(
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

export function gdFloatBezierInterpolate(start: number, control1: number, control2: number, end: number, t: number): number {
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

export function gdFloatBezierDerivative(start: number, control1: number, control2: number, end: number, t: number): number {
  const time = Math.fround(t);
  const omt = Math.fround(1 - time);
  const omt2 = Math.fround(omt * omt);
  const t2 = Math.fround(time * time);
  const termA = Math.fround(Math.fround(Math.fround(control1 - start) * 3) * omt2);
  const termB = Math.fround(Math.fround(Math.fround(Math.fround(control2 - control1) * 6) * omt) * time);
  const termC = Math.fround(Math.fround(Math.fround(end - control2) * 3) * t2);
  return Math.fround(Math.fround(termA + termB) + termC);
}

export function gdVec3RotatedBasis(value: GdVector3, axis: GdVector3, angle: number): GdVector3 {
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

export const GD_FLOAT_CMP_EPSILON = Math.fround(0.00001);

export const GD_QUAT_ALMOST_ONE = Math.fround(0.99999975);

export function gdEqualApproxFloat(left: number, right: number): boolean {
  if (left === right) {
    return true;
  }
  let tolerance = Math.fround(GD_FLOAT_CMP_EPSILON * Math.abs(left));
  if (tolerance < GD_FLOAT_CMP_EPSILON) {
    tolerance = GD_FLOAT_CMP_EPSILON;
  }
  return Math.abs(Math.fround(left - right)) < tolerance;
}

export function gdEqualApproxTolerance(left: number, right: number, tolerance: number): boolean {
  if (left === right) {
    return true;
  }
  return Math.abs(Math.fround(left - right)) < tolerance;
}

export function gdFloatAcos(value: number): number {
  if (value < -1) {
    return Math.fround(Math.PI);
  }
  if (value > 1) {
    return 0;
  }
  return Math.fround(Math.acos(value));
}

export function gdVec3Dot(a: GdVector3, b: GdVector3): number {
  const xx = Math.fround(a.x * b.x);
  const yy = Math.fround(a.y * b.y);
  const zz = Math.fround(a.z * b.z);
  return Math.fround(Math.fround(xx + yy) + zz);
}

export function gdVec3Cross(a: GdVector3, b: GdVector3): GdVector3 {
  return new GdVector3(
    Math.fround(Math.fround(a.y * b.z) - Math.fround(a.z * b.y)),
    Math.fround(Math.fround(a.z * b.x) - Math.fround(a.x * b.z)),
    Math.fround(Math.fround(a.x * b.y) - Math.fround(a.y * b.x)),
  );
}

export function gdVec3Normalized(value: GdVector3): GdVector3 {
  const lengthSq = gdVector3LengthSquared(value.x, value.y, value.z);
  if (lengthSq === 0) {
    return new GdVector3(0, 0, 0);
  }
  const length = Math.fround(Math.sqrt(lengthSq));
  return new GdVector3(value.x / length, value.y / length, value.z / length);
}

export function gdVec3AnyPerpendicular(normal: GdVector3): GdVector3 {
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

export function gdQuatDot(a: GdQuaternion, b: GdQuaternion): number {
  const xx = Math.fround(a.x * b.x);
  const yy = Math.fround(a.y * b.y);
  const zz = Math.fround(a.z * b.z);
  const ww = Math.fround(a.w * b.w);
  return Math.fround(Math.fround(Math.fround(xx + yy) + zz) + ww);
}
