'use client';

import React, { useState } from 'react';
import { IndianRupee, Landmark, Printer, AlertCircle } from 'lucide-react';
import { apiRequest, formatInr, openProtectedHtml } from '@/lib/api';

export default function FinanceAndSubsidyTab({
  mode,
  projects,
  finance,
  schemes,
  subsidyApps,
  onReload,
}: {
  mode: 'finance' | 'subsidies';
  projects: any[];
  finance: any;
  schemes: any[];
  subsidyApps: any[];
  onReload: () => void;
}) {
  const [msg, setMsg] = useState('');
  const [payForm, setPayForm] = useState({
    projectId: projects[0]?.id || '',
    paymentType: 'INSTALLMENT',
    amount: 50000,
    paymentMethod: 'UPI',
    notes: '',
  });
  const [expForm, setExpForm] = useState({
    projectId: projects[0]?.id || '',
    category: 'MATERIAL',
    description: '',
    amount: 15000,
    vendorName: '',
  });
  const [subCalc, setSubCalc] = useState({
    consumerType: 'RESIDENTIAL',
    systemType: 'ON_GRID',
    capacityKw: 3,
  });
  const [subCalcRes, setSubCalcRes] = useState<any>(null);
  const [appForm, setAppForm] = useState({
    projectId: projects[0]?.id || '',
    schemeId: schemes[0]?.id || '',
    discomName: 'BESCOM',
  });

  async function recordPayment(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiRequest<any>('/finance/payments', {
      method: 'POST',
      body: JSON.stringify({
        ...payForm,
        projectId: payForm.projectId || projects[0]?.id,
        amount: Number(payForm.amount),
      }),
    });
    setMsg(`Recorded ${res.payment.paymentCode} & Auto-Invoice ${res.invoice?.invoiceNumber}. Project Status: ${res.projectPaymentStatus}`);
    onReload();
  }

  async function recordExpense(e: React.FormEvent) {
    e.preventDefault();
    await apiRequest('/finance/expenses', {
      method: 'POST',
      body: JSON.stringify({
        ...expForm,
        projectId: expForm.projectId || projects[0]?.id,
        amount: Number(expForm.amount),
      }),
    });
    setMsg('Project expense recorded and profitability recalculated.');
    setExpForm({ ...expForm, description: '', vendorName: '' });
    onReload();
  }

  async function checkSubsidyEligibility(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiRequest<any>(
      `/subsidies/calculate?consumerType=${subCalc.consumerType}&systemType=${subCalc.systemType}&capacityKw=${subCalc.capacityKw}`,
    );
    setSubCalcRes(res);
  }

  async function submitSubsidyApp(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiRequest<any>('/subsidies/applications', {
      method: 'POST',
      body: JSON.stringify({
        projectId: appForm.projectId || projects[0]?.id,
        schemeId: appForm.schemeId || schemes[0]?.id,
        discomName: appForm.discomName,
      }),
    });
    setMsg(`Submitted Subsidy Application ${res.applicationRef}`);
    onReload();
  }

  async function advanceSubsidy(id: string, applicationStatus: string, inspectionStatus: string) {
    await apiRequest(`/subsidies/applications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ applicationStatus, inspectionStatus }),
    });
    onReload();
  }

  if (mode === 'finance') {
    const totals = finance?.totals || {};
    return (
      <div className="space-y-5">
        {msg && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">{msg}</div>}
        <div className="grid sm:grid-cols-5 gap-3">
          <div className="card p-4 bg-gradient-to-br from-white to-emerald-50/70 border-emerald-200/80"><div className="text-xs text-emerald-800">Total Collected</div><div className="text-lg font-bold text-emerald-700">{formatInr(totals.totalRevenue)}</div></div>
          <div className="card p-4 bg-gradient-to-br from-white to-rose-50/70 border-rose-200/80"><div className="text-xs text-rose-800">Project Expenses</div><div className="text-lg font-bold text-rose-700">{formatInr(totals.totalExpenses)}</div></div>
          <div className="card p-4 bg-gradient-to-br from-white to-sky-50/70 border-sky-200/80"><div className="text-xs text-sky-800">Net Profit</div><div className="text-lg font-bold text-slate-900">{formatInr(totals.netProfit)}</div></div>
          <div className="card p-4 bg-gradient-to-br from-white to-violet-50/70 border-violet-200/80"><div className="text-xs text-violet-800">GST Collected</div><div className="text-lg font-bold text-violet-700">{formatInr(totals.totalGstCollected)}</div></div>
          <div className="card p-4 bg-gradient-to-br from-white to-amber-50/70 border-amber-200/80"><div className="text-xs text-amber-800">Pending Receivables</div><div className="text-lg font-bold text-amber-800">{formatInr(totals.receivables)}</div></div>
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          <form onSubmit={recordPayment} className="card p-4 space-y-3 text-xs">
            <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
              <IndianRupee className="w-4 h-4 text-emerald-600" /> Record Payment (Auto-Generates GST Invoice)
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <select className="input-field col-span-2" value={payForm.projectId || projects[0]?.id} onChange={(e) => setPayForm({ ...payForm, projectId: e.target.value })}>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.projectCode} — {p.consumer?.name}</option>
                ))}
              </select>
              <select className="input-field" value={payForm.paymentType} onChange={(e) => setPayForm({ ...payForm, paymentType: e.target.value })}>
                <option value="ADVANCE">Advance</option>
                <option value="INSTALLMENT">Installment</option>
                <option value="FINAL">Final Balance</option>
              </select>
              <select className="input-field" value={payForm.paymentMethod} onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}>
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CARD">Card</option>
                <option value="CASH">Cash</option>
              </select>
              <input type="number" className="input-field" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })} />
              <input className="input-field" placeholder="Notes" value={payForm.notes} onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })} />
            </div>
            <button type="submit" className="btn-primary text-xs">Record Payment & Issue Invoice</button>
          </form>

          <form onSubmit={recordExpense} className="card p-4 space-y-3 text-xs">
            <h3 className="font-bold text-slate-900">Record Project Expense</h3>
            <div className="grid grid-cols-2 gap-2">
              <select className="input-field col-span-2" value={expForm.projectId || projects[0]?.id} onChange={(e) => setExpForm({ ...expForm, projectId: e.target.value })}>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.projectCode} — {p.consumer?.name}</option>
                ))}
              </select>
              <select className="input-field" value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}>
                <option value="MATERIAL">Material</option>
                <option value="LABOR">Labor</option>
                <option value="TRANSPORT">Transport</option>
                <option value="LIAISON">DISCOM Liaison</option>
              </select>
              <input type="number" className="input-field" placeholder="Amount" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: Number(e.target.value) })} />
              <input className="input-field col-span-2" placeholder="Description*" value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} required />
            </div>
            <button type="submit" className="btn-secondary text-xs">Add Expense</button>
          </form>
        </div>

        <div className="card overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b text-slate-500">
              <tr>
                <th className="p-3 text-left">Project Profitability</th>
                <th className="p-3 text-left">Contract</th>
                <th className="p-3 text-left">Collected</th>
                <th className="p-3 text-left">Expenses</th>
                <th className="p-3 text-left">Net Profit</th>
                <th className="p-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(finance?.projectProfitability || []).map((row: any) => (
                <tr key={row.projectId}>
                  <td className="p-3">
                    <div className="font-bold text-teal-700">{row.projectCode}</div>
                    <div className="text-stone-600">{row.consumerName}</div>
                  </td>
                  <td className="p-3">{formatInr(row.contractValue)}</td>
                  <td className="p-3 text-emerald-700 font-semibold">{formatInr(row.collected)}</td>
                  <td className="p-3 text-rose-700">{formatInr(row.expenses)}</td>
                  <td className="p-3 font-bold">{formatInr(row.netProfit)}</td>
                  <td className="p-3"><span className="badge bg-slate-100 text-slate-800">{row.paymentStatus}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card p-4">
          <h4 className="font-bold text-xs uppercase text-slate-500 mb-2">Recent Invoices</h4>
          <div className="space-y-1.5 text-xs">
            {(finance?.invoices || []).slice(0, 8).map((inv: any) => (
              <div key={inv.id} className="flex justify-between items-center border-b pb-1.5">
                <span>
                  <strong>{inv.invoiceNumber}</strong> · {inv.consumer?.name} · {formatInr(inv.totalAmount)} (GST {formatInr(inv.gstAmount)})
                </span>
                <button onClick={() => openProtectedHtml(`/finance/invoices/${inv.id}/html`)} className="text-teal-700 font-semibold inline-flex items-center gap-1 underline">
                  <Printer className="w-3 h-3" /> Print Invoice
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {msg && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">{msg}</div>}
      <div className="grid lg:grid-cols-2 gap-4">
        <form onSubmit={checkSubsidyEligibility} className="card p-4 space-y-3 text-xs">
          <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
            <Landmark className="w-4 h-4 text-amber-600" /> PM Surya Ghar & Scheme Eligibility Calculator
          </h3>
          <div className="grid grid-cols-3 gap-2">
            <select className="input-field" value={subCalc.consumerType} onChange={(e) => setSubCalc({ ...subCalc, consumerType: e.target.value })}>
              <option value="RESIDENTIAL">Residential</option>
              <option value="INSTITUTIONAL">Institutional</option>
              <option value="COMMERCIAL">Commercial</option>
            </select>
            <select className="input-field" value={subCalc.systemType} onChange={(e) => setSubCalc({ ...subCalc, systemType: e.target.value })}>
              <option value="ON_GRID">On-Grid</option>
              <option value="HYBRID">Hybrid</option>
            </select>
            <input type="number" step="0.5" className="input-field" value={subCalc.capacityKw} onChange={(e) => setSubCalc({ ...subCalc, capacityKw: Number(e.target.value) })} />
          </div>
          <button type="submit" className="btn-primary text-xs">Check Eligible Subsidy</button>
          {subCalcRes && (
            <div className="rounded-xl bg-gradient-to-br from-amber-50 to-emerald-50/70 border border-amber-200/80 p-3 space-y-1">
              {subCalcRes.eligibleSchemes.length === 0 ? (
                <div>No active subsidy schemes match this category/system combination.</div>
              ) : (
                subCalcRes.eligibleSchemes.map((s: any) => (
                  <div key={s.schemeId}>
                    <strong>{s.name}:</strong> Estimated {formatInr(s.estimatedSubsidy)}
                  </div>
                ))
              )}
              <div className="text-[11px] text-amber-900 flex items-center gap-1 pt-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {subCalcRes.verificationNotice}
              </div>
            </div>
          )}
        </form>

        <form onSubmit={submitSubsidyApp} className="card p-4 space-y-3 text-xs">
          <h3 className="font-bold text-slate-900">Submit Government Subsidy Application</h3>
          <div className="grid grid-cols-2 gap-2">
            <select className="input-field col-span-2" value={appForm.projectId || projects[0]?.id} onChange={(e) => setAppForm({ ...appForm, projectId: e.target.value })}>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.projectCode} — {p.consumer?.name}</option>
              ))}
            </select>
            <select className="input-field" value={appForm.schemeId || schemes[0]?.id} onChange={(e) => setAppForm({ ...appForm, schemeId: e.target.value })}>
              {schemes.map((s) => (
                <option key={s.id} value={s.id}>{s.code}</option>
              ))}
            </select>
            <input className="input-field" placeholder="DISCOM Name" value={appForm.discomName} onChange={(e) => setAppForm({ ...appForm, discomName: e.target.value })} />
          </div>
          <button type="submit" className="btn-secondary text-xs">Create Subsidy Tracking Record</button>
        </form>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b text-slate-500">
            <tr>
              <th className="p-3 text-left">Application Ref</th>
              <th className="p-3 text-left">Consumer & Project</th>
              <th className="p-3 text-left">Scheme & DISCOM</th>
              <th className="p-3 text-left">Estimated / Disbursed</th>
              <th className="p-3 text-left">Status & Inspection</th>
              <th className="p-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {subsidyApps.map((a) => (
              <tr key={a.id}>
                <td className="p-3 font-bold text-teal-700">{a.applicationRef}</td>
                <td className="p-3">{a.consumer?.name} · {a.project?.projectCode}</td>
                <td className="p-3">{a.scheme?.name} ({a.discomName})</td>
                <td className="p-3">{formatInr(a.subsidyAmountEstimated)} / {formatInr(a.disbursedAmount)}</td>
                <td className="p-3">
                  <span className="badge bg-amber-100 text-amber-900 mr-1">{a.applicationStatus}</span>
                  <span className="badge bg-slate-100 text-slate-700">Insp: {a.inspectionStatus}</span>
                </td>
                <td className="p-3 space-x-1">
                  {a.applicationStatus !== 'DISBURSED' && (
                    <button onClick={() => advanceSubsidy(a.id, 'DISBURSED', 'PASSED')} className="rounded bg-emerald-600 text-white px-2 py-1 text-[11px]">
                      Mark Disbursed
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
