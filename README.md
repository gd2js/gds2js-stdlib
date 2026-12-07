# gds2js-stdlib

[![CI](https://github.com/gd2js/gds2js-stdlib/actions/workflows/ci.yml/badge.svg)](https://github.com/gd2js/gds2js-stdlib/actions/workflows/ci.yml)

`gds2js` 的宿主无关标准库，独立仓库维护。编译器主仓通过本地 sibling workspace 依赖这些包；主仓地址：https://github.com/gd2js/gds2js 。

## 包含的包

- `@gds2js/runtime`：值格式化、整数安全边界、内建函数、Host 接口与内存端口。
- `@gds2js/containers`：`GdArray` / `GdDict` / `Variant` 与 Godot 逐字节格式化。
- `@gds2js/host-node`：Node 适配器（`node:fs` / `process` 白名单子集）。
- `@gds2js/host-web`：浏览器适配器，默认内存 FS，可注入 OPFS。
- `@gds2js/host-scriptc`：scriptc 静态可编译适配器。

## 边界

- 产物只依赖这些包的公开类型面，不直接 import `node:*`。
- 宿主差异走适配器；能力位关闭时抛 `HostCapabilityError`，不静默降级。
- golden 由编译器主仓持有；本仓库只维护运行时/适配器契约测试。

## 本地命令

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm release:check   # typecheck + test + pack dry-run
```
