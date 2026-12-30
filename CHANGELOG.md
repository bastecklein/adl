# adl changelog

## Unreleased

### Added

- Toolbar items accept `selected`, which highlights the button and sets
  `aria-pressed`. Use it for buttons that switch between views.
- `adl.addTabs()` renders app-owned tabs with icons, unsaved state, close and
  optional new-tab controls, roving keyboard focus and horizontal overflow.
- `adl.addAppShell()` accepts a `tabs` config and places tabs in the header on
  Windows or in a content-only strip below the header on Linux/macOS.
- `adl.addAppShell()` and `shell.setChrome()` accept
  `surfaceStyle: "auto" | "grouped" | "view"`. Grouped shares the Linux window
  surface across chrome, tabs, content and bottom rows; auto groups on Linux. The
  Linux PWA meta theme colour follows the chosen surface.
- ADL mirrors the detected platform onto `<html>` and `<body>` as
  `adl-platform-*` classes, plus friendly `adl-windows`, `adl-mac`,
  `adl-chromeos`, `adl-android`, `adl-ios` and `adl-web` classes and
  `data-adl-platform`.
- App shell sidebar headers accept `title`, `leading` and `trailing`, producing a
  centered title with optional actions on either side. On macOS split chrome the
  title is omitted and the actions fall back to the primary toolbar, leaving the
  sidebar header cell to the traffic lights. The same toolbar fallback applies
  when no sidebar header is rendered, unless `header.fallback` is `"none"`.
- `sidebar.togglePlacement: "auto" | "toolbar" | "header"` places the sidebar
  toggle in the primary content toolbar or the sidebar header. Auto uses the
  toolbar on Linux and macOS.
- `sidebar.narrowStyle: "overlay" | "page"` chooses the narrow layout. Page mode
  makes the sidebar a root page and adds a back button to the content page, with
  `shell.showContentPage()`, `shell.showSidebarPage()` and
  `shell.isContentPage()`. `shell.isSidebarPage()` reports the root page, and
  `shell.handleBack()` unwinds a page-mode content page
  or an open overlay drawer and reports whether it handled the press.

### Changed

- On Linux and macOS, the split sidebar toggle now sits in the primary content
  toolbar instead of the sidebar header. Set `togglePlacement: "header"` to keep
  it in the sidebar header.
- Windows header tabs connect the active tab to a tinted app surface using
  `--adl-tab-active-bg`, including the toolbar, content and sidebar. Without WCO
  the tabs stay in the merged toolbar and use full corner rounding.
- Linux `titleAlign: "auto"` now window-centers the title when the window is at
  least 500px wide and the toolbar has room between its leading and trailing
  controls with an 8px gap; otherwise it falls back to left alignment. The fit
  uses the actual title text width. `"start"` and `"center"` remain explicit
  overrides.
- macOS transparent windows reserve vibrancy for a visible split sidebar; the
  shell paints `--standardBG` when there is no split.
- Linux auto titles now center in the content column when a split sidebar is
  visible, and WCO toolbar padding uses the viewport width so browser/PWA window
  controls are not covered.
- Removed the top hairline border on Linux `.adl-app-secondary-toolbar` so the
  primary and secondary toolbars merge cleanly without a dividing line.

### Fixed

- App shell pages without a legacy `.adl-backdrop` wrapper get a
  `--standardBG` body background on non-Linux platforms instead of showing a
  white page in dark mode. Linux and transparent macOS windows are unchanged.
- Toolbar actions with a `func`, `menu` or `customPopup` now render with button
  styling even when they omit `type: "button"`, so sidebar header actions and
  their toolbar fallback get the normal hover/active states and sit outside the
  WCO window drag region.
- The app shell applies the safe-area insets to its chrome, tab strip, content,
  sidebar, bottom bar and ad unit.
- The shell no longer double-pads the bottom inset when an in-page banner is
  showing: an in-shell `adhelper` banner leaves `--saib` to the ad unit row. An
  empty ad unit now returns the inset to the content or bottom bar instead of
  losing it.
- Linux-style PWAs keep `meta[name=theme-color]` in sync with the toolbar
  (`--adl-headerbar-bg`) in light and dark mode.
- Compact shell sidebars hide direct `.adl-sidebar-item-title` and
  `.adl-sidebar-item-subtitle` markup as well as wrapped content, so custom
  sidebar items keep an icon-only rail.
- Popup dialogs constrain their border-box height to the viewport and safe-area
  insets, keep their title and action buttons pinned, and scroll oversized body
  content instead of overflowing off-screen.
- Dialog messages (`.adl-dialog-message`) now preserve `\n` line breaks via
  `white-space: pre-line`.

## 3.3.1 - 2026-01-26

### Added

- Support for Ape Apps Core transparency
- **centered** option for toolbar title elements

## 3.3.0 - 2026-01-22

### Changed

- Updated fluentui-system-icons to v1.1.317
    - (https://github.com/microsoft/fluentui-system-icons/tree/main/fonts)

### Added

- Support for non-webpack based usage

## 3.2.0 - 2025-12-17

### Changed

- Migrated from private repo to GitHub (will need to start documenting changes)

## 1.0.0 - 2025-08-19

### Changed

- Refactored to it's own module instead of CDN