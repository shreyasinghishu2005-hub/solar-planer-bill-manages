'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Database,
  ExternalLink,
  Flower2,
  FolderTree,
  Layers,
  Lock,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  Workflow,
} from 'lucide-react';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface EndpointItem {
  method: HttpMethod;
  path: string;
  purpose: string;
}

interface ApiModuleSpec {
  code: string;
  title: string;
  base: string;
  accent: string;
  badgeClass: string;
  endpoints: EndpointItem[];
  extras?: { label: string; items: string[] };
}

const API_MODULES: ApiModuleSpec[] = [
  {
    code: 'A',
    title: 'Authentication & Authorization',
    base: '/auth',
    accent: 'from-rose-50/90 to-pink-50/80 border-rose-200/80',
    badgeClass: 'bg-rose-100 text-rose-800',
    endpoints: [
      { method: 'POST', path: '/auth/register', purpose: 'Register user' },
      { method: 'POST', path: '/auth/login', purpose: 'Login' },
      { method: 'POST', path: '/auth/logout', purpose: 'Logout' },
      { method: 'POST', path: '/auth/refresh', purpose: 'Refresh token' },
      { method: 'POST', path: '/auth/forgot-password', purpose: 'Password recovery' },
      { method: 'POST', path: '/auth/reset-password', purpose: 'Reset password' },
      { method: 'POST', path: '/auth/verify-otp', purpose: 'Verify OTP' },
      { method: 'GET', path: '/auth/me', purpose: 'Current user' },
      { method: 'POST', path: '/auth/change-password', purpose: 'Change password' },
      { method: 'GET', path: '/auth/sessions', purpose: 'Active sessions' },
      { method: 'DELETE', path: '/auth/sessions/:id', purpose: 'Revoke session' },
    ],
  },
  {
    code: 'B',
    title: 'Consumer Management',
    base: '/consumers',
    accent: 'from-violet-50/90 to-purple-50/80 border-violet-200/80',
    badgeClass: 'bg-violet-100 text-violet-800',
    endpoints: [
      { method: 'POST', path: '/consumers', purpose: 'Create consumer' },
      { method: 'GET', path: '/consumers', purpose: 'List consumers' },
      { method: 'GET', path: '/consumers/:id', purpose: 'Consumer details' },
      { method: 'PUT', path: '/consumers/:id', purpose: 'Update consumer' },
      { method: 'DELETE', path: '/consumers/:id', purpose: 'Archive consumer' },
      { method: 'GET', path: '/consumers/:id/projects', purpose: 'Consumer projects' },
      { method: 'GET', path: '/consumers/:id/payments', purpose: 'Payment history' },
      { method: 'GET', path: '/consumers/:id/documents', purpose: 'Consumer documents' },
      { method: 'GET', path: '/consumers/:id/activity', purpose: 'Consumer history' },
      { method: 'GET', path: '/consumers/search', purpose: 'Search consumer' },
      { method: 'POST', path: '/consumers/:id/notes', purpose: 'Add notes' },
    ],
    extras: {
      label: 'Consumer Query Filters',
      items: [
        'GET /consumers?status=active',
        'GET /consumers?city=Jaipur',
        'GET /consumers?type=residential',
        'GET /consumers?search=9876543210',
        'GET /consumers?page=1&limit=20',
      ],
    },
  },
  {
    code: 'C',
    title: 'Lead & Enquiry Management',
    base: '/leads',
    accent: 'from-pink-50/90 to-fuchsia-50/80 border-pink-200/80',
    badgeClass: 'bg-pink-100 text-pink-800',
    endpoints: [
      { method: 'POST', path: '/leads', purpose: 'Create lead' },
      { method: 'GET', path: '/leads', purpose: 'All leads' },
      { method: 'GET', path: '/leads/:id', purpose: 'Lead details' },
      { method: 'PATCH', path: '/leads/:id/status', purpose: 'Update status' },
      { method: 'PATCH', path: '/leads/:id/assign', purpose: 'Assign employee' },
      { method: 'POST', path: '/leads/:id/follow-ups', purpose: 'Add follow-up' },
      { method: 'GET', path: '/leads/:id/follow-ups', purpose: 'Follow-up history' },
      { method: 'POST', path: '/leads/:id/convert', purpose: 'Convert into consumer' },
      { method: 'GET', path: '/leads/analytics', purpose: 'Lead analytics' },
    ],
    extras: {
      label: 'Lead Lifecycle Statuses',
      items: ['NEW', 'CONTACTED', 'QUALIFIED', 'SITE_SURVEY', 'QUOTATION', 'WON / LOST'],
    },
  },
  {
    code: 'D',
    title: 'Electricity & Consumer Information',
    base: '/electricity-details',
    accent: 'from-emerald-50/90 to-teal-50/80 border-emerald-200/80',
    badgeClass: 'bg-emerald-100 text-emerald-800',
    endpoints: [
      { method: 'POST', path: '/electricity-details', purpose: 'Add electricity details' },
      { method: 'GET', path: '/electricity-details/:consumerId', purpose: 'Get details' },
      { method: 'PUT', path: '/electricity-details/:id', purpose: 'Update details' },
      { method: 'GET', path: '/electricity-details/:id/consumption', purpose: 'Consumption history' },
    ],
  },
  {
    code: 'E',
    title: 'Site Survey Management',
    base: '/site-surveys',
    accent: 'from-teal-50/90 to-cyan-50/80 border-teal-200/80',
    badgeClass: 'bg-teal-100 text-teal-800',
    endpoints: [
      { method: 'POST', path: '/site-surveys', purpose: 'Create survey' },
      { method: 'GET', path: '/site-surveys', purpose: 'List surveys' },
      { method: 'GET', path: '/site-surveys/:id', purpose: 'Survey details' },
      { method: 'PUT', path: '/site-surveys/:id', purpose: 'Update survey' },
      { method: 'POST', path: '/site-surveys/:id/photos', purpose: 'Upload photos' },
      { method: 'POST', path: '/site-surveys/:id/measurements', purpose: 'Save measurements' },
      { method: 'POST', path: '/site-surveys/:id/complete', purpose: 'Complete survey' },
    ],
    extras: {
      label: 'Survey Payload Fields',
      items: ['GPS Coordinates', 'Roof Area & Type', 'Shading', 'Orientation', 'Measurements', 'Engineer Notes'],
    },
  },
  {
    code: 'F',
    title: 'Solar Planning & Calculation',
    base: '/solar-designs',
    accent: 'from-amber-50/90 to-orange-50/80 border-amber-200/80',
    badgeClass: 'bg-amber-100 text-amber-800',
    endpoints: [
      { method: 'POST', path: '/solar-designs', purpose: 'Create solar design' },
      { method: 'GET', path: '/solar-designs', purpose: 'List designs' },
      { method: 'GET', path: '/solar-designs/:id', purpose: 'Design details' },
      { method: 'PUT', path: '/solar-designs/:id', purpose: 'Update design' },
      { method: 'POST', path: '/solar-designs/calculate', purpose: 'Calculate solar system' },
      { method: 'GET', path: '/solar-designs/:id/generation', purpose: 'Generation estimate' },
      { method: 'GET', path: '/solar-designs/:id/savings', purpose: 'Savings estimate' },
      { method: 'POST', path: '/solar-designs/:id/approve', purpose: 'Approve design' },
    ],
  },
  {
    code: 'G',
    title: 'Quotation & Proposal',
    base: '/quotations',
    accent: 'from-indigo-50/90 to-violet-50/80 border-indigo-200/80',
    badgeClass: 'bg-indigo-100 text-indigo-800',
    endpoints: [
      { method: 'POST', path: '/quotations', purpose: 'Create quotation' },
      { method: 'GET', path: '/quotations', purpose: 'List quotations' },
      { method: 'GET', path: '/quotations/:id', purpose: 'Quotation details' },
      { method: 'PUT', path: '/quotations/:id', purpose: 'Update quotation' },
      { method: 'POST', path: '/quotations/:id/approve', purpose: 'Approve' },
      { method: 'POST', path: '/quotations/:id/reject', purpose: 'Reject' },
      { method: 'GET', path: '/quotations/:id/pdf', purpose: 'Generate/download PDF' },
      { method: 'POST', path: '/quotations/:id/convert-order', purpose: 'Create order' },
    ],
  },
  {
    code: 'H',
    title: 'Project Management',
    base: '/projects',
    accent: 'from-sky-50/90 to-indigo-50/80 border-sky-200/80',
    badgeClass: 'bg-sky-100 text-sky-800',
    endpoints: [
      { method: 'POST', path: '/projects', purpose: 'Create project' },
      { method: 'GET', path: '/projects', purpose: 'All projects' },
      { method: 'GET', path: '/projects/:id', purpose: 'Project details' },
      { method: 'PUT', path: '/projects/:id', purpose: 'Update project' },
      { method: 'PATCH', path: '/projects/:id/status', purpose: 'Update status' },
      { method: 'PATCH', path: '/projects/:id/assign', purpose: 'Assign manager' },
      { method: 'GET', path: '/projects/:id/timeline', purpose: 'Project timeline' },
      { method: 'POST', path: '/projects/:id/tasks', purpose: 'Create task' },
      { method: 'GET', path: '/projects/:id/tasks', purpose: 'Project tasks' },
    ],
  },
  {
    code: 'I',
    title: 'Installation Management',
    base: '/installations',
    accent: 'from-orange-50/90 to-rose-50/80 border-orange-200/80',
    badgeClass: 'bg-orange-100 text-orange-800',
    endpoints: [
      { method: 'POST', path: '/installations', purpose: 'Create installation' },
      { method: 'GET', path: '/installations', purpose: 'All installations' },
      { method: 'GET', path: '/installations/:id', purpose: 'Details' },
      { method: 'PATCH', path: '/installations/:id/status', purpose: 'Update status' },
      { method: 'POST', path: '/installations/:id/materials', purpose: 'Allocate materials' },
      { method: 'POST', path: '/installations/:id/photos', purpose: 'Upload photos' },
      { method: 'POST', path: '/installations/:id/inspection', purpose: 'Record inspection' },
      { method: 'POST', path: '/installations/:id/commission', purpose: 'Commission system' },
      { method: 'GET', path: '/installations/:id/report', purpose: 'Installation report' },
    ],
  },
  {
    code: 'J',
    title: 'Inventory & Warehouse',
    base: '/inventory',
    accent: 'from-lime-50/90 to-emerald-50/80 border-lime-200/80',
    badgeClass: 'bg-lime-100 text-lime-800',
    endpoints: [
      { method: 'POST', path: '/inventory/products', purpose: 'Add product' },
      { method: 'GET', path: '/inventory/products', purpose: 'Product list' },
      { method: 'PUT', path: '/inventory/products/:id', purpose: 'Update product' },
      { method: 'GET', path: '/inventory/stock', purpose: 'Stock details' },
      { method: 'POST', path: '/inventory/stock/in', purpose: 'Stock inward' },
      { method: 'POST', path: '/inventory/stock/out', purpose: 'Stock outward' },
      { method: 'GET', path: '/inventory/transactions', purpose: 'Stock history' },
      { method: 'GET', path: '/inventory/low-stock', purpose: 'Low-stock items' },
      { method: 'POST', path: '/inventory/warehouses', purpose: 'Add warehouse' },
      { method: 'POST', path: '/inventory/serial-numbers', purpose: 'Register serial numbers' },
    ],
  },
  {
    code: 'K',
    title: 'Payment & Accounting',
    base: '/payments',
    accent: 'from-emerald-50/90 to-green-50/80 border-emerald-200/80',
    badgeClass: 'bg-emerald-100 text-emerald-800',
    endpoints: [
      { method: 'POST', path: '/payments', purpose: 'Record payment' },
      { method: 'GET', path: '/payments', purpose: 'Payment list' },
      { method: 'GET', path: '/payments/:id', purpose: 'Payment details' },
      { method: 'POST', path: '/payments/:id/verify', purpose: 'Verify payment' },
      { method: 'POST', path: '/payments/:id/refund', purpose: 'Refund' },
      { method: 'GET', path: '/payments/:id/receipt', purpose: 'Payment receipt' },
      { method: 'GET', path: '/invoices', purpose: 'Invoice list' },
      { method: 'POST', path: '/invoices', purpose: 'Generate invoice' },
      { method: 'GET', path: '/expenses', purpose: 'Expense records' },
      { method: 'POST', path: '/expenses', purpose: 'Add expense' },
      { method: 'GET', path: '/accounting/reports', purpose: 'Financial reports' },
    ],
  },
  {
    code: 'L',
    title: 'Subsidy Management',
    base: '/subsidies',
    accent: 'from-yellow-50/90 to-amber-50/80 border-yellow-200/80',
    badgeClass: 'bg-yellow-100 text-yellow-800',
    endpoints: [
      { method: 'POST', path: '/subsidies/applications', purpose: 'Create application' },
      { method: 'GET', path: '/subsidies/applications', purpose: 'List applications' },
      { method: 'GET', path: '/subsidies/applications/:id', purpose: 'Details' },
      { method: 'PATCH', path: '/subsidies/applications/:id/status', purpose: 'Update status' },
      { method: 'POST', path: '/subsidies/applications/:id/documents', purpose: 'Upload documents' },
      { method: 'GET', path: '/subsidies/schemes', purpose: 'Scheme list' },
    ],
  },
  {
    code: 'M',
    title: 'Service & Maintenance',
    base: '/service-tickets',
    accent: 'from-rose-50/90 to-orange-50/80 border-rose-200/80',
    badgeClass: 'bg-rose-100 text-rose-800',
    endpoints: [
      { method: 'POST', path: '/service-tickets', purpose: 'Create complaint' },
      { method: 'GET', path: '/service-tickets', purpose: 'All tickets' },
      { method: 'GET', path: '/service-tickets/:id', purpose: 'Ticket details' },
      { method: 'PATCH', path: '/service-tickets/:id/status', purpose: 'Update status' },
      { method: 'PATCH', path: '/service-tickets/:id/assign', purpose: 'Assign technician' },
      { method: 'POST', path: '/service-tickets/:id/comments', purpose: 'Add comment' },
      { method: 'GET', path: '/warranties', purpose: 'Warranty records' },
      { method: 'POST', path: '/amc', purpose: 'Create AMC' },
      { method: 'GET', path: '/amc', purpose: 'AMC records' },
      { method: 'POST', path: '/maintenance-visits', purpose: 'Schedule maintenance' },
    ],
  },
  {
    code: 'N',
    title: 'Employee & Team Management',
    base: '/employees',
    accent: 'from-blue-50/90 to-sky-50/80 border-blue-200/80',
    badgeClass: 'bg-blue-100 text-blue-800',
    endpoints: [
      { method: 'POST', path: '/employees', purpose: 'Create employee' },
      { method: 'GET', path: '/employees', purpose: 'Employee list' },
      { method: 'GET', path: '/employees/:id', purpose: 'Employee details' },
      { method: 'PUT', path: '/employees/:id', purpose: 'Update employee' },
      { method: 'PATCH', path: '/employees/:id/status', purpose: 'Activate/deactivate' },
      { method: 'GET', path: '/roles', purpose: 'Available roles' },
      { method: 'POST', path: '/roles', purpose: 'Create role' },
      { method: 'GET', path: '/permissions', purpose: 'Permission list' },
      { method: 'PUT', path: '/roles/:id/permissions', purpose: 'Configure permissions' },
    ],
  },
  {
    code: 'O',
    title: 'Reports & Analytics',
    base: '/analytics',
    accent: 'from-fuchsia-50/90 to-purple-50/80 border-fuchsia-200/80',
    badgeClass: 'bg-fuchsia-100 text-fuchsia-800',
    endpoints: [
      { method: 'GET', path: '/analytics/dashboard', purpose: 'Main dashboard' },
      { method: 'GET', path: '/analytics/consumers', purpose: 'Consumer statistics' },
      { method: 'GET', path: '/analytics/leads', purpose: 'Lead performance' },
      { method: 'GET', path: '/analytics/projects', purpose: 'Project statistics' },
      { method: 'GET', path: '/analytics/revenue', purpose: 'Revenue reports' },
      { method: 'GET', path: '/analytics/expenses', purpose: 'Expense reports' },
      { method: 'GET', path: '/analytics/inventory', purpose: 'Inventory reports' },
      { method: 'GET', path: '/analytics/solar-generation', purpose: 'Energy reports' },
      { method: 'GET', path: '/analytics/export', purpose: 'Export reports' },
    ],
  },
  {
    code: 'P',
    title: 'Notifications',
    base: '/notifications',
    accent: 'from-teal-50/90 to-rose-50/80 border-teal-200/80',
    badgeClass: 'bg-teal-100 text-teal-800',
    endpoints: [
      { method: 'GET', path: '/notifications', purpose: 'All notifications' },
      { method: 'PATCH', path: '/notifications/:id/read', purpose: 'Mark as read' },
      { method: 'POST', path: '/notifications/send', purpose: 'Send notification' },
      { method: 'GET', path: '/notifications/preferences', purpose: 'Preferences' },
      { method: 'PUT', path: '/notifications/preferences', purpose: 'Update preferences' },
    ],
  },
];

const METHOD_BADGE: Record<HttpMethod, string> = {
  GET: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  POST: 'bg-rose-100 text-rose-800 border-rose-200',
  PUT: 'bg-violet-100 text-violet-800 border-violet-200',
  PATCH: 'bg-amber-100 text-amber-800 border-amber-200',
  DELETE: 'bg-red-100 text-red-800 border-red-200',
};

const ER_ENTITIES = [
  {
    name: 'CONSUMERS',
    tone: 'from-rose-50 to-pink-50/80 border-rose-200',
    fields: ['uuid id PK', 'string name', 'string phone', 'string email', 'string address'],
    relations: ['owns → PROJECTS', 'uploads → DOCUMENTS', 'raises → SERVICE_TICKETS'],
  },
  {
    name: 'LEADS',
    tone: 'from-pink-50 to-fuchsia-50/80 border-pink-200',
    fields: ['uuid id PK', 'string status', 'uuid assigned_to FK', 'string source'],
    relations: ['generates → CONSUMERS'],
  },
  {
    name: 'PROJECTS',
    tone: 'from-violet-50 to-indigo-50/80 border-violet-200',
    fields: ['uuid id PK', 'uuid consumer_id FK', 'uuid manager_id FK', 'string status', 'decimal capacity_kw'],
    relations: ['requires → SITE_SURVEYS', 'contains → SOLAR_DESIGNS', 'receives → QUOTATIONS', 'creates → ORDERS', 'receives → PAYMENTS', 'has → INSTALLATIONS', 'has → PROJECT_TASKS'],
  },
  {
    name: 'SITE_SURVEYS',
    tone: 'from-teal-50 to-cyan-50/80 border-teal-200',
    fields: ['uuid id PK', 'uuid project_id FK', 'decimal roof_area', 'string orientation'],
    relations: ['conducted by ← EMPLOYEES'],
  },
  {
    name: 'SOLAR_DESIGNS',
    tone: 'from-amber-50 to-yellow-50/80 border-amber-200',
    fields: ['uuid id PK', 'uuid project_id FK', 'decimal capacity_kw', 'decimal est_generation'],
    relations: ['contained in ← PROJECTS'],
  },
  {
    name: 'QUOTATIONS',
    tone: 'from-indigo-50 to-blue-50/80 border-indigo-200',
    fields: ['uuid id PK', 'uuid project_id FK', 'int version', 'decimal total_cost'],
    relations: ['converts → ORDERS'],
  },
  {
    name: 'ORDERS',
    tone: 'from-purple-50 to-violet-50/80 border-purple-200',
    fields: ['uuid id PK', 'uuid project_id FK', 'uuid quotation_id FK', 'string contract_status'],
    relations: ['created from ← QUOTATIONS'],
  },
  {
    name: 'PAYMENTS',
    tone: 'from-emerald-50 to-teal-50/80 border-emerald-200',
    fields: ['uuid id PK', 'uuid project_id FK', 'decimal amount', 'string status'],
    relations: ['received by ← PROJECTS'],
  },
  {
    name: 'INSTALLATIONS',
    tone: 'from-orange-50 to-amber-50/80 border-orange-200',
    fields: ['uuid id PK', 'uuid project_id FK', 'string progress_status', 'string net_meter_serial'],
    relations: ['uses → MATERIAL_ALLOCATIONS'],
  },
  {
    name: 'PROJECT_TASKS',
    tone: 'from-sky-50 to-cyan-50/80 border-sky-200',
    fields: ['uuid id PK', 'uuid project_id FK', 'string title', 'string status'],
    relations: ['belongs to ← PROJECTS'],
  },
  {
    name: 'MATERIAL_ALLOCATIONS',
    tone: 'from-lime-50 to-emerald-50/80 border-lime-200',
    fields: ['uuid id PK', 'uuid installation_id FK', 'uuid product_id FK', 'int quantity'],
    relations: ['allocated from ← PRODUCTS'],
  },
  {
    name: 'PRODUCTS',
    tone: 'from-emerald-50 to-lime-50/80 border-emerald-200',
    fields: ['uuid id PK', 'string name', 'string sku', 'int stock'],
    relations: ['tracks → STOCK_TRANSACTIONS', 'allocated → MATERIAL_ALLOCATIONS'],
  },
  {
    name: 'STOCK_TRANSACTIONS',
    tone: 'from-teal-50 to-emerald-50/80 border-teal-200',
    fields: ['uuid id PK', 'uuid product_id FK', 'string movement_type', 'int quantity'],
    relations: ['tracked for ← PRODUCTS'],
  },
  {
    name: 'DOCUMENTS',
    tone: 'from-rose-50 to-amber-50/80 border-rose-200',
    fields: ['uuid id PK', 'uuid consumer_id FK', 'string doc_type', 'string s3_key'],
    relations: ['uploaded by ← CONSUMERS'],
  },
  {
    name: 'SERVICE_TICKETS',
    tone: 'from-rose-50 to-pink-50/80 border-rose-200',
    fields: ['uuid id PK', 'uuid consumer_id FK', 'uuid assigned_to FK', 'string priority'],
    relations: ['handled by ← EMPLOYEES'],
  },
  {
    name: 'EMPLOYEES',
    tone: 'from-violet-50 to-rose-50/80 border-violet-200',
    fields: ['uuid id PK', 'string name', 'string role'],
    relations: ['manages → PROJECTS', 'conducts → SITE_SURVEYS', 'handles → SERVICE_TICKETS'],
  },
];

const HTTP_STATUS_CODES = [
  { code: '200', meaning: 'Success', tone: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { code: '201', meaning: 'Created', tone: 'bg-teal-100 text-teal-800 border-teal-200' },
  { code: '400', meaning: 'Bad request', tone: 'bg-amber-100 text-amber-800 border-amber-200' },
  { code: '401', meaning: 'Unauthorized', tone: 'bg-orange-100 text-orange-800 border-orange-200' },
  { code: '403', meaning: 'Forbidden', tone: 'bg-rose-100 text-rose-800 border-rose-200' },
  { code: '404', meaning: 'Not found', tone: 'bg-pink-100 text-pink-800 border-pink-200' },
  { code: '409', meaning: 'Conflict', tone: 'bg-violet-100 text-violet-800 border-violet-200' },
  { code: '422', meaning: 'Validation error', tone: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200' },
  { code: '429', meaning: 'Rate limit', tone: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  { code: '500', meaning: 'Server error', tone: 'bg-red-100 text-red-800 border-red-200' },
];

const SECURITY_REQUIREMENTS = [
  'JWT access and refresh token rotation.',
  'Role-based and resource-level authorization.',
  'Password hashing using Argon2id.',
  'Rate limiting on login and OTP endpoints.',
  'Input validation and SQL injection protection.',
  'Secure file uploads with access controls.',
  'Audit logs for sensitive modifications.',
  'Idempotency keys for payment creation.',
  'Payment webhook signature verification.',
  'Encrypted backups and recovery testing.',
];

const DEVELOPMENT_PRIORITY = [
  'Authentication and employee roles.',
  'Consumer CRUD and centralized customer history.',
  'Lead management.',
  'Site survey.',
  'Solar calculation.',
  'Quotations.',
  'Projects and installation.',
  'Inventory.',
  'Payments and invoices.',
  'Subsidy.',
  'Service and warranty.',
  'Reports and notifications.',
];

const BACKEND_FOLDER_TREE = `solar-planner-backend/
│
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   │
│   ├── common/
│   │   ├── guards/
│   │   ├── decorators/
│   │   ├── filters/
│   │   ├── interceptors/
│   │   ├── middleware/
│   │   └── validators/
│   │
│   ├── config/
│   ├── database/
│   ├── auth/
│   ├── users/
│   ├── roles/
│   ├── consumers/
│   ├── leads/
│   ├── electricity/
│   ├── site-surveys/
│   ├── solar-designs/
│   ├── quotations/
│   ├── projects/
│   ├── installations/
│   ├── inventory/
│   ├── payments/
│   ├── invoices/
│   ├── subsidies/
│   ├── service-tickets/
│   ├── warranties/
│   ├── employees/
│   ├── notifications/
│   ├── analytics/
│   └── audit-logs/
│
├── prisma/
│   ├── schema.prisma
│   └── migrations/
│
├── test/
├── .env.example
├── package.json
└── README.md`;

const CREATE_CONSUMER_REQUEST = `{
  "name": "Rahul Sharma",
  "phone": "9876543210",
  "email": "rahul@example.com",
  "consumer_type": "residential",
  "address": {
    "city": "Jaipur",
    "state": "Rajasthan",
    "pincode": "302001"
  },
  "electricity": {
    "monthly_consumption": 350,
    "connection_type": "single_phase"
  }
}`;

const CREATE_CONSUMER_RESPONSE = `{
  "success": true,
  "message": "Consumer created successfully",
  "data": {
    "consumer_id": "CON-2026-0001",
    "name": "Rahul Sharma",
    "status": "active"
  }
}`;

const ERROR_RESPONSE_SAMPLE = `{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "phone",
      "message": "Invalid phone number"
    }
  ]
}`;

export default function ApiArchitectureView() {
  const [section, setSection] = useState<'endpoints' | 'system' | 'er' | 'payloads' | 'roadmap'>('endpoints');
  const [selectedCode, setSelectedCode] = useState<string>('ALL');
  const [methodFilter, setMethodFilter] = useState<'ALL' | HttpMethod>('ALL');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const totalEndpoints = useMemo(
    () => API_MODULES.reduce((acc, m) => acc + m.endpoints.length, 0),
    [],
  );

  const filteredModules = useMemo(() => {
    const q = query.trim().toLowerCase();
    return API_MODULES.filter((mod) => selectedCode === 'ALL' || mod.code === selectedCode)
      .map((mod) => ({
        ...mod,
        endpoints: mod.endpoints.filter((ep) => {
          const methodOk = methodFilter === 'ALL' || ep.method === methodFilter;
          const textOk =
            !q ||
            ep.path.toLowerCase().includes(q) ||
            ep.purpose.toLowerCase().includes(q) ||
            mod.title.toLowerCase().includes(q);
          return methodOk && textOk;
        }),
      }))
      .filter((mod) => mod.endpoints.length > 0);
  }, [selectedCode, methodFilter, query]);

  function handleCopy(id: string, text: string) {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    }
  }

  return (
    <div className="space-y-6">
      {/* Split Sakura & Lovely Hero Header */}
      <div className="grid lg:grid-cols-12 rounded-3xl overflow-hidden border border-rose-200/80 shadow-[0_12px_36px_-10px_rgba(244,114,182,0.18)] bg-white/85 backdrop-blur-md">
        <div className="lg:col-span-5 bg-gradient-to-br from-rose-100/85 via-pink-50/90 to-violet-100/80 p-6 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-rose-200/70 relative overflow-hidden">
          <div className="relative z-10 space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/90 border border-rose-200 px-3 py-1 text-[11px] font-semibold text-rose-700 shadow-sm">
              <Flower2 className="w-3.5 h-3.5 text-rose-500" /> Sakura Botanical API Blueprint
            </div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Solar Planner REST API Architecture
            </h2>
            <p className="text-xs text-slate-700 leading-relaxed">
              Complete modular monolith blueprint covering <strong>16 API domains (A–P)</strong>,{' '}
              <strong>{totalEndpoints} endpoints</strong>, relational ER modeling, security controls,
              and PostgreSQL delivery roadmap.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap gap-2 mt-5 text-[11px]">
            <span className="badge bg-white/90 border border-rose-200 text-rose-800">Node.js + NestJS</span>
            <span className="badge bg-white/90 border border-violet-200 text-violet-800">PostgreSQL + Redis</span>
            <span className="badge bg-white/90 border border-emerald-200 text-emerald-800">S3 + Worker</span>
            <a
              href="http://127.0.0.1:4000/api/docs"
              target="_blank"
              rel="noreferrer"
              className="badge bg-teal-600 text-white hover:bg-teal-700 transition inline-flex items-center gap-1"
            >
              Live Swagger Docs <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <div className="lg:col-span-7 p-6 bg-white/85 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
              REST API Base Configuration
            </span>
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  'base-headers',
                  'Base URL: https://api.solarplanner.com/api/v1\nContent-Type: application/json\nAuthorization: Bearer <access_token>\nAccept: application/json',
                )
              }
              className="btn-secondary text-xs py-1 px-2.5"
            >
              {copiedId === 'base-headers' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-rose-500" /> Copy Base Headers
                </>
              )}
            </button>
          </div>

          <pre className="rounded-2xl bg-gradient-to-br from-rose-50/70 via-white to-violet-50/60 border border-rose-200/70 p-4 text-xs font-mono text-slate-800 overflow-x-auto leading-relaxed">
{`Base URL: https://api.solarplanner.com/api/v1

Content-Type: application/json
Authorization: Bearer <access_token>
Accept: application/json`}
          </pre>

          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {[
              'RESTful resource naming',
              'JSON request & response',
              'UUID primary identifiers',
              'UTC timestamps',
              'Pagination on list APIs',
              'Validation & standardized errors',
              'Versioned APIs (/api/v1)',
            ].map((conv) => (
              <span
                key={conv}
                className="rounded-full bg-emerald-50/90 border border-emerald-200/80 px-2.5 py-0.5 text-emerald-800 font-medium"
              >
                {conv}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Section Navigation Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'endpoints', label: `API Endpoints (${totalEndpoints})`, icon: Server },
          { id: 'system', label: '1. System Architecture', icon: Layers },
          { id: 'er', label: '4. Database ER Diagram (16 Tables)', icon: Database },
          { id: 'payloads', label: '5–6. Payloads & HTTP Errors', icon: Sparkles },
          { id: 'roadmap', label: '7–9. Folder, Security & Roadmap', icon: ShieldCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id as any)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold border transition ${
                active
                  ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white border-rose-400 shadow-sm shadow-rose-200'
                  : 'bg-white/85 text-slate-700 border-rose-200/80 hover:bg-rose-50/70'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* SECTION: SYSTEM ARCHITECTURE */}
      {section === 'system' && (
        <div className="grid md:grid-cols-4 gap-4">
          <div className="card p-5 bg-gradient-to-br from-rose-50/90 to-white border-rose-200/80 space-y-2">
            <div className="text-[11px] font-bold uppercase text-rose-700">1. Frontend Layer</div>
            <div className="font-bold text-slate-900 text-sm">React.js / Next.js</div>
            <p className="text-xs text-slate-600">
              Admin Dashboard · Employee Portal · Consumer App
            </p>
          </div>
          <div className="card p-5 bg-gradient-to-br from-violet-50/90 to-white border-violet-200/80 space-y-2">
            <div className="text-[11px] font-bold uppercase text-violet-700">2. API Gateway</div>
            <div className="font-bold text-slate-900 text-sm">/api/v1</div>
            <p className="text-xs text-slate-600">
              REST API · Rate Limiting · Request Validation · JWT Auth
            </p>
          </div>
          <div className="card p-5 bg-gradient-to-br from-emerald-50/90 to-white border-emerald-200/80 space-y-2">
            <div className="text-[11px] font-bold uppercase text-emerald-700">3. Backend Services</div>
            <div className="font-bold text-slate-900 text-sm">Node.js + NestJS</div>
            <p className="text-xs text-slate-600">
              Auth · Consumers · Projects · Finance · Inventory · Service
            </p>
          </div>
          <div className="card p-5 bg-gradient-to-br from-amber-50/90 to-white border-amber-200/80 space-y-2">
            <div className="text-[11px] font-bold uppercase text-amber-700">4. Data & Async Layer</div>
            <div className="font-bold text-slate-900 text-sm">PostgreSQL · Redis · S3 · Worker</div>
            <p className="text-xs text-slate-600">
              Main DB (PostgreSQL), Cache/Queues (Redis), Documents (S3), Automation (Worker)
            </p>
          </div>
        </div>
      )}

      {/* SECTION: COMPLETE ENDPOINT EXPLORER (TWO-SIDED BOTANICAL + LOVELY PANEL) */}
      {section === 'endpoints' && (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Left Side: Floral Module Directory */}
          <div className="lg:col-span-4 rounded-2xl bg-gradient-to-b from-rose-50/90 via-pink-50/75 to-violet-50/85 border border-rose-200/80 p-4 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-rose-800 flex items-center gap-1.5">
                <Flower2 className="w-3.5 h-3.5 text-rose-500" /> Modules (A–P)
              </h3>
              <span className="badge bg-white/90 text-rose-700 border border-rose-200">
                {totalEndpoints} routes
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-rose-400 absolute left-3 top-2.5" />
              <input
                className="input-field pl-8 text-xs"
                placeholder="Search /consumers, PDF, OTP..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {(['ALL', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethodFilter(m)}
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border transition ${
                    methodFilter === m
                      ? 'bg-rose-500 text-white border-rose-500'
                      : 'bg-white/90 text-slate-600 border-rose-200 hover:bg-rose-50'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="space-y-1 max-h-[540px] overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => setSelectedCode('ALL')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                  selectedCode === 'ALL'
                    ? 'bg-white text-rose-900 border-rose-300 shadow-sm'
                    : 'bg-white/50 text-slate-700 border-transparent hover:bg-white/80'
                }`}
              >
                <span>All 16 API Modules</span>
                <span className="badge bg-rose-100 text-rose-800">{totalEndpoints}</span>
              </button>

              {API_MODULES.map((mod) => {
                const active = selectedCode === mod.code;
                return (
                  <button
                    key={mod.code}
                    type="button"
                    onClick={() => setSelectedCode(mod.code)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs border transition text-left ${
                      active
                        ? 'bg-white text-slate-900 border-rose-300 shadow-sm font-semibold'
                        : 'bg-white/45 text-slate-700 border-transparent hover:bg-white/80'
                    }`}
                  >
                    <span className="truncate">
                      <span className="font-bold text-rose-600 mr-1.5">{mod.code}.</span>
                      {mod.title}
                    </span>
                    <span className={`badge shrink-0 ml-2 ${mod.badgeClass}`}>{mod.endpoints.length}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Side: Lovely Glass Endpoint Reference */}
          <div className="lg:col-span-8 space-y-4">
            {filteredModules.length === 0 ? (
              <div className="card p-8 text-center text-sm text-slate-500">
                No endpoints matched your current filter. Try clearing the search or HTTP method filter.
              </div>
            ) : (
              filteredModules.map((mod) => (
                <div key={mod.code} className="card overflow-hidden">
                  <div className={`px-5 py-3.5 bg-gradient-to-r ${mod.accent} border-b flex flex-wrap items-center justify-between gap-2`}>
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {mod.code}. {mod.title}
                      </div>
                      <div className="text-[11px] font-mono text-slate-600">Base: {mod.base}</div>
                    </div>
                    <span className={`badge ${mod.badgeClass}`}>{mod.endpoints.length} endpoints</span>
                  </div>

                  <div className="divide-y divide-rose-100/80">
                    {mod.endpoints.map((ep) => (
                      <div
                        key={`${ep.method}-${ep.path}`}
                        className="px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 hover:bg-rose-50/40 transition text-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`inline-flex w-16 justify-center rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0 ${METHOD_BADGE[ep.method]}`}
                          >
                            {ep.method}
                          </span>
                          <code className="font-mono text-slate-900 font-medium break-all">{ep.path}</code>
                        </div>
                        <span className="text-slate-600">{ep.purpose}</span>
                      </div>
                    ))}
                  </div>

                  {mod.extras && (
                    <div className="px-5 py-3 bg-rose-50/40 border-t border-rose-100 space-y-1.5">
                      <div className="text-[11px] font-bold text-rose-800">{mod.extras.label}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {mod.extras.items.map((item) => (
                          <span
                            key={item}
                            className="rounded-lg bg-white border border-rose-200/80 px-2.5 py-1 text-[11px] font-mono text-slate-700"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SECTION: DATABASE ER DIAGRAM */}
      {section === 'er' && (
        <div className="space-y-4">
          <div className="card p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                <Workflow className="w-4 h-4 text-rose-500" /> PostgreSQL Relational Entity-Relationship Schema (16 Core Entities)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Centralized UUID foreign keys linking Leads, Consumers, Projects, Solar Designs, Quotations, Orders, Payments, Installations, Inventory & Service.
              </p>
            </div>
            <span className="badge bg-rose-100 text-rose-800">UUID PK + Foreign Keys</span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ER_ENTITIES.map((entity) => (
              <div
                key={entity.name}
                className={`rounded-2xl border bg-gradient-to-br ${entity.tone} p-4 shadow-sm space-y-2.5`}
              >
                <div className="font-bold text-xs tracking-wide text-slate-900 border-b border-black/10 pb-1.5">
                  {entity.name}
                </div>
                <div className="space-y-1">
                  {entity.fields.map((f) => (
                    <div key={f} className="text-[11px] font-mono text-slate-700">
                      {f}
                    </div>
                  ))}
                </div>
                <div className="pt-1.5 border-t border-black/10 flex flex-wrap gap-1">
                  {entity.relations.map((r) => (
                    <span
                      key={r}
                      className="rounded-md bg-white/85 border border-black/10 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION: PAYLOADS & ERRORS */}
      {section === 'payloads' && (
        <div className="grid lg:grid-cols-2 gap-5">
          <div className="card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">5. Example: POST /api/v1/consumers</h3>
              <button
                type="button"
                onClick={() => handleCopy('req-json', CREATE_CONSUMER_REQUEST)}
                className="btn-secondary text-xs py-1 px-2.5"
              >
                {copiedId === 'req-json' ? 'Copied!' : 'Copy Request'}
              </button>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-rose-700 mb-1">Request JSON</div>
              <pre className="rounded-xl bg-rose-50/50 border border-rose-200/70 p-3.5 text-xs font-mono text-slate-800 overflow-x-auto">
                {CREATE_CONSUMER_REQUEST}
              </pre>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-emerald-700 mb-1">Response JSON (201 Created)</div>
              <pre className="rounded-xl bg-emerald-50/50 border border-emerald-200/70 p-3.5 text-xs font-mono text-slate-800 overflow-x-auto">
                {CREATE_CONSUMER_RESPONSE}
              </pre>
            </div>
          </div>

          <div className="card p-5 space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">6. Standard Error Response & HTTP Status Codes</h3>
            <pre className="rounded-xl bg-rose-50/60 border border-rose-200 p-3.5 text-xs font-mono text-rose-900 overflow-x-auto">
              {ERROR_RESPONSE_SAMPLE}
            </pre>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {HTTP_STATUS_CODES.map((st) => (
                <div
                  key={st.code}
                  className={`rounded-xl border px-3 py-2 flex items-center justify-between ${st.tone}`}
                >
                  <span className="font-bold font-mono">{st.code}</span>
                  <span className="font-medium">{st.meaning}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION: FOLDER, SECURITY & ROADMAP */}
      {section === 'roadmap' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 card p-5 space-y-3">
            <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
              <FolderTree className="w-4 h-4 text-rose-500" /> 7. NestJS Backend Architecture
            </h3>
            <pre className="rounded-xl bg-gradient-to-br from-rose-50/60 to-violet-50/50 border border-rose-200/70 p-4 text-[11px] font-mono text-slate-800 overflow-x-auto leading-relaxed">
              {BACKEND_FOLDER_TREE}
            </pre>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="card p-5 space-y-3">
              <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                <Lock className="w-4 h-4 text-teal-600" /> 8. API Security Requirements
              </h3>
              <div className="grid sm:grid-cols-2 gap-2 text-xs">
                {SECURITY_REQUIREMENTS.map((req, idx) => (
                  <div
                    key={req}
                    className="rounded-xl bg-emerald-50/60 border border-emerald-200/70 px-3 py-2 text-slate-800 flex items-start gap-2"
                  >
                    <span className="font-bold text-emerald-700">{idx + 1}.</span>
                    <span>{req}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card p-5 space-y-3">
              <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                <Sparkles className="w-4 h-4 text-amber-500" /> 9. API Development Priority
              </h3>
              <div className="grid sm:grid-cols-3 gap-2 text-xs">
                {DEVELOPMENT_PRIORITY.map((step, idx) => (
                  <div
                    key={step}
                    className="rounded-xl bg-rose-50/55 border border-rose-200/70 px-3 py-2 text-slate-800"
                  >
                    <span className="font-bold text-rose-600 mr-1.5">{idx + 1}.</span>
                    {step}
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-gradient-to-r from-rose-50 via-violet-50 to-emerald-50 border border-rose-200/80 p-4 text-xs text-slate-700 space-y-1.5">
                <div className="font-bold text-slate-900">Architectural Recommendation</div>
                <p>
                  Build initially as a <strong>modular monolith</strong> using <strong>NestJS and PostgreSQL</strong> with clear internal module boundaries, then deliver the complete PostgreSQL schema (<code>prisma/schema.prisma</code>) with tables, indexes, constraints, and migrations.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
