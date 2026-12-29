'use client';

import React from 'react';
import { Users, FolderKanban, IndianRupee, Wrench, Bell, ArrowRight } from 'lucide-react';
import { formatInr } from '@/lib/api';

const JOURNEY_ORDER = [
  'LEAD',
  'REGISTERED',
  'SITE_SURVEY',
  'SOLAR_PLANNING',
  'QUOTATION',
  'ORDER_CONFIRMED',
  'INSTALLATION',
  'COMMISSIONING',
  'AFTER_SALES',
];

export default function OverviewTab({
  overview,
  onNavigate,
}: {
  overview: any;
  onNavigate: (tab: string) => void;
}) {
  if (!overview) return <div className="text-sm text-zinc-500">Loading live overview...</div>;
  const { cards, workflowPipeline, recentNotifications } = overview;

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button onClick={() => onNavigate('consumers')} className="card p-5 text-left hover:border-blue-400 transition">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            <span>CONSUMERS (ALL)</span>
            <Users className="w-4 h-4 text-blue-700" />
          </div>
          <div className="text-2xl font-bold text-zinc-900 mt-2">{cards.consumers.total}</div>
          <div className="text-xs text-emerald-700 mt-1">
            {cards.consumers.active} Active · Centralized Customer DB
          </div>
        </button>

        <button onClick={() => onNavigate('installations')} className="card p-5 text-left hover:border-blue-400 transition">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            <span>PROJECTS (LIVE)</span>
            <FolderKanban className="w-4 h-4 text-blue-700" />
          </div>
          <div className="text-2xl font-bold text-zinc-900 mt-2">{cards.projects.live} Live / {cards.projects.total}</div>
          <div className="text-xs text-zinc-600 mt-1">
            {cards.projects.totalCapacityKw} kW Total Pipeline
          </div>
        </button>

        <button onClick={() => onNavigate('finance')} className="card p-5 text-left hover:border-blue-400 transition">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            <span>FINANCE (LIVE)</span>
            <IndianRupee className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-2xl font-bold text-zinc-900 mt-2">{formatInr(cards.finance.revenue)}</div>
          <div className="text-xs text-zinc-600 mt-1">
            Profit {formatInr(cards.finance.profit)} · Due {formatInr(cards.finance.pendingReceivables)}
          </div>
        </button>

        <button onClick={() => onNavigate('service')} className="card p-5 text-left hover:border-blue-400 transition">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            <span>SERVICE & ALERTS (LIVE)</span>
            <Wrench className="w-4 h-4 text-red-700" />
          </div>
          <div className="text-2xl font-bold text-zinc-900 mt-2">{cards.service.openComplaints} Open</div>
          <div className="text-xs text-zinc-600 mt-1">
            {cards.service.lowStockAlerts} Low-Stock Alerts · {cards.service.subsidyApplications} Subsidies
          </div>
        </button>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-zinc-900">9-Stage Consumer Journey & Project Workflow</h3>
          <span className="text-xs text-zinc-500">
            One Consumer ID → Multiple Projects → Complete Financial & Service History
          </span>
        </div>
        <div className="grid grid-cols-3 md:grid-cols-9 gap-2">
          {JOURNEY_ORDER.map((stage, idx) => (
            <div key={stage} className="rounded-md border border-zinc-200 bg-zinc-50 p-2.5 text-center">
              <div className="text-[10px] font-bold text-zinc-400">STAGE {idx + 1}</div>
              <div className="text-[11px] font-semibold text-zinc-800 mt-0.5 truncate" title={stage}>
                {stage.replace('_', ' ')}
              </div>
              <div className="text-lg font-bold text-blue-700 mt-1">{workflowPipeline[stage] || 0}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-zinc-900 flex items-center gap-2">
            <Bell className="w-4 h-4 text-blue-700" /> Automation & System Notifications
          </h3>
          <button onClick={() => onNavigate('settings')} className="text-xs text-blue-700 font-semibold inline-flex items-center gap-1">
            Audit Logs <ArrowRight className="w-3 h-3" />
          </button>
        </div>
        <div className="divide-y divide-zinc-100">
          {(recentNotifications || []).map((n: any) => (
            <div key={n.id} className="py-2.5 flex items-start justify-between gap-4 text-xs">
              <div>
                <span className="font-semibold text-zinc-900">{n.title}</span>
                <p className="text-zinc-600">{n.message}</p>
              </div>
              <span className="badge bg-zinc-100 text-zinc-700 shrink-0">{n.eventType}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
