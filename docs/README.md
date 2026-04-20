# close-tab 文档总览

`close-tab` 是一个面向个人重度标签用户的 Google Chrome Manifest V3 插件。它提供一个独立管理页，用于按完整域名聚合所有窗口标签、复用 Chrome 原生标签组进行整理、批量关闭选中标签，并统计当前浏览器会话内的实际活跃时长。

## 文档导航

- [快速开始](/Users/fei/00-workspace/03-project/google-close-tab/docs/quickstart/GETTING_STARTED.md)
- [架构说明](/Users/fei/00-workspace/03-project/google-close-tab/docs/concepts/ARCHITECTURE.md)
- [使用指南](/Users/fei/00-workspace/03-project/google-close-tab/docs/guides/USAGE.md)
- [接口与数据模型](/Users/fei/00-workspace/03-project/google-close-tab/docs/reference/API_REFERENCE.md)
- [排障手册](/Users/fei/00-workspace/03-project/google-close-tab/docs/operations/TROUBLESHOOTING.md)
- [变更记录](/Users/fei/00-workspace/03-project/google-close-tab/docs/changes/CHANGELOG.md)

## 当前版本能力

- 按完整域名聚合所有普通 `http/https` 标签页。
- 默认覆盖全部浏览器窗口，不限制当前窗口。
- 支持在管理页中按域名批量勾选标签并执行关闭。
- 支持按固定域名阈值给出“同域名标签过多”的整理建议。
- 支持把同域名标签按窗口分别创建为 Chrome 原生标签组。
- 支持基于“当前活动标签 + 焦点窗口 + 用户非 idle”口径累计会话活跃时长。
- 未打开管理页时后台保持近乎被动，仅在用户显式打开管理页或执行操作时才同步浏览器状态。

## 当前版本明确不做

- 不提供内存占用统计。
- 不提供云同步与跨设备配置同步。
- 不统计跨浏览器重启的累计使用时长。
- 不自动休眠、自动关闭、自动分组。
- 不做语义网站分类，如“工作/娱乐/社交”。

## 目录结构

```text
public/                 Chrome 扩展静态资源与 manifest
src/                    TypeScript 源码
tests/                  核心逻辑单元测试
dist/                   构建输出，可直接作为扩展目录加载
docs/                   项目文档
.boss/close-tab/        Boss 流程产物
```
