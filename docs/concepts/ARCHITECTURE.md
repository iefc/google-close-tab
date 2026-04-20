# 架构说明

## 设计目标

`close-tab` v1 追求最短可落地路径：

- 使用原生 Chrome Manifest V3 扩展结构。
- 使用原生 TypeScript，不引入额外前端框架。
- 把复杂逻辑尽量收敛到可单测的纯逻辑模块。
- 以 Chrome 官方稳定 API 为边界，不虚构单标签内存能力。

## 核心模块

### 1. Background Service Worker

文件：`src/background.ts`

职责：

- 只保留低频入口：`chrome.action.onClicked` 与 `chrome.runtime.onMessage`。
- 在收到管理页显式请求时，按需同步当前浏览器会话的标签快照。
- 维护活跃时长统计状态，并按低频节流写入 `chrome.storage.session`。
- 接收管理页消息并返回聚合后的快照数据。
- 在 service worker 被回收后，从 `chrome.storage.session` 恢复最近一次会话态。

### 2. 会话活跃时长跟踪器

文件：`src/lib/session-tracker.ts`

职责：

- 仅在以下条件同时满足时累计活跃时长：
  - 标签是当前活动标签
  - 标签所在窗口是焦点窗口
  - 用户不处于 `idle` 或 `locked`
- 在切换活动标签、切换焦点窗口、进入 idle 时暂停上一个标签的累积。
- 当同一个标签导航到不同完整域名时，重置该标签已累计的活跃时长，避免把旧站点时长错误记到新站点。
- 返回每个标签在本次浏览器会话中的累计活跃毫秒数。

### 3. 域名聚合器

文件：`src/lib/domain-clusters.ts`

职责：

- 仅处理普通 `http/https` 标签页。
- 非普通网页地址不会进入管理视图，也不会进入活跃时长统计。
- 使用完整域名作为聚合键，例如：
  - `mail.google.com` 与 `docs.google.com` 分开
- 生成 `DomainCluster` 结构，包含：
  - 域名
  - 标签数量
  - 窗口集合
  - 原生标签组集合
  - 域名组活跃时长汇总
  - 最近访问时间

### 4. 管理页

文件：`public/manager.html`、`public/manager.css`、`src/manager.ts`

职责：

- 展示全局统计。
- 展示按完整域名聚合后的列表。
- 支持勾选域名组或单个标签。
- 触发“创建原生标签组”和“批量关闭”。
- 页面首次以可见状态打开时自动请求最新快照。
- 页面重新变为可见时自动刷新一次。
- 页面持续停留时不做定时轮询。
- 保留手动 `Refresh` 按钮作为显式刷新入口。

## 数据流

```text
用户打开管理页 / 切回管理页 / 点击刷新 / 执行动作
  -> manager.ts 发送 runtime message
  -> background.ts 按需调用 tabs/windows/idle/tabGroups API
  -> SessionTracker 更新会话时长
  -> domain-clusters 聚合标签数据
  -> manager.html 渲染
```

## 性能边界

- 未打开管理页时，扩展不会持续监听 `tabs`、`windows`、`idle`、`tabGroups` 的高频事件。
- 管理页只在显式打开、切回页面、手动点击刷新或执行用户动作时请求标签快照。
- 会话态写入使用节流，避免把管理页刷新频率直接放大成频繁的 `storage.session` 写入。
- `smoke` 校验会拦截高频后台监听器重新进入构建产物，作为性能防回归护栏。

## 关键存储

### 会话态存储

- 存储位置：`chrome.storage.session`
- 内容：
  - 当前标签快照
  - `SessionTrackerSnapshot`
- 用途：在 service worker 被回收后恢复最近一次本地会话状态，而不是从零开始

## 关键产品边界

- Chrome 原生标签组不能跨窗口，因此“创建原生标签组”会按窗口分别建组，组标题相同。
- 非普通网页地址默认排除，如 `chrome://`、扩展页、内部页。
- 不做内存统计，因为稳定版 Chrome 扩展 API 无法提供可靠单标签内存数据。
- 管理页的数据同步优先服从浏览器稳定性，不做自动轮询刷新。
