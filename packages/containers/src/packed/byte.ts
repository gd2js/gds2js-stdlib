import { GdColor, GdVector2, GdVector3, GdVector4 } from "../math.ts";
import { gdFormatInt } from "@gds2js/runtime";
import { GdPackedColorArray } from "./color.ts";
import { GdPackedFloat32Array } from "./float32.ts";
import { GdPackedFloat64Array } from "./float64.ts";
import { gdCodePointToText, gdFloat32FromBits, gdFloat32ToBytes, gdFloatToHalfBits, gdHalfBitsToFloatBits, gdPackedBsearch, gdPackedByteOf, gdPackedIndex, gdPackedPrint, gdPackedSliceStart, gdUtf8Decode } from "./helpers.ts";
import { GdPackedInt32Array } from "./int32.ts";
import { GdPackedInt64Array } from "./int64.ts";
import { GdPackedVector2Array } from "./vector2.ts";
import { GdPackedVector3Array } from "./vector3.ts";
import { GdPackedVector4Array } from "./vector4.ts";
import { GdVarBinaryReader } from "../variant/bytes-to-var.ts";
import { gdDoubleFromBytes, gdDoubleToBytes, gdVarToBytes } from "../variant/var-to-bytes.ts";
import type { GdElement, Variant } from "../variant/types.ts";

export class GdPackedByteArray {
  private items: number[];

  constructor(items: readonly GdElement[] = []) {
    this.items = [];
    for (const item of items) {
      this.items.push(gdPackedByteOf(item));
    }
  }

  values(): readonly number[] {
    return this.items;
  }

  copy(): GdPackedByteArray {
    return new GdPackedByteArray(this.items);
  }

  concat(other: GdPackedByteArray): GdPackedByteArray {
    const merged: number[] = [];
    for (const value of this.items) merged.push(value);
    for (const value of other.items) merged.push(value);
    return new GdPackedByteArray(merged);
  }

  equals(other: GdPackedByteArray): boolean {
    if (this.items.length !== other.items.length) return false;
    for (let index = 0; index < this.items.length; index += 1) {
      if (this.items[index] !== other.items[index]) return false;
    }
    return true;
  }

  append(value: GdElement): boolean {
    this.items.push(gdPackedByteOf(value));
    return false;
  }

  pushBack(value: GdElement): boolean {
    return this.append(value);
  }

  appendArray(other: GdPackedByteArray): void {
    for (const value of other.items) this.items.push(value);
  }

  bsearch(value: GdElement, before = true): number {
    const target = gdPackedByteOf(value);
    return gdPackedBsearch(this.items.length, (index) => (this.items[index] ?? 0) - target, before);
  }

  clear(): void {
    this.items = [];
  }

  count(value: GdElement): number {
    const target = gdPackedByteOf(value);
    let total = 0;
    for (const item of this.items) {
      if (item === target) total += 1;
    }
    return total;
  }

  duplicate(): GdPackedByteArray {
    return this.copy();
  }

  erase(value: GdElement): boolean {
    const target = gdPackedByteOf(value);
    for (let index = 0; index < this.items.length; index += 1) {
      if (this.items[index] === target) {
        this.items.splice(index, 1);
        return true;
      }
    }
    return false;
  }

  fill(value: GdElement): void {
    const target = gdPackedByteOf(value);
    for (let index = 0; index < this.items.length; index += 1) {
      this.items[index] = target;
    }
  }

  find(value: GdElement, from = 0): number {
    const target = gdPackedByteOf(value);
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index < this.items.length; index += 1) {
      if (this.items[index] === target) return index;
    }
    return -1;
  }

  get(index: number): number {
    const value = this.items[gdPackedIndex(this.items.length, index, "PackedByteArray")];
    if (value === undefined) throw new RangeError("PackedByteArray index out of range");
    return value;
  }

  has(value: GdElement): boolean {
    return this.find(value) !== -1;
  }

  insert(atIndex: number, value: GdElement): number {
    if (!Number.isInteger(atIndex) || atIndex < 0 || atIndex > this.items.length) return 31;
    this.items.splice(atIndex, 0, gdPackedByteOf(value));
    return 0;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  removeAt(index: number): void {
    this.items.splice(gdPackedIndex(this.items.length, index, "PackedByteArray"), 1);
  }

  resize(newSize: number): number {
    if (!Number.isInteger(newSize) || newSize < 0) return 31;
    if (newSize < this.items.length) {
      this.items.length = newSize;
      return 0;
    }
    while (this.items.length < newSize) this.items.push(0);
    return 0;
  }

  reverse(): void {
    this.items.reverse();
  }

  rfind(value: GdElement, from = -1): number {
    const target = gdPackedByteOf(value);
    const offset = from < 0 ? this.items.length + from : from;
    if (offset < 0 || offset >= this.items.length) return -1;
    for (let index = offset; index >= 0; index -= 1) {
      if (this.items[index] === target) return index;
    }
    return -1;
  }

  set(index: number, value: GdElement): void {
    this.items[gdPackedIndex(this.items.length, index, "PackedByteArray")] = gdPackedByteOf(value);
  }

  size(): number {
    return this.items.length;
  }

  slice(begin: number, end = 2147483647): GdPackedByteArray {
    const start = gdPackedSliceStart(this.items.length, begin);
    const stop = gdPackedSliceStart(this.items.length, end);
    const result: number[] = [];
    for (let index = start; index < stop; index += 1) {
      const value = this.items[index];
      if (value !== undefined) result.push(value);
    }
    return new GdPackedByteArray(result);
  }

  sort(): void {
    for (let index = 1; index < this.items.length; index += 1) {
      const current = this.items[index];
      if (current === undefined) continue;
      let position = index - 1;
      while (position >= 0) {
        const previous = this.items[position];
        if (previous === undefined || previous <= current) break;
        this.items[position + 1] = previous;
        position -= 1;
      }
      this.items[position + 1] = current;
    }
  }

  private checkRange(offset: number, width: number): void {
    if (!Number.isInteger(offset) || offset < 0 || offset + width > this.items.length) {
      throw new RangeError("PackedByteArray offset out of range");
    }
  }

  private writeLittle(offset: number, width: number, value: GdElement): void {
    if (typeof value !== "number") {
      throw new TypeError("PackedByteArray encode expects an int value");
    }
    this.checkRange(offset, width);
    const base = width === 1 ? 0x100 : width === 2 ? 0x10000 : 0x100000000;
    let normalized = Math.trunc(value);
    normalized = ((normalized % base) + base) % base;
    for (let index = 0; index < width; index += 1) {
      this.items[offset + index] = normalized % 256;
      normalized = Math.floor(normalized / 256);
    }
  }

  private readLittle(offset: number, width: number): number {
    this.checkRange(offset, width);
    let value = 0;
    let scale = 1;
    for (let index = 0; index < width; index += 1) {
      value += (this.items[offset + index] ?? 0) * scale;
      scale *= 256;
    }
    return value;
  }

  hexEncode(): string {
    const digits = "0123456789abcdef";
    let text = "";
    for (const value of this.items) {
      text += (digits[value >> 4] ?? "0") + (digits[value & 0x0f] ?? "0");
    }
    return text;
  }

  getStringFromUtf8(): string {
    return gdUtf8Decode(this.items);
  }

  encodeU8(offset: number, value: GdElement): void {
    this.writeLittle(offset, 1, value);
  }

  encodeU16(offset: number, value: GdElement): void {
    this.writeLittle(offset, 2, value);
  }

  encodeU32(offset: number, value: GdElement): void {
    this.writeLittle(offset, 4, value);
  }

  encodeS8(offset: number, value: GdElement): void {
    this.writeLittle(offset, 1, value);
  }

  encodeS16(offset: number, value: GdElement): void {
    this.writeLittle(offset, 2, value);
  }

  encodeS32(offset: number, value: GdElement): void {
    this.writeLittle(offset, 4, value);
  }

  decodeU8(offset: number): number {
    return this.readLittle(offset, 1);
  }

  decodeU16(offset: number): number {
    return this.readLittle(offset, 2);
  }

  decodeU32(offset: number): number {
    return this.readLittle(offset, 4);
  }

  decodeS8(offset: number): number {
    const value = this.readLittle(offset, 1);
    return value >= 0x80 ? value - 0x100 : value;
  }

  decodeS16(offset: number): number {
    const value = this.readLittle(offset, 2);
    return value >= 0x8000 ? value - 0x10000 : value;
  }

  decodeS32(offset: number): number {
    const value = this.readLittle(offset, 4);
    return value >= 0x80000000 ? value - 0x100000000 : value;
  }

  toInt32Array(): GdPackedInt32Array {
    if (this.items.length % 4 !== 0) {
      throw new RangeError("PackedByteArray size must be a multiple of 4");
    }
    const result: number[] = [];
    for (let offset = 0; offset < this.items.length; offset += 4) {
      const raw = this.readLittle(offset, 4);
      result.push(raw >= 0x80000000 ? raw - 0x100000000 : raw);
    }
    return new GdPackedInt32Array(result);
  }

  toFloat32Array(): GdPackedFloat32Array {
    if (this.items.length % 4 !== 0) {
      throw new RangeError("PackedByteArray size must be a multiple of 4");
    }
    const result: number[] = [];
    for (let offset = 0; offset < this.items.length; offset += 4) {
      result.push(gdFloat32FromBits(this.readLittle(offset, 4)));
    }
    return new GdPackedFloat32Array(result);
  }

  encodeFloat(offset: number, value: GdElement): void {
    if (typeof value !== "number") {
      throw new TypeError("PackedByteArray.encode_float expects a numeric value");
    }
    this.checkRange(offset, 4);
    const bytes = gdFloat32ToBytes(value);
    for (let index = 0; index < 4; index += 1) this.items[offset + index] = bytes[index] ?? 0;
  }

  encodeDouble(offset: number, value: GdElement): void {
    if (typeof value !== "number") {
      throw new TypeError("PackedByteArray.encode_double expects a numeric value");
    }
    this.checkRange(offset, 8);
    const bytes = gdDoubleToBytes(value);
    for (let index = 0; index < 8; index += 1) this.items[offset + index] = bytes[index] ?? 0;
  }

  encodeHalf(offset: number, value: GdElement): void {
    if (typeof value !== "number") {
      throw new TypeError("PackedByteArray.encode_half expects a numeric value");
    }
    this.checkRange(offset, 2);
    const bits = gdFloatToHalfBits(value);
    this.items[offset] = bits & 0xff;
    this.items[offset + 1] = (bits >>> 8) & 0xff;
  }

  private writeBigLittle(offset: number, value: number): void {
    this.checkRange(offset, 8);
    const big = BigInt.asUintN(64, BigInt(Math.trunc(value)));
    for (let index = 0; index < 8; index += 1) {
      this.items[offset + index] = Number((big >> BigInt(8 * index)) & 0xffn);
    }
  }

  private readBigLittle(offset: number): bigint {
    this.checkRange(offset, 8);
    let value = 0n;
    for (let index = 7; index >= 0; index -= 1) {
      value = (value << 8n) | BigInt(this.items[offset + index] ?? 0);
    }
    return value;
  }

  private readSignedBig(offset: number): bigint {
    const raw = this.readBigLittle(offset);
    return raw >= 9223372036854775808n ? raw - 18446744073709551616n : raw;
  }

  private bigToSafeInt(value: bigint): number {
    if (value > 9007199254740991n || value < -9007199254740991n) {
      throw new RangeError("PackedByteArray 64-bit value exceeds the safe integer range");
    }
    return Number(value);
  }

  encodeS64(offset: number, value: GdElement): void {
    if (typeof value !== "number") {
      throw new TypeError("PackedByteArray.encode_s64 expects an int value");
    }
    this.writeBigLittle(offset, value);
  }

  encodeU64(offset: number, value: GdElement): void {
    if (typeof value !== "number") {
      throw new TypeError("PackedByteArray.encode_u64 expects an int value");
    }
    this.writeBigLittle(offset, value);
  }

  decodeFloat(offset: number): number {
    return gdFloat32FromBits(this.readLittle(offset, 4));
  }

  decodeDouble(offset: number): number {
    this.checkRange(offset, 8);
    return gdDoubleFromBytes(this.items, offset) ?? 0;
  }

  decodeHalf(offset: number): number {
    const bits = gdHalfBitsToFloatBits(this.readLittle(offset, 2));
    return gdFloat32FromBits(bits);
  }

  decodeS64(offset: number): number {
    return this.bigToSafeInt(this.readSignedBig(offset));
  }

  decodeU64(offset: number): number {
    return this.bigToSafeInt(this.readSignedBig(offset));
  }

  private swapElements(size: number, offset: number, count: number): void {
    const available = Math.floor((this.items.length - offset) / size);
    const total = count < 0 ? available : count;
    if (!Number.isInteger(offset) || offset < 0 || total < 0 || total > available) {
      throw new RangeError("PackedByteArray.bswap range is out of bounds");
    }
    for (let element = 0; element < total; element += 1) {
      const base = offset + element * size;
      for (let index = 0; index < Math.floor(size / 2); index += 1) {
        const left = base + index;
        const right = base + size - 1 - index;
        const temp = this.items[left] ?? 0;
        this.items[left] = this.items[right] ?? 0;
        this.items[right] = temp;
      }
    }
  }

  bswap16(offset = 0, count = -1): void {
    this.swapElements(2, offset, count);
  }

  bswap32(offset = 0, count = -1): void {
    this.swapElements(4, offset, count);
  }

  bswap64(offset = 0, count = -1): void {
    this.swapElements(8, offset, count);
  }

  getStringFromAscii(): string {
    let text = "";
    for (const byte of this.items) {
      if ((byte & 0xff) === 0) break;
      text += String.fromCharCode(byte & 0xff);
    }
    return text;
  }

  getStringFromUtf16(): string {
    let text = "";
    let index = 0;
    while (index + 1 < this.items.length) {
      const unit = (this.items[index] ?? 0) | ((this.items[index + 1] ?? 0) << 8);
      if (unit === 0) break;
      if (unit >= 0xd800 && unit <= 0xdbff && index + 3 < this.items.length) {
        const low = (this.items[index + 2] ?? 0) | ((this.items[index + 3] ?? 0) << 8);
        if (low >= 0xdc00 && low <= 0xdfff) {
          text += String.fromCharCode(unit, low);
          index += 4;
          continue;
        }
      }
      text += String.fromCharCode(unit);
      index += 2;
    }
    return text;
  }

  getStringFromUtf32(): string {
    let text = "";
    let index = 0;
    while (index + 3 < this.items.length) {
      const point =
        ((this.items[index] ?? 0) |
          ((this.items[index + 1] ?? 0) << 8) |
          ((this.items[index + 2] ?? 0) << 16) |
          ((this.items[index + 3] ?? 0) << 24)) >>>
        0;
      if (point === 0) break;
      text += gdCodePointToText(point);
      index += 4;
    }
    return text;
  }

  getStringFromWchar(): string {
    return this.getStringFromUtf16();
  }

  toInt64Array(): GdPackedInt64Array {
    if (this.items.length % 8 !== 0) {
      throw new RangeError("PackedByteArray size must be a multiple of 8");
    }
    const result: number[] = [];
    for (let offset = 0; offset < this.items.length; offset += 8) {
      result.push(this.bigToSafeInt(this.readSignedBig(offset)));
    }
    return new GdPackedInt64Array(result);
  }

  toFloat64Array(): GdPackedFloat64Array {
    if (this.items.length % 8 !== 0) {
      throw new RangeError("PackedByteArray size must be a multiple of 8");
    }
    const result: number[] = [];
    for (let offset = 0; offset < this.items.length; offset += 8) {
      result.push(gdDoubleFromBytes(this.items, offset) ?? 0);
    }
    return new GdPackedFloat64Array(result);
  }

  toVector2Array(): GdPackedVector2Array {
    if (this.items.length % 8 !== 0) {
      throw new RangeError("PackedByteArray size must be a multiple of 8");
    }
    const result: GdVector2[] = [];
    for (let offset = 0; offset < this.items.length; offset += 8) {
      result.push(new GdVector2(this.decodeFloat(offset), this.decodeFloat(offset + 4)));
    }
    return new GdPackedVector2Array(result);
  }

  toVector3Array(): GdPackedVector3Array {
    if (this.items.length % 12 !== 0) {
      throw new RangeError("PackedByteArray size must be a multiple of 12");
    }
    const result: GdVector3[] = [];
    for (let offset = 0; offset < this.items.length; offset += 12) {
      result.push(new GdVector3(this.decodeFloat(offset), this.decodeFloat(offset + 4), this.decodeFloat(offset + 8)));
    }
    return new GdPackedVector3Array(result);
  }

  toVector4Array(): GdPackedVector4Array {
    if (this.items.length % 16 !== 0) {
      throw new RangeError("PackedByteArray size must be a multiple of 16");
    }
    const result: GdVector4[] = [];
    for (let offset = 0; offset < this.items.length; offset += 16) {
      result.push(
        new GdVector4(
          this.decodeFloat(offset),
          this.decodeFloat(offset + 4),
          this.decodeFloat(offset + 8),
          this.decodeFloat(offset + 12),
        ),
      );
    }
    return new GdPackedVector4Array(result);
  }

  toColorArray(): GdPackedColorArray {
    if (this.items.length % 16 !== 0) {
      throw new RangeError("PackedByteArray size must be a multiple of 16");
    }
    const result: GdColor[] = [];
    for (let offset = 0; offset < this.items.length; offset += 16) {
      result.push(
        new GdColor(
          this.decodeFloat(offset),
          this.decodeFloat(offset + 4),
          this.decodeFloat(offset + 8),
          this.decodeFloat(offset + 12),
        ),
      );
    }
    return new GdPackedColorArray(result);
  }

  encodeVar(offset: number, value: unknown, kindSpec: string, allowObjects = false): number {
    void allowObjects;
    if (offset < 0) {
      return -1;
    }
    const bytes = gdVarToBytes(value, kindSpec);
    if (offset + bytes.length > this.items.length) {
      return -1;
    }
    for (let index = 0; index < bytes.length; index += 1) {
      this.items[offset + index] = bytes[index] ?? 0;
    }
    return bytes.length;
  }

  decodeVar(offset: number, allowObjects = false): Variant {
    void allowObjects;
    if (offset < 0) {
      return { kind: "null" };
    }
    const reader = new GdVarBinaryReader(this.items.slice(offset));
    const value = reader.decode();
    return value === undefined ? { kind: "null" } : value;
  }

  decodeVarSize(offset: number, allowObjects = false): number {
    void allowObjects;
    if (offset < 0) {
      return 0;
    }
    const reader = new GdVarBinaryReader(this.items.slice(offset));
    const value = reader.decode();
    return value === undefined ? 0 : reader.offset;
  }

  hasEncodedVar(offset: number, allowObjects = false): boolean {
    void allowObjects;
    if (offset < 0) {
      return false;
    }
    try {
      const reader = new GdVarBinaryReader(this.items.slice(offset));
      return reader.decode() !== undefined;
    } catch {
      return false;
    }
  }

  toPrintString(): string {
    return gdPackedPrint(this.items.map((value) => gdFormatInt(value)));
  }
}
