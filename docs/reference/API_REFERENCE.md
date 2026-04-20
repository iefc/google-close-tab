# 接口与数据模型

## Runtime 消息

管理页与 background service worker 通过 `chrome.runtime.sendMessage` 通信。

### `getSnapshot`

请求：

```ts
{ type: "getSnapshot" }
```

返回：

```ts
{
  ok: true,
  snapshot: ManagerSnapshot,
  operation?: {
    closedCount?: number,
    failedCount?: number
  }
}
```

用途：

- 拉取最新聚合结果
- 刷新建议区和域名列表
- 会触发一次按需浏览器同步，并按节流策略更新会话态持久化

### `groupTabs`

请求：

```ts
{ type: "groupTabs", tabIds: number[], title: string }
```

返回：

```ts
{ ok: true, snapshot: ManagerSnapshot }
```

用途：

- 按窗口把指定标签建成 Chrome 原生标签组

### `closeTabs`

请求：

```ts
{ type: "closeTabs", tabIds: number[] }
```

返回：

```ts
{ ok: true, snapshot: ManagerSnapshot }
```

用途：

- 批量关闭选中标签
- `operation` 字段用于给管理页反馈本次关闭结果，便于区分“全部成功关闭”和“部分标签已提前消失”

## 数据模型

### `RuleConfig`

```ts
interface RuleConfig {
  hostnameMode: "exact";
  threshold: number;
  action: "suggest_only";
}
```

说明：

- `hostnameMode` 当前固定为 `exact`
- `threshold` 为内置建议触发阈值，当前版本不提供 UI 配置入口
- `action` 当前固定为只提示

### `SessionUsage`

```ts
interface SessionUsage {
  accumulatedActiveMs: number;
  activeSince: number | null;
  lastFocusedAt: number | null;
}
```

说明：

- 描述单个标签在当前浏览器会话内的活跃使用情况
- 当同一个标签导航到不同完整域名时，该标签的累计时长会重置

### `DomainCluster`

```ts
interface DomainCluster {
  hostname: string;
  tabIds: number[];
  windowIds: number[];
  count: number;
  groupIds: number[];
  sessionActiveMs: number;
  lastAccessed: number;
  tabs: ClusterTabRecord[];
}
```

说明：

- 一个完整域名对应一个聚合簇
- `sessionActiveMs` 为该簇下所有标签活跃时长之和

### `ManagerSnapshot`

```ts
interface ManagerSnapshot {
  updatedAt: number;
  ruleConfig: RuleConfig;
  trackedTabCount: number;
  trackedDomainCount: number;
  suggestions: RuleSuggestion[];
  clusters: DomainCluster[];
}
```

说明：

- 管理页每次渲染的基础数据来源

## Background 入口

- `chrome.action.onClicked`
- `chrome.runtime.onMessage`

## 按需调用的 Chrome API

- `chrome.tabs.query`
- `chrome.tabs.group`
- `chrome.tabs.remove`
- `chrome.windows.getLastFocused`
- `chrome.idle.queryState`
- `chrome.tabGroups.query`
- `chrome.tabGroups.update`
