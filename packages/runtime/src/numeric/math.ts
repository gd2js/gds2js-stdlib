export const gdPI = Math.PI;

export const gdTAU = Math.PI * 2;

export const gdINF = Number.POSITIVE_INFINITY;

export const gdNAN = Number.NaN;

export const GD_CMP_EPSILON = 0.00001;

export function gdPosmod(value: number, modulus: number): number {
  if (modulus === 0) throw new RangeError("posmod by zero");
  const remainder = value % modulus;
  if ((remainder < 0 && modulus > 0) || (remainder > 0 && modulus < 0)) return remainder + modulus;
  return remainder;
}

export function gdFposmod(value: number, modulus: number): number {
  if (modulus === 0) throw new RangeError("fposmod by zero");
  const remainder = value % modulus;
  if ((remainder < 0 && modulus > 0) || (remainder > 0 && modulus < 0)) return remainder + modulus;
  return remainder;
}

export function gdWrap(value: number, minimum: number, maximum: number): number {
  const range = maximum - minimum;
  return range === 0 ? minimum : minimum + ((((value - minimum) % range) + range) % range);
}

export function gdWrapi(value: number, minimum: number, maximum: number): number {
  return gdWrap(value, minimum, maximum);
}

export function gdWrapf(value: number, minimum: number, maximum: number): number {
  return gdWrap(value, minimum, maximum);
}

export function gdNearestPo2(value: number): number {
  if (value <= 0) return 0;
  let result = 1;
  while (result < value) result *= 2;
  return result;
}

export function gdStepDecimals(step: number): number {
  const thresholds = [0.9999, 0.09999, 0.009999, 0.0009999, 0.00009999, 0.000009999, 0.0000009999, 0.00000009999, 0.000000009999, 0.0000000009999];
  const absolute = Math.abs(step);
  const decimals = absolute - Math.trunc(absolute);
  for (let index = 0; index < thresholds.length; index += 1) {
    if (decimals >= (thresholds[index] ?? 0)) return index;
  }
  return 0;
}

export function gdSnappedf(value: number, step: number): number {
  return step === 0 ? value : Math.floor(value / step + 0.5) * step;
}

export function gdSnappedi(value: number, step: number): number {
  return step === 0 ? Math.trunc(value) : Math.trunc(Math.floor(value / step + 0.5) * step);
}

export function gdIsFinite(value: number): boolean {
  return Number.isFinite(value);
}

export function gdIsEqualApprox(left: number, right: number): boolean {
  if (left === right) return true;
  const tolerance = Math.max(GD_CMP_EPSILON * Math.abs(left), GD_CMP_EPSILON);
  return Math.abs(left - right) < tolerance;
}

export function gdIsZeroApprox(value: number): boolean {
  return Math.abs(value) < GD_CMP_EPSILON;
}

export function gdInverseLerp(from: number, to: number, value: number): number {
  return (value - from) / (to - from);
}

export function gdRemap(value: number, inputStart: number, inputStop: number, outputStart: number, outputStop: number): number {
  return gdLerp(outputStart, outputStop, gdInverseLerp(inputStart, inputStop, value));
}

export function gdSmoothstep(from: number, to: number, value: number): number {
  if (gdIsEqualApprox(from, to)) {
    return from <= to ? (value <= from ? 0 : 1) : value <= to ? 1 : 0;
  }
  const scaled = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return scaled * scaled * (3 - 2 * scaled);
}

export function gdMoveToward(from: number, to: number, delta: number): number {
  const distance = Math.abs(to - from);
  return distance <= delta ? to : from + Math.sign(to - from) * delta;
}

export function gdPingpong(value: number, length: number): number {
  if (length === 0) return 0;
  const scaled = (value - length) / (length * 2);
  const fraction = scaled - Math.floor(scaled);
  return Math.abs(fraction * length * 2 - length);
}

export function gdEase(value: number, curve: number): number {
  const x = Math.min(Math.max(value, 0), 1);
  if (curve > 0) {
    return curve < 1 ? 1 - Math.pow(1 - x, 1 / curve) : Math.pow(x, curve);
  }
  if (curve < 0) {
    return x < 0.5
      ? Math.pow(x * 2, -curve) * 0.5
      : (1 - Math.pow(1 - (x - 0.5) * 2, -curve)) * 0.5 + 0.5;
  }
  return 0;
}

export function gdBezierInterpolate(start: number, control1: number, control2: number, end: number, t: number): number {
  const omt = 1 - t;
  const omt2 = omt * omt;
  const omt3 = omt2 * omt;
  const t2 = t * t;
  const t3 = t2 * t;
  return start * omt3 + control1 * omt2 * t * 3 + control2 * omt * t2 * 3 + end * t3;
}

export function gdBezierDerivative(start: number, control1: number, control2: number, end: number, t: number): number {
  const omt = 1 - t;
  const omt2 = omt * omt;
  const t2 = t * t;
  return (control1 - start) * 3 * omt2 + (control2 - control1) * 6 * omt * t + (end - control2) * 3 * t2;
}

function gdLerp(from: number, to: number, weight: number): number {
  return from + (to - from) * weight;
}

export function gdCubicInterpolate(from: number, to: number, pre: number, post: number, weight: number): number {
  return 0.5 *
    (from * 2 +
      (-pre + to) * weight +
      (2 * pre - 5 * from + 4 * to - post) * weight * weight +
      (-pre + 3 * from - 3 * to + post) * weight * weight * weight);
}

function gdAngleRotations(from: number, pre: number, to: number, post: number): readonly [number, number, number, number] {
  const fromRotation = from % gdTAU;
  const preDiff = pre - fromRotation;
  const preRotation = fromRotation + (2 * preDiff) % gdTAU - preDiff;
  const toDiff = to - fromRotation;
  const toRotation = fromRotation + (2 * toDiff) % gdTAU - toDiff;
  const postDiff = post - toRotation;
  const postRotation = toRotation + (2 * postDiff) % gdTAU - postDiff;
  return [fromRotation, preRotation, toRotation, postRotation];
}

export function gdCubicInterpolateAngle(from: number, to: number, pre: number, post: number, weight: number): number {
  const [fromRotation, preRotation, toRotation, postRotation] = gdAngleRotations(from, pre, to, post);
  return gdCubicInterpolate(fromRotation, toRotation, preRotation, postRotation, weight);
}

export function gdCubicInterpolateInTime(
  from: number,
  to: number,
  pre: number,
  post: number,
  weight: number,
  toTime: number,
  preTime: number,
  postTime: number,
): number {
  const t = gdLerp(0, toTime, weight);
  const a1 = gdLerp(pre, from, preTime === 0 ? 0 : (t - preTime) / -preTime);
  const a2 = gdLerp(from, to, toTime === 0 ? 0.5 : t / toTime);
  const a3 = gdLerp(to, post, postTime - toTime === 0 ? 1 : (t - toTime) / (postTime - toTime));
  const b1 = gdLerp(a1, a2, toTime - preTime === 0 ? 0 : (t - preTime) / (toTime - preTime));
  const b2 = gdLerp(a2, a3, postTime === 0 ? 1 : t / postTime);
  return gdLerp(b1, b2, toTime === 0 ? 0.5 : t / toTime);
}

export function gdCubicInterpolateAngleInTime(
  from: number,
  to: number,
  pre: number,
  post: number,
  weight: number,
  toTime: number,
  preTime: number,
  postTime: number,
): number {
  const [fromRotation, preRotation, toRotation, postRotation] = gdAngleRotations(from, pre, to, post);
  return gdCubicInterpolateInTime(fromRotation, toRotation, preRotation, postRotation, weight, toTime, preTime, postTime);
}
