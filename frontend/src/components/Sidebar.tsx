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
  iconColor: string;
  activeBg: string;
}

export const DASHBOARD_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview Dashboard', icon: LayoutDashboard, iconColor: 'text-teal-600', activeBg: 'bg-teal-50 text-teal-900 border-teal-200' },
  { id: 'consumers', label: 'Consumer Management', icon: Users, iconColor: 'text-sky-600', activeBg: 'bg-sky-50 text-sky-900 border-sky-200' },
  { id: 'leads', label: 'Lead & Enquiry Management', icon: UserPlus, iconColor: 'text-violet-600', activeBg: 'bg-violet-50 text-violet-900 border-violet-200' },
  { id: 'surveys', label: 'Site Survey Management', icon: Compass, iconColor: 'text-cyan-600', activeBg: 'bg-cyan-50 text-cyan-900 border-cyan-200' },
  { id: 'calculator', label: 'Solar System Planning', icon: Calculator, iconColor: 'text-amber-600', activeBg: 'bg-amber-50 text-amber-900 border-amber-200' },
  { id: 'quotations', label: 'Quotation & Proposal', icon: FileText, iconColor: 'text-indigo-600', activeBg: 'bg-indigo-50 text-indigo-900 border-indigo-200' },
  { id: 'orders', label: 'Orders & Contracts', icon: ShoppingBag, iconColor: 'text-purple-600', activeBg: 'bg-purple-50 text-purple-900 border-purple-200' },
  { id: 'installations', label: 'Installation Management', icon: Wrench, iconColor: 'text-orange-600', activeBg: 'bg-orange-50 text-orange-900 border-orange-200' },
  { id: 'inventory', label: 'Inventory & Products', icon: Package, iconColor: 'text-lime-700', activeBg: 'bg-lime-50 text-lime-900 border-lime-200' },
  { id: 'finance', label: 'Payments & Accounting', icon: CreditCard, iconColor: 'text-emerald-600', activeBg: 'bg-emerald-50 text-emerald-900 border-emerald-200' },
  { id: 'subsidies', label: 'Subsidy & Govt Schemes', icon: Landmark, iconColor: 'text-yellow-700', activeBg: 'bg-yellow-50 text-yellow-900 border-yellow-200' },
  { id: 'service', label: 'Service & Maintenance', icon: ShieldAlert, iconColor: 'text-rose-600', activeBg: 'bg-rose-50 text-rose-900 border-rose-200' },
  { id: 'employees', label: 'Employee & Team Mgmt', icon: UsersRound, iconColor: 'text-blue-600', activeBg: 'bg-blue-50 text-blue-900 border-blue-200' },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3, iconColor: 'text-fuchsia-600', activeBg: 'bg-fuchsia-50 text-fuchsia-900 border-fuchsia-200' },
  { id: 'settings', label: 'Settings & Access Control', icon: Settings, iconColor: 'text-stone-600', activeBg: 'bg-stone-100 text-stone-900 border-stone-300' },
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
    <aside className="w-64 bg-white/95 text-slate-800 flex flex-col shrink-0 min-h-screen border-r border-stone-200">
      <div className="p-4 border-b border-stone-200 bg-gradient-to-r from-sky-50/70 via-emerald-50/60 to-amber-50/70 flex items-center gap-2.5">
        <div className="p-2 rounded-xl bg-gradient-to-br from-teal-600 via-emerald-500 to-amber-400 text-white shadow-sm">
          <Sun className="w-5 h-5" />
        </div>
        <div>
          <div className="font-bold text-sm text-slate-900 tracking-tight">Solar Planner</div>
          <div className="text-[11px] text-teal-700 font-medium">Solar ERP + Billing</div>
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
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium border transition ${
                active
                  ? `${item.activeBg} font-semibold shadow-sm`
                  : 'border-transparent text-slate-600 hover:bg-stone-100/70 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${item.iconColor}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-stone-200 bg-gradient-to-r from-stone-50 to-teal-50/40 space-y-2">
        <div className="text-xs">
          <div className="font-semibold text-slate-900 truncate">{user.name}</div>
          <div className="text-[11px] text-teal-700 font-medium">{user.role}</div>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 py-1.5 text-xs text-stone-700 transition"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </div>
    </aside>
  );
}
