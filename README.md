# Naab

**Clinic and medical center management for dental practices.**

Naab is an end-to-end platform for running dental clinics and medical centers: patient records, scheduling, clinical charting, billing, inventory, and team operations in one place. Built for day-to-day clinic workflows with full **Arabic and English** support and **RTL** layouts.

---

## Product overview

| Area | What it covers |
| --- | --- |
| **Dashboard** | KPIs, visit trends, today’s schedule, stock alerts, and quick access to patients |
| **Reservations** | Drag-and-drop calendar with month and per-doctor views |
| **Patient chart** | Profiles, visit history, treatment plans, and an interactive **teeth diagram** |
| **Clinic** | Financial overview, expenses, and clinic-level reporting |
| **Operations** | Branches, staff & roles, treatments, medicines, allergies, stock, treasury, and invoices |

Permissions are enforced per role so each team member sees only what they need.

---

## Screenshots

### Dashboard

Operational snapshot: metrics, charts, and today’s visits at a glance.

![Dashboard](docs/images/dashboard.png)

### Reservations calendar

Plan and manage appointments across dentists with a flexible calendar.

![Reservations calendar](docs/images/calendar.png)

### Teeth diagram

Visual treatment planning on an FDI dental chart, linked to visits and procedures.

![Teeth diagram](docs/images/teeth-diagram.png)

### Clinic

Clinic-wide financials and transaction history in one workspace.

![Clinic](docs/images/clinic.png)

---

## Repository structure

```
naab/
├── naab-fe/          # React 19 + Vite frontend
├── naab-be/          # Convex backend (auth, data, business logic)
└── packages/shared/  # Shared types and clinical utilities
```

---

## Local development

**Requirements:** [Bun](https://bun.sh) 1.3+, Docker (for self-hosted Convex via `naab-be`).

```bash
# Install dependencies
bun install

# Start frontend + Convex backend
bun dev
```

- Frontend: `http://localhost:3000`
- Convex API: configured in `naab-fe/.env` (see `.env.example` in each package)

For backend-only or frontend-only:

```bash
bun run dev:be
bun run dev:fe
```

Self-hosted Convex stack:

```bash
bun run compose:up
```

---

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, TanStack Router / Query / Table / Form, Tailwind CSS v4, Shadcn UI |
| Backend | Convex, Convex Auth |
| Tooling | Bun workspaces, Vite, Husky |

---

## License

Private — all rights reserved.
