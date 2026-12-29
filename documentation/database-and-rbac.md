# Database Architecture & Role-Based Access Control (RBAC)

## 1. Centralized Relational Architecture

```text
                      +-------------------+
                      |     Branch        |
                      +---------+---------+
                                |
          +---------------------+---------------------+
          |                                           |
          v                                           v
  +---------------+                           +---------------+
  |   Employee    |                           |   Consumer    |  <-- Unique Consumer ID (CON-YYYY-NNNN)
  +-------+-------+                           +-------+-------+
          |                                           |
          |                                  +--------+--------+------------------+
          |                                  |                 |                  |
          v                                  v                 v                  v
  +---------------+                  +---------------+ +---------------+ +---------------+
  |  AuditLog     |                  | Electricity   | | Communication | |   Document    |
  +---------------+                  | Detail        | | Log           | |   Vault       |
                                     +---------------+ +---------------+ +---------------+
                                                               |
                                                               v
                                                       +---------------+
                                                       |    Project    |  <-- 1 Consumer -> N Projects
                                                       +-------+-------+
                                                               |
         +-----------------+-----------------+-----------------+-----------------+-----------------+
         |                 |                 |                 |                 |                 |
         v                 v                 v                 v                 v                 v
  +-------------+   +-------------+   +-------------+   +-------------+   +-------------+   +-------------+
  | SiteSurvey  |   | SolarDesign |   | Quotation   |   | Installation|   | Payment &   |   | SubsidyApp  |
  | (N per prj) |   | (versions)  |   | -> Order    |   | + QA + Photo|   | Invoice/Exp |   | (Scheme)    |
  +-------------+   +-------------+   +-------------+   +------+------+   +-------------+   +-------------+
                                                               |
                                                               v
                                                       +---------------+
                                                       | MaterialAlloc | <--> Inventory / Product / PO
                                                       +---------------+
                                                               |
                                                               v
                                              +----------------+----------------+
                                              |                                 |
                                              v                                 v
                                      +---------------+                 +---------------+
                                      | ServiceTicket |                 | Warranty &    |
                                      | (N per cons)  |                 | AMC Contract  |
                                      +---------------+                 +---------------+
```

## 2. Database Integrity Rules

1. **Duplicate Consumer Prevention**: Unique checks on normalized `mobile`, `email`, and `electricity_details.connection_no`. When an existing person submits a new enquiry, the system attaches the new `Lead` and/or `Project` to their existing `consumer_id`.
2. **One Consumer -> Multiple Projects**: Every consumer retains a single lifelong profile across residential, commercial, or expansion solar installations.
3. **Versioned Surveys, Designs & Quotations**: Every project tracks multiple survey visits, engineering design revisions (`v1`, `v2`, ...), and quotation versions without overwriting history.
4. **Automatic Payment Status Calculation**:
   - `totalPaid == 0` -> `UNPAID`
   - `0 < totalPaid < contractTotal` -> `PARTIALLY_PAID` (or `OVERDUE` if due date has passed)
   - `totalPaid >= contractTotal` -> `PAID`
   - `totalRefunded >= totalPaid && totalPaid > 0` -> `REFUNDED`
5. **Audit Logging**: Every create/update/delete/approval action writes an immutable `AuditLog` record (`actor_type`, `actor_id`, `action`, `entity_type`, `entity_id`, `details`, `timestamp`).

---

## 3. Role-Based Access Control (10 Roles)

| Role Code | Display Title | Allowed Modules & Capabilities |
| :--- | :--- | :--- |
| `SUPER_ADMIN` | Super Admin | Full access to all modules, branches, employees, RBAC config, audit logs, finance, delete/override |
| `ADMIN` | Admin | Business & consumer management, leads, projects, inventory, finance, subsidies, service, reports |
| `SALES_MANAGER` | Sales Manager | Leads (assign/reassign), all consumers, quotations (create/approve/convert), orders, reports |
| `SALES_EXECUTIVE` | Sales Executive | Assigned leads & consumers, create quotations, communication logs |
| `SURVEY_ENGINEER` | Survey Engineer | Assigned/active site surveys, solar calculator engineering designs, consumer technical docs |
| `PROJECT_MANAGER` | Project Manager | Projects, orders, installation scheduling, team allocation, QA, commissioning, material requests |
| `INSTALLATION_TEAM` | Installation Team | Assigned installation tasks, site photos, QA checklist updates, commissioning readings |
| `ACCOUNTANT` | Accountant | Payments, invoices, expenses, refunds, GST & financial reports, subsidy disbursement |
| `SERVICE_MANAGER` | Service Manager | Service tickets, technician assignment, warranties, AMC contracts, preventive maintenance |
| `CONSUMER` | Consumer | Strictly isolated `/portal/*` access to own projects, quotes, invoices, payments, generation, warranties & tickets |
