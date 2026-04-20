# close-tab

close-tab is a Chrome extension for people who keep a large number of tabs open and need a faster way to clean them up.

It opens a dedicated manager page that groups all regular browser tabs by exact hostname, so repeated tabs from the same site are easy to spot across every window. From that page, you can review grouped tabs, create native Chrome tab groups, and bulk close selected tabs without working through the tab strip one by one.

The extension is designed to stay lightweight. It does not keep syncing tabs in the background, and it avoids continuous refresh loops. Tab data is fetched when the manager page is opened, when you switch back to it, or when you explicitly refresh, which keeps the workflow responsive without adding unnecessary browser overhead.

## Build

Install dependencies and generate the unpacked extension bundle:

```bash
npm install
npm run build
```

After the build completes, the unpacked extension files are written to `dist/`.

## Load In Google Chrome

1. Open `chrome://extensions/` in Google Chrome.
2. Turn on **Developer mode** in the top-right corner.
3. Click **Load unpacked**.
4. Select the project's `dist/` directory.
5. Chrome will load the extension, and the `close-tab` icon will appear in the toolbar.

To use the latest local changes again after editing the source:

```bash
npm run build
```

Then go back to `chrome://extensions/` and click the extension's reload button.
