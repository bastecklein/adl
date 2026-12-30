## 2026-11-02 — Suppress native context menus on standard ADL menus

**Decided:** Cancel `contextmenu` on each standard menu container, including
toolbar menus and submenus, without a document-wide handler or a change to custom
popup content.

**Why:** Voxel Paint opens its voxel menu from Scroll3D's pointer-up callback.
In a browser reproduction, the newly inserted menu becomes the target of the
subsequent `contextmenu` event. Suppression on the canvas or render holder cannot
catch that event because the menu is attached directly to the document body.
Handling it on the ADL menu fixes every standard menu entry point while retaining
native browser behavior elsewhere, including editable custom popup content.

## 2026-11-28 — Desktop Linux look applies to all Linux contexts

**Decided:** When the detected platform is Linux, ADL uses a neutral desktop
surface palette (window, headerbar, sidebar, view and popover colors) instead of
deriving app chrome from the theme tint. This applies to browser tabs, installed
PWAs and packaged Electron alike. ChromeOS and Android are excluded because
their user agents also contain Linux. Apps can force the style off with
`adl-style=default` or `setPlatformOverride({ style: "default" })`.

**Why:** The tinted chrome reads as a web app on a normal Linux desktop, and the
problem is the surfaces, not whether the page owns a window. Gating on
`wacUtils2` would also mean an installed PWA gets a different look from the same
app in a tab for no user-visible reason. The brand color remains available as an
accent for controls, focus and selection. ChromeOS keeps the tinted look because
the existing web chrome fits there.

## 2026-11-28 — One toolbar on Linux; the app shell owns the decision

**Decided:** Window Controls Overlay stays enabled. On Linux, apps render a single
toolbar row even when WCO is active; on Windows and macOS, WCO continues to use
the existing titlebar + toolbar split. `addAppShell` owns this layout decision,
the sidebar toggle, the optional bottom bar and the optional ad-unit row. Apps
pass toolbar/titlebar items and content slots; they do not check the platform or
WCO themselves.

**Why:** The non-WCO path already produced the single-toolbar layout, so Linux
can reuse it without turning WCO off. Disabling WCO in the host would produce a
native titlebar plus an app toolbar, which is the two-row problem again. A shell
that owns the merge also gives every app the same chrome rules and makes tabs a
slot rather than another per-app layout decision.

**Resolved (2026-11-28):** The macOS part changed when a sidebar is present.
macOS now uses a split headerbar with one content row for sidebar apps; the
two-row rule above still applies to Windows and to macOS without a sidebar. See
the split headerbar entry below.

## 2026-11-28 — Replace the dialog element with a div overlay host

**Decided:** Move modal dialogs, flyouts, popup menus and toasts onto one
div-based overlay host with an explicit stacking scale. Keep the public
`showDialog`, `showAlert`, `showChoice`, `showList` and `dismissDialogWindow`
API unchanged. The host owns focus trapping and restoration, Escape/back
handling, background inertness or an equivalent focus trap, scroll lock, and
`role="dialog"` / `aria-modal`. Embedded dialogs using `options.holder` are
already divs and remain embedded.

**Why:** `<dialog>` was providing the top layer and focus trap for free, but its
positioning, backdrop, focus behavior and newer attributes such as `closedby`
vary across Electron versions and Android/iOS WebViews. ADL already implements
most of the lifecycle itself (`showModal` vs `show`, a `cancel` listener and
outside-pointer dismissal), so the element mostly adds behavior that cannot be
controlled consistently. One host also fixes menu-over-dialog stacking, which is
currently split between body-level menus and the dialog top layer.

## 2026-11-28 — Linux header uses a scroll edge, not a permanent divider

**Decided:** Do not draw a permanent border under the desktop Linux header.
`addAppShell` watches `scrollElement` and adds `adl-app-scrolled` when it is not
at the top; that state draws a soft shadow below the content side of the header.
When a sidebar is present, the sidebar color and its vertical divider run up
through the header instead of starting below it.

**Why:** Native GNOME/Adwaita windows are flat at rest and gain a shadow only
when content scrolls under the header, so the permanent line we first added read
as a web-style separator. Painting the sidebar through the header matches Files
and keeps the sidebar one continuous column; the shadow is limited to the
content side so it does not cut across that column. Keeping the sidebar below the
header on Windows is deliberate, since the Windows nav-pane pattern is different.

## 2026-11-28 — Split headerbar on Linux and macOS

**Decided:** When a sidebar is present, Linux and macOS use a true split
headerbar: the sidebar occupies its own header cell and body column, while the
content has its own header and body column. The two cells share the same top row,
so the sidebar background and divider run to the top of the window. macOS uses a
single content row in this mode, matching Files; Windows keeps one header with
the sidebar below it. `sidebar.chromeStyle` (`auto`, `split`, `below`) overrides
the default, and `sidebar.header` supplies optional sidebar-header items.

**Why:** Both GNOME Files and macOS Files use a sidebar that extends to the top
of the window with its own header area; a full-width header with a recolored left
segment was only a visual approximation. A real two-cell layout also gives the
macOS traffic lights the correct home over the sidebar, keeps the Linux sidebar
toggle out of the content actions, and lets the scroll shadow apply only to the
content header. Windows deliberately stays on the single-header pattern because
its nav panes conventionally sit below the title/command bar.

## 2026-11-28 — Titles follow WCO; macOS split uses transparent sidebar and solid content

**Decided:** The shell only renders an app title while WCO is active. Without
WCO the native titlebar or browser tab owns the title, so titlebar items are not
merged into the action row. In macOS split chrome, the sidebar and sidebar header
are transparent over the window backdrop, the content and content header use the
solid `--standardBG`, and the title is left-aligned and bold after the leading
controls. Linux toolbar and sidebar icons default to font-weight 600.

**Why:** A PWA without WCO already gets a system titlebar, and a browser tab
already has browser chrome; drawing a second app title duplicates it. macOS
Files puts the title after the leading controls rather than centering it, and
uses a translucent sidebar over a solid content surface. GNOME symbolic icons
read heavier than the Fluent default, so Linux needs a slightly heavier default
weight; `iconWeight` still wins when an app sets it explicitly.

## 2026-11-28 — macOS traffic-light inset follows the left edge

**Decided:** Reserve the macOS traffic-light inset on whichever header cell
reaches the window's left edge. With the sidebar open that is the sidebar header;
with the sidebar collapsed or absent it is the content header. Use
`env(titlebar-area-x, var(--adl-traffic-light-inset))` so a real WCO window uses
the actual control width, with 78px as the simulation/older-host fallback.

**Why:** The traffic lights are fixed to the window, not to the sidebar. Keeping
the inset only on the sidebar header put the sidebar toggle and title underneath
the traffic lights as soon as the sidebar collapsed.

## 2026-11-28 — Dense toolbars collapse into a More menu

**Decided:** Fit the primary shell toolbar on render and resize. When it
overflows, move trailing icon-only buttons that have a `title` into a `More`
menu until the toolbar fits. Items with `pin: true` are never moved; items with a
`label` stay visible. Set `toolbarOverflow: false` to disable fitting. Add an
optional `secondaryToolbar` row for a second action bar; content-specific strips
stay inside `content` and manage their own overflow.

**Why:** Real EZ Office toolbars carry more actions than the demo. Clipping the
trailing settings/account actions is worse than collapsing low-priority icon
actions the way native command bars do. Limiting automatic movement to titled
icon-only buttons avoids hiding labeled primary actions and keeps the menu
entries understandable; `pin` gives apps an explicit escape hatch for actions
that must remain visible. The secondary row is part of the chrome so it follows
the same WCO/split rules, while editor-specific bars remain app content.

## 2026-11-28 — No Windows scroll shade; solid macOS secondary toolbar

**Decided:** The scroll-edge shadow is Linux/macOS only. Windows keeps a flat
header on overscroll. In macOS split chrome, the secondary toolbar uses the
solid `--standardBG` like the content header and content, with a hairline top
border, instead of showing the translucent backdrop between two solid surfaces.

**Why:** Windows applications generally do not shade the header when content
scrolls under it, so the Adwaita-style shadow read as foreign there. On macOS,
the top header and content are solid in split mode; leaving the secondary toolbar
transparent produced an unintended colored/translucent band between them.

## 2026-11-28 — Sidebar scroll edge and custom scrollbars

**Decided:** On Linux/macOS split chrome, add a scroll-edge shadow under the
sidebar header when the sidebar body is scrolled, tracked separately from the
content via `adl-app-sidebar-scrolled`. Use `sidebar.scrollElement` when the app
owns the scroller; otherwise capture scroll events from the sidebar holder.
Also replace the browser default scrollbar on every platform with a thin
transparent-track, rounded-thumb style, using `::-webkit-scrollbar` where
available and `scrollbar-width`/`scrollbar-color` as the fallback.

**Why:** The sidebar is a separate scroll region with its own header once split;
tying its shadow to the content scroll state was wrong, and a scrolling sidebar
with a completely flat header loses the affordance the content already has.
Default scrollbars vary by platform and often look heavier or more dated than
the rest of the ADL chrome; one themed scrollbar keeps the window consistent
without changing application content. The colors are exposed as CSS variables so
apps and themes can adjust them.

## 2026-11-28 — Windows compact sidebar rail; app-owned sidebar rows

**Decided:** Closing the sidebar uses `sidebar.collapseMode`:
`"auto"` means a compact icon rail on Windows and a full hide on Linux/macOS;
`"compact"` and `"hidden"` force either behavior. The rail is
`sidebar.compactWidth` wide (default 64px), hides `.adl-sidebar-item-title`, and
centers standard `.adl-sidebar-item` icons. The sidebar element owns its internal
layout; a two-part sidebar (scrolling top plus pinned user/footer section) is a
two-row grid inside that element, as Ape Market already does. No vertical spacer
item is added.

**Why:** Windows navigation panes commonly collapse to icon rails, while GNOME
and macOS hide the sidebar. A spacer placed inside scrolling sidebar content
cannot pin a footer; it only creates scrollable blank space. Hosting the app's
two-row sidebar container gives the pinned section without adding a fragile
spacer primitive, and the compact styling applies to both rows through the same
standard sidebar item classes.

## 2026-11-28 — Mobile sidebar becomes an overlay drawer

**Decided:** Below `sidebar.overlayBreakpoint` (default 600px), the sidebar is a
modal overlay drawer rather than a layout column. It is fixed to the left at
`sidebar.overlayWidth` (default 320px, capped at 85vw), slides in over a scrim,
and leaves the content at full width. It closes on a scrim tap, Escape, or a
click on a non-expandable `.adl-sidebar-item`; expandable folder rows, carets and
trailing actions do not close it. `setSidebarVisible(true/false)` opens and
closes the drawer in this mode. Entering overlay closes it; leaving overlay
restores the desktop collapse state. Set `overlayBreakpoint: 0` to disable it.

**Why:** Squeezing content is not a common phone pattern. Android and
cross-platform PWAs generally use a modal navigation drawer, while iOS tends to
push a navigation stack; a drawer is the portable shell-level behavior. The
compact icon rail is kept for Windows and wider layouts, not phone widths. The
overlay is viewport-driven rather than platform-driven so narrow desktop windows
and the browser showcase behave the same way. Bottom tab navigation remains an
app-level or future shell-slot concern.

## 2026-11-28 — Sidebar item renderer for trees, actions and context menus

**Decided:** Add `adl.addSidebar()` to render sidebar items from objects:
recursive `children` with expand/collapse, trailing `actions`, per-item
`contextMenu`, optional `color` dot and `subtitle`, selection, headers and
separators. ADL owns rendering and interaction; the app supplies the item data
and receives `onSelect`/`onToggle` callbacks so it can persist state. `open` and
`selected` are the app-facing state inputs; local open/selection state is kept
by `id` when not explicitly supplied. Standard `.adl-sidebar-item` classes are
used so the existing compact rail mode still applies.

**Why:** EZ Notepad’s sidebar is a custom tree of folders, notes, a trailing
backup button and per-note context menus. Reimplementing that in every app
creates drift. A shared renderer gives the same interaction without moving file
or document state into ADL: the app still decides what a note is, what opening
does, and where folder-open state is persisted. Reusing the existing sidebar
classes keeps compact mode, hover styling and the shell integration working.

## 2026-11-28 — Dialog element removed; div overlay host is in use

**Decided:** The `<dialog>` element has been replaced by a shared fixed overlay
host with a scrim and a `.adl-dialog` panel. Modal dialogs trap and restore
focus, inert the rest of the body, lock body scroll, close on Escape, and close
on a scrim click when dismissible. Flyouts and no-button progress dialogs use
the same host in non-modal mode: no scrim, no inert/focus trap, and outside
pointer dismissal. Embedded `options.holder` dialogs remain embedded. Stacking is
fixed: dialogs `1000`, menus `1100`, toasts `1200`. Public API is unchanged.

**Why:** This completes the earlier decision to stop depending on UA `<dialog>`
behavior. One host gives predictable positioning, backdrop, focus and stacking
across Electron, Android WebView and iOS WKWebView; the explicit tiers also fix
menu-over-dialog ordering. Keeping flyouts and progress dialogs non-modal
preserves their existing outside-click dismissal without making every dialog a
focus trap.

## 2026-11-28 — Tabs API and shell-owned placement

**Decided:** One `adl.addTabs()` widget for all tabbed apps; there is no
separate document/browser variant. The app owns the tab list and active id and
receives `onSelect`/`onClose`/`onNewTab` requests. Tabs support icons, dirty
state, optional close controls, a new-tab button (on by default), roving
keyboard focus, and horizontal overflow scrolling with the active tab scrolled
into view. `addAppShell` accepts a `tabs` config and owns placement:
`auto` uses the titlebar row on Windows and a content-only strip below the
header on Linux/macOS; `placement` can force header or strip. In split chrome the
strip is content-only and the sidebar continues alongside it; with no sidebar it
spans the full width.

**Why:** EZ Markdown, Typepad and Network Browser already have the same tab
mechanics — an array of tab objects, an active id, click-to-switch and close —
even though some tabs represent documents and others navigation sessions. A
single widget avoids a second code path. Placement is the platform-specific
part, so the shell should own it rather than every app reimplementing the
decision. Keeping close and new-tab as requests preserves unsaved-change
prompts and app-owned file/session state; ADL never removes a tab or opens a
document on its own. Horizontal scrolling is the conventional overflow behavior
for both document and browser tabs.

## 2026-11-28 — Windows header tabs connect to a tinted app surface

**Decided:** When shell tabs use header placement in the Windows titlebar row,
the active tab and the surfaces below the titlebar — toolbar, secondary toolbar,
content, sidebar, bottom bar and ad unit — use `--adl-tab-active-bg`. The
titlebar row keeps the window tint, and the active tab is flush with the
titlebar bottom so it reads as the top of the app surface. This is automatic,
not an option. It applies only to the Windows titlebar-row layout: strip
placement, non-Windows platforms and Windows without WCO (where the titlebar
items fold into the toolbar) are unchanged. The overlay sidebar stays on its own
drawer surface instead of the tint.

**Why:** EZ Markdown, Typepad and Network Browser already use this
selected-tab-to-body color connection, and it is a Windows chrome convention
rather than a desktop-wide one. Reusing the existing tab token keeps the tab and
body from drifting apart and lets a theme change both at once. Keeping the
overlay drawer distinct preserves its contrast over the scrim.

## 2026-11-28 — Non-WCO Windows header tabs use full corner rounding

**Decided:** Windows header tabs that are not in a real titlebar row — the
non-WCO case where titlebar items fold into the merged toolbar — use the full
8px radius on all corners and keep the normal toolbar surface. They are not
connected to the body. This supersedes the "unchanged" wording for non-WCO
Windows in the entry above.

**Why:** A top-only rounded tab reads as though it should join a surface below
it. Without WCO there is no titled tab row to connect, so the honest shape is a
pill on the toolbar. The connected treatment remains exclusive to the Windows
titlebar-row layout.

## 2026-11-28 — Shell owns safe-area insets and Linux PWA theme colour

**Decided:** The shell applies `--sait`/`--saib`/`--sail`/`--sair` to its own
frame: top/left/right on the chrome, horizontal insets on the tab strip and
content, the bottom inset on whichever of content, bottom bar or ad unit is the
last row, and the left inset on the sidebar and overlay drawer. The chrome is
not double-padded when WCO is active because its titlebar already owns the top
inset. When the Linux style is active and the page has a
`meta[name=theme-color]`, ADL writes `--adl-headerbar-bg` to it so an installed
PWA's surrounding window chrome matches the toolbar in light and dark mode.

**Why:** Mobile WebViews and PWAs draw under the status bar and home indicator;
if the shell ignores the safe-area variables, toolbar buttons become unreachable.
The shell owns the frame, so apps should not each re-implement inset handling.
Linux-style PWAs also paint their own controls around the web content and use
the meta theme colour for that surround; a tint-coloured meta next to a white or
dark headerbar produces the mismatched bands this decision avoids.

## 2026-11-28 — Linux shell titles left-align by default

**Decided:** In merged shell chrome, the title defaults to left alignment on
Linux and stays centered on other platforms. `titleAlign` on `addAppShell` and
`setChrome` accepts `"auto"`, `"start"` or `"center"`. The macOS split header
keeps its left-aligned content-header title.

**Why:** Centering the title in the remaining grid column is not the same as
centering it in the window. Asymmetrical toolbar controls, PWA/window buttons
and sidebar columns move that column's centre, so a centered title looks
off-window. Left alignment stays stable across browser, installed-PWA and
sidebar states, avoids collisions with native controls, and gives long titles a
clean truncation edge. The option preserves the centered look for apps that want
it.

**Resolved (2026-11-28):** Linux `"auto"` now tries true window centering when
the title fits; left alignment is the fallback. See the next entry.

## 2026-11-28 — Linux auto title tries true window centering

**Decided:** On Linux, `titleAlign: "auto"` window-centers the title only when
the shell has no sidebar, the window is at least 640px wide, and the natural
title width fits between the leading and trailing controls with a 16px gap.
Otherwise it falls back to left alignment. `"start"` and `"center"` remain
explicit overrides. The title label is positioned absolutely within the chrome
while its grid cell stays in the flow, so trailing controls keep their columns
and do not get pulled into the centre.

**Why:** The centered title looks native in a balanced Electron headerbar, but
centering it in the leftover toolbar column looks off next to PWA/window
controls. A fit test gives the centered look only when it is honest and leaves a
stable left fallback for narrow windows, crowded toolbars and sidebar layouts.
Keeping the title cell in the grid avoids auto-placement stretching the trailing
buttons across the middle.

**Resolved (2026-11-29):** The 640px/16px fit was too strict. Auto now uses a
500px minimum, an 8px clearance and the actual title text width; see the
2026-11-29 entry below.

## 2026-11-28 — macOS vibrancy is sidebar-only in the app shell

**Decided:** In a transparent macOS window, the shell paints `--standardBG` over
the window unless it has a visible split sidebar. Vibrancy is reserved for the
`.adl-app-split` sidebar; no sidebar, collapsed, overlay and below-style sidebars
get an opaque shell. The Electron host can keep requesting
`vibrancy: "sidebar"`; the shell controls where it is allowed to show through.
The `adl-transparent-window` class is set when the host reports transparency, so
normal macOS/browser windows keep their existing backdrop.

**Why:** A whole-window vibrancy wash makes the app feel unfinished and exposes
the desktop behind the chrome when there is no sidebar. macOS apps use sidebar
vibrancy only; the content and toolbar surfaces stay solid. This also avoids
making the Electron host guess whether an individual web app has a sidebar.

## 2026-11-29 — Linux title centering thresholds relaxed

**Decided:** The Linux auto fit now uses a 500px minimum window width, an 8px
clearance and the actual title text width measured with a DOM Range, instead of
the previous 640px/16px fit against the padded, min-width title box. The 40vw /
420px cap remains.

**Why:** The first thresholds left-aligned the title too aggressively in normal
desktop windows with ordinary toolbar icons. The title box measurement was also
larger than the visible text because of its min-width and item padding. Measuring
the text and allowing a smaller edge clearance keeps the centered look in the
cases where it visually works, while still falling back to left when the title
would collide with real controls.

## 2026-11-29 — Split-sidebar title centering and WCO control reserve

**Decided:** Linux auto title centering now also applies when a split sidebar is
visible, using the content chrome/column as the centering frame instead of the
window. The WCO toolbar padding-right uses `100vw` rather than the toolbar's own
`100%`, so a content-column toolbar reserves the window-right browser/PWA
control area. The title fit uses the inner toolbar's content edge as its
trailing boundary.

**Why:** A visible sidebar makes the content column the visual frame for the
title; window-centering would detach it. In a content-column toolbar, `100%` is
the column width, not the window width, so the WCO reserve collapsed and the
right toolbar actions slid under the browser/PWA window controls. `100vw` keeps
the reserve anchored to the actual window edge.

## 2026-11-30 — Linux page surface: grouped vs view

**Decided:** Add `surfaceStyle` to `addAppShell`/`setChrome`. `"grouped"` shares
`--adl-window-bg` across the chrome, tab strip, content, bottom bar and ad unit;
the sidebar stays `--adl-sidebar-bg`; cards, inputs and editor canvases keep the
white view/card surface. `"view"` uses the white `--adl-view-bg` for the same
frame. `"auto"` is grouped on Linux and view elsewhere. The Linux PWA meta theme
colour follows the chosen chrome surface.

**Why:** GNOME/libadwaita apps use both patterns: grouped pages (Moose, Settings,
Software) where the window, toolbar and content share the off-white and white
cards stand out, and full-bleed views (Files) where the content is white. The HIG
treats these as different content patterns, not one mandated palette. Making the
chrome and content share the surface avoids a white headerbar over an off-white
page. The mode lets MIDIAmp, Typepad and the demo use grouped while file/media
browsers keep view.

## 2026-11-30 — Platform classes on html and body

**Decided:** Mirror the detected platform as `adl-platform-<name>` on both
`<html>` and `<body>`, plus friendly `adl-windows`, `adl-mac`, `adl-chromeos`,
`adl-android`, `adl-ios` and `adl-web` classes and `data-adl-platform` on both.
`adl-linux` remains the Linux *style* class and is also mirrored on `<body>`;
apps that need the actual platform use `adl-platform-linux`.

**Why:** Child apps can key styles and host-specific behaviour off a class
without parsing the user agent or matching the data attribute. Keeping the
platform class explicit also avoids confusing the Linux style (which can be
forced on any platform) with the Linux platform itself.

## 2026-11-30 — Sidebar is a navigation pane above the breakpoint and a page below it

**Decided:** The shell renders the sidebar header as a navigation-pane header
with an optional centered `title`, `leading` actions and `trailing` actions.
`sidebar.togglePlacement` defaults to `"auto"`, which puts the toggle in the
primary content toolbar on Linux and macOS and uses the sidebar header only when
the sidebar has its own split chrome. Below `overlayBreakpoint`,
`sidebar.narrowStyle` selects the narrow model: `"overlay"` keeps the existing
drawer, while `"page"` shows the sidebar
as a root page with its header and pushes the content page with a toolbar back
button. `shell.showContentPage()` and `shell.showSidebarPage()` switch pages;
`sidebar.onBack` or `shell.setBackHandler()` can override the back action.

**Why:** The old single narrow model treated every sidebar as a drawer, which
turns primary navigation into a hidden menu and loses the root-page/back pattern
used by phones and GNOME apps. Sidebars are not all the same: primary navigation
belongs on its own page, while filters, pickers and secondary menus are better
as overlay drawers. Keeping both as an explicit app choice avoids guessing from
app category or item count. Putting the desktop toggle in the content toolbar
also matches the GNOME navigation-pane header and macOS Calendar arrangement,
where the sidebar header is reserved for the title and its own actions.

## 2026-11-30 — Sidebar header actions fall back to the toolbar

**Decided:** When a sidebar header cannot be rendered — Windows’ below-sidebar
layout, overlay drawers and any non-split layout — merge its `leading`,
`trailing` and `items` actions into the start of the primary toolbar, after the
sidebar toggle and page back button. The header title is not merged. Apps can
opt out with `sidebar.header.fallback: "none"`.

**Why:** Sidebar header actions are app options, not decoration. Without a
fallback every app would need per-platform checks to avoid losing search, add or
menu actions on Windows and in overlay mode. Putting them at the start of the
primary toolbar keeps them discoverable and lets the same header config drive
all layouts. The title stays out because the primary toolbar already has the app
title and a second navigation title would compete with it.

## 2026-11-30 — Apps own the Android back callback; the shell unwinds its own state

**Decided:** Do not register a global Android back handler from ADL. Expose
`shell.handleBack()` and let the app call it from its own
`window.Android.setOnBackHandler()` callback after `adl.notifyBackPress()`.
`handleBack()` returns from a page-mode content page to the sidebar page, or
closes an open overlay drawer, and returns `false` when the shell has nothing to
unwind. `shell.isSidebarPage()` identifies the page-mode root so an app’s
wide-sidebar reopen step does not consume the press there.

**Why:** The Android host stores a single global function name, so ADL cannot
register its own handler without overwriting the app’s handler or forcing every
app onto an ADL-owned global. Keeping app-specific work — unsaved changes,
collapsed wide sidebars, quitting — in the app also avoids ADL guessing when
the app is allowed to exit. The helper still removes the page-mode and drawer
logic from every app.

## 2026-11-30 — macOS split sidebar header is reserved for traffic lights

**Decided:** On macOS wide split chrome, do not render `sidebar.header.title`
and move its actions to the start of the primary toolbar, matching Windows’
below-sidebar fallback. Keep the transparent sidebar header cell for the native
traffic lights, window dragging and the scroll shadow.

**Why:** In WCO mode the macOS traffic lights occupy the top-left of the sidebar
header. A centered title and action buttons have too little room left, and
forcing them into the remaining sliver looks crowded. The primary toolbar is
already the command surface on macOS, so moving the sidebar actions there keeps
them reachable and leaves the traffic-light area visually clear.

## 2026-12-03 — Popup dialogs pin header/buttons and scroll `.adl-dialog-body`

**Decided:** Popup dialogs (`.dialogPopup`) use `display: flex; flex-direction: column; box-sizing: border-box;` with a `max-height` clamped to both `80vh`/`90vh` and the `.adl-overlay-host` viewport height minus safe-area insets. `showDialog()` wraps middle content (message, input, list, slider, progress, `customElement`) in `.adl-dialog-body` with `flex: 1 1 auto; min-height: 0; overflow: auto;` while keeping `.adl-dialog-title` and `.adl-dialog-buttons` pinned (`flex-shrink: 0`), with `overflow-y: auto` on `.dialogPopup .adl-dialog-inner` as a fallback. Flyouts and `options.holder` embedded dialogs keep their existing grid layout.

**Why:** Removing `<dialog>` left `.dialogPopup[open] { display: flex; }` dead, so `.adl-dialog-inner` never shrank to the `max-height` of `.dialogPopup`, and `content-box` sizing allowed padding plus `90vh` to exceed short landscape phone viewports. Pinning title and buttons outside `.adl-dialog-body` ensures dismiss and action buttons stay reachable without scrolling past tall content, while bounding `.dialogPopup` to the fixed overlay host prevents viewport overflow even when mobile browser chrome makes `vh` larger than the visible area.

## 2026-12-05 — The ad unit row owns the bottom inset; in-shell banners defer to it

**Decided:** `.adl-app-adunit` keeps `padding-bottom: var(--saib)`. When the ad
unit is empty — premium, a host-owned banner, TV, or no ad — the shell returns
the inset to `.adl-app-content` or `.adl-app-bottombar` with a structural
`:has()` rule. `adhelper` stops adding its own bottom inset when its banner
target is `.adl-app-adunit`; banners rendered outside the shell keep it.

**Why:** Measured with `--saib: 34px`, the shell ad row and an in-shell
`.adh-native-banner` each applied 34px, so the row was double-padded. With an
empty ad unit the row is `display:none`, which left the content with no bottom
inset at all. The shell owns frame insets (2026-11-28 decision), so the embedded
banner must defer to the shell; the empty-row rule has to be structural because
`adhelper` fills the unit after `addAppShell()` returns.

## 2026-12-07 — No divider between Linux primary and secondary toolbars

**Decided:** Remove `border-top: 1px solid var(--adl-headerbar-border)` from
`html.adl-linux .adl-app-secondary-toolbar`.

**Why:** Consistent with the 2026-11-28 decision to avoid permanent header
dividers on Linux, a horizontal rule between the primary and secondary toolbars
added visual noise on every two-toolbar app. Without the border, both rows form
one unified header surface and keep only the scroll-edge shadow underneath.

## 2026-12-18 — Side flyouts fit phone widths and constrain custom content

**Decided:** Flyout inner grids get a `minmax(0, 1fr)` column and `box-sizing: border-box` with `height: 100%`, and their direct children get `min-width: 0; min-height: 0`. At `max-width: 650px`, left/right flyouts become `width: min(100vw, 420px); max-width: 100vw; height: 100%; padding: 12px; box-sizing: border-box;`.

**Why:** Fixed 264px side flyouts plus `.adl-dialog` horizontal padding left custom iframe content (the account login panel) in a very narrow grid track on phones, clipping the form/logo. Bounding the flyout inner grid prevents replaced/custom children from overflowing the track, and expanding the side flyout to phone width gives login/list flyouts room without changing desktop widths.

**Resolved (2026-12-18):** The flyout widening and grid overrides were reverted; the clipping was caused by a cross-origin iframe viewport issue in mobile/device emulation, fixed in AAL with a same-origin `srcdoc` login frame. See “Revert phone side-flyout widening” below.

## 2026-12-18 — Revert phone side-flyout widening

**Decided:** Restore the original side-flyout width (`--flyoutWidth: 264px`) and original `.adl-dialog-inner` sizing/grid rules. Remove the `<=650px` full-width flyout override and its regression test.

**Why:** Widening side flyouts to `min(100vw, 420px)` made mobile flyouts too wide and did not fix the clipped account login form. The login iframe's viewport was being divided by `devicePixelRatio` when cross-origin under mobile/device emulation, which is fixed in AAL by rendering the login document in a same-origin `srcdoc` frame instead of changing ADL flyout dimensions.

## 2026-12-30 — App shell provides a themed fallback body background outside Linux

**Decided:** Add `html:not(.adl-linux):not(.adl-transparent-window) body:has(.adl-app-shell) { background-color: var(--standardBG); }` so app shell pages get a themed page background on non-Linux platforms. Keep the Linux `html.adl-linux body` rule and exclude transparent macOS windows.

**Why:** The shell owns the page frame and the dark theme sets `--standardBG`, but only Linux had a body background rule. Apps migrated to `addAppShell()` without the legacy `.adl-backdrop` wrapper showed the host page as white behind dark chrome and transparent content on Android and other platforms. A body-level fallback sits behind app wrapper/backdrop styles, letting existing custom surfaces still paint over it while making the shell self-contained in dark mode. Excluding `.adl-transparent-window` preserves macOS split-sidebar vibrancy.
