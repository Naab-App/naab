# Naab Frontend

Web application for dental clinic management. Provides patient records, appointment scheduling, treatment planning, and billing for dental practices.

## Overview

This is the frontend for Naab, a SaaS platform for dental clinics. Built with React 19 and TanStack Router, it supports both English and Arabic (RTL) interfaces.

### Tech Stack

| Layer         | Technology                      |
| ------------- | ------------------------------- |
| Runtime       | Bun + Vite                      |
| Framework     | React 19                        |
| Routing       | TanStack Router (file-based)    |
| Data Fetching | TanStack Query                  |
| Forms         | TanStack Form + React Hook Form |
| State         | Zustand                         |
| Styling       | Tailwind CSS 4                  |
| Components    | Shadcn UI, Radix UI             |
| i18n          | i18next (English, Arabic)       |

## Local Development Setup

### Prerequisites

- [Bun](https://bun.sh/)
- Backend API running at `http://localhost:3000`

### Running Locally

```bash
# Install dependencies
bun install

# Start dev server on port 3000
bun run dev
```

The app runs at `http://localhost:3000`.

### Environment Variables

Create a `.env` file:

```env
VITE_API_BASE_URL=http://localhost:3000
VITE_WHATSAPP_NUMBER=201234567890
```

The app validates required environment variables at startup and throws with a console error if any required key is missing.

## Project Structure

```
src/
├── api/              # API client, query hooks, cache utilities
├── components/
│   ├── ui/           # Shadcn UI primitives
│   ├── common/       # Shared components (calendar, data tables)
│   └── pages/        # Page-specific components
├── hooks/
│   ├── common/       # Shared hooks
│   └── pages/        # Page-specific hooks
├── routes/           # TanStack Router file-based routes
├── pages/            # Page components
├── stores/           # Zustand stores
├── schemas/          # Zod validation schemas
├── integrations/     # i18n, TanStack Query providers
└── lib/              # Auth client, utilities
```

### Key Directories

| Path                 | Purpose                                              |
| -------------------- | ---------------------------------------------------- |
| `src/routes/`        | File-based routing - add files here to create routes |
| `src/api/`           | API layer with typed OpenAPI client                  |
| `src/components/ui/` | Shadcn components                                    |
| `src/stores/`        | Global state (dialogs, user preferences)             |

## Features

### Clinic Management

- Multi-branch support
- Staff and dentist management
- Role-based access control

### Patient Records

- Patient profiles with medical history
- Document attachments (images, X-rays)
- Search and filtering

### Appointments

- Calendar view with drag-and-drop
- Appointment scheduling and rescheduling
- Status tracking (scheduled, completed, cancelled)

### Treatment Plans

- Dental charting with tooth selection
- Procedure management
- Cost estimation

### Billing

- Invoice generation
- Payment tracking
- Financial reports and treasury

### Settings

- Clinic profile
- Subscription management
- User preferences (theme, language)

## Routing

Routes are defined as files in `src/routes/`. TanStack Router auto-generates the route tree.

### Adding a Route

Create a file in `src/routes/`:

```tsx
// src/routes/_app/new-page.tsx
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/new-page')({
  component: NewPage
});

function NewPage() {
  return <div>New Page</div>;
}
```

### Route Groups

- `_app/` - Authenticated routes (dashboard, patients, etc.)
- `_auth/` - Authentication routes (sign-in, sign-up, etc.)

## Internationalization

The app supports English and Arabic with full RTL support.

Translations are in `src/integrations/i18n/locales/`:

- `en.json` - English
- `ar.json` - Arabic

```tsx
import { useTranslation } from 'react-i18next';

function Component() {
  const { t } = useTranslation();
  return <span>{t('common.save')}</span>;
}
```

## API Layer

The API client is generated from the backend's OpenAPI spec.

```bash
# Regenerate types from backend
bun run typegen
```

### Using Queries

```tsx
import { usePatients } from '@/api/patients';

function PatientList() {
  const { data, isLoading } = usePatients({ limit: 20 });
  // ...
}
```

## Building for Production

```bash
# Build
bun run build

# Preview production build
bun run preview
```

## Code Quality

```bash
# Type check
bun run tsc

# Lint
bun run lint

# Format
bun run prettier:fix

# Run all checks
bun run check
```

## Deployment

The app is containerized and deployed to Azure Web Apps.

```bash
# Build Docker image
docker build -t naab-frontend --build-arg VITE_API_BASE_URL=https://api.example.com --build-arg VITE_WHATSAPP_NUMBER=201234567890 .
```

See `AZURE_DEPLOYMENT.md` for the full deployment guide.

## Adding Components

Use Shadcn CLI to add new UI components:

```bash
pnpx shadcn@latest add button
pnpx shadcn@latest add dialog
```
