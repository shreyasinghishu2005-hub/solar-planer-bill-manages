# Solar Planner — Complete Management System (Solar ERP + CRM)

**Solar Planner** is a centralized, multi-user **Solar ERP + CRM Platform** engineered for complete solar business management across single offices, multi-branch operations, and dealer/franchise networks.

> **Central Design Principle:**
> `One Consumer ID` -> `Multiple Solar Projects` -> `Complete Financial History` -> `Installation Records` -> `Lifetime Service & AMC History`

---

## 1. Reading Format: Sequential System Architecture

```text
================================================================================
                        SOLAR PLANNER — SYSTEM SEQUENCE
================================================================================

  [1] INTERFACES (Next.js App Router + Tailwind CSS)
      ├── Super Admin Panel        (Full control, finance, inventory, RBAC, config)
      ├── Employee & Ops Panel     (Leads, surveys, calculator, quotes, installs)
      └── Consumer Portal (/portal)(Own project, quotes, invoices, generation, AMC)
                |
                |  REST API (JSON + JWT + RBAC Guards + Audit Interceptor)
                v
  [2] BACKEND API LAYER (Node.js + NestJS + TypeScript)
      ├── Step 01: Core Auth, RBAC (10 Roles) & Audit Logs
      ├── Step 02: Consumer 360° Master DB & Duplicate Prevention
      ├── Step 03: Lead Capture, AI Categorization & Follow-ups
      ├── Step 04: Site Survey & Shadow/GPS Recording
      ├── Step 05: Solar System Calculator & Engineering Overrides
      ├── Step 06: Versioned Quotations, PDF Export & Digital Approval
      ├── Step 07: Orders & Contract Lifecycle
      ├── Step 08: Inventory, Warehouses, Serials, POs & Stock Alerts
      ├── Step 09: Installation Scheduling, Checklist & Commissioning
      ├── Step 10: Payments, Auto-Status, Invoices, Expenses & Profit
      ├── Step 11: Government Subsidy & PM Surya Ghar Tracking
      ├── Step 12: Service Tickets, Warranties & AMC Renewals
      └── Step 13: Reports, Automation Events & Inverter Telemetry Hook
                |
                |  Prisma ORM (Relational Foreign Keys & Audit Trails)
                v
  [3] CENTRAL DATABASE (Single Source of Truth)
      └── Local SQLite (dev/localhost) / PostgreSQL-compatible Prisma Schema
          + Local Document Storage (/backend/storage/documents)
          + Simulated External Adapters (WhatsApp, Email, Payment, Inverter API)
================================================================================
```

---

## 2. Project Directory Structure (Text-Style Sequence)

```text
solar-planer-bill-manages/
├── README.md                                   # Complete reading-format overview
├── run_localhost.ps1                           # One-command local launcher (API + UI)
├── documentation/
│   ├── backend-structure-sequence.md           # File-by-file backend sequence blueprint
│   ├── database-and-rbac.md                    # 29 relational tables & 10-role RBAC matrix
│   ├── rest-api-architecture.md                # Unified /api/v1 & /api REST API reference (A-P)
│   └── solar-engineering-and-subsidy.md        # Sizing formulas & configurable subsidy rules
├── backend/                                    # Node.js + NestJS + Prisma API server
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma/
│   │   ├── schema.prisma                       # Relational schema (single source of truth)
│   │   └── seed.ts                             # Multi-branch, employee, consumer & ERP seed
│   ├── storage/                                # Local document & photo storage
│   ├── test/                                   # Automated API & workflow verification tests
│   └── src/
│       ├── main.ts                             # NestJS bootstrap, Swagger/CORS, validation
│       ├── app.module.ts                       # Root module wiring all domain modules
│       ├── common/                             # Auth guards, RBAC, audit logs, storage, events
│       ├── prisma/                             # Database client lifecycle service
│       └── modules/
│           ├── auth/                           # Staff + Consumer JWT auth & session history
│           ├── branches-employees/             # Multi-branch setup & 10-role employee RBAC
│           ├── consumers/                      # Unique Consumer ID, duplicate guard, 360° profile
│           ├── leads/                          # Enquiry intake, AI scoring & lead assignment
│           ├── surveys/                        # Roof dimensions, GPS, direction & shadow data
│           ├── solar-calculator/               # Auto sizing engine + manual engineering overrides
│           ├── quotations/                     # Versioned quotes, GST, subsidy, PDF & acceptance
│           ├── orders/                         # Quote-to-order conversion & contract management
│           ├── inventory/                      # Products, warehouses, POs, serials & alerts
│           ├── projects-installations/         # PM/team allocation, photos, QA & commissioning
│           ├── finance/                        # Payments, invoices, expenses, refunds & profit
│           ├── subsidies/                      # PM Surya Ghar & configurable scheme tracking
│           ├── service-warranty/               # Tickets, technician visits, warranties & AMC
│           ├── reports/                        # Executive analytics across all 6 domains
│           ├── monitoring/                     # Live/simulated solar generation inverter hook
│           └── portal/                         # Consumer-isolated portal API
└── frontend/                                   # Next.js + Tailwind CSS Sakura Botanical UI
    ├── package.json
    └── src/
        ├── app/
        │   ├── page.tsx                        # Main ERP + CRM workspace (16 modules)
        │   ├── login/page.tsx                  # Split Sakura Botanical & Consumer Portal sign-in
        │   ├── portal/page.tsx                 # Isolated Consumer Portal
        │   └── architecture/page.tsx           # Interactive REST API Architecture Explorer
        ├── components/                         # FloralBackdrop, ApiArchitectureView & all ERP tabs
        └── lib/                                # Typed API client, auth context & formatters
```

---

## 3. Consumer Journey & Project Workflow (9-Stage Sequence)

```text
  [1] New Lead           ──> Website / Phone / WhatsApp / Employee intake
         │
  [2] Consumer Reg.      ──> Unique Consumer ID (CON-YYYY-NNNN) + Duplicate check
         │
  [3] Site Survey        ──> Roof area, direction, type, shadow analysis, GPS
         │
  [4] Solar Planning     ──> Auto kW/panel/inverter/battery calc + Manual override
         │
  [5] Quotation          ──> Multi-version quote, GST, subsidy, PDF, digital approval
         │
  [6] Order Confirmation ──> Convert approved quote -> Contract + Advance payment
         │
  [7] Installation       ──> PM & team assigned, materials allocated, site photos
         │
  [8] Commissioning      ──> QA checklist, net meter serials, handover certificate
         │
  [9] After-Sales        ──> Warranties, AMC renewals, service tickets, generation
```

---

## 4. The 15 Navigation Modules

1. **Overview Dashboard** — Live Consumers, Live Projects, Live Finance, Live Service, Automation Feed
2. **Consumer Management** — Centralized Consumer IDs, duplicate detection, 360° timeline, docs, CSV/PDF export
3. **Lead & Enquiry Management** — Multi-channel leads, AI categorization, duplicate consumer linking
4. **Site Survey Management** — Roof area, RCC/Metal/Ground, N/S/E/W orientation, shadow score, GPS
5. **Solar System Planning** — Automated solar calculator + manual engineering overrides + design versions
6. **Quotation & Proposal** — Versioned pricing, GST, subsidy estimates, digital approval, PDF printout
7. **Orders & Contracts** — Contract status, quote conversion, advance booking tracking
8. **Installation Management** — Team scheduling, material allocation, before/during/after photos, QA checklist
9. **Inventory & Products** — Panels, Inverters, Batteries, Mounting, Electrical, Accessories, Serials, POs
10. **Payments & Accounting** — Advance/Installment/Final, auto-status, invoices, expenses, refunds, profit
11. **Subsidy & Government Schemes** — Configurable PM Surya Ghar & state scheme tracking
12. **Service & Maintenance** — Tickets, severity/priority, technician visits, warranties, AMC reminders
13. **Employee & Team Management** — Multi-branch staff directory and 10-role RBAC
14. **Reports & Analytics** — Consumer, Project, Financial, Solar Capacity, Inventory, Service KPIs
15. **Settings & Access Control** — Role permissions, subsidy rules, automation triggers, audit logs

---

## 5. Development Build Sequence (GitHub Task Log)

| Task | Milestone | Repository Target |
| :--- | :--- | :--- |
| **Task 1** | Repository initialization & reading-format architecture docs | `main` |
| **Task 2** | Prisma relational database schema (24+ tables) & seed engine | `main` |
| **Task 3** | NestJS core, JWT Auth, 10-role RBAC, Audit Logs & Local Storage | `main` |
| **Task 4** | Consumers (360° + Duplicate Guard), Leads, Site Surveys & Solar Calculator | `main` |
| **Task 5** | Quotations (Versioning + PDF), Orders & Inventory (Serials + POs + Alerts) | `main` |
| **Task 6** | Installations, Payments/Invoices/Profit, Subsidies, Service/AMC, Reports & Portal | `main` |
| **Task 7** | Next.js + Tailwind Admin/Employee Dashboard (15 modules) & Consumer Portal | `main` |
| **Task 8** | Localhost runner, full automated verification & final documentation | `main` |

---

## 6. Localhost Quick Start & Demo Credentials

### One-Command Launch (Windows PowerShell)
```powershell
cd solar-planer-bill-manages
.\run_localhost.ps1
```

### Manual Start (Two Terminals)
```powershell
# Terminal 1 — NestJS + Prisma Backend (http://127.0.0.1:4000)
cd backend
npm install
npm run prisma:generate
npm run prisma:push
npm run prisma:seed
npm run build
npm run start

# Terminal 2 — Next.js Frontend (http://127.0.0.1:3000)
cd frontend
npm install
npm run build
npm run start
```

### Endpoints
- **Admin & Employee Dashboard**: `http://127.0.0.1:3000`
- **Unified Login**: `http://127.0.0.1:3000/login`
- **Isolated Consumer Portal**: `http://127.0.0.1:3000/portal`
- **Interactive REST API Blueprint**: `http://127.0.0.1:3000/architecture`
- **Swagger REST API Docs**: `http://127.0.0.1:4000/api/docs` (supports both `/api` and `/api/v1`)
- **Health Check**: `http://127.0.0.1:4000/api/health`

### Seeded Demo Accounts
| Portal / Role | Identifier / Email | Password | MFA Code |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@solarplanner.local` | `Admin@123` | — |
| **Super Admin** | `superadmin@solarplanner.local` | `Admin@123` | `654321` |
| **Sales Manager** | `salesmgr@solarplanner.local` | `Admin@123` | — |
| **Sales Executive** | `salesexec@solarplanner.local` | `Admin@123` | — |
| **Survey Engineer** | `survey@solarplanner.local` | `Admin@123` | — |
| **Project Manager** | `pm@solarplanner.local` | `Admin@123` | — |
| **Installation Team** | `installer@solarplanner.local` | `Admin@123` | — |
| **Accountant** | `accounts@solarplanner.local` | `Admin@123` | `654321` |
| **Service Manager** | `service@solarplanner.local` | `Admin@123` | — |
| **Consumer Portal** | `CON-2026-0001` (or `consumer@solarplanner.local`) | `Solar@123` | — |

### Automated Verification
```powershell
cd backend && npm test
cd frontend && npm run build
```
