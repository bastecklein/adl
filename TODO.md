# adl

### Todo

- [ ] **Migrate apps to `addAppShell`.** Start with the template, then EZ Notepad.
      Remove per-app WCO/platform checks, manual sidebar toggles and the separate
      titlebar holder. The shell owns one-vs-two rows, the Linux palette and the
      optional ad-unit row. EZ Markdown, Typepad and Network Browser already use
      `adl.addTabs` in their own chrome; adopting the shell is what gives them
      automatic header/strip tab placement.

### In Progress

### Done ✓

- [x] 2026-11-28 — **Tabs widget.** `adl.addTabs()` renders active/dirty/close/new
      tabs with horizontal overflow scrolling, roving keyboard focus and
      callbacks for select/close/new. `addAppShell` accepts a `tabs` config and
      places it in the titlebar on Windows or a content-only strip below the
      header on Linux/macOS. Apps own the tab list and state. EZ Markdown,
      Typepad and Network Browser now build their document and connection tabs
      with this widget. Windows header tabs connect the active tab to the tinted
      app surface. See `documentation/decisions.md`, 2026-11-28.

- [x] 2026-11-28 — **Dialog and flyout host refactor.** The single `<dialog>`
      element is gone. Modal dialogs, non-modal flyouts, progress dialogs and
      embedded dialogs now use a shared div overlay host with focus trapping and
      restoration, background inertness, body scroll lock, Escape handling,
      `role="dialog"` / `aria-modal`, and explicit z-index tiers for dialogs,
      menus and toasts. Public API unchanged. See `documentation/decisions.md`,
      2026-11-28.
