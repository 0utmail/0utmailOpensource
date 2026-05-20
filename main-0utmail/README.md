# 0utmail Frontend Templates

A React + Vite application for the 0utmail dashboard and newsletter workflows. This repository contains the UI for authentication, onboarding, audience management, newsletter publishing, workflow editing, API key management, and related account settings.

## Tech Stack

- **Framework:** React 19 + React Router 7
- **Build tool:** Vite 6
- **Styling:** Tailwind CSS + custom UI components
- **Auth/Data:** Firebase
- **UI utilities:** Radix UI, Lucide icons, Sonner toast notifications, Monaco editor

## Project Structure

```text
.
├── src/
│   ├── components/        # Shared UI and layout components
│   ├── contexts/          # React context providers (auth, etc.)
│   ├── data/              # Local template/config data
│   ├── lib/               # Utility modules
│   ├── pages/             # Route-level page components
│   ├── App.jsx            # Main router and layout wiring
│   └── main.jsx           # App bootstrap
├── public/                # Static assets
├── index.html             # Vite HTML entry
└── package.json           # Scripts and dependencies
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm 9+

### Installation

```bash
npm install
```

### Run locally

```bash
npm run dev
```

The app will start on Vite's default local server (typically `http://localhost:5173`).

### Build for production

```bash
npm run build
```

### Preview production build

```bash
npm run preview
```

### Lint

```bash
npm run lint
```

## Routing Notes

Routing is defined in `src/App.jsx` and is split into:

- **Public routes** (login, public newsletter, unsubscribe)
- **Onboarding route** (requires authentication but redirects if onboarding is complete)
- **Protected routes with sidebar** (dashboard and account features)
- **Protected fullscreen routes** (workflow editor pages)

## Environment & Configuration

This app depends on Firebase configuration from `src/firebase.js`. Ensure your environment provides the required Firebase keys/values before running in development or production.

## Deployment

A `vercel.json` file is included for deployment configuration. If deploying to Vercel, connect this repository and configure required environment variables in your project settings.
