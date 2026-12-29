'use client';

import React, { useState } from 'react';
import {
  Search,
  UserPlus,
  Download,
  FileUp,
  Printer,
  MessageSquarePlus,
  AlertTriangle,
  History,
} from 'lucide-react';
import {
  apiRequest,
  downloadProtectedFile,
  formatInr,
  openProtectedHtml,
} from '@/lib/api';

export default function ConsumersTab({
  consumers,
  onReload,
}: {
  consumers: any[];
  onReload: (search?: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<any>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [dupWarning, setDupWarning] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<string>('');

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    email: '',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    city: 'Bengaluru',
    pinCode: '560102',
    fullAddress: '',
    consumerType: 'RESIDENTIAL',
    solarRequirementKw: 5,
    roofAreaSqFt: 500,
    roofType: 'RCC',
    estimatedBudget: 300000,
    discom: 'BESCOM',
    connectionNo: '',
    connectionType: 'THREE_PHASE',
    monthlyUnitsKwh: 500,
    averageBillAmount: 4200,
    sanctionedLoadKw: 5,
  });

  const [comm, setComm] = useState({
    channel: 'WHATSAPP',
    direction: 'OUTBOUND',
    subject: '',
    message: '',
  });
  const [docType, setDocType] = useState('ELECTRICITY_BILL');

  async function openProfile(id: string) {
    const profile = await apiRequest<any>(`/consumers/${id}`);
    setSelected(profile);
  }

  async function checkDuplicate(mobile: string, connNo: string) {
    if (!mobile && !connNo) return;
    const params = new URLSearchParams();
    if (mobile) params.set('mobile', mobile);
    if (connNo) params.set('connectionNo', connNo);
    const res = await apiRequest<any>(`/consumers/check-duplicate?${params.toString()}`);
    if (res.duplicate && res.consumer) {
      setDupWarning(
        `Existing consumer found (${res.consumer.consumerCode} — ${res.consumer.name}). Attach new project to existing Consumer ID instead of duplicating.`,
      );
    } else {
      setDupWarning('');
    }
  }

  async function handleCreateConsumer(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg('');
    try {
      const created = await apiRequest<any>('/consumers', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          mobile: form.mobile,
          email: form.email || undefined,
          state: form.state,
          district: form.district,
          city: form.city,
          pinCode: form.pinCode,
          fullAddress: form.fullAddress,
          consumerType: form.consumerType,
          solarRequirementKw: Number(form.solarRequirementKw),
          roofAreaSqFt: Number(form.roofAreaSqFt),
          roofType: form.roofType,
          estimatedBudget: Number(form.estimatedBudget),
          electricity: form.connectionNo
            ? {
                discom: form.discom,
                connectionNo: form.connectionNo,
                connectionType: form.connectionType,
                monthlyUnitsKwh: Number(form.monthlyUnitsKwh),
                averageBillAmount: Number(form.averageBillAmount),
                sanctionedLoadKw: Number(form.sanctionedLoadKw),
              }
            : undefined,
        }),
      });
      setShowCreate(false);
      setStatusMsg(`Registered unique Consumer ${created.consumerCode}`);
      onReload(search);
      openProfile(created.id);
    } catch (err: any) {
      setStatusMsg(err.message);
    }
  }

  async function handleAddComm(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    await apiRequest(`/consumers/${selected.id}/communications`, {
      method: 'POST',
      body: JSON.stringify(comm),
    });
    setComm({ ...comm, subject: '', message: '' });
    openProfile(selected.id);
  }

  async function handleUploadDoc(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !selected) return;
    const fd = new FormData();
    fd.append('file', file);
    fd.append('documentType', docType);
    await apiRequest(`/consumers/${selected.id}/documents`, {
      method: 'POST',
      body: fd,
    });
    setStatusMsg(`Uploaded ${file.name} to ${selected.consumerCode}`);
    openProfile(selected.id);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[260px] max-w-lg">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              className="input-field pl-9"
              placeholder="Search Name, Mobile, Consumer ID (CON-...), or DISCOM Connection No..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                onReload(e.target.value);
              }}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => downloadProtectedFile('/consumers/export/csv', 'solar-planner-consumers.csv')}
            className="btn-secondary text-xs"
          >
            <Download className="w-3.5 h-3.5" /> Export Excel/CSV
          </button>
          <button onClick={() => setShowCreate(!showCreate)} className="btn-primary text-xs">
            <UserPlus className="w-3.5 h-3.5" /> Register Consumer
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-md bg-blue-50 border border-blue-200 px-3 py-2 text-xs text-blue-900">
          {statusMsg}
        </div>
      )}

      {showCreate && (
        <form onSubmit={handleCreateConsumer} className="card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900">New Consumer Registration (Duplicate Guard Active)</h3>
            <button type="button" onClick={() => setShowCreate(false)} className="text-xs text-slate-500">
              Close
            </button>
          </div>
          {dupWarning && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" /> {dupWarning}
            </div>
          )}
          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            <input className="input-field" placeholder="Full Name*" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <input
              className="input-field"
              placeholder="Mobile Number*"
              value={form.mobile}
              onChange={(e) => {
                setForm({ ...form, mobile: e.target.value });
                checkDuplicate(e.target.value, form.connectionNo);
              }}
              required
            />
            <input className="input-field" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <select className="input-field" value={form.consumerType} onChange={(e) => setForm({ ...form, consumerType: e.target.value })}>
              <option value="RESIDENTIAL">Residential</option>
              <option value="COMMERCIAL">Commercial</option>
              <option value="INDUSTRIAL">Industrial</option>
              <option value="INSTITUTIONAL">Institutional</option>
            </select>
            <input className="input-field" placeholder="City*" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required />
            <input className="input-field" placeholder="State*" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} required />
            <input className="input-field" placeholder="District*" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} required />
            <input className="input-field" placeholder="PIN Code*" value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value })} required />
            <input className="input-field" placeholder="Full Address*" value={form.fullAddress} onChange={(e) => setForm({ ...form, fullAddress: e.target.value })} required />
            <input className="input-field" placeholder="DISCOM (e.g. BESCOM)" value={form.discom} onChange={(e) => setForm({ ...form, discom: e.target.value })} />
            <input
              className="input-field"
              placeholder="Electricity Connection No."
              value={form.connectionNo}
              onChange={(e) => {
                setForm({ ...form, connectionNo: e.target.value });
                checkDuplicate(form.mobile, e.target.value);
              }}
            />
            <input type="number" className="input-field" placeholder="Monthly Units (kWh)" value={form.monthlyUnitsKwh} onChange={(e) => setForm({ ...form, monthlyUnitsKwh: Number(e.target.value) })} />
          </div>
          <button type="submit" className="btn-primary text-xs">Create Unique Consumer ID</button>
        </form>
      )}

      <div className="grid lg:grid-cols-12 gap-4">
        <div className={`${selected ? 'lg:col-span-5' : 'lg:col-span-12'} card overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b text-slate-500">
                <tr>
                  <th className="p-3 text-left">Consumer ID</th>
                  <th className="p-3 text-left">Consumer & Contact</th>
                  <th className="p-3 text-left">Electricity</th>
                  <th className="p-3 text-left">Projects</th>
                  <th className="p-3 text-left">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {consumers.map((c) => {
                  const elec = c.electricityDetails?.[0];
                  return (
                    <tr
                      key={c.id}
                      onClick={() => openProfile(c.id)}
                      className={`cursor-pointer hover:bg-blue-50/50 transition ${
                        selected?.id === c.id ? 'bg-blue-50' : ''
                      }`}
                    >
                      <td className="p-3 font-bold text-blue-700">{c.consumerCode}</td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-900">{c.name}</div>
                        <div className="text-slate-500">{c.mobile} · {c.city} ({c.consumerType})</div>
                      </td>
                      <td className="p-3 text-slate-600">
                        {elec ? `${elec.discom} · ${elec.connectionNo}` : 'Pending'}
                      </td>
                      <td className="p-3 font-semibold">{c._count?.projects ?? 0}</td>
                      <td className="p-3">
                        <span className="badge bg-slate-100 text-slate-800">{c.paymentStatus}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {selected && (
          <div className="lg:col-span-7 card p-5 space-y-5 max-h-[82vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b pb-3">
              <div>
                <div className="text-xs font-bold text-blue-700">{selected.consumerCode} · {selected.consumerType}</div>
                <h3 className="text-lg font-bold text-slate-900">{selected.name}</h3>
                <p className="text-xs text-slate-600">
                  {selected.mobile} · {selected.email || 'No email'} · {selected.fullAddress}, {selected.city}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => openProtectedHtml(`/consumers/${selected.id}/export-html`)}
                  className="btn-secondary text-xs"
                >
                  <Printer className="w-3.5 h-3.5" /> Printable Dossier
                </button>
                <button onClick={() => setSelected(null)} className="text-xs text-slate-500 px-2">Close</button>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-xs uppercase text-slate-500 mb-2">
                Linked Solar Projects ({selected.projects?.length || 0})
              </h4>
              <div className="space-y-2">
                {(selected.projects || []).map((p: any) => (
                  <div key={p.id} className="rounded-lg border border-slate-200 p-3 text-xs flex justify-between items-center">
                    <div>
                      <div className="font-bold text-slate-900">{p.projectCode}: {p.title}</div>
                      <div className="text-slate-600">
                        {p.capacityKw} kW {p.systemType} · Contract {formatInr(p.totalContractValue)}
                      </div>
                    </div>
                    <div className="text-right space-y-1">
                      <span className="badge bg-blue-50 text-blue-800 border border-blue-200 block">{p.status}</span>
                      <span className="badge bg-slate-100 text-slate-700 block">{p.paymentStatus}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-lg border border-slate-200 p-3 space-y-2">
                <h4 className="font-bold text-xs text-slate-700 flex items-center gap-1.5">
                  <FileUp className="w-3.5 h-3.5 text-blue-700" /> Consumer Documents ({selected.documents?.length || 0})
                </h4>
                <div className="flex gap-2">
                  <select className="input-field text-xs py-1" value={docType} onChange={(e) => setDocType(e.target.value)}>
                    <option value="ELECTRICITY_BILL">Electricity Bill</option>
                    <option value="ID_PROOF">ID Proof</option>
                    <option value="PROPERTY_DOC">Property Document</option>
                    <option value="CONTRACT">Signed Contract</option>
                  </select>
                  <label className="btn-secondary text-xs cursor-pointer shrink-0">
                    Upload
                    <input type="file" className="hidden" onChange={handleUploadDoc} />
                  </label>
                </div>
                <div className="space-y-1 text-xs">
                  {(selected.documents || []).map((d: any) => (
                    <div key={d.id} className="flex justify-between items-center bg-slate-50 px-2 py-1 rounded">
                      <span className="truncate">{d.documentType}: {d.fileName}</span>
                      <button
                        onClick={() => downloadProtectedFile(`/consumers/documents/${d.id}/download`, d.fileName)}
                        className="text-blue-700 underline ml-2 shrink-0"
                      >
                        Download
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 p-3 space-y-2">
                <h4 className="font-bold text-xs text-slate-700 flex items-center gap-1.5">
                  <MessageSquarePlus className="w-3.5 h-3.5 text-emerald-600" /> Log Communication
                </h4>
                <form onSubmit={handleAddComm} className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <select className="input-field text-xs py-1" value={comm.channel} onChange={(e) => setComm({ ...comm, channel: e.target.value })}>
                      <option value="WHATSAPP">WhatsApp</option>
                      <option value="PHONE">Phone</option>
                      <option value="EMAIL">Email</option>
                      <option value="IN_PERSON">In Person</option>
                    </select>
                    <select className="input-field text-xs py-1" value={comm.direction} onChange={(e) => setComm({ ...comm, direction: e.target.value })}>
                      <option value="OUTBOUND">Outbound</option>
                      <option value="INBOUND">Inbound</option>
                    </select>
                  </div>
                  <input className="input-field text-xs py-1" placeholder="Subject" value={comm.subject} onChange={(e) => setComm({ ...comm, subject: e.target.value })} required />
                  <input className="input-field text-xs py-1" placeholder="Note / Summary" value={comm.message} onChange={(e) => setComm({ ...comm, message: e.target.value })} required />
                  <button type="submit" className="btn-secondary text-xs w-full py-1">Save Log</button>
                </form>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-xs uppercase text-slate-500 mb-2 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" /> Complete 360° Consumer Timeline
              </h4>
              <div className="space-y-2 text-xs max-h-56 overflow-y-auto pr-1">
                {(selected.timeline || []).map((t: any, idx: number) => (
                  <div key={idx} className="flex gap-3 border-l-2 border-blue-600 pl-3 py-0.5">
                    <div className="flex-1">
                      <div className="font-semibold text-zinc-900">
                        <span className="text-[10px] text-blue-700 mr-1.5">[{t.module}]</span>
                        {t.title}
                      </div>
                      <div className="text-slate-600">{t.detail}</div>
                    </div>
                    <div className="text-[11px] text-slate-400 shrink-0">
                      {new Date(t.timestamp).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
