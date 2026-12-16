# Queue Service Console

An administrative dashboard and developer console for controlling, monitoring, and debugging the **Queue Service** background job engine. It gives real-time visibility into BullMQ queues, worker processing states, delivery logs, dead-letter queues (DLQ), Bring-Your-Own-Provider (BYOP) email credentials, and API key management.

---

## Features

- **System Overview & Metrics:** Real-time polling (every 5 seconds) for job stats, backlog state, live email queue metrics, channel success/failure rates visualized with Recharts, and BYOP email provider readiness alerts.
- **Jobs Queue Workspace:** Cursor-paginated notification jobs table, job deletion for non-processing jobs, an execution inspection drawer with scheduling/attempt metadata, and cursor-paginated delivery attempt logs.
- **Interactive Dispatcher:** Test job dispatcher modal with channel-aware JSON payload templates (`email` and `webhook`), optional delayed scheduling (`scheduled_at`), default email provider validation, and `ntfy_...` API key authentication.
- **Email Providers (BYOP):** Connect and manage Bring-Your-Own-Provider email credentials (e.g., Resend) with encrypted-at-rest API keys, default sender configuration, masked key previews, default provider switching, and deletion safeguards.
- **Dead Letter Queue (DLQ) Inspector:** Analyze exhausted retry jobs, inspect error stack traces side-by-side with original JSON payloads, and trigger one-click job replays or confirmation-guarded record purges.
- **API Key Management:** Generate `ntfy_...` API keys with one-time copy modals, inspect masked previews and last-used timestamps, and revoke active tokens.
- **User Authentication & Resilience:** Complete auth flow with account registration, email OTP verification (including automatic redirect on `403` unverified sign-in), JWT session management via HttpOnly cookies with automatic `401` expiration handling, field-level validation feedback, password updates, and account deletion.
- **Developer-Centric UI:** Styled with `shadcn/ui` using the `Lyra` Phosphor preset and `JetBrains Mono` typography, backed by a global Error Boundary, toast notifications, confirmation dialogs, and retryable query error banners.

---

## Tech Stack

- **Framework:** React 19 + Vite
- **Language:** TypeScript
- **Styling & UI:** Tailwind CSS v4 + shadcn/ui (Base UI, Lyra Phosphor, JetBrains Mono)
- **Data Fetching & State:** TanStack React Query v5 + Axios (with credentials & normalized error handling)
- **Routing:** React Router v7
- **Charts:** Recharts
- **Icons & Dates:** Lucide React & date-fns

---

## Getting Started

### Prerequisites

- **Node.js:** v18.0.0 or higher
- **pnpm:** v8.0.0 or higher
- **Backend API:** the [Queue Service backend](https://github.com/owaisahmadshah/queue-service) running on `http://localhost:3030` (API, Worker, and Outbox Relay processes)

### Installation

1. **Clone the repository:**

   ```bash
   git clone --depth 1 https://github.com/owaisahmadshah/queue-service-client.git
   cd queue-service-client
   ```

2. **Install dependencies:**

   ```bash
   pnpm install
   ```

3. **Set up environment variables:**

   Create a `.env` file in the root directory:

   ```env
   VITE_API_BASE_URL=http://localhost:3030/api/v1
   ```

4. **Start the development server:**

   ```bash
   pnpm dev
   ```

---

## Folder Structure

```text
queue-service-client/
├── src/
│   ├── components/
│   │   ├── email-providers/ # CreateEmailProviderModal for BYOP configuration
│   │   ├── layout/          # AppSidebar and Navbar
│   │   ├── modals/          # DispatchJobModal, CreateApiKeyModal, Job & DLQ drawers
│   │   ├── shared/          # ErrorBoundary, ToastProvider, ConfirmDialog, QueryErrorBanner, PageHeader, StatusBadge, CodeBlock
│   │   └── ui/              # shadcn/ui primitive components
│   ├── config/              # Environment vars, query keys & polling constants
│   ├── contexts/            # AuthContext & ThemeProvider
│   ├── lib/                 # Axios client (ApiClientError), query client, and utility helpers
│   ├── pages/
│   │   ├── auth/            # Sign in, Sign up, OTP verification, Forgot & Reset password
│   │   └── dashboard/       # Overview, Jobs, DLQ, API Keys, Email Providers, Settings
│   ├── routes/              # Protected & Guest route guards and router registry
│   ├── services/            # API service layers (auth, jobs, delivery logs, DLQ, API keys, email providers)
│   └── types/               # TypeScript domain & API interfaces
├── package.json
└── vite.config.ts
```
