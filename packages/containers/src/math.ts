import { gdFormatFloat32, gdFormatInt, gdInt32, gdSnappedf, gdSnappedi } from "@gds2js/runtime";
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

  toPrintString(): string {
    return `(${gdColorNum(this.r)}, ${gdColorNum(this.g)}, ${gdColorNum(this.b)}, ${gdColorNum(this.a)})`;
  }
}
