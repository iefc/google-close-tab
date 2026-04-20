const SHORT_DESCRIPTION =
  "Cluster Chrome tabs by exact site, see session activity, group duplicates, and batch close clutter fast.";

export function buildStoreShortDescription(): string {
  return SHORT_DESCRIPTION;
}

export function buildStoreListing(): string {
  return `# close-tab

close-tab helps heavy Chrome tab users understand and clean tab sprawl without switching across every window.

## What it does

- Clusters regular tabs by exact hostname
- Shows same-site tab overload suggestions
- Tracks current browser session active time
- Creates Chrome native tab groups from hostname clusters
- Batch closes selected tabs

## Who it is for

- People who keep many tabs open
- Users who spread work across multiple windows
- Anyone who wants faster same-site cleanup

## Permissions

- tabs: read open tabs, titles, urls, active state, and close selected tabs
- tabGroups: create and inspect Chrome native tab groups
- storage: save local rule threshold and session state
- idle: pause active-time tracking when user is idle

## Privacy

- No cloud sync
- No remote server
- No analytics
- Data stays in local browser storage
`;
}
