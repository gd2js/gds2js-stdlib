import { gdFormatFloat32Trim } from "@gds2js/runtime";
import { GD_FLOAT_CMP_EPSILON, gdEqualApproxFloat, gdVec3Cross, gdVec3Dot, gdVec3Normalized, gdVector3LengthSquared } from "./internal.ts";
import { GdVector3 } from "./vector3.ts";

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
