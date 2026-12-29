'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Sun,
  LogOut,
  Zap,
  FileText,
  CreditCard,
  Shield,
  Wrench,
  CheckCircle2,
  Activity,
  Flower2,
  Network,
} from 'lucide-react';
import {
  apiRequest,
  clearSession,
  formatInr,
  getStoredUser,
  openProtectedHtml,
} from '@/lib/api';

export default function ConsumerPortalPage() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [ticketForm, setTicketForm] = useState({
    projectId: '',
    category: 'LOW_GENERATION',
    priority: 'MEDIUM',
    description: '',
  });
  const [notice, setNotice] = useState('');

  async function loadPortal() {
    try {
      const res = await apiRequest<any>('/portal/dashboard');
      setData(res);
      if (res.projects?.[0]?.id && !ticketForm.projectId) {
        setTicketForm((prev) => ({ ...prev, projectId: res.projects[0].id }));
      }
    } catch (err: any) {
      setError(err.message);
    }
  }

  useEffect(() => {
    const user = getStoredUser();
    if (!user || user.actorType !== 'CONSUMER') {
      router.push('/login');
      return;
    }
    loadPortal();
  }, []);

  async function handleQuotationDecision(quotationId: string, decision: 'APPROVED' | 'REJECTED') {
    await apiRequest(`/portal/quotations/${quotationId}/decision`, {
      method: 'POST',
      body: JSON.stringify({ decision, note: `Consumer portal ${decision.toLowerCase()}` }),
    });
    setNotice(`Quotation marked as ${decision}.`);
    loadPortal();
  }

  async function handleSimulateTelemetry(projectId: string) {
    await apiRequest(`/monitoring/simulate/${projectId}`, { method: 'POST' });
    setNotice('Recorded live solar inverter telemetry reading.');
    loadPortal();
  }

  async function handleRaiseTicket(e: React.FormEvent) {
    e.preventDefault();
    await apiRequest('/portal/tickets', {
      method: 'POST',
      body: JSON.stringify(ticketForm),
    });
    setTicketForm({ ...ticketForm, description: '' });
    setNotice('Service ticket registered and routed to Service Manager.');
    loadPortal();
  }

  if (error) {
    return <div className="p-8 text-rose-600">{error}</div>;
  }
  if (!data) {
    return <div className="p-8 text-stone-600">Loading your Solar Planner portal...</div>;
  }

  const latestGen = data.generationLogs?.[0];
  const allQuotations = data.projects.flatMap((p: any) =>
    p.quotations.map((q: any) => ({ ...q, projectCode: p.projectCode })),
  );
  const allInvoices = data.projects.flatMap((p: any) =>
    p.invoices.map((i: any) => ({ ...i, projectCode: p.projectCode })),
  );
  const allPayments = data.projects.flatMap((p: any) =>
    p.payments.map((pay: any) => ({ ...pay, projectCode: p.projectCode })),
  );

  return (
    <div className="min-h-screen">
      <header className="bg-white/80 backdrop-blur-md border-b border-rose-200/70 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-rose-500 via-pink-500 to-teal-500 text-white shadow-sm">
            <Sun className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-lg text-slate-900 flex items-center gap-1.5">
              Solar Planner — Consumer Portal <Flower2 className="w-4 h-4 text-rose-500" />
            </h1>
            <p className="text-xs text-stone-500">
              {data.name} · Consumer ID: <span className="text-rose-700 font-semibold">{data.consumerCode}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/architecture" className="btn-secondary text-xs py-1.5">
            <Network className="w-3.5 h-3.5 text-rose-500" /> API Architecture
          </Link>
          <button
            onClick={() => {
              clearSession();
              router.push('/login');
            }}
            className="btn-secondary text-xs"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-500" /> Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        {notice && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm text-emerald-800 flex items-center justify-between">
            <span>{notice}</span>
            <button onClick={() => setNotice('')} className="text-xs font-semibold">
              Dismiss
            </button>
          </div>
        )}

        <div className="grid sm:grid-cols-4 gap-4">
          <div className="card p-4 bg-gradient-to-br from-white/90 to-rose-50/75 border-rose-200/80">
            <div className="text-xs text-rose-800 font-medium">Solar Projects</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{data.projects.length}</div>
            <div className="text-xs text-stone-500 mt-1">{data.city}, {data.state}</div>
          </div>
          <div className="card p-4 bg-gradient-to-br from-white/90 to-emerald-50/75 border-emerald-200/80">
            <div className="text-xs text-emerald-800 font-medium">Live Inverter Power</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">
              {latestGen ? `${latestGen.powerKw} kW` : 'N/A'}
            </div>
            <div className="text-xs text-stone-500 mt-1">
              Status: {latestGen?.inverterStatus || 'Not connected'}
            </div>
          </div>
          <div className="card p-4 bg-gradient-to-br from-white/90 to-amber-50/75 border-amber-200/80">
            <div className="text-xs text-amber-800 font-medium">Latest Daily Yield</div>
            <div className="text-2xl font-bold text-amber-700 mt-1">
              {latestGen ? `${latestGen.dailyEnergyKwh} kWh` : '0 kWh'}
            </div>
            <div className="text-xs text-stone-500 mt-1">
              Total: {latestGen?.totalEnergyKwh ?? 0} kWh
            </div>
          </div>
          <div className="card p-4 bg-gradient-to-br from-white/90 to-violet-50/75 border-violet-200/80">
            <div className="text-xs text-violet-800 font-medium">Payment Status</div>
            <div className="text-2xl font-bold text-violet-800 mt-1">{data.paymentStatus}</div>
            <div className="text-xs text-stone-500 mt-1">
              Active Warranties: {data.warranties.length}
            </div>
          </div>
        </div>

        <section className="card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-600" /> My Solar Projects & Installation Schedule
            </h2>
            {data.projects[0] && (
              <button
                onClick={() => handleSimulateTelemetry(data.projects[0].id)}
                className="btn-secondary text-xs"
              >
                <Activity className="w-3.5 h-3.5 text-emerald-600" /> Refresh Solar Generation
              </button>
            )}
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {data.projects.map((p: any) => (
              <div key={p.id} className="rounded-xl border border-stone-200 bg-stone-50/40 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-teal-700">{p.projectCode}</span>
                  <span className="badge bg-amber-100 text-amber-900">{p.status}</span>
                </div>
                <div className="font-semibold text-slate-900">{p.title}</div>
                <div className="text-xs text-stone-600">
                  Capacity: <strong>{p.capacityKw} kW</strong> ({p.systemType}) · Contract:{' '}
                  <strong>{formatInr(p.totalContractValue)}</strong>
                </div>
                {p.installation && (
                  <div className="rounded-lg bg-white border border-stone-200 p-2.5 text-xs text-stone-700 space-y-1">
                    <div>
                      Installation: <strong>{p.installation.installationCode}</strong> —{' '}
                      {p.installation.progressStatus}
                    </div>
                    <div>Team: {p.installation.technicianTeam}</div>
                    {p.installation.certificateCode && (
                      <button
                        onClick={() => openProtectedHtml(`/installations/${p.installation.id}/certificate-html`)}
                        className="text-teal-700 font-semibold underline"
                      >
                        View Commissioning Certificate ({p.installation.certificateCode})
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5 space-y-3">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-600" /> Quotations & Proposals
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-stone-500">
                  <th className="py-2">Code</th>
                  <th>Project</th>
                  <th>System</th>
                  <th>Total Cost</th>
                  <th>Est. Subsidy</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {allQuotations.map((q: any) => (
                  <tr key={q.id} className="border-b last:border-0">
                    <td className="py-2 font-semibold text-indigo-700">{q.quotationCode} v{q.version}</td>
                    <td>{q.projectCode}</td>
                    <td>{q.panelQuantity}x {q.panelWattageWp}Wp + {q.inverterCapacityKw}kW</td>
                    <td>{formatInr(q.totalProjectCost)}</td>
                    <td>{formatInr(q.estimatedSubsidy)}</td>
                    <td><span className="badge bg-sky-100 text-sky-900">{q.status}</span></td>
                    <td className="space-x-2 py-2">
                      <button
                        onClick={() => openProtectedHtml(`/quotations/${q.id}/pdf-html`)}
                        className="text-xs text-teal-700 font-semibold underline"
                      >
                        Print PDF
                      </button>
                      {q.status === 'SENT' && (
                        <>
                          <button
                            onClick={() => handleQuotationDecision(q.id, 'APPROVED')}
                            className="text-xs bg-emerald-600 text-white px-2.5 py-1 rounded-md"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleQuotationDecision(q.id, 'REJECTED')}
                            className="text-xs bg-rose-600 text-white px-2.5 py-1 rounded-md"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="grid md:grid-cols-2 gap-6">
          <section className="card p-5 space-y-3">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-600" /> Payments & GST Invoices
            </h2>
            <div className="space-y-2 text-xs">
              {allPayments.map((pay: any) => (
                <div key={pay.id} className="flex items-center justify-between border-b border-stone-100 pb-2">
                  <div>
                    <div className="font-semibold">{pay.paymentCode} ({pay.paymentType})</div>
                    <div className="text-stone-500">{pay.paymentMethod} · Ref: {pay.transactionRef}</div>
                  </div>
                  <div className="text-right font-bold text-emerald-700">{formatInr(pay.amount)}</div>
                </div>
              ))}
              {allInvoices.map((inv: any) => (
                <div key={inv.id} className="flex items-center justify-between pt-1">
                  <span className="font-medium text-stone-700">Invoice {inv.invoiceNumber}</span>
                  <button
                    onClick={() => openProtectedHtml(`/finance/invoices/${inv.id}/html`)}
                    className="text-teal-700 font-semibold underline"
                  >
                    Download / Print Invoice
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="card p-5 space-y-3">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Shield className="w-4 h-4 text-violet-600" /> Warranties & AMC Contracts
            </h2>
            <div className="space-y-2 text-xs">
              {data.warranties.map((w: any) => (
                <div key={w.id} className="rounded-lg bg-emerald-50/50 border border-emerald-200/70 p-2.5 flex justify-between">
                  <div>
                    <div className="font-semibold text-slate-900">{w.itemType}: {w.brandOrModel}</div>
                    <div className="text-stone-600">{w.terms}</div>
                  </div>
                  <span className="badge bg-emerald-100 text-emerald-900 h-fit">
                    Exp {w.expiryDate.slice(0, 10)}
                  </span>
                </div>
              ))}
              {data.amcContracts.map((a: any) => (
                <div key={a.id} className="rounded-lg border border-amber-200/80 bg-amber-50/50 p-2.5">
                  <div className="font-semibold text-amber-900">{a.contractCode}: {a.planName}</div>
                  <div className="text-amber-800">
                    Valid until {a.endDate.slice(0, 10)} · {a.visitsPerYear} visits/yr
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="card p-5 grid md:grid-cols-2 gap-6">
          <div>
            <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-3">
              <Wrench className="w-4 h-4 text-rose-600" /> Raise a Service Request
            </h2>
            <form onSubmit={handleRaiseTicket} className="space-y-3">
              <select
                className="input-field"
                value={ticketForm.projectId}
                onChange={(e) => setTicketForm({ ...ticketForm, projectId: e.target.value })}
              >
                {data.projects.map((p: any) => (
                  <option key={p.id} value={p.id}>{p.projectCode} — {p.title}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <select
                  className="input-field"
                  value={ticketForm.category}
                  onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}
                >
                  <option value="LOW_GENERATION">Low Generation</option>
                  <option value="INVERTER_FAULT">Inverter Fault</option>
                  <option value="CLEANING">Panel Cleaning</option>
                  <option value="WIRING">Wiring / Protection</option>
                  <option value="NET_METER">Net Meter Issue</option>
                </select>
                <select
                  className="input-field"
                  value={ticketForm.priority}
                  onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value })}
                >
                  <option value="LOW">Low Priority</option>
                  <option value="MEDIUM">Medium Priority</option>
                  <option value="HIGH">High Priority</option>
                  <option value="CRITICAL">Critical</option>
                </select>
              </div>
              <textarea
                className="input-field"
                rows={3}
                placeholder="Describe your service or maintenance request..."
                value={ticketForm.description}
                onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
                required
              />
              <button type="submit" className="btn-primary">Submit Service Ticket</button>
            </form>
          </div>

          <div>
            <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> My Support Tickets
            </h3>
            <div className="space-y-2 text-xs">
              {data.serviceTickets.map((t: any) => (
                <div key={t.id} className="rounded-lg border border-stone-200 bg-stone-50/40 p-3">
                  <div className="flex justify-between font-semibold">
                    <span className="text-rose-700">{t.ticketNumber} · {t.category}</span>
                    <span className="badge bg-violet-100 text-violet-900">{t.status}</span>
                  </div>
                  <p className="text-stone-600 mt-1">{t.description}</p>
                  {t.assignedTechnician && (
                    <p className="text-stone-500 mt-1">Assigned Technician: {t.assignedTechnician.name}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
