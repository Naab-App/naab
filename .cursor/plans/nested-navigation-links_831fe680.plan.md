---
name: nested-navigation-links
overview: Implement collapsible nested navigation links in the sidebar with smooth animations, allowing the `/clinic` route to have child links (`/dentists`, `/staff`, `/branches`).
todos:
  - id: update-navigation-link
    content: Update `NavigationLink` component with children support, animated chevron, and collapsible container
    status: completed
  - id: update-navigation-links
    content: Restructure link data and move dentists/staff/branches under clinic
    status: completed
  - id: update-sidebar
    content: Update TOP_LEVEL_ROUTES for proper route preloading
    status: completed
  - id: apply-code-cleanup
    content: Apply code cleanup skill rules (no comments, named exports, props handling)
    status: completed
  - id: todo-1769788053795-irubak8v8
    content: Make sure the code you've created has no bugs and looks like the rest of the system.
    status: pending
  - id: todo-1769788058231-dlmfse0h1
    content: Look at the code you generated, and make sure it's absolutely professional.
    status: pending
  - id: todo-1769788063745-7lq9ixyzx
    content: Don't stop until you're sure 100% that this is working
    status: pending
isProject: false
---

# Nested Navigation Links Implementation

## Overview

Add support for nested (2-level) navigation links with smooth expand/collapse animations. The `/clinic` link will contain `/dentists`, `/staff`, and `/branches` as children.

## Files to Modify

1. `[navigation-link.tsx](C:\Dev\dms\dms-fe\src\components\pages\_app\side-bar\navigation-links\navigation-link.tsx)` - Main changes
2. `[navigation-links.tsx](C:\Dev\dms\dms-fe\src\components\pages\_app\side-bar\navigation-links\navigation-links.tsx)` - Data structure update
3. `[sidebar.tsx](C:\Dev\dms\dms-fe\src\components\pages\_app\side-bar\sidebar.tsx)` - Update route preloading

## Implementation Details

### 1. Update `NavigationLink` Component

**New Props Structure:**

```typescript
interface NavigationLinkChild {
  icon: Icon;
  label: string;
  href: string;
}

interface NavigationLinkProps {
  icon: Icon;
  label: string;
  href?: string; // Optional - if undefined, clicking only expands
  sidebar: SidebarHook;
  onNavigate?: () => void;
  children?: NavigationLinkChild[]; // New: nested links
}
```

**Key Changes:**

- Add `children` prop for nested links
- Make `href` optional (if absent, click only expands children)
- Add `useState` for tracking expanded state (collapsed by default)
- Add animated chevron icon (`CaretDownIcon`) using `motion.div` with `rotate` animation
- Use `AnimatePresence` and `motion.div` for smooth height/opacity animation of children
- When parent has `href` AND children: navigate AND expand on click
- When parent has NO `href` but has children: only expand on click

**Animation Approach:**

- Chevron rotates 180 degrees when expanded (or -90 to 0 degrees)
- Children container animates with `height: 0 -> auto`, `opacity: 0 -> 1`
- Use `framer-motion`'s `AnimatePresence` for enter/exit animations

### 2. Update `NavigationLinks` Component

**Data Structure Changes:**

Remove from `MAIN_LINKS`:

- `/dentists`
- `/staff`  
- `/branches`

Update `TEAM_LINKS` clinic entry to include children:

```typescript
const TEAM_LINKS = [
  {
    icon: ChartLineUpIcon,
    labelKey: 'commandPalette.items.sales',
    href: '/sales'
  },
  {
    icon: StethoscopeIcon,
    labelKey: 'commandPalette.items.clinic',
    href: '/clinic',
    children: [
      {
        icon: UserIcon,
        labelKey: 'commandPalette.items.dentists',
        href: '/dentists'
      },
      {
        icon: IdentificationBadgeIcon,
        labelKey: 'commandPalette.items.staff',
        href: '/staff'
      },
      {
        icon: BuildingsIcon,
        labelKey: 'commandPalette.items.branches',
        href: '/branches'
      }
    ]
  }
];
```

**Update `renderLinks` function:**

- Pass translated children labels to `NavigationLink`
- Handle the new children array structure

### 3. Update `Sidebar` Component

Update `TOP_LEVEL_ROUTES` to keep child routes for preloading:

```typescript
const TOP_LEVEL_ROUTES = [
  '/dashboard',
  '/patients',
  '/reservations',
  '/sales',
  '/clinic',
  '/dentists',  // Child of clinic
  '/staff',     // Child of clinic
  '/branches',  // Child of clinic
  '/settings'
] as const;
```

## Animation Specifications

**Chevron Animation:**

- Duration: 200ms
- Easing: `ease-out`
- Rotation: 0deg (collapsed) to 180deg (expanded)

**Children Container Animation:**

- Duration: 200-250ms
- Easing: `ease-in-out`
- Properties: `height`, `opacity`
- Use `AnimatePresence` for clean mount/unmount

## Visual Hierarchy

- Parent link: Normal styling (existing)
- Child links: Indented with `ps-8` padding
- Child links: Slightly smaller or same size icons
- Active state works for both parent and children

## Edge Cases

- When sidebar is collapsed, children should be hidden
- Expanded state persists while sidebar is open
- Active child should still highlight properly

