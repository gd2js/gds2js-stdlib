# gds2js-stdlib

[![CI](https://github.com/gd2js/gds2js-stdlib/actions/workflows/ci.yml/badge.svg)](https://github.com/gd2js/gds2js-stdlib/actions/workflows/ci.yml)

`gds2js` 的宿主无关标准库，独立仓库维护。编译器主仓通过本地 sibling workspace 依赖这些包；主仓地址：https://github.com/gd2js/gds2js 。

## 包含的包

- `@gds2js/runtime`：值格式化（double / float32 / Color 规则）、整数安全边界、内建与数值/随机/字符串/哈希（MD5、SHA1、SHA256）辅助函数、Host 接口与内存端口（文件随机读写/CSV/目录句柄、OS 信息与时区注入）。
- `@gds2js/containers`：`GdArray` / `GdDict` / `Variant`、Packed 数组（String / Int32 / Int64 / Float32 / Float64 / Byte / Vector2 / Vector3 / Vector4 / Color）、`Vector2` / `Vector2i` / `Vector3` / `Vector3i` / `Vector4` / `Vector4i`、`Rect2` / `Rect2i`、`Color`、`Plane` / `Quaternion`、JSON 与 Time 辅助函数，以及 Godot 逐字节格式化。
- `@gds2js/host-node`：Node 适配器（`node:fs` / `node:os` / `process` 白名单子集，含目录操作与 OS 信息）。
- `@gds2js/host-web`：浏览器适配器，默认内存 FS，可注入 OPFS。
- `@gds2js/host-scriptc`：scriptc 静态可编译适配器。

## 边界

- 产物只依赖这些包的公开类型面，不直接 import `node:*`。
- 宿主差异走适配器；能力位关闭时抛 `HostCapabilityError`，不静默降级。
- golden 由编译器主仓持有；本仓库只维护运行时/适配器契约测试（`tests/stdlib.test.ts`）。
- 已覆盖 P13（Packed 数组与数学值类型）、P14（宿主端口扩展）、P15（64 位 Packed 数组及 String / Array / Dictionary 遗留方法）、P16（`Vector4` / `Vector4i` 核心）、P17（`Plane` / `Quaternion` 核心）、P18（`PackedVector*Array` / `PackedColorArray`）、P19（String / FileAccess 哈希）、P20（`String.format`）、P21（String 编码与转换补充）、P22（向量高阶方法与常量）、P23（String 大小写转换与校验）、P24（向量几何与方向方法）、P25（Plane 常量与 Quaternion 补充）、P26（向量插值族与 Vector3.rotated）、P27（Plane 交集与 Vector3 八面体编码）、P28（Variant 文本序列化）、P29（Variant 二进制序列化）、P30（全局 `hash()`）、P31（`Quaternion.get_euler` 与 `EULER_ORDER_*` 常量）、P32（`Quaternion` 球面三次插值）、P33（String 转义、查找替换与字符编辑）、P34（String 数字格式化、通配匹配与文本辅助）、P35（String 路径、文件名与校验）、P36（String 比较与 Unicode/IP 校验）、P37（Color HSV/rgbe 与 32-64 位打包）、P38（`hash(Variant)`）、P39（`Color.from_ok_hsl`）、P40（数学值 Variant 文本/二进制形式）、P41（Packed 数组 Variant 文本/二进制形式）、P42（顶层 Variant 序列化）、P43（PackedByteArray 扩展）与 P44（PackedByteArray Variant 嵌入）；对应 golden、白名单与差异台账见主仓 `docs/P13-REPORT.md`、`docs/P14-REPORT.md`、`docs/P15-REPORT.md`、`docs/P16-REPORT.md`、`docs/P17-REPORT.md`、`docs/P18-REPORT.md`、`docs/P19-REPORT.md`、`docs/P20-REPORT.md`、`docs/P21-REPORT.md`、`docs/P22-REPORT.md`、`docs/P23-REPORT.md`、`docs/P24-REPORT.md`、`docs/P25-REPORT.md`、`docs/P26-REPORT.md`、`docs/P27-REPORT.md`、`docs/P28-REPORT.md`、`docs/P29-REPORT.md`、`docs/P30-REPORT.md`、`docs/P31-REPORT.md`、`docs/P32-REPORT.md`、`docs/P33-REPORT.md`、`docs/P34-REPORT.md`、`docs/P35-REPORT.md`、`docs/P36-REPORT.md`、`docs/P37-REPORT.md`、`docs/P38-REPORT.md`、`docs/P39-REPORT.md`、`docs/P40-REPORT.md`、`docs/P41-REPORT.md`、`docs/P42-REPORT.md`、`docs/P43-REPORT.md`、`docs/P44-REPORT.md`、`docs/SUPPORTED.md`。

## 本地命令

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm release:check   # typecheck + test + pack dry-run
```
