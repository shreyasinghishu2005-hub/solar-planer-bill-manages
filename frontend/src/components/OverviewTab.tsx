'use client';

import React from 'react';
import { Users, FolderKanban, IndianRupee, Wrench, Bell, ArrowRight, Flower2, Network } from 'lucide-react';
import { formatInr } from '@/lib/api';

const JOURNEY_STAGES = [
  { key: 'LEAD', color: 'bg-rose-50/85 border-rose-200/80 text-rose-900' },
  { key: 'REGISTERED', color: 'bg-pink-50/85 border-pink-200/80 text-pink-900' },
  { key: 'SITE_SURVEY', color: 'bg-teal-50/85 border-teal-200/80 text-teal-900' },
  { key: 'SOLAR_PLANNING', color: 'bg-amber-50/85 border-amber-200/80 text-amber-900' },
  { key: 'QUOTATION', color: 'bg-indigo-50/85 border-indigo-200/80 text-indigo-900' },
  { key: 'ORDER_CONFIRMED', color: 'bg-violet-50/85 border-violet-200/80 text-violet-900' },
  { key: 'INSTALLATION', color: 'bg-orange-50/85 border-orange-200/80 text-orange-900' },
  { key: 'COMMISSIONING', color: 'bg-fuchsia-50/85 border-fuchsia-200/80 text-fuchsia-900' },
  { key: 'AFTER_SALES', color: 'bg-emerald-50/85 border-emerald-200/80 text-emerald-900' },
];

export default function OverviewTab({
  overview,
  onNavigate,
}: {
  overview: any;
  onNavigate: (tab: string) => void;
}) {
  if (!overview) return <div className="text-sm text-stone-500">Loading live overview...</div>;
  const { cards, workflowPipeline, recentNotifications } = overview;

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => onNavigate('consumers')}
          className="card p-5 text-left bg-gradient-to-br from-white/90 to-rose-50/85 border-rose-200/80 hover:border-rose-300 transition"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-rose-800">
            <span>CONSUMERS (ALL)</span>
            <span className="p-1.5 rounded-lg bg-rose-100 text-rose-700"><Users className="w-4 h-4" /></span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{cards.consumers.total}</div>
          <div className="text-xs text-emerald-700 mt-1">
            {cards.consumers.active} Active · Centralized Customer DB
          </div>
        </button>

        <button
          onClick={() => onNavigate('installations')}
          className="card p-5 text-left bg-gradient-to-br from-white/90 to-amber-50/85 border-amber-200/80 hover:border-amber-300 transition"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-amber-800">
            <span>PROJECTS (LIVE)</span>
            <span className="p-1.5 rounded-lg bg-amber-100 text-amber-700"><FolderKanban className="w-4 h-4" /></span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{cards.projects.live} Live / {cards.projects.total}</div>
          <div className="text-xs text-stone-600 mt-1">
            {cards.projects.totalCapacityKw} kW Total Pipeline
          </div>
        </button>

        <button
          onClick={() => onNavigate('finance')}
          className="card p-5 text-left bg-gradient-to-br from-white/90 to-emerald-50/85 border-emerald-200/80 hover:border-emerald-300 transition"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
            <span>FINANCE (LIVE)</span>
            <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700"><IndianRupee className="w-4 h-4" /></span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{formatInr(cards.finance.revenue)}</div>
          <div className="text-xs text-stone-600 mt-1">
            Profit {formatInr(cards.finance.profit)} · Due {formatInr(cards.finance.pendingReceivables)}
          </div>
        </button>

        <button
          onClick={() => onNavigate('service')}
          className="card p-5 text-left bg-gradient-to-br from-white/90 to-violet-50/85 border-violet-200/80 hover:border-violet-300 transition"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-violet-800">
            <span>SERVICE & ALERTS (LIVE)</span>
            <span className="p-1.5 rounded-lg bg-violet-100 text-violet-700"><Wrench className="w-4 h-4" /></span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{cards.service.openComplaints} Open</div>
          <div className="text-xs text-stone-600 mt-1">
            {cards.service.lowStockAlerts} Low-Stock Alerts · {cards.service.subsidyApplications} Subsidies
          </div>
        </button>
      </div>

      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
            <Flower2 className="w-4 h-4 text-rose-500" /> 9-Stage Consumer Journey & Project Workflow
          </h3>
          <button
            onClick={() => onNavigate('api-architecture')}
            className="text-xs text-rose-700 font-semibold inline-flex items-center gap-1 hover:underline"
          >
            <Network className="w-3.5 h-3.5" /> View REST API Architecture
          </button>
        </div>
        <div className="grid grid-cols-3 md:grid-cols-9 gap-2">
          {JOURNEY_STAGES.map((stage, idx) => (
            <div key={stage.key} className={`rounded-xl border p-2.5 text-center ${stage.color}`}>
              <div className="text-[10px] font-bold opacity-65">STAGE {idx + 1}</div>
              <div className="text-[11px] font-semibold mt-0.5 truncate" title={stage.key}>
                {stage.key.replace('_', ' ')}
              </div>
              <div className="text-lg font-bold mt-1">{workflowPipeline[stage.key] || 0}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <Bell className="w-4 h-4 text-teal-600" /> Automation & System Notifications
          </h3>
          <button onClick={() => onNavigate('settings')} className="text-xs text-teal-700 font-semibold inline-flex items-center gap-1">
            Audit Logs <ArrowRight className="w-3 h-3" />
          </button>
        </div>
        <div className="divide-y divide-stone-100">
          {(recentNotifications || []).map((n: any) => (
            <div key={n.id} className="py-2.5 flex items-start justify-between gap-4 text-xs">
              <div>
                <span className="font-semibold text-slate-900">{n.title}</span>
                <p className="text-stone-600">{n.message}</p>
              </div>
              <span className="badge bg-violet-100 text-violet-800 shrink-0">{n.eventType}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
