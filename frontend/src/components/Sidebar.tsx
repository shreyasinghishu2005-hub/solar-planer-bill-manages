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
    <aside className="w-64 bg-white text-zinc-800 flex flex-col shrink-0 min-h-screen border-r border-zinc-200">
      <div className="p-4 border-b border-zinc-200 flex items-center gap-2.5">
        <div className="p-2 rounded-md bg-blue-700 text-white">
          <Sun className="w-5 h-5" />
        </div>
        <div>
          <div className="font-bold text-sm text-zinc-900 tracking-tight">Solar Planner</div>
          <div className="text-[11px] text-zinc-500 font-medium">Solar ERP + Billing</div>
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
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition ${
                active
                  ? 'bg-blue-50 text-blue-800 font-semibold border-l-2 border-blue-700'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-700' : 'text-zinc-500'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-zinc-200 bg-zinc-50 space-y-2">
        <div className="text-xs">
          <div className="font-semibold text-zinc-900 truncate">{user.name}</div>
          <div className="text-[11px] text-zinc-500">{user.role}</div>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-1.5 rounded-md border border-zinc-300 bg-white hover:bg-zinc-100 py-1.5 text-xs text-zinc-700 transition"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </div>
    </aside>
  );
}
