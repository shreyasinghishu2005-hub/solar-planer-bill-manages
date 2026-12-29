'use client';

import React, { useState } from 'react';
import { FileText, Printer, Check, X, ArrowRight } from 'lucide-react';
import { apiRequest, formatInr, openProtectedHtml } from '@/lib/api';

export default function CommercialTab({
  mode,
  projects,
  quotations,
  orders,
  onReload,
}: {
  mode: 'quotations' | 'orders';
  projects: any[];
  quotations: any[];
  orders: any[];
  onReload: () => void;
}) {
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    projectId: projects[0]?.id || '',
    panelBrand: 'Waaree',
    panelSpecs: 'Bi-55 545Wp Bifacial Mono PERC',
    panelWattageWp: 545,
    panelQuantity: 10,
    inverterBrand: 'Sungrow SG5.0RS',
    inverterCapacityKw: 5,
    batteryDetails: '',
    mountingStructure: 'AeroMount HDG Elevated RCC Structure',
    cablesAndProtection: 'Polycab 4sqmm DC + ACDB/DCDB Type-2 SPD + Earthing',
    subtotalEquipment: 245000,
    installationCharge: 26000,
    transportCharge: 5500,
    gstRatePercent: 13.8,
    estimatedSubsidy: 78000,
    advanceAmount: 95000,
    validUntil: '2027-02-15',
    termsAndConditions: '30% advance, 60% material delivery, 10% commissioning.',
  });

  async function handleCreateQuote(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiRequest<any>('/quotations', {
      method: 'POST',
      body: JSON.stringify({
        ...form,
        projectId: form.projectId || projects[0]?.id,
        panelWattageWp: Number(form.panelWattageWp),
        panelQuantity: Number(form.panelQuantity),
        inverterCapacityKw: Number(form.inverterCapacityKw),
        subtotalEquipment: Number(form.subtotalEquipment),
        installationCharge: Number(form.installationCharge),
        transportCharge: Number(form.transportCharge),
        gstRatePercent: Number(form.gstRatePercent),
        estimatedSubsidy: Number(form.estimatedSubsidy),
        advanceAmount: Number(form.advanceAmount),
      }),
    });
    setMsg(`Generated Quotation ${res.quotationCode} v${res.version} (${formatInr(res.totalProjectCost)}).`);
    onReload();
  }

  async function decideQuote(id: string, decision: 'APPROVED' | 'REJECTED') {
    await apiRequest(`/quotations/${id}/decision`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    });
    setMsg(`Quotation ${decision}`);
    onReload();
  }

  async function convertToOrder(id: string) {
    const ord = await apiRequest<any>(`/quotations/${id}/convert-to-order`, { method: 'POST' });
    setMsg(`Converted approved quotation to Order ${ord.orderCode}`);
    onReload();
  }

  async function updateOrderStatus(id: string, contractStatus: string) {
    await apiRequest(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ contractStatus }),
    });
    onReload();
  }

  if (mode === 'quotations') {
    return (
      <div className="space-y-5">
        {msg && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">{msg}</div>}
        <form onSubmit={handleCreateQuote} className="card p-5 space-y-3">
          <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
            <FileText className="w-4 h-4 text-indigo-600" /> Generate Versioned Quotation & Proposal
          </h3>
          <div className="grid sm:grid-cols-4 gap-3 text-xs">
            <select className="input-field sm:col-span-2" value={form.projectId || projects[0]?.id} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.projectCode} — {p.title}</option>
              ))}
            </select>
            <input className="input-field" placeholder="Panel Brand" value={form.panelBrand} onChange={(e) => setForm({ ...form, panelBrand: e.target.value })} />
            <input type="number" className="input-field" placeholder="Panel Qty" value={form.panelQuantity} onChange={(e) => setForm({ ...form, panelQuantity: Number(e.target.value) })} />
            <input className="input-field" placeholder="Inverter Brand" value={form.inverterBrand} onChange={(e) => setForm({ ...form, inverterBrand: e.target.value })} />
            <input type="number" className="input-field" placeholder="Equipment Cost" value={form.subtotalEquipment} onChange={(e) => setForm({ ...form, subtotalEquipment: Number(e.target.value) })} />
            <input type="number" className="input-field" placeholder="Install + Transport" value={form.installationCharge} onChange={(e) => setForm({ ...form, installationCharge: Number(e.target.value) })} />
            <input type="number" className="input-field" placeholder="Est. Subsidy" value={form.estimatedSubsidy} onChange={(e) => setForm({ ...form, estimatedSubsidy: Number(e.target.value) })} />
            <input type="number" className="input-field" placeholder="Advance Required" value={form.advanceAmount} onChange={(e) => setForm({ ...form, advanceAmount: Number(e.target.value) })} />
            <input type="date" className="input-field" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} />
            <input className="input-field sm:col-span-2" placeholder="Terms & Conditions" value={form.termsAndConditions} onChange={(e) => setForm({ ...form, termsAndConditions: e.target.value })} />
          </div>
          <button type="submit" className="btn-primary text-xs">Create Quotation Version</button>
        </form>

        <div className="card overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b text-slate-500">
              <tr>
                <th className="p-3 text-left">Quotation</th>
                <th className="p-3 text-left">Consumer & Project</th>
                <th className="p-3 text-left">Hardware</th>
                <th className="p-3 text-left">Total / Net After Subsidy</th>
                <th className="p-3 text-left">Status</th>
                <th className="p-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {quotations.map((q) => (
                <tr key={q.id}>
                  <td className="p-3 font-bold text-indigo-700">{q.quotationCode} v{q.version}</td>
                  <td className="p-3">
                    <div className="font-semibold">{q.consumer?.name} ({q.consumer?.consumerCode})</div>
                    <div className="text-slate-500">{q.project?.projectCode}</div>
                  </td>
                  <td className="p-3">{q.panelQuantity}×{q.panelWattageWp}Wp {q.panelBrand} · {q.inverterBrand}</td>
                  <td className="p-3">
                    <div className="font-bold">{formatInr(q.totalProjectCost)}</div>
                    <div className="text-emerald-700">Net: {formatInr(q.netCostAfterSubsidy)}</div>
                  </td>
                  <td className="p-3"><span className="badge bg-slate-100 text-slate-800">{q.status}</span></td>
                  <td className="p-3 flex flex-wrap gap-1.5">
                    <button onClick={() => openProtectedHtml(`/quotations/${q.id}/pdf-html`)} className="btn-secondary text-[11px] py-1 px-2">
                      <Printer className="w-3 h-3" /> PDF
                    </button>
                    {(q.status === 'SENT' || q.status === 'DRAFT') && (
                      <>
                        <button onClick={() => decideQuote(q.id, 'APPROVED')} className="rounded bg-emerald-600 text-white px-2 py-1 text-[11px] inline-flex items-center gap-1">
                          <Check className="w-3 h-3" /> Approve
                        </button>
                        <button onClick={() => decideQuote(q.id, 'REJECTED')} className="rounded-md bg-rose-600 text-white px-2 py-1 text-[11px] inline-flex items-center gap-1">
                          <X className="w-3 h-3" /> Reject
                        </button>
                      </>
                    )}
                    {q.status === 'APPROVED' && !q.order && (
                      <button onClick={() => convertToOrder(q.id)} className="rounded-md bg-teal-700 text-white font-semibold px-2.5 py-1 text-[11px] inline-flex items-center gap-1">
                        Convert to Order <ArrowRight className="w-3 h-3" />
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

  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-xs">
        <thead className="bg-slate-50 border-b text-slate-500">
          <tr>
            <th className="p-3 text-left">Order ID</th>
            <th className="p-3 text-left">Consumer & Project</th>
            <th className="p-3 text-left">Quote Ref</th>
            <th className="p-3 text-left">Contract / Advance</th>
            <th className="p-3 text-left">Contract Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {orders.map((o) => (
            <tr key={o.id}>
              <td className="p-3 font-bold text-purple-700">{o.orderCode}</td>
              <td className="p-3">
                <div className="font-semibold">{o.consumer?.name} ({o.consumer?.consumerCode})</div>
                <div className="text-slate-500">{o.project?.projectCode} — {o.project?.title}</div>
              </td>
              <td className="p-3">{o.quotation?.quotationCode} v{o.quotation?.version}</td>
              <td className="p-3">
                <div className="font-bold">{formatInr(o.contractAmount)}</div>
                <div className="text-slate-500">Adv Paid: {formatInr(o.advancePaid)} / Req {formatInr(o.advanceRequired)}</div>
              </td>
              <td className="p-3">
                <select
                  className="input-field text-xs py-1 w-44"
                  value={o.contractStatus}
                  onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                >
                  <option value="PENDING_ADVANCE">PENDING_ADVANCE</option>
                  <option value="CONFIRMED">CONFIRMED</option>
                  <option value="IN_EXECUTION">IN_EXECUTION</option>
                  <option value="COMPLETED">COMPLETED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
