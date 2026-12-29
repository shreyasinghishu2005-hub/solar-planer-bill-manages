export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  SALES_MANAGER: 'SALES_MANAGER',
  SALES_EXECUTIVE: 'SALES_EXECUTIVE',
  SURVEY_ENGINEER: 'SURVEY_ENGINEER',
  PROJECT_MANAGER: 'PROJECT_MANAGER',
  INSTALLATION_TEAM: 'INSTALLATION_TEAM',
  ACCOUNTANT: 'ACCOUNTANT',
  SERVICE_MANAGER: 'SERVICE_MANAGER',
  CONSUMER: 'CONSUMER',
} as const;

export type AppRole = (typeof ROLES)[keyof typeof ROLES];

export const STAFF_ROLES: AppRole[] = [
  ROLES.SUPER_ADMIN,
  ROLES.ADMIN,
  ROLES.SALES_MANAGER,
  ROLES.SALES_EXECUTIVE,
  ROLES.SURVEY_ENGINEER,
  ROLES.PROJECT_MANAGER,
  ROLES.INSTALLATION_TEAM,
  ROLES.ACCOUNTANT,
  ROLES.SERVICE_MANAGER,
];

export interface RoleMatrixEntry {
  role: AppRole;
  title: string;
  description: string;
  modules: string[];
}

export const ROLE_PERMISSION_MATRIX: RoleMatrixEntry[] = [
  {
    role: ROLES.SUPER_ADMIN,
    title: 'Super Admin',
    description: 'Complete system access across all branches, finances, employees, RBAC, and audit logs.',
    modules: ['overview', 'consumers', 'leads', 'surveys', 'calculator', 'quotations', 'orders', 'installations', 'inventory', 'finance', 'subsidies', 'service', 'employees', 'reports', 'settings'],
  },
  {
    role: ROLES.ADMIN,
    title: 'Admin',
    description: 'Full business operations, consumer database, projects, inventory, subsidies, and reporting.',
    modules: ['overview', 'consumers', 'leads', 'surveys', 'calculator', 'quotations', 'orders', 'installations', 'inventory', 'finance', 'subsidies', 'service', 'employees', 'reports', 'settings'],
  },
  {
    role: ROLES.SALES_MANAGER,
    title: 'Sales Manager',
    description: 'Manage leads, all consumer profiles, solar quotes, orders, and sales analytics.',
    modules: ['overview', 'consumers', 'leads', 'calculator', 'quotations', 'orders', 'reports'],
  },
  {
    role: ROLES.SALES_EXECUTIVE,
    title: 'Sales Executive',
    description: 'Handle assigned leads, consumer onboarding, communication logs, and draft quotations.',
    modules: ['overview', 'consumers', 'leads', 'calculator', 'quotations'],
  },
  {
    role: ROLES.SURVEY_ENGINEER,
    title: 'Survey Engineer',
    description: 'Record site surveys, roof measurements, shadow analysis, GPS, and solar engineering designs.',
    modules: ['overview', 'consumers', 'surveys', 'calculator'],
  },
  {
    role: ROLES.PROJECT_MANAGER,
    title: 'Project Manager',
    description: 'Coordinate installations, technician teams, material allocations, QA checklists, and subsidies.',
    modules: ['overview', 'consumers', 'orders', 'installations', 'inventory', 'subsidies', 'reports'],
  },
  {
    role: ROLES.INSTALLATION_TEAM,
    title: 'Installation Team',
    description: 'Execute assigned installation schedules, site photos, QA checklists, and commissioning.',
    modules: ['overview', 'installations', 'service'],
  },
  {
    role: ROLES.ACCOUNTANT,
    title: 'Accountant',
    description: 'Manage payments, invoices, GST records, project expenses, refunds, and subsidy disbursements.',
    modules: ['overview', 'consumers', 'orders', 'finance', 'subsidies', 'reports'],
  },
  {
    role: ROLES.SERVICE_MANAGER,
    title: 'Service Manager',
    description: 'Manage complaints, technician visits, warranties, AMC contracts, and preventive maintenance.',
    modules: ['overview', 'consumers', 'service', 'reports'],
  },
  {
    role: ROLES.CONSUMER,
    title: 'Consumer',
    description: 'Isolated portal access to own projects, quotations, invoices, generation, warranties, and tickets.',
    modules: ['portal'],
  },
];
