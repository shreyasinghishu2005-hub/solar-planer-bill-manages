'use client';

import React from 'react';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  Compass,
  Calculator,
  FileText,
  ShoppingBag,
  Wrench,
  Package,
  CreditCard,
  Landmark,
  ShieldAlert,
  UsersRound,
  BarChart3,
  Settings,
  Sun,
  LogOut,
} from 'lucide-react';
import { StoredSessionUser } from '@/lib/api';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const DASHBOARD_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview Dashboard', icon: LayoutDashboard },
  { id: 'consumers', label: 'Consumer Management', icon: Users },
  { id: 'leads', label: 'Lead & Enquiry Management', icon: UserPlus },
  { id: 'surveys', label: 'Site Survey Management', icon: Compass },
  { id: 'calculator', label: 'Solar System Planning', icon: Calculator },
  { id: 'quotations', label: 'Quotation & Proposal', icon: FileText },
  { id: 'orders', label: 'Orders & Contracts', icon: ShoppingBag },
  { id: 'installations', label: 'Installation Management', icon: Wrench },
  { id: 'inventory', label: 'Inventory & Products', icon: Package },
  { id: 'finance', label: 'Payments & Accounting', icon: CreditCard },
  { id: 'subsidies', label: 'Subsidy & Govt Schemes', icon: Landmark },
  { id: 'service', label: 'Service & Maintenance', icon: ShieldAlert },
  { id: 'employees', label: 'Employee & Team Mgmt', icon: UsersRound },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings & Access Control', icon: Settings },
];

interface Props {
  activeTab: string;
  onSelect: (id: string) => void;
  allowedModules: string[];
  user: StoredSessionUser;
  onLogout: () => void;
}

export default function Sidebar({ activeTab, onSelect, allowedModules, user, onLogout }: Props) {
  const visibleItems =
    user.role === 'SUPER_ADMIN'
      ? DASHBOARD_NAV
      : DASHBOARD_NAV.filter((item) => allowedModules.includes(item.id));

  return (
    <aside className="w-64 bg-slate-950 text-slate-100 flex flex-col shrink-0 min-h-screen border-r border-slate-800">
      <div className="p-4 border-b border-slate-800 flex items-center gap-2.5">
        <div className="p-2 rounded-lg bg-amber-500 text-slate-950">
          <Sun className="w-5 h-5" />
        </div>
        <div>
          <div className="font-bold text-sm tracking-tight">Solar Planner</div>
          <div className="text-[11px] text-amber-300 font-medium">Central Solar ERP + CRM</div>
        </div>
      </div>

      <nav className="flex-1 p-2.5 space-y-0.5 overflow-y-auto">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelect(item.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                active
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800 space-y-2">
        <div className="text-xs">
          <div className="font-semibold text-white truncate">{user.name}</div>
          <div className="text-[11px] text-amber-300">{user.role}</div>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 py-1.5 text-xs text-slate-200 transition"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </div>
    </aside>
  );
}
