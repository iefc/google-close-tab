# 快速开始

## 环境要求

- Node.js 25 或兼容版本
- npm 11 或兼容版本
- Google Chrome 最新稳定版

## 安装依赖

如果本机默认 `~/.npm` 缓存权限异常，可临时指定项目专用 cache：

```bash
NPM_CONFIG_CACHE=/tmp/google-close-tab-npm-cache npm install
```

## 运行测试

```bash
NPM_CONFIG_CACHE=/tmp/google-close-tab-npm-cache npm test
```

## 构建扩展

```bash
NPM_CONFIG_CACHE=/tmp/google-close-tab-npm-cache npm run build
```

构建完成后，`dist/` 目录会包含：

- `manifest.json`
- `manager.html`
- `manager.css`
- `src/background.js`
- `src/manager.js`
- `src/lib/*.js`

## 运行 smoke 校验

```bash
NPM_CONFIG_CACHE=/tmp/google-close-tab-npm-cache npm run smoke
```

该命令会校验：

- `manifest.json` 中声明的 service worker 文件存在
- 管理页引用的脚本与样式存在
- 图标文件已生成并进入 `dist/icons/`
- 构建产物中不存在 Chrome 不兼容的无 `.js` 相对导入
- background service worker 中不存在会重新引入高频全局监听的代码

## 安装扩展 E2E 浏览器

```bash
NPM_CONFIG_CACHE=/tmp/google-close-tab-npm-cache npm run e2e:install
```

说明：

- 浏览器会安装到项目本地 `.playwright-browsers/`
- 这样可以避开系统缓存目录权限问题

## 运行扩展 E2E smoke

```bash
NPM_CONFIG_CACHE=/tmp/google-close-tab-npm-cache npm run e2e:smoke
```

该脚本会：

- 构建扩展
- 用 Playwright Chromium 加载 `dist/` 扩展
- 打开测试网页标签
- 打开管理页
- 验证域名聚合、固定阈值建议、批量关闭链路

## 生成商店元数据

```bash
NPM_CONFIG_CACHE=/tmp/google-close-tab-npm-cache npm run package:store
```

产物目录：

- `output/store/short-description.txt`
- `output/store/listing.md`

## 在 Chrome 中加载

1. 打开 Chrome。
2. 访问 `chrome://extensions/`。
3. 打开右上角“开发者模式”。
4. 点击“加载已解压的扩展程序”。
5. 选择目录 `/Users/fei/00-workspace/03-project/google-close-tab/dist`。
6. 固定 `close-tab` 扩展图标，点击图标即可打开管理页。

## 首次验证

加载后建议按以下顺序验证：

1. 打开多个来自同一完整域名的网页标签。
2. 点击扩展图标，确认管理页可打开。
3. 查看是否出现按完整域名聚合的卡片。
4. 打开足够多的同域名标签，确认固定阈值建议会出现。
5. 勾选几个标签并执行关闭，确认关闭后列表即时刷新。
6. 对某个域名执行“Create native group”，确认 Chrome 标签栏出现原生标签组。
