import { GdVector2 } from "./vector2.ts";
import type { GdVectorLike } from "./vector2.ts";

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
