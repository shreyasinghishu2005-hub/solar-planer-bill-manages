'use client';

import React, { useEffect, useState } from 'react';
import { ShieldAlert, UsersRound, BarChart3, Settings, Lock, CalendarClock, BellRing, KeyRound } from 'lucide-react';
import { apiRequest, formatInr } from '@/lib/api';

export default function ServiceAndAdminTab({
  mode,
  consumers,
  projects,
  tickets,
  warranties,
  amcContracts,
  employees,
  branches,
  analytics,
  rolesMatrix,
  auditLogs,
  onReload,
}: {
  mode: 'service' | 'employees' | 'reports' | 'settings';
  consumers: any[];
  projects: any[];
  tickets: any[];
  warranties: any[];
  amcContracts: any[];
  employees: any[];
  branches: any[];
  analytics: any;
  rolesMatrix: any[];
  auditLogs: any[];
  onReload: () => void;
}) {
  const [msg, setMsg] = useState('');
  const [visits, setVisits] = useState<any[]>([]);
  const [visitForm, setVisitForm] = useState({ projectId: projects[0]?.id || '', scheduledDate: '2027-01-10', notes: '' });
  const [sessions, setSessions] = useState<any[]>([]);
  const [prefs, setPrefs] = useState<any>(null);
  const [tForm, setTForm] = useState({
    consumerId: consumers[0]?.id || '',
    projectId: projects[0]?.id || '',
    category: 'INVERTER_FAULT',
    priority: 'HIGH',
    description: '',
  });
  const [empForm, setEmpForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: 'Password@123',
    role: 'SALES_EXECUTIVE',
    branchId: branches[0]?.id || '',
  });

  async function createTicket(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiRequest<any>('/service/tickets', {
      method: 'POST',
      body: JSON.stringify({
        ...tForm,
        consumerId: tForm.consumerId || consumers[0]?.id,
        projectId: tForm.projectId || projects[0]?.id,
      }),
    });
    setMsg(`Created Service Ticket ${res.ticketNumber}`);
    setTForm({ ...tForm, description: '' });
    onReload();
  }

  async function resolveTicket(id: string) {
    await apiRequest(`/service/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'RESOLVED',
        resolutionNotes: 'Inspected inverter, tightened DC MC4 lugs, verified yield normal.',
      }),
    });
    onReload();
  }

  async function createEmployee(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiRequest<any>('/access/employees', {
      method: 'POST',
      body: JSON.stringify({
        ...empForm,
        branchId: empForm.branchId || branches[0]?.id,
      }),
    });
    setMsg(`Created Staff Member ${res.employeeCode} (${res.role})`);
    setEmpForm({ ...empForm, name: '', email: '', phone: '' });
    onReload();
  }

  useEffect(() => {
    if (mode === 'service') {
      apiRequest<any[]>('/v1/maintenance-visits').then(setVisits).catch(() => {});
    }
    if (mode === 'settings') {
      apiRequest<any[]>('/v1/auth/sessions').then(setSessions).catch(() => {});
      apiRequest<any>('/v1/notifications/preferences').then(setPrefs).catch(() => {});
    }
  }, [mode]);

  async function scheduleVisit(e: React.FormEvent) {
    e.preventDefault();
    const pid = visitForm.projectId || projects[0]?.id;
    if (!pid) return;
    await apiRequest('/v1/maintenance-visits', {
      method: 'POST',
      body: JSON.stringify({ ...visitForm, projectId: pid }),
    });
    setVisitForm({ ...visitForm, notes: '' });
    setMsg('Preventive maintenance visit scheduled.');
    apiRequest<any[]>('/v1/maintenance-visits').then(setVisits).catch(() => {});
  }

  async function revokeSession(sessionId: string) {
    await apiRequest(`/v1/auth/sessions/${sessionId}`, { method: 'DELETE' });
    setMsg('Session revoked.');
    apiRequest<any[]>('/v1/auth/sessions').then(setSessions).catch(() => {});
  }

  async function togglePref(field: string, val: boolean) {
    const updated = await apiRequest<any>('/v1/notifications/preferences', {
      method: 'PUT',
      body: JSON.stringify({ [field]: val }),
    });
    setPrefs(updated);
    setMsg('Notification preferences updated.');
  }

  if (mode === 'service') {
    return (
      <div className="space-y-5">
        {msg && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">{msg}</div>}
        <form onSubmit={createTicket} className="card p-4 space-y-3 text-xs">
          <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-rose-600" /> Register Service / Maintenance Ticket
          </h3>
          <div className="grid sm:grid-cols-4 gap-2">
            <select className="input-field" value={tForm.consumerId || consumers[0]?.id} onChange={(e) => setTForm({ ...tForm, consumerId: e.target.value })}>
              {consumers.map((c) => (
                <option key={c.id} value={c.id}>{c.consumerCode} — {c.name}</option>
              ))}
            </select>
            <select className="input-field" value={tForm.category} onChange={(e) => setTForm({ ...tForm, category: e.target.value })}>
              <option value="INVERTER_FAULT">Inverter Fault</option>
              <option value="LOW_GENERATION">Low Generation</option>
              <option value="CLEANING">Preventive Cleaning</option>
              <option value="NET_METER">Net Meter</option>
            </select>
            <select className="input-field" value={tForm.priority} onChange={(e) => setTForm({ ...tForm, priority: e.target.value })}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
            <button type="submit" className="btn-primary text-xs">Create Ticket</button>
            <input className="input-field sm:col-span-4" placeholder="Complaint / maintenance description*" value={tForm.description} onChange={(e) => setTForm({ ...tForm, description: e.target.value })} required />
          </div>
        </form>

        <div className="card overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b text-slate-500">
              <tr>
                <th className="p-3 text-left">Ticket</th>
                <th className="p-3 text-left">Consumer</th>
                <th className="p-3 text-left">Category & Priority</th>
                <th className="p-3 text-left">Description</th>
                <th className="p-3 text-left">Status / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tickets.map((t) => (
                <tr key={t.id}>
                  <td className="p-3 font-bold text-rose-700">{t.ticketNumber}</td>
                  <td className="p-3">{t.consumer?.name} ({t.consumer?.consumerCode})</td>
                  <td className="p-3">{t.category} · <strong>{t.priority}</strong></td>
                  <td className="p-3 text-slate-600">{t.description}</td>
                  <td className="p-3 space-x-2">
                    <span className="badge bg-slate-100 text-slate-800">{t.status}</span>
                    {t.status !== 'RESOLVED' && t.status !== 'CLOSED' && (
                      <button onClick={() => resolveTicket(t.id)} className="rounded bg-emerald-600 text-white px-2 py-1 text-[11px]">
                        Mark Resolved
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid md:grid-cols-2 gap-4 text-xs">
          <div className="card p-4">
            <h4 className="font-bold text-slate-900 mb-2">Active Warranties ({warranties.length})</h4>
            {warranties.map((w) => (
              <div key={w.id} className="border-b py-1.5 flex justify-between">
                <span><strong>{w.itemType}</strong> · {w.consumer?.name} ({w.brandOrModel})</span>
                <span className="text-emerald-700 font-semibold">Exp {w.expiryDate?.slice(0, 10)}</span>
              </div>
            ))}
          </div>
          <div className="card p-4">
            <h4 className="font-bold text-slate-900 mb-2">AMC Contracts ({amcContracts.length})</h4>
            {amcContracts.map((a) => (
              <div key={a.id} className="border-b py-1.5 flex justify-between">
                <span><strong>{a.contractCode}</strong> · {a.consumer?.name} ({a.visitsPerYear} visits/yr)</span>
                <span className="font-semibold">{formatInr(a.annualFee)}/yr</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-4 space-y-3 text-xs">
          <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
            <CalendarClock className="w-4 h-4 text-rose-500" /> Schedule Preventive Maintenance Visits ({visits.length})
          </h4>
          <form onSubmit={scheduleVisit} className="grid sm:grid-cols-4 gap-2">
            <select className="input-field" value={visitForm.projectId || projects[0]?.id} onChange={(e) => setVisitForm({ ...visitForm, projectId: e.target.value })}>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.projectCode} — {p.consumer?.name}</option>
              ))}
            </select>
            <input type="date" className="input-field" value={visitForm.scheduledDate} onChange={(e) => setVisitForm({ ...visitForm, scheduledDate: e.target.value })} required />
            <input className="input-field" placeholder="Visit Notes" value={visitForm.notes} onChange={(e) => setVisitForm({ ...visitForm, notes: e.target.value })} />
            <button type="submit" className="btn-primary text-xs">Schedule Visit</button>
          </form>
          {visits.length > 0 && (
            <div className="grid sm:grid-cols-2 gap-2">
              {visits.map((v) => (
                <div key={v.id} className="rounded-xl bg-rose-50/50 border border-rose-200/70 p-2.5 flex justify-between">
                  <div>
                    <div className="font-bold text-rose-700">{v.visitCode} · {v.project?.projectCode}</div>
                    <div className="text-slate-600">{v.consumer?.name} · {v.scheduledDate?.slice(0, 10)}</div>
                  </div>
                  <span className="badge bg-white border border-rose-200 text-slate-700 h-fit">{v.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (mode === 'employees') {
    return (
      <div className="space-y-5">
        {msg && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">{msg}</div>}
        <form onSubmit={createEmployee} className="card p-4 space-y-3 text-xs">
          <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
            <UsersRound className="w-4 h-4 text-sky-600" /> Add Employee with Role-Based Access
          </h3>
          <div className="grid sm:grid-cols-3 gap-2">
            <input className="input-field" placeholder="Full Name*" value={empForm.name} onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })} required />
            <input type="email" className="input-field" placeholder="Work Email*" value={empForm.email} onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })} required />
            <input className="input-field" placeholder="Phone*" value={empForm.phone} onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })} required />
            <select className="input-field" value={empForm.role} onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })}>
              <option value="ADMIN">Admin</option>
              <option value="SALES_MANAGER">Sales Manager</option>
              <option value="SALES_EXECUTIVE">Sales Executive</option>
              <option value="SURVEY_ENGINEER">Survey Engineer</option>
              <option value="PROJECT_MANAGER">Project Manager</option>
              <option value="INSTALLATION_TEAM">Installation Team</option>
              <option value="ACCOUNTANT">Accountant</option>
              <option value="SERVICE_MANAGER">Service Manager</option>
            </select>
            <select className="input-field" value={empForm.branchId || branches[0]?.id} onChange={(e) => setEmpForm({ ...empForm, branchId: e.target.value })}>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>{b.code} — {b.name}</option>
              ))}
            </select>
            <button type="submit" className="btn-primary text-xs">Create Employee</button>
          </div>
        </form>

        <div className="card overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b text-slate-500">
              <tr>
                <th className="p-3 text-left">Emp Code</th>
                <th className="p-3 text-left">Name & Contact</th>
                <th className="p-3 text-left">Role</th>
                <th className="p-3 text-left">Branch</th>
                <th className="p-3 text-left">MFA & Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.map((e) => (
                <tr key={e.id}>
                  <td className="p-3 font-bold text-sky-700">{e.employeeCode}</td>
                  <td className="p-3">
                    <div className="font-semibold">{e.name}</div>
                    <div className="text-stone-500">{e.email} · {e.phone}</div>
                  </td>
                  <td className="p-3"><span className="badge bg-violet-100 text-violet-900">{e.role}</span></td>
                  <td className="p-3">{e.branch?.name}</td>
                  <td className="p-3">{e.mfaEnabled ? 'MFA On' : 'MFA Off'} · {e.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === 'reports') {
    if (!analytics) return <div className="text-sm text-slate-500">Loading analytics...</div>;
    return (
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
        <div className="card p-4 space-y-2">
          <h4 className="font-bold text-slate-900 flex items-center gap-1.5"><BarChart3 className="w-4 h-4 text-sky-600" /> Consumer Reports</h4>
          <div>Total Consumers: <strong>{analytics.consumerReports.total}</strong></div>
          <div>Active / Inactive: <strong>{analytics.consumerReports.active} / {analytics.consumerReports.inactive}</strong></div>
          <div className="text-slate-600">Breakdown: {JSON.stringify(analytics.consumerReports.byType)}</div>
        </div>
        <div className="card p-4 space-y-2">
          <h4 className="font-bold text-slate-900">Project Reports</h4>
          <div>Pending: <strong>{analytics.projectReports.pending}</strong></div>
          <div>Ongoing: <strong>{analytics.projectReports.ongoing}</strong></div>
          <div>Completed (After-Sales): <strong>{analytics.projectReports.completed}</strong></div>
        </div>
        <div className="card p-4 space-y-2">
          <h4 className="font-bold text-slate-900">Financial Reports</h4>
          <div>Revenue: <strong className="text-emerald-700">{formatInr(analytics.financialReports.revenue)}</strong></div>
          <div>Expenses: <strong className="text-rose-700">{formatInr(analytics.financialReports.expenses)}</strong></div>
          <div>Profit: <strong>{formatInr(analytics.financialReports.profit)}</strong></div>
          <div>Pending Payments: <strong>{formatInr(analytics.financialReports.pendingPayments)}</strong></div>
        </div>
        <div className="card p-4 space-y-2">
          <h4 className="font-bold text-slate-900">Solar Reports</h4>
          <div>Installed Capacity: <strong>{analytics.solarReports.installedCapacityKw} kW</strong></div>
          <div>Total Planned Capacity: <strong>{analytics.solarReports.plannedCapacityKw} kW</strong></div>
          <div>Daily Energy Logged: <strong>{analytics.solarReports.recordedDailyEnergyKwh} kWh</strong></div>
        </div>
        <div className="card p-4 space-y-2">
          <h4 className="font-bold text-slate-900">Inventory Reports</h4>
          <div>Available Stock Units: <strong>{analytics.inventoryReports.totalStockUnits}</strong></div>
          <div>Reserved Units: <strong>{analytics.inventoryReports.reservedUnits}</strong></div>
          <div>Low-Stock Alerts: <strong className="text-rose-700">{analytics.inventoryReports.lowStockItems}</strong></div>
          <div>Consumed / Issued: <strong>{analytics.inventoryReports.totalConsumedOrIssued}</strong></div>
        </div>
        <div className="card p-4 space-y-2">
          <h4 className="font-bold text-slate-900">Service Reports</h4>
          <div>Open Complaints: <strong>{analytics.serviceReports.openComplaints}</strong></div>
          <div>Resolved Tickets: <strong>{analytics.serviceReports.resolvedTickets}</strong></div>
          <div>Active AMC Contracts: <strong>{analytics.serviceReports.activeAmcCount} ({formatInr(analytics.serviceReports.amcAnnualValue)}/yr)</strong></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {msg && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">{msg}</div>}
      <div className="grid md:grid-cols-2 gap-4 text-xs">
        <div className="card p-5 space-y-3">
          <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
            <KeyRound className="w-4 h-4 text-rose-500" /> Active Auth Sessions ({sessions.length})
          </h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {sessions.map((s) => (
              <div key={s.id} className="rounded-xl border border-rose-200/70 bg-rose-50/40 p-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-slate-900">{s.actorType} · {s.ipAddress || 'localhost'}</div>
                  <div className="text-[11px] text-slate-500">{new Date(s.createdAt).toLocaleString()} {s.revokedAt ? '· REVOKED' : '· ACTIVE'}</div>
                </div>
                {!s.revokedAt && (
                  <button type="button" onClick={() => revokeSession(s.id)} className="btn-secondary text-[11px] py-1 px-2.5">
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5 space-y-3">
          <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
            <BellRing className="w-4 h-4 text-teal-600" /> Notification Channel Preferences
          </h3>
          {prefs ? (
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { key: 'inAppEnabled', label: 'In-App Alerts' },
                { key: 'emailEnabled', label: 'Email Dispatch' },
                { key: 'whatsappEnabled', label: 'WhatsApp Updates' },
                { key: 'smsEnabled', label: 'SMS Alerts' },
              ].map((ch) => (
                <button
                  key={ch.key}
                  type="button"
                  onClick={() => togglePref(ch.key, !prefs[ch.key])}
                  className={`rounded-xl border p-3 text-left transition ${
                    prefs[ch.key]
                      ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                      : 'bg-white border-rose-200 text-slate-600'
                  }`}
                >
                  <div className="font-semibold">{ch.label}</div>
                  <div className="text-[11px] mt-0.5">{prefs[ch.key] ? 'Enabled' : 'Disabled'}</div>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-slate-500">Loading notification preferences...</div>
          )}
        </div>
      </div>

      <div className="card p-5 space-y-3">
        <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
          <Lock className="w-4 h-4 text-violet-600" /> 10-Role Access Control (RBAC) Matrix
        </h3>
        <div className="grid md:grid-cols-2 gap-3 text-xs">
          {rolesMatrix.map((r) => (
            <div key={r.role} className="rounded-lg border border-slate-200 p-3">
              <div className="font-bold text-slate-900">{r.title} ({r.role})</div>
              <p className="text-slate-600 mt-0.5">{r.description}</p>
              <div className="flex flex-wrap gap-1 mt-2">
                {r.modules.map((m: string) => (
                  <span key={m} className="badge bg-slate-100 text-slate-700">{m}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-5">
        <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm mb-3">
          <Settings className="w-4 h-4 text-teal-600" /> Immutable System Audit Trail ({auditLogs.length})
        </h3>
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b text-slate-500">
              <tr>
                <th className="p-2 text-left">Timestamp</th>
                <th className="p-2 text-left">Actor</th>
                <th className="p-2 text-left">Action</th>
                <th className="p-2 text-left">Entity</th>
                <th className="p-2 text-left">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="p-2 text-slate-500">{new Date(log.createdAt).toLocaleString()}</td>
                  <td className="p-2">{log.actorEmail} ({log.actorType})</td>
                  <td className="p-2 font-semibold text-teal-700">{log.action}</td>
                  <td className="p-2">{log.entityType}</td>
                  <td className="p-2 text-slate-600 truncate max-w-xs">{log.detailsJson}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
