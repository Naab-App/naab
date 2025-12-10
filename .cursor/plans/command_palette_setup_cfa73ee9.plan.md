---
name: Command Palette Setup
overview: Create a Zustand store for command palette state management and an empty command palette component that toggles with Cmd+K/Ctrl+K keyboard shortcut.
todos:
  - id: todo-1765344129490-sdoq1kxwt
    content: Create Zustand store at src/stores/command-palette.ts
    status: pending
  - id: create-component
    content: Create command palette component at src/components/core/command-palette.tsx
    status: completed
  - id: update-core-index
    content: Export command palette from src/components/core/index.ts
    status: completed
  - id: add-to-layout
    content: Add CommandPalette to layout.tsx
    status: completed
  - id: wire-global-search
    content: Wire GlobalSearch input to open command palette on click
    status: completed
---

# Command Palette Implementation

## 1. Create Zustand Store

Create `src/stores/command-palette.ts` following the existing store patterns:

import { create } from 'zustand';

interface CommandPaletteState {
isOpen: boolean;
open: () => void;
close: () => void;
toggle: () => void;
}

export const useCommandPaletteStore = create<CommandPaletteState>()((set) => ({
isOpen: false,
open: () => set({ isOpen: true }),
close: () => set({ isOpen: false }),
toggle: () => set((state) => ({ isOpen: !state.isOpen }))
}));

## 2. Create Command Palette Component

Create `src/components/core/command-palette.tsx` as a core component (since it's global):

- Register global keyboard listener for `Cmd+K` (Mac) / `Ctrl+K` (Windows)
- Render empty dialog box when `isOpen` is true
- Use Radix Dialog (already available via `@/components/ui/dialog`)
- Connect to the Zustand store

## 3. Update Core Index

Update `src/components/core/index.ts` to export the new component.

## 4. Add to Root Layout

Add `CommandPalette` to `src/components/core/layout.tsx` so it's available globally.

## 5. Update GlobalSearch (Optional)

Wire the `GlobalSearch` input in `src/components/pages/_app/side-bar/global-search.tsx` to open the command palette on click.

---

## Files to Create/Modify

| Action | File |

|--------|------|

| Create | `src/stores/command-palette.ts` |

| Create | `src/components/core/command-palette.tsx` |

| Modify | `src/components/core/index.ts` |

| Modify | `src/components/core/layout.tsx` |

| Modify | `src/components/pages/_app/side-bar/global-search.tsx` |