# React / Vite Integration Guide

Use the runnable starter in [`../resources/react/`](../resources/react/) as the single source of truth. It imports `resources/tokens.css` and `resources/shell.css`, inlines `resources/theme-init.js` in `index.html`, and renders shell, tab, and segmented indicators with React state and refs.

> **Do NOT** call `AdelMotion.syncSegmented()` on React-managed DOM — it imperatively inserts `<span class="seg-thumb">`, which breaks React reconciliation/hydration.

---

## 1. Scaffold or Add to an Existing Project

```powershell
# New runnable Vite + React starter
node scripts/create-app.mjs C:\Dev\my-react-app --name "My React App" --mode react
cd C:\Dev\my-react-app && npm install && npm run build

# Existing React project (keeps your existing files intact)
node scripts/create-app.mjs C:\Dev\existing-react-app --name "My React App" --mode react --skip-existing
```

`create-app.mjs` stops without writing anything if files already exist. Pass `--skip-existing` to add only missing files, or `--force` only when intentionally replacing them.

---

## 2. Source Files in `resources/react/`

Instead of copying long code blocks out of docs, link or copy directly from the tested source files:

- **[`useTheme.js`](../resources/react/src/hooks/useTheme.js)** — JSON-preserving 3-way theme hook (`system → light → dark`) with live OS preference & cross-tab sync. Accepts `storageKey` (default `'adel_app_theme'`).
- **[`SegmentedControl.jsx`](../resources/react/src/components/SegmentedControl.jsx)** — Ref-measured sliding `.seg-thumb` with `ResizeObserver` and arrow-key nav when `role="tablist"`.
- **[`AppShell.jsx`](../resources/react/src/components/AppShell.jsx)** — Desktop sidebar rail (`.rail.glass`), sticky topbar (`.topbar`), mobile floating tab bar (`.tab-bar.glass`), theme toggle icons, and automatic **More** bottom sheet when `navItems.length > 5`.
- **[`Toast.jsx`](../resources/react/src/components/Toast.jsx)** — `ToastProvider` + `useToast()` with independent hover/focus pause, persistent `danger` alerts, and automatic rendering inside the topmost open `Dialog`.
- **[`Dialog.jsx`](../resources/react/src/components/Dialog.jsx)** — Native `<dialog className="modal-dialog">` with animated close, child `cancel` guard, drag-select-safe backdrop dismiss, mobile swipe-to-dismiss, and automatic in-dialog toast slot.
- **[`PopoverMenu.jsx`](../resources/react/src/components/PopoverMenu.jsx)** — Native `[popover].popover-menu` anchored with `offsetWidth`/`offsetHeight`, edge flipping, arrow/Home/End/Escape keyboard nav, and auto-close on item click (`keepOpen` opt-out).
- Starter files: [`package.json`](../resources/react/package.json), [`vite.config.js`](../resources/react/vite.config.js), [`index.html`](../resources/react/index.html), [`src/main.jsx`](../resources/react/src/main.jsx), and [`src/App.jsx`](../resources/react/src/App.jsx).

---

## 3. `AppShell` Props & Stability Rule

| Prop | Required | Description |
| :--- | :---: | :--- |
| `brand` | Yes | Title shown in the rail brand header and fallback topbar title. |
| `navItems` | Yes | Array of `{ id, label, icon? }`. **Define `navItems` outside the component** (or wrap it in `useMemo`) so its identity stays stable across renders. |
| `activeId` | Yes | Currently selected item `id`. |
| `onSelect` | Yes | Callback receiving the newly selected item `id`. |
| `storageKey` | No | `localStorage` key passed to `useTheme()` (e.g. `my_react_app_theme`). Defaults to `'adel_app_theme'`. |
| `lang` | No | UI language for shell chrome (`'de'` default, `'en'` secondary). |
| `children` | Yes | Active view content rendered inside `<main id="main-canvas">`. |

- **Optional `item.icon`:** Pass a React node (e.g. an inline 24×24 stroke SVG with `className="icon"`) on each `navItems` entry to show icons in both `.rail-item` and `.tab-item`.
- **More than 5 sections:** `AppShell` memoizes the first 4 items in the mobile `.tab-bar`, places items 5+ inside the native `<dialog className="modal-dialog">` **More** sheet (`aria-haspopup="dialog"`), and keeps all sections visible in the desktop `.rail-nav`.
- **Verify:** Run `npm run build` first, then run `node scripts/check-app.mjs dist`.

---

## 4. `Toast`, `Dialog` & `PopoverMenu` Usage

`src/main.jsx` already wraps `<App />` in `<ToastProvider lang="de">`.

```jsx
import { useState } from 'react';
import { useToast } from './components/Toast.jsx';
import { Dialog } from './components/Dialog.jsx';
import { PopoverMenu } from './components/PopoverMenu.jsx';

function ExampleActions() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  return (
    <div className="action-bar">
      <button type="button" className="btn btn--primary" onClick={() => setOpen(true)}>Open Dialog</button>
      <PopoverMenu
        triggerLabel="Actions"
        items={[
          { id: 'save', label: 'Save', onSelect: () => toast('Saved.', 'ok') },
          { divider: true },
          { id: 'del', label: 'Delete', danger: true, onSelect: () => toast('Deleted.', 'danger') }
        ]}
      />
      <Dialog open={open} onClose={() => setOpen(false)} title="Backup & Data" lang="de">
        <p className="field-hint">Toasts triggered here render automatically beneath the header.</p>
      </Dialog>
    </div>
  );
}
```
