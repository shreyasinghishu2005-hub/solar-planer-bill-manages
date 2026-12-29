# Solar Planner — Complete REST API Architecture (`/api/v1` & `/api`)

This document describes the unified REST API architecture built into `solar-planer-bill-manages`, combining all 16 domain modules (A–P) under a NestJS modular monolith with Prisma ORM, JWT + RBAC guards, rate limiting on auth endpoints, and the interactive `/architecture` blueprint explorer in the Next.js frontend.

## 1. Base Configuration & Versioned Gateway

- **Local API Base URLs**:
  - `http://127.0.0.1:4000/api/v1`
  - `http://127.0.0.1:4000/api`
- **Interactive Swagger Docs**: `http://127.0.0.1:4000/api/docs`
- **Interactive Floral Architecture Explorer**: `http://127.0.0.1:3000/architecture`

```http
Content-Type: application/json
Authorization: Bearer <access_token>
Accept: application/json
```

## 2. Implemented API Modules (A–P)

| Module | Base Routes | Key Capabilities |
| :--- | :--- | :--- |
| **A. Auth & Authorization** | `/auth` | `register`, `login`, `consumer-login`, `logout`, `refresh`, `forgot-password`, `verify-otp`, `reset-password`, `me`, `change-password`, `sessions`, `DELETE /sessions/:id`, `mfa/toggle` |
| **B. Consumer Management** | `/consumers` | `GET/POST /consumers`, `GET /search` (paginated), `check-duplicate`, `GET/PUT/PATCH/DELETE /:id`, `/:id/projects`, `/:id/payments`, `/:id/documents`, `/:id/activity`, `/:id/notes`, CSV & HTML dossier export |
| **C. Lead & Enquiry Management** | `/leads` | `public-enquiry`, `GET/POST /leads`, `GET /leads/analytics`, `GET /:id`, `PATCH /:id/status`, `PATCH /:id/assign`, `GET/POST /:id/follow-ups`, `POST /:id/convert` |
| **D. Electricity Details** | `/electricity-details` | `POST /`, `GET /:consumerId`, `PUT /:id`, `GET /:id/consumption` |
| **E. Site Survey Management** | `/site-surveys`, `/surveys` | `GET/POST`, `GET/PUT /:id`, `POST /:id/measurements`, `POST /:id/complete` |
| **F. Solar Planning & Calculation** | `/solar-designs`, `/solar-calculator` | `POST /calculate` (`preview`), `GET/POST /`, `GET /:id`, `GET /:id/generation`, `GET /:id/savings` |
| **G. Quotation & Proposal** | `/quotations` | `GET/POST`, `GET /:id`, `POST /:id/approve`, `POST /:id/reject`, `GET /:id/pdf` (`pdf-html`), `POST /:id/convert-order` |
| **H. Project Management** | `/projects` | `GET/POST`, `GET/PUT /:id`, `PATCH /:id/status`, `PATCH /:id/assign`, `GET /:id/timeline`, `GET/POST /:id/tasks`, `PATCH /tasks/:taskId` |
| **I. Installation Management** | `/installations` | `GET/POST`, `GET /:id`, `PATCH /:id/status` (`progress`), `POST /:id/inspection`, `POST /:id/commission`, `GET /:id/report` (`certificate-html`) |
| **J. Inventory & Warehouse** | `/inventory` | `products` (`GET/POST/PUT`), `stock` (`GET`, `/in`, `/out`), `warehouses` (`GET/POST`), `suppliers`, `low-stock`, `movements` / `transactions`, `serials` / `serial-numbers`, `purchase-orders`, `allocations` |
| **K. Payment & Accounting** | `/payments`, `/invoices`, `/expenses`, `/accounting`, `/finance` | `GET/POST /payments`, `GET /:id`, `POST /:id/verify`, `POST /:id/refund`, `GET /:id/receipt`, `GET/POST /invoices`, `GET/POST /expenses`, `GET /accounting/reports`, `/finance/summary` |
| **L. Subsidy Management** | `/subsidies` | `schemes` (`GET/POST`), `calculate`, `applications` (`GET/POST`), `GET /applications/:id`, `PATCH /applications/:id/status` |
| **M. Service & Maintenance** | `/service-tickets`, `/service`, `/warranties`, `/amc`, `/maintenance-visits` | Ticket CRUD, `status`, `assign`, `comments`, `warranties`, `amc`, `check-renewals`, `maintenance-visits` |
| **N. Employee & Team Mgmt** | `/employees`, `/roles`, `/permissions`, `/access` | Branch & staff CRUD, status toggle, 10-role RBAC matrix, immutable audit logs |
| **O. Reports & Analytics** | `/analytics`, `/reports` | `dashboard` (`overview`), `consumers`, `leads`, `projects`, `revenue`, `expenses`, `inventory`, `solar-generation`, `export` |
| **P. Notifications** | `/notifications` | `GET /`, `PATCH /:id/read`, `POST /send`, `GET/PUT /preferences` |
