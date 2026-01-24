---
name: Treatment Plan Layouts
overview: Create 8 different layout variants (A, B, C, D, E, G, H, I) for the treatment plan page as separate demo routes, allowing side-by-side comparison and testing before choosing the final implementation.
todos:
  - id: shared-components
    content: "Create shared components: plan-details-card, visit-card-compact, visit-card-expanded, visits-summary-footer, teeth-selector-sheet"
    status: completed
  - id: demo-route
    content: Create demo route file with dynamic layout parameter and loader
    status: completed
  - id: demo-hook
    content: Create demo hook wrapper that provides mock patient data for testing
    status: completed
  - id: layout-picker
    content: Create layout picker component for navigating between variants
    status: completed
  - id: layout-a
    content: "Implement Layout A: Two-column (Plan Details sticky left + Visits scrollable right)"
    status: completed
  - id: layout-b
    content: "Implement Layout B: Two-column (Visits left + Persistent Teeth Diagram right)"
    status: completed
  - id: layout-c
    content: "Implement Layout C: Master-Detail (Visit list left + Selected visit details right)"
    status: completed
  - id: layout-d
    content: "Implement Layout D: Horizontal Stepper Wizard (Plan Info -> Visits -> Review)"
    status: completed
  - id: layout-e
    content: "Implement Layout E: Timeline layout with visits as timeline nodes"
    status: completed
  - id: layout-g
    content: "Implement Layout G: Tabs layout (Plan Info | Visits | Summary tabs)"
    status: completed
  - id: layout-h
    content: "Implement Layout H: Accordion single column with sticky footer"
    status: completed
  - id: layout-i
    content: "Implement Layout I: Split view with always-visible teeth diagram"
    status: completed
  - id: i18n
    content: Add translation keys for all layouts in ar.json and en.json
    status: completed
  - id: demo-page
    content: Create demo page wrapper component that renders the selected layout
    status: completed
isProject: false
---

# Treatment Plan Layout Variants Implementation

## Overview

Create 8 fully functional layout variants for the treatment plan creation/edit page. Each variant will be accessible via a dedicated demo route, sharing the same underlying hook (`useTreatmentPlan`) but with different UI layouts.

## Route Structure

All demo layouts will be accessible under `/demo/treatment-plan-layouts/`:

```
/demo/treatment-plan-layouts/layout-a  (Plan Details + Visits - Two Column)
/demo/treatment-plan-layouts/layout-b  (Visits + Persistent Teeth Diagram)
/demo/treatment-plan-layouts/layout-c  (Master-Detail List + Selected Visit)
/demo/treatment-plan-layouts/layout-d  (Horizontal Stepper Wizard)
/demo/treatment-plan-layouts/layout-e  (Timeline Layout)
/demo/treatment-plan-layouts/layout-g  (Tabs Layout)
/demo/treatment-plan-layouts/layout-h  (Accordion with Sticky Footer)
/demo/treatment-plan-layouts/layout-i  (Split View with Always-Visible Teeth)
```

An index route `/demo/treatment-plan-layouts` will provide a layout picker to navigate between variants.

## File Structure

```
src/
├── routes/_app/
│   └── demo.treatment-plan-layouts.$layout.tsx    # Dynamic route
├── pages/_app/
│   └── treatment-plan-layouts-demo.tsx            # Demo page wrapper
├── components/pages/_app/treatment-plan-layouts/
│   ├── index.ts
│   ├── layout-picker.tsx                          # Layout selector UI
│   ├── shared/                                    # Shared components
│   │   ├── index.ts
│   │   ├── plan-details-card.tsx                  # Plan name, description, branch
│   │   ├── visit-card-compact.tsx                 # Compact visit summary
│   │   ├── visit-card-expanded.tsx                # Full visit form
│   │   ├── visits-summary-footer.tsx              # Total + invoice checkbox
│   │   └── teeth-selector-sheet.tsx               # Reusable teeth sheet
│   ├── layout-a/                                  # Two-column: Plan + Visits
│   │   ├── index.ts
│   │   └── layout-a.tsx
│   ├── layout-b/                                  # Visits + Persistent Teeth
│   │   ├── index.ts
│   │   └── layout-b.tsx
│   ├── layout-c/                                  # Master-Detail
│   │   ├── index.ts
│   │   └── layout-c.tsx
│   ├── layout-d/                                  # Stepper Wizard
│   │   ├── index.ts
│   │   ├── layout-d.tsx
│   │   ├── step-plan-info.tsx
│   │   ├── step-visits.tsx
│   │   └── step-review.tsx
│   ├── layout-e/                                  # Timeline
│   │   ├── index.ts
│   │   ├── layout-e.tsx
│   │   └── timeline-visit-node.tsx
│   ├── layout-g/                                  # Tabs
│   │   ├── index.ts
│   │   ├── layout-g.tsx
│   │   ├── tab-plan-info.tsx
│   │   ├── tab-visits.tsx
│   │   └── tab-summary.tsx
│   ├── layout-h/                                  # Accordion + Sticky Footer
│   │   ├── index.ts
│   │   └── layout-h.tsx
│   └── layout-i/                                  # Split with Always-Visible Teeth
│       ├── index.ts
│       └── layout-i.tsx
└── hooks/pages/_app/
    └── treatment-plan-layouts-demo.ts             # Demo-specific hook wrapper
```

## Shared Components

### 1. Plan Details Card (`plan-details-card.tsx`)

Reusable card containing:

- Plan name input
- Description textarea
- Branch select

### 2. Visit Card Compact (`visit-card-compact.tsx`)

Condensed visit display showing:

- Visit number and title
- Scheduled date/time (if set)
- Teeth count badge
- Price
- Reorder and delete actions

### 3. Visit Card Expanded (`visit-card-expanded.tsx`)

Full visit edit form with:

- Title input
- Description textarea
- Date/time picker
- Duration selector
- Price input
- Dentist select (if not dentist role)
- Teeth selection button

### 4. Visits Summary Footer (`visits-summary-footer.tsx`)

Summary section with:

- Visit count
- Total cost
- Create invoice checkbox
- Save button

### 5. Teeth Selector Sheet (`teeth-selector-sheet.tsx`)

Extracted from existing `treatment-plan-form.tsx` (lines 627-770):

- Bottom sheet with TeethSchema
- Status toggles (warning/danger)
- Comment input per tooth

## Layout Implementations

### Layout A: Two-Column (Plan Details + Visits)

- Left column (w-80, sticky): `PlanDetailsCard`, invoice checkbox, total
- Right column (flex-1, scrollable): Visit list with expandable cards
- Header: Back button, title, patient name, save button

### Layout B: Visits + Persistent Teeth Diagram

- Left column: Plan details (compact) + visit list
- Right column (sticky): TeethSchema always visible, updates based on selected visit
- Clicking a visit highlights its teeth in the diagram
- Direct tooth selection without sheet

### Layout C: Master-Detail

- Left column (w-72): Plan name input + compact visit list + add button
- Right column: Full details of currently selected visit
- Summary bar at bottom with total and save

### Layout D: Horizontal Stepper

- Step indicator at top (Plan Info -> Visits -> Review)
- Single centered content area per step
- Step 1: Plan details form
- Step 2: Visit management (add/edit/remove)
- Step 3: Summary review with teeth overview
- Navigation buttons: Back / Next / Save

### Layout E: Timeline

- Compact plan details bar at top
- Vertical timeline with date markers
- Scheduled visits grouped by date
- Unscheduled visits at bottom
- Click to expand/edit inline
- "Add Visit" as timeline terminus

### Layout G: Tabs

- Tab bar: Plan Info | Visits | Summary
- Each tab is a full content panel
- Plan Info: Full form with all fields
- Visits: List with expandable cards
- Summary: Review all data, total cost, save

### Layout H: Accordion + Sticky Footer

- Single column, max-w-3xl centered
- Accordion sections: Plan Details, Visit 1, Visit 2, ...
- Multiple sections can be open
- Sticky footer: Total, invoice checkbox, save button
- "Add Visit" button after last accordion item

### Layout I: Split with Always-Visible Teeth

- Left column: Form (plan details + visits in accordion)
- Right column: Large TeethSchema with legend
- Legend shows teeth per visit with color coding
- Clicking a visit scrolls and selects it
- Teeth can be clicked to assign to selected visit

## Implementation Details

### Route File (`demo.treatment-plan-layouts.$layout.tsx`)

```typescript
import { createFileRoute, redirect } from '@tanstack/react-router';
// ... imports

const VALID_LAYOUTS = ['layout-a', 'layout-b', 'layout-c', 'layout-d', 
                       'layout-e', 'layout-g', 'layout-h', 'layout-i'];

export const Route = createFileRoute('/_app/demo/treatment-plan-layouts/$layout')({
  beforeLoad: ({ params }) => {
    if (!VALID_LAYOUTS.includes(params.layout)) {
      throw redirect({ to: '/demo/treatment-plan-layouts/layout-a' });
    }
  },
  loader: async ({ context }) => {
    // Prefetch common data
    context.queryClient.prefetchQuery(branchesListQueryOptions());
    context.queryClient.prefetchQuery(dentistsListQueryOptions());
    // Use a demo patient or first available
    return { isDemo: true };
  },
  component: TreatmentPlanLayoutsDemo
});
```

### Demo Hook (`treatment-plan-layouts-demo.ts`)

Wrapper around `useTreatmentPlan` that provides:

- Demo patient data (mock or first patient from list)
- New plan mode (isNewPlan: true)
- All the same functionality as the real hook

### i18n Keys

Add new translation keys under `treatmentPlanLayouts`:

- `treatmentPlanLayouts.title`
- `treatmentPlanLayouts.subtitle`
- `treatmentPlanLayouts.layoutPicker.title`
- `treatmentPlanLayouts.layoutPicker.layoutA` through `layoutI`
- Plus descriptions for each layout

## Testing Considerations

- Each layout should be fully functional (form submission works)
- All layouts share the same Zod schema validation
- RTL support via `start`/`end` classes
- Responsive behavior defined per layout
- Keyboard navigation support
- Loading states during submission

## Dependencies

No new dependencies required. Uses existing:

- `@/components/ui/*` (Card, Tabs, Accordion, Sheet, etc.)
- `@/components/common/teeth-schema`
- `@/components/common/date-time-picker`
- `react-hook-form` with Zod
- TanStack Router

## Migration Path

After testing, the chosen layout can replace:

1. [src/components/pages/_app/treatment-plan/treatment-plan-form.tsx](src/components/pages/_app/treatment-plan/treatment-plan-form.tsx)
2. [src/components/pages/_app/patient-detail/treatment-plans/add-treatment-plan-dialog.tsx](src/components/pages/_app/patient-detail/treatment-plans/add-treatment-plan-dialog.tsx)

The dialog can be removed and all entry points redirected to the page route.