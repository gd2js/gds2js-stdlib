import { GdColor, GdPlane, GdQuaternion, GdRect2, GdRect2i, GdVector2, GdVector2i, GdVector3, GdVector3i, GdVector4, GdVector4i } from "../math.ts";
import { GdPackedByteArray } from "../packed/byte.ts";
import { GdPackedColorArray } from "../packed/color.ts";
import { GdPackedFloat32Array } from "../packed/float32.ts";
import { GdPackedFloat64Array } from "../packed/float64.ts";
import { GdPackedInt32Array } from "../packed/int32.ts";
import { GdPackedInt64Array } from "../packed/int64.ts";
import { GdPackedStringArray } from "../packed/string.ts";
import { GdPackedVector2Array } from "../packed/vector2.ts";
import { GdPackedVector3Array } from "../packed/vector3.ts";
import { GdPackedVector4Array } from "../packed/vector4.ts";
import { GdArray } from "./array.ts";
import { GdDict } from "./dict.ts";

export type GdKey = number | string;

export type Variant =
  | { readonly kind: "int"; readonly value: number }
  | { readonly kind: "float"; readonly value: number }
  | { readonly kind: "string"; readonly value: string }
  | { readonly kind: "bool"; readonly value: boolean }
  | { readonly kind: "null" }
  | { readonly kind: "vector2"; readonly value: GdVector2 }
  | { readonly kind: "vector2i"; readonly value: GdVector2i }
  | { readonly kind: "vector3"; readonly value: GdVector3 }
  | { readonly kind: "vector3i"; readonly value: GdVector3i }
  | { readonly kind: "vector4"; readonly value: GdVector4 }
  | { readonly kind: "vector4i"; readonly value: GdVector4i }
  | { readonly kind: "rect2"; readonly value: GdRect2 }
  | { readonly kind: "rect2i"; readonly value: GdRect2i }
  | { readonly kind: "color"; readonly value: GdColor }
  | { readonly kind: "plane"; readonly value: GdPlane }
  | { readonly kind: "quaternion"; readonly value: GdQuaternion }
  | { readonly kind: "array"; readonly value: GdArray }
  | { readonly kind: "dict"; readonly value: GdDict }
  | {
      readonly kind: "json";
      readonly printValue: string;
      readonly jsonValue: string;
      readonly rawValue: GdElement | GdArray | GdDict;
    }
  | {
      readonly kind: "packed";
      readonly packedKind: string;
      readonly value:
        | GdPackedByteArray
        | GdPackedInt32Array
        | GdPackedInt64Array
        | GdPackedFloat32Array
        | GdPackedFloat64Array
        | GdPackedStringArray
        | GdPackedVector2Array
        | GdPackedVector3Array
        | GdPackedVector4Array
        | GdPackedColorArray;
    };

export type GdElement = number | string | boolean | null | Variant | GdArray | GdDict;
