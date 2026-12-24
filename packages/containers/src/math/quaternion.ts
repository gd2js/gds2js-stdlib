import { gdFormatFloat32Trim } from "@gds2js/runtime";
import { GD_FLOAT_CMP_EPSILON, GD_QUAT_ALMOST_ONE, gdEqualApproxFloat, gdEqualApproxTolerance, gdFloatAcos, gdFloatCubicInterpolate, gdFloatCubicInterpolateInTime, gdQuatDot, gdVec3AnyPerpendicular, gdVec3Cross, gdVec3Dot, gdVec3Normalized, gdVector3LengthSquared } from "./internal.ts";
import { GdVector3 } from "./vector3.ts";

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
