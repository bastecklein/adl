# adl

Ape Design Language module library

## Setup

Add the repo as a dependency in your package.json file:

```json
"dependencies": {
    "adl": "git+ssh://git@github.com:bastecklein/adl.git#main"
}
```

### For Webpack-based Projects

The adl module imports icon fonts and stylesheets. When using [webpack](https://github.com/webpack/webpack), add the style-loader and css-loader dependencies:

```json
"devDependencies": {
    "webpack": "*",
    "css-loader": "*",
    "style-loader": "*"
}
```

Add the following to the **module** section of your webpack config:

```javascript
module: {
    rules: [
        {
            test: /\.css$/i,
            use: ["style-loader", "css-loader"],
        },
        {
            test: /\.(woff|woff2|eot|ttf|otf)$/i,
            type: "asset/resource",
            generator: {
                filename: "fonts/[name][ext]"
            }
        }
    ]
}
```

### For Non-Webpack Node.js Projects

No special configuration needed. The module will automatically use the CommonJS wrapper.

## Usage

### ES Module (Webpack/Browser)

```javascript
import adl from "adl";
```

### CommonJS (Node.js without Webpack)

```javascript
const adl = require("adl");
```

### Async Usage (if needed)

Since the CommonJS wrapper uses dynamic imports, you may need to handle it as a promise in some environments:

```javascript
const adlPromise = require("adl");
adlPromise.then(adl => {
    // Use adl module here
});
```

Complete API documentation and function demos can be found at the [Ape Design Language demo website](https://design.ape-apps.com/).

## Desktop app shell

`adl.addAppShell()` builds the page-wide layout used by toolbar and document
apps. It owns the top chrome, the optional sidebar and its toggle, an optional
bottom bar, and an optional ad-unit row. Apps supply the content and toolbar
items; the shell decides whether those become one toolbar or a titlebar plus
toolbar, and applies the neutral desktop Linux surface palette when needed.

```javascript
const shell = adl.addAppShell({
    element: document.getElementById("wrapper"),
    title: "My App",
    titleAlign: "auto", // auto, start, center
    surfaceStyle: "auto", // auto, grouped, view
    icon: "images/icon-192.png",
    toolbar: { items: [...] },
    titlebar: { items: [...] },     // optional, split chrome only
    secondaryToolbar: { items: [...] }, // optional extra action row
    tabs: {                         // optional; see Tabs below
        items: [...],
        activeId: "readme",
        placement: "auto"           // auto, header, strip
    },
    sidebar: {                      // optional
        element: document.getElementById("sidebar"),
        width: 240,
        compactWidth: 64,
        overlayBreakpoint: 600,     // below this, overlay drawer
        overlayWidth: 320,
        collapsible: true,
        collapseMode: "auto",       // auto, compact, hidden
        chromeStyle: "auto",        // auto, split, below
        togglePlacement: "auto",    // auto, toolbar, header
        narrowStyle: "overlay",     // overlay drawer, or page
        onBack: null,               // optional page-mode back override
        scrollElement: null,        // optional; defaults to the sidebar holder
        header: {                   // optional sidebar header content
            title: "Navigation",    // centered title string
            leading: [...],         // toolbar item objects, left side
            trailing: [...],        // toolbar item objects, right side
            items: [...],           // raw toolbar items appended in order
            fallback: "toolbar"     // toolbar, or none
        }
    },
    content: document.getElementById("mainArea"),
    scrollElement: document.getElementById("mainArea"), // optional
    toolbarOverflow: true,          // collapse icon-only actions into More
    bottomBar: null,                // optional
    adUnit: document.getElementById("adUnit") // optional
});

shell.setChrome({ title, toolbar: { items }, titlebar: { items } });
shell.setSidebarVisible(false);
shell.showContentPage();    // narrow page mode only
shell.showSidebarPage();
```

`scrollElement` is the element the shell watches for scrolling. When it is not at
the top, the shell adds `adl-app-scrolled`, which draws the Linux/macOS header
shadow instead of a permanent border. Windows does not use the scroll shadow. If
omitted, `content` is watched.

When a sidebar is present, Linux and macOS use a split headerbar: the sidebar
gets its own header cell and the content keeps its own header, so the sidebar
reads as one continuous column up to the top of the window. On Linux and macOS
the sidebar toggle lives in the primary content toolbar, matching the desktop
navigation-pane pattern; on macOS the native traffic lights sit over the sidebar
header. Windows keeps one header with the sidebar below it, its usual nav-pane
pattern. `sidebar.togglePlacement` forces `"toolbar"` or `"header"`; the default
`"auto"` uses the toolbar on Linux and macOS and the sidebar header only when
the sidebar has its own split chrome. `sidebar.chromeStyle` can force `"split"`
or `"below"`. `sidebar.header` adds a centered title, leading and trailing
actions, raw items, or an element to the sidebar header. `title` is a string;
`leading`, `trailing` and `items` are arrays of standard toolbar item objects
(the same shape as `toolbar.items`), rendered in that order. On macOS split
chrome the sidebar header cell is left to the traffic lights and drag region:
the configured title is omitted and its actions fall back to the primary
toolbar. The same fallback applies when there is no sidebar header row —
Windows’ below-sidebar layout, the overlay drawer, or a layout without split
chrome. The actions appear at the start of the primary toolbar, after the
sidebar toggle or page back button. `header.title` stays with the sidebar
header where one is rendered. Set `header.fallback: "none"` to keep the actions
out of the toolbar.

The app title is only rendered while WCO is active (or simulated). Without WCO
the native titlebar or browser tab supplies the title, so the shell renders
actions only. On macOS split chrome the sidebar stays transparent over the window
backdrop, the content, header and secondary toolbar use the solid
`--standardBG`, and the title is left-aligned and bold after the leading
controls. The traffic-light inset lives on whichever header cell reaches the
window's left edge: the sidebar header when the sidebar is open, and the content
header when it is collapsed or absent.

In a transparent macOS window, vibrancy is reserved for the split sidebar. When
the shell has no split sidebar — no sidebar, a collapsed sidebar, an overlay
drawer or a below-style sidebar — it paints `--standardBG` over the window so
the whole app stays opaque.

`titleAlign` controls the title inside merged chrome. `"auto"` tries true
window centering on Linux when there is no sidebar, and centers within the
content column when a split sidebar is visible, as long as the available chrome
is at least 500px wide and the title fits between the leading and trailing
controls with an 8px gap; otherwise it left-aligns. Other platforms keep
centered titles. `"start"` always left-aligns and `"center"` keeps the
in-column centre. The macOS split header keeps its left-aligned title. True
window centering avoids the off-centre look from asymmetrical controls; the left
fallback covers narrow windows, crowded toolbars and sidebar layouts.

`surfaceStyle` controls the Linux page surface. `"grouped"` makes the chrome,
tab strip, content, bottom bar and ad unit share `--adl-window-bg`; the sidebar
stays `--adl-sidebar-bg`; cards, inputs and editor canvases keep the white
view/card surface. `"view"` uses the white `--adl-view-bg` for the same frame,
matching a file grid or media view. `"auto"` is grouped on Linux and view
elsewhere. The Linux PWA meta theme colour follows the chosen surface.

Outside Linux, an app shell page gets a default `--standardBG` body background
so dark mode covers the page even without a legacy `.adl-backdrop` wrapper.
Transparent macOS windows are excluded so split-sidebar vibrancy can still show
through.

On Linux/macOS split chrome, the sidebar header gets its own scroll-edge shadow
when the sidebar body scrolls. Pass `sidebar.scrollElement` when the app owns the
scrolling element; otherwise the shell captures scroll events from the sidebar
holder and its descendants.

`sidebar.collapseMode` controls what closing the sidebar does above the overlay
breakpoint. `"auto"` uses a compact icon rail on Windows and hides the sidebar
column on Linux/macOS. `"compact"` forces the rail and `"hidden"` forces the
full hide. The rail width is `sidebar.compactWidth` (default 64px). Compact mode
hides `.adl-sidebar-item-title` and centers the standard `.adl-sidebar-item`
icons.

Below `sidebar.overlayBreakpoint` (default 600px), `sidebar.narrowStyle`
controls the narrow layout. `"overlay"` (the default) turns the sidebar into a
modal drawer instead of a column: fixed width `sidebar.overlayWidth` (capped at
85vw), a scrim behind it, and a slide-in transition. Content stays full width.
The drawer closes on a scrim tap, Escape, or a click on a non-expandable
`.adl-sidebar-item`. Expandable folder rows, carets and trailing actions don’t
close it. In this mode `setSidebarVisible(true/false)` opens and closes the
drawer.

`"page"` turns the sidebar into its own root page with its `header` at the top.
The shell calls `showContentPage()` from the app’s navigation callback, which
moves to the content page and adds a back button to the primary toolbar; the
back button returns to the sidebar page unless `sidebar.onBack` or
`shell.setBackHandler(fn)` overrides it. Use page mode for primary navigation
and overlay mode for filter lists, pickers and secondary menus.
`shell.isContentPage()` reports whether the content page is showing, and
`shell.isSidebarPage()` reports whether the narrow sidebar root page is
showing. `shell.showSidebarPage()` returns to the root list.
Set `overlayBreakpoint: 0` to disable both narrow layouts.

`shell.handleBack()` unwinds shell navigation and returns `true` when it
handled the press: it returns from a page-mode content page to the sidebar
page, or closes an open overlay drawer. It returns `false` otherwise. ADL does
not register the Android host handler itself; apps own that callback:

```javascript
function onAndroidBackPress() {
    if(adl.notifyBackPress()) {
        return; // ADL dialog or popup menu
    }

    if(shell && shell.handleBack()) {
        return; // page content or open overlay drawer
    }

    aal.quitApplication();
}
```

Register it with `window.Android.setOnBackHandler("onAndroidBackPress")` and
keep the same app-specific checks for wide sidebar state or unsaved work after
`handleBack()` returns `false`. When reopening a collapsed wide sidebar, skip
that step while `shell.isSidebarPage()` is true so the page-mode root can exit
instead of reopening itself.

The sidebar element owns its internal layout. A two-part sidebar (a scrolling
top section plus a pinned user/footer section, as in Ape Market) is a two-row
grid inside that element: pass the whole container as `sidebar.element`. A
vertical spacer inside the scrolling content just adds empty scroll space; the
two-row grid is the correct way to pin a bottom section.

ADL applies a custom scrollbar globally: a transparent track and rounded thumb
through `::-webkit-scrollbar`, with the standard `scrollbar-width` /
`scrollbar-color` fallback. Adjust `--adl-scrollbar-thumb` and
`--adl-scrollbar-thumb-hover` per theme; dark mode sets its own defaults.

The shell applies the safe-area insets to the app frame. The chrome gets the
top/left/right insets, the tab strip and content get the horizontal insets, and
the last of the content, bottom bar or ad unit gets the bottom inset. The
sidebar and overlay drawer get the left inset. This keeps toolbar controls below
a mobile status bar and clear of the home indicator and notches.

When the Linux style is active and the page has a `meta[name=theme-color]`
element, ADL keeps it in sync with `--adl-headerbar-bg`. An installed PWA then
uses the same light or dark toolbar colour around its own window controls.

`secondaryToolbar` adds a second action row under the main toolbar. Content-
specific strips (a rich-text formatting bar, ruler, editor footer) belong inside
`content`, not in the shell. Apps without a sidebar simply omit `sidebar` and get
the full-width content column.

Icon-only toolbar buttons that have a `title` and do not fit move into a **More**
menu automatically, on initial render and on window resize. Set `pin: true` on
an item to keep it visible, or `toolbarOverflow: false` on the shell to disable
fitting. Labeled items are not moved automatically. The secondary toolbar is a
fixed row; content-specific bars should manage their own overflow inside
`content`.

The `center` slot accepts an element. When `tabs` is configured, the shell uses
it automatically for header placement; otherwise apps can still supply their own
center element.

### Previewing platform variations

ADL detects the platform itself. For development and the demo site, it also
accepts URL overrides so every variant can be viewed in a normal browser tab:

- `adl-platform=linux|windows|mac|chromeos|android|ios|web`
- `adl-style=linux|default` (`auto` clears the override)
- `adl-wco=1|0` (`auto` clears the override)

The same overrides are available at runtime through
`adl.setPlatformOverride({ platform, style, wco })`.

ADL also mirrors the detected platform onto both `<html>` and `<body>` as
`adl-platform-linux`, `adl-platform-windows`, `adl-platform-mac`,
`adl-platform-chromeos`, `adl-platform-android`, `adl-platform-ios` and
`adl-platform-web`, plus friendly `adl-windows`, `adl-mac`, `adl-chromeos`,
`adl-android`, `adl-ios` and `adl-web` classes. `adl-linux` remains the Linux
*style* class (also mirrored on `<body>`); use `adl-platform-linux` when you need
the actual platform. The chosen platform is also on `data-adl-platform` on both
elements.

## Sidebar items

`adl.addSidebar()` renders a sidebar tree from item objects. It owns the
rendering, expand/collapse interaction, selection styling and context menus; the
app owns the item data and can persist open/selected state.

```javascript
const sidebar = adl.addSidebar({
    element: document.getElementById("sidebar"),
    items: [
        { type: "header", label: "Notebooks" },
        {
            id: "work",
            label: "Work",
            open: true,
            actions: [
                { icon: "ic_fluent_cloud_arrow_down_20_regular", title: "Back up", func: backupWork }
            ],
            children: [
                {
                    id: "plan",
                    label: "Project plan",
                    color: "#1E88E5",
                    subtitle: "Edited today",
                    selected: true,
                    func: openPlan,
                    actions: [
                        { icon: "ic_fluent_cloud_arrow_down_20_regular", title: "Back up", func: backupPlan }
                    ],
                    contextMenu: {
                        items: [
                            { title: "Open", func: openPlan },
                            { title: "Clone", func: clonePlan },
                            { type: "separator" },
                            { title: "Delete", icon: "ic_fluent_delete_20_regular", func: deletePlan }
                        ]
                    }
                }
            ]
        }
    ],
    onToggle: function(item, open) { /* persist open state */ },
    onSelect: function(item, event) { /* app navigation */ }
});

sidebar.setItems(items);
sidebar.setSelected("plan");
sidebar.expand("work");
sidebar.collapse("work");
sidebar.getOpenIds();
```

Item fields:

- `id`, `label`, `icon`, `iconColor`, `color` (small color dot), `subtitle`,
  `selected`, `open`, `func`, `children`, `actions`, `contextMenu`,
  `className`, `onToggle`, `disabled`.
- `type: "header"` and `type: "separator"` render non-item entries.
- `actions` are trailing icon buttons. Clicking one does not select or toggle
  the row.
- `contextMenu` is a standard menu object or a function returning a menu or item
  array for the right-click position.
- `open` controls an expandable item; ADL also remembers local state by `id` for
  items without an explicit `open`. `onToggle` lets the app persist it.
- Compact shell sidebar mode hides labels, subtitles, carets, actions and
  children, leaving the icon rail.

With `sidebar.narrowStyle: "page"`, call `shell.showContentPage()` from the
item’s `func` or the shell’s `onSelect` after updating the content and title.
The shell adds the back button; `shell.showSidebarPage()` returns to the list.

## Tabs

`adl.addTabs()` renders a horizontally scrollable tab strip. The app owns the tab
list and active id; ADL renders selection, dirty state, close controls and the
optional new-tab button.

```javascript
const tabs = adl.addTabs({
    element: document.getElementById("tabs"),
    items: [
        { id: "readme", label: "README.md", icon: "ic_fluent_document_20_regular" },
        { id: "notes", label: "notes.md", dirty: true }
    ],
    activeId: "readme",
    showNewTab: true,
    onSelect: function(id, item, event) {},
    onClose: function(id, item, event) {},
    onNewTab: function(event) {}
});

tabs.setItems(items);
tabs.setActive("notes");
tabs.getActiveId();
tabs.getActiveItem();
tabs.scrollTo("notes");
tabs.setShowNewTab(false);
tabs.destroy();
```

- `dirty`/`unsaved` shows the unsaved dot; `closable: false` removes the close
  control; `icon` accepts a Fluent icon, image URL or emoji. `title` overrides the
  tooltip and `className` adds app classes to the tab.
- `onSelect` may return `false` to reject a selection and keep the previous tab.
  `setShowNewTab` toggles the plus button at runtime.
- If no active id is set, the first item or the item marked `active` becomes
  active. Call `setActive(null)` when no tab should be active.
- `showNewTab` defaults to true. `onNewTab` is a request; the app creates the tab
  and calls `setItems`/`setActive`.
- `onClose` is a request; the app can prompt and then update the list. ADL does
  not remove tabs on its own.
- Overflow scrolls horizontally; the active tab is scrolled into view. Left/right
  tabs and Home/End move focus and activation; Enter/Space activates.
- Close buttons are focusable; inactive tabs use roving `tabindex`.

The shell accepts tabs directly:

```javascript
adl.addAppShell({
    ...
    tabs: {
        items: [...],
        activeId: "readme",
        placement: "auto", // auto, header, strip
        showNewTab: true,
        onSelect: onTabSelect,
        onClose: onTabClose,
        onNewTab: onNewTab
    }
});
```

`placement: "auto"` uses the titlebar row on Windows and a dedicated strip below
the header on Linux/macOS. The strip is content-only when the split chrome has a
sidebar, so the sidebar continues alongside it; without a sidebar it spans the
full width. `shell.tabs` exposes the underlying widget. The app can set the shell
title from `onSelect` if it wants the active tab label in the header.

On Windows, header tabs connect to the app surface. The titlebar row keeps the
window tint, while the active tab and the surfaces below it — toolbar, secondary
toolbar, content, sidebar, bottom bar and ad unit — use `--adl-tab-active-bg`.
The active tab is flush with the titlebar bottom. The overlay sidebar keeps its
own drawer surface. This is automatic for the Windows titlebar-row layout; strip
placement and other platforms are unchanged. Without WCO, Windows tabs stay in
the merged toolbar and use full corner rounding instead of a connected edge.

## Dialogs and flyouts

Dialogs and flyouts use ADL’s own div-based overlay host rather than the HTML
`<dialog>` element. The public API is unchanged (`showDialog`, `showAlert`,
`showChoice`, `showList`, `showProgress`, `dismissDialogWindow`). Modal dialogs
trap focus, restore it on close, inert the rest of the body, lock body scroll,
and close on Escape (and on an outside click when dismissible). Flyouts and
no-button progress dialogs are non-modal: they don’t inert or focus-trap, and an
outside pointer dismisses them. `showDialog` with `options.holder` still renders
an embedded dialog in the supplied element.

Overlay stacking is explicit: dialogs at `1000`, popup menus at `1100`, toasts
at `1200`.

## Popup menus

Standard popup menus (including toolbar menus and submenus) suppress the native
browser context menu on their contents. This also covers menus opened on
pointer release, before the browser dispatches `contextmenu`. Native menus
outside ADL menus and inside custom popup content are unchanged.

Run the focused regression tests with `node --test test/context-menu.test.cjs`.

## Icon Font

adl uses the **FluentSystemIcons-Resizable.ttf** icon font from [Fluent UI System Icons](https://github.com/microsoft/fluentui-system-icons).

**Live on:** none known
**Ape Market ID:** none

## Related

`AGENTS.md` · `TODO.md` · `documentation/decisions.md`

Team playbooks, if the parent folder is present: `../_utility/playbooks/` — `release.md`, `migrate-legacy-app.md`.
