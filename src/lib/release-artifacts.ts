export interface ReleaseNotesInput {
  version: string;
  archiveName: string;
}

export function getReleaseArchiveName(version: string): string {
  return `close-tab-${version}.zip`;
}

export function buildReleaseNotes(input: ReleaseNotesInput): string {
  return `# close-tab v${input.version}

## 归档文件

- ${input.archiveName}

## 安装方式

1. 解压归档文件
2. 打开 chrome://extensions/
3. 开启开发者模式
4. 点击“加载已解压的扩展程序”
5. 选择解压后的目录

## 当前内容

- Manifest V3 扩展产物
- 独立管理页
- 自动生成图标
- 构建 smoke 校验通过
`;
}
