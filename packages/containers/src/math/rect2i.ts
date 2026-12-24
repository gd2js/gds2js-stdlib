import { gdInt32 } from "@gds2js/runtime";
import { gdInt32Mul } from "./internal.ts";
import { GdVector2i } from "./vector2i.ts";
import type { GdRectSource } from "./rect2.ts";
import type { GdVectorLike } from "./vector2.ts";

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
