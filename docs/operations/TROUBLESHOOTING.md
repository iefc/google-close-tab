# 排障手册

## 插件加载失败

现象：

- `chrome://extensions/` 中提示 manifest 或 service worker 错误
- 可能出现 `Service worker registration failed. Status code: 3`
- 可能出现 `An unknown error occurred when fetching the script`

检查项：

1. 确认先执行过 `npm run build`
2. 确认加载的是 `dist/` 目录，不是项目根目录
3. 查看扩展详情页中的 service worker 错误日志
4. 如果错误是 `Status code: 3`，检查构建产物中的模块导入是否都带 `.js` 扩展名

已修复过的一个真实根因：

- 构建后的 `dist/src/background.js` 与相关模块若使用 `./lib/foo` 这类无扩展名导入，Chrome 扩展 service worker 会抓脚本失败
- 当前项目已在源码与 smoke 校验中修复并防回归

## 管理页打开但没有数据

可能原因：

- 当前没有普通 `http/https` 标签
- 打开的都是 `chrome://` 或扩展页
- 刚加载扩展，快照还未刷新

处理方式：

1. 打开几个普通网页标签
2. 切回一次管理页，或点击顶部 `Refresh`
3. 再次观察是否出现聚合卡片

## 同域名标签没有进入同一个原生组

原因：

- Chrome 原生标签组不能跨窗口

表现：

- 同一域名若分布在多个窗口，会按窗口生成多个原生标签组

这属于当前设计预期，不是缺陷。

## 活跃时长看起来偏少

原因通常是统计口径不同：

- 后台标签不累计
- 浏览器失焦不累计
- 用户 idle 或 locked 不累计

如果你想看“打开总时长”，那是另一种统计定义，不是当前版本目标。

## 担心插件拖慢浏览器

当前版本的控制策略：

- 未打开管理页时，background 不持续订阅高频 `tabs/windows/idle/tabGroups` 事件。
- 管理页仅在页面首次可见打开、切回页面、手动点击 `Refresh` 或执行显式动作时同步标签。
- 会话态写入做了节流，不会跟着每次界面刷新一起高频落盘。

建议检查方式：

1. 打开 Chrome 任务管理器 `Shift + Esc`
2. 对比“未打开管理页”和“打开管理页 30 秒后”的扩展 CPU 占用
3. 如果扩展 CPU 长时间持续高于正常空闲水平，先保持页面静置观察空闲状态下是否仍异常
4. 如仍异常，重新加载 `dist/` 并确认使用的是最新构建产物

## npm 命令报缓存权限错误

现象：

- 报 `EPERM`
- 指向 `~/.npm/_cacache`

处理方式：

```bash
NPM_CONFIG_CACHE=/tmp/google-close-tab-npm-cache npm install
NPM_CONFIG_CACHE=/tmp/google-close-tab-npm-cache npm test
NPM_CONFIG_CACHE=/tmp/google-close-tab-npm-cache npm run build
```

## 修改源码后插件没有生效

处理方式：

1. 重新执行 `npm run build`
2. 打开 `chrome://extensions/`
3. 点击扩展卡片上的刷新按钮
4. 重新打开管理页

## Playwright 浏览器安装失败

现象：

- `npm run e2e:install` 下载很慢
- 或报系统缓存目录权限错误

当前项目处理方式：

- 已把 Playwright 浏览器目录固定到项目本地 `.playwright-browsers/`

建议：

```bash
NPM_CONFIG_CACHE=/tmp/google-close-tab-npm-cache npm run e2e:install
```

如果下载本身超时，通常是网络问题，不是扩展代码问题。
