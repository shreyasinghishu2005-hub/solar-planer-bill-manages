# Backend Structure — Reading Format in Text-Style Sequences

This document defines the exact file-by-file structure and execution sequence for the **Solar Planner** backend (`backend/src/`). Every module builds cleanly on the previous layer and maps directly to the 20-section system specification.

---

## Sequence 1: Database Layer (`backend/prisma/`)

```text
backend/prisma/
├── schema.prisma
│   ├── Branch & Organization         -> Branch
│   ├── Access & Identity             -> Employee, AuthSession, AuditLog
│   ├── Central Consumer Core         -> Consumer, ElectricityDetail, CommunicationLog, Document
│   ├── Sales & Engineering Pipeline  -> Lead, Project, SiteSurvey, SolarDesign
│   ├── Commercial & Contracts        -> Quotation, QuotationItem, Order
│   ├── Supply Chain & Stock          -> Warehouse, Supplier, Product, InventoryStock,
│   │                                    StockMovement, PurchaseOrder, PurchaseOrderItem,
│   │                                    MaterialAllocation
│   ├── Field Execution               -> Installation, InstallationPhoto, QualityCheck
│   ├── Billing & Accounting          -> Payment, Invoice, Expense, Refund
│   ├── Regulatory                    -> SubsidyScheme, SubsidyApplication
│   ├── Lifecycle & Monitoring        -> ServiceTicket, Warranty, AmcContract, SolarGenerationLog
│   └── Automation                    -> Notification
└── seed.ts
    └── Seeds branches, 10 role accounts, warehouses, solar catalog, subsidy schemes,
        multi-project consumers, surveys, designs, quotes, orders, installs, payments,
        service tickets, warranties, AMC contracts, and generation logs.
```

---

## Sequence 2: Core Infrastructure (`backend/src/common/` & `backend/src/prisma/`)

```text
backend/src/
├── prisma/
│   ├── prisma.module.ts              # Global Prisma database module
│   └── prisma.service.ts             # Connects/disconnects PrismaClient cleanly
└── common/
    ├── constants/
    │   └── roles.constant.ts         # 10 roles + permission matrix map
    ├── decorators/
    │   ├── current-user.decorator.ts # Extracts authenticated employee or consumer
    │   └── roles.decorator.ts        # Metadata decorator for RBAC enforcement
    ├── guards/
    │   ├── jwt-auth.guard.ts         # Verifies Bearer JWT + active session check
    │   └── roles.guard.ts            # Enforces role permissions (and consumer isolation)
    ├── services/
    │   ├── audit-log.service.ts      # Persists before/after audit trail for mutations
    │   ├── automation.service.ts     # Event engine (lead alerts, low stock, overdue, AMC)
    │   └── storage.service.ts        # Local filesystem document & photo upload/download
    └── utils/
        └── id-generator.util.ts      # Human-readable IDs (CON-2026-0001, PRJ-..., QT-...)
```

---

## Sequence 3: Domain Modules in Functional Order (`backend/src/modules/`)

```text
1. auth/
   ├── auth.module.ts
   ├── auth.service.ts                # Staff + Consumer login, bcrypt hash, MFA flag, JWT
   ├── auth.controller.ts             # POST /auth/login, /auth/consumer-login, /auth/refresh, GET /auth/me
   └── dto/login.dto.ts

2. branches-employees/
   ├── branches-employees.module.ts
   ├── branches-employees.service.ts  # Branch CRUD, Employee CRUD, role validation, active status
   └── branches-employees.controller.ts

3. consumers/                         # <-- CENTRAL HEART OF THE ERP
   ├── consumers.module.ts
   ├── consumers.service.ts           # Duplicate prevention (mobile, email, consumerNo),
   │                                  # unified search, 360° profile aggregation, timeline,
   │                                  # document upload/download, communication logs, CSV export
   ├── consumers.controller.ts
   └── dto/consumer.dto.ts

4. leads/
   ├── leads.module.ts
   ├── leads.service.ts               # Multi-source capture, AI-assisted categorization rules,
   │                                  # auto-link/convert to existing or new Consumer ID
   └── leads.controller.ts

5. surveys/
   ├── surveys.module.ts
   ├── surveys.service.ts             # Record roof measurements, orientation, shadow %, GPS
   └── surveys.controller.ts

6. solar-calculator/
   ├── solar-calculator.module.ts
   ├── solar-calculator.service.ts    # Auto calculation + manual engineering overrides + design versions
   └── solar-calculator.controller.ts

7. quotations/
   ├── quotations.module.ts
   ├── quotations.service.ts          # Multi-version quotes, GST, subsidy, digital approval,
   │                                  # printable PDF HTML payload, convert approved quote -> Order
   └── quotations.controller.ts

8. orders/
   ├── orders.module.ts
   ├── orders.service.ts              # Order & contract tracking linked to quote & advance payment
   └── orders.controller.ts

9. inventory/
   ├── inventory.module.ts
   ├── inventory.service.ts           # Products (6 categories), warehouses, suppliers, POs,
   │                                  # stock in/out, serial tracking, low-stock alerts,
   │                                  # project material allocation, damaged/returned stock
   └── inventory.controller.ts

10. projects-installations/
    ├── projects-installations.module.ts
    ├── projects-installations.service.ts # Project lifecycle, PM/team assignment, scheduling,
    │                                     # site photos, QA inspection, commissioning handover
    └── projects-installations.controller.ts

11. finance/
    ├── finance.module.ts
    ├── finance.service.ts            # Advance/installment/final payments, automatic payment status,
    │                                 # auto-invoices, expenses, refunds, GST & profitability
    └── finance.controller.ts

12. subsidies/
    ├── subsidies.module.ts
    ├── subsidies.service.ts          # Configurable subsidy schemes (PM Surya Ghar),
    │                                 # eligibility check, DISCOM application & disbursement tracking
    └── subsidies.controller.ts

13. service-warranty/
    ├── service-warranty.module.ts
    ├── service-warranty.service.ts   # Complaints, priority/severity, visits, resolution,
    │                                 # panel/inverter/battery/install warranties, AMC renewals
    └── service-warranty.controller.ts

14. reports/
    ├── reports.module.ts
    ├── reports.service.ts            # Live dashboard KPIs + Consumer/Project/Finance/Solar/Inventory/Service reports
    └── reports.controller.ts

15. monitoring/
    ├── monitoring.module.ts
    ├── monitoring.service.ts         # Solar generation telemetry + inverter API integration hook
    └── monitoring.controller.ts

16. portal/
    ├── portal.module.ts
    ├── portal.service.ts             # Strictly scoped by authenticated consumerId
    └── portal.controller.ts          # Consumer self-service API
```

---

## Sequence 4: Automation Event Flow

```text
  Action / Event              ──> AutomationService Trigger        ──> Persistent Outcome
  ─────────────────────────────────────────────────────────────────────────────────────────
  New Lead Created            ──> notifyRole(SALES_MANAGER)        ──> Notification + AI Score
  Lead Assigned               ──> notifyEmployee(assignedToId)     ──> Notification + Follow-up
  Site Survey Completed       ──> notifyRole(PROJECT_MANAGER)      ──> Project moved to PLANNING
  Quotation Generated         ──> sendConsumerNotice(quote)        ──> Simulated WhatsApp/Email log
  Payment Recorded            ──> autoUpdateStatus + createInvoice ──> Invoice + Payment Receipt
  Payment Overdue             ──> flagOverdue + sendReminder       ──> Notification + Status OVERDUE
  Installation Scheduled      ──> notifyConsumer + notifyTeam      ──> Schedule Notification
  Installation Completed      ──> generateHandover + warranties    ──> Handover Ready + Warranties
  Low Inventory Detected      ──> notifyRole(ADMIN/PROJECT_MGR)    ──> Low-Stock Alert
  AMC / Warranty Expiring     ──> scheduleRenewalReminder          ──> Renewal Notification
```
