# 🏗️ C-ERP — Corporate ERP Platform for EPC Contractors

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-15.2-black?style=for-the-badge&logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript)
![Firebase](https://img.shields.io/badge/Firebase-11.x-FFCA28?style=for-the-badge&logo=firebase)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react)
![TailwindCSS](https://img.shields.io/badge/Tailwind-3.x-06B6D4?style=for-the-badge&logo=tailwindcss)

**A modular, full-stack ERP system purpose-built for EPC (Engineering, Procurement & Construction) companies.**  
Built on Next.js 15 App Router · Firebase · Real-time data · Multi-language (RU / EN)

[🚀 Live Demo](#) · [📖 Documentation](#architecture) · [🐛 Report Bug](../../issues)

</div>

---

## 📋 Overview

**C-ERP** is an enterprise resource planning platform designed for mid-to-large EPC contractors operating in Central Asia and CIS markets. The system digitises the full project lifecycle — from procurement and vendor management to project financial control, budget analysis, and team reporting.

> ⚠️ **Work in Progress** — Core modules are functional. Several modules (HR, Equipment, HSE, Finance) are in active development.

### Why C-ERP?

Traditional ERP systems (SAP, 1C) are expensive, slow to adapt, and poorly suited to the project-based nature of EPC work. C-ERP is leaner, browser-native, and built around the actual workflow of an EPC contractor:

- 📦 **Full procurement cycle** — from purchase request to vendor payment
- 📊 **Project financial control** — EVM metrics, P&L, Budget vs Actual
- 📅 **Daily & Weekly reporting** — structured field progress reports
- 🔐 **Role-based access** — RBAC with approval workflows
- 🌐 **Bilingual** — Russian and English interface

---

## ✅ Implemented Modules

### 1. 📦 Procurement Module
End-to-end procurement workflow fully implemented:

| Step | Feature | Status |
|------|---------|--------|
| 1 | **Purchase Requests (PR)** — creation, approval routing | ✅ Done |
| 2 | **Lots/RFQ** — grouping items, sending requests for quotes | ✅ Done |
| 3 | **Commercial Proposals** — vendor quote submission | ✅ Done |
| 4 | **Comparison Sheet** — side-by-side vendor evaluation | ✅ Done |
| 5 | **Purchase Orders (PO)** — PO generation & tracking | ✅ Done |
| 6 | **Deliveries** — delivery confirmation & status | ✅ Done |
| 7 | **Vendor Registry** — vendor database & history | ✅ Done |
| 8 | **Approval Engine** — configurable multi-step approval | ✅ Done |

### 2. 📊 Project Financial Control
Real-time project management with Earned Value Management (EVM):

| Feature | Status |
|---------|--------|
| Project Portfolio Dashboard (with KPIs) | ✅ Done |
| New Project Wizard (4-step creation) | ✅ Done |
| Budget Module (WBS + budget baseline) | ✅ Done |
| P&L / БДР (Revenue & Cost planning) | ✅ Done |
| Daily Progress Reports | ✅ Done |
| Weekly Summary Reports | ✅ Done |
| EVM Metrics (CPI, SPI) | ✅ Done |

### 3. 🔐 Auth & Access Control
- Firebase Authentication (Email/Password)
- Role-Based Access Control (RBAC) — roles: `admin`, `manager`, `engineer`, `viewer`
- Per-module permission gates
- Approval routing engine with configurable chains

---

## 🚧 Modules In Development

| Module | Description | Progress |
|--------|-------------|----------|
| 👥 **HR** | Personnel directory, org chart, timesheets | 🔄 Planned |
| 🚜 **Equipment / MTO** | Fleet management, maintenance scheduling | 🔄 Planned |
| 🛡️ **HSE** | Safety incidents, risk registers, inspections | 🔄 Planned |
| 💰 **Finance** | Treasury, contracts, payments | 🔄 Planned |
| 🤖 **AI Copilot** | Genkit-powered analysis assistant | 🔄 In Progress |
| 📦 **Logistics** | Tracking cargo & delivery chains | 🔄 Planned |
| 🏪 **Warehouse** | Stock management & inventory | 🔄 Planned |

---

## 🏛️ Architecture

### Monorepo Structure

```
c-erp/
├── apps/
│   ├── core/              # Main Next.js app (this is what runs)
│   ├── ai-copilot/        # AI assistant microservice (Genkit)
│   ├── equipment/         # Equipment module (planned)
│   ├── finance/           # Finance module (planned)
│   ├── hr/                # HR module (planned)
│   ├── hse/               # HSE module (planned)
│   ├── procurement/       # Procurement module (migrated to core)
│   └── projects/          # Projects module (migrated to core)
├── packages/              # Shared libraries (types, utils)
├── docs/                  # Documentation
└── firestore.rules        # Firebase Security Rules
```

### Core App (`apps/core`)

```
src/
├── app/
│   └── [locale]/
│       ├── (dashboard)/
│       │   ├── projects/          # Project management routes
│       │   │   ├── page.tsx       # Portfolio dashboard
│       │   │   ├── new/           # 4-step new project wizard
│       │   │   └── [projectId]/
│       │   │       ├── budget/    # Budget & WBS
│       │   │       ├── pnl/       # P&L / БДР report
│       │   │       ├── daily-report/
│       │   │       └── weekly-report/
│       │   └── procurement/       # Procurement workflow
│       └── login/
├── components/
│   ├── layout/            # Sidebar, header, navigation
│   ├── procurement/       # Procurement UI components
│   └── ui/                # Shared design system
├── contexts/              # React Context (ProjectContext, etc.)
├── lib/
│   ├── firebase.ts        # Firebase init
│   ├── rbac.ts            # Role-based access control
│   ├── approvalEngine.ts  # Procurement approval logic
│   └── db/                # Firestore data access layer
├── store/                 # Zustand global stores
├── types/                 # TypeScript type definitions
├── i18n/                  # next-intl routing & messages
└── messages/
    ├── ru.json            # Russian locale
    └── en.json            # English locale
```

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15.2 (App Router, Server Components) |
| Language | TypeScript 5 |
| UI | React 19 + Tailwind CSS 3 + Lucide Icons |
| State | Zustand 5, React Context, TanStack Query 5 |
| Backend | Firebase (Auth + Firestore) |
| Charts | Recharts 2 |
| i18n | next-intl 4 (RU / EN) |
| Date handling | date-fns 4 |
| Notifications | react-hot-toast |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm 9+
- Firebase project (see Configuration)

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/c-erp.git
cd c-erp/apps/core

# Install dependencies
npm install

# Set up environment variables
cp .env.local.example .env.local
# → Fill in your Firebase config (see Configuration section)

# Start development server
npm run dev
# → Open http://localhost:3001
```

### Configuration

Create `apps/core/.env.local` based on `.env.local.example`:

```env
# Firebase — create a project at https://console.firebase.google.com
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Google AI (for AI Copilot module)
GEMINI_API_KEY=your_gemini_key
```

### Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com) → Create project
2. Enable **Authentication** → Email/Password provider
3. Enable **Firestore Database** → Start in production mode
4. Deploy security rules: copy contents of `firestore.rules` to your Firestore rules tab
5. Copy your Firebase config to `.env.local`

---

## 📸 Screenshots

> Coming soon — project is actively under development.

---

## 🗺️ Roadmap

- [x] Procurement full cycle (PR → PO → Delivery)
- [x] Approval engine with configurable chains
- [x] Project portfolio dashboard
- [x] Budget / WBS module
- [x] P&L / БДР reporting
- [x] Daily & Weekly field reports
- [x] EVM metrics (CPI, SPI)
- [ ] HR module — personnel & timesheets
- [ ] Equipment / MTO — fleet & maintenance
- [ ] HSE — safety & incidents
- [ ] Finance — treasury & contracts
- [ ] AI Copilot — Genkit-powered analytics
- [ ] Mobile-responsive UI polish
- [ ] PWA / offline support
- [ ] Export to PDF / Excel

---

## 🤝 Contributing

This project is currently in solo development. Contributions, suggestions, and issue reports are welcome once the core architecture stabilises.

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

<div align="center">
Made with ☕ by <a href="https://github.com/islombek1993">Islombek Akhmedov</a>
</div>
