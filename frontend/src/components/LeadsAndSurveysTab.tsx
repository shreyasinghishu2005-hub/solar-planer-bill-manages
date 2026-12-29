'use client';

import React, { useEffect, useState } from 'react';
import { Sparkles, ArrowRightCircle, Compass, MessageSquarePlus, BarChart2 } from 'lucide-react';
import { apiRequest, formatInr } from '@/lib/api';

export default function LeadsAndSurveysTab({
  mode,
  leads,
  surveys,
  projects,
  employees,
  onReload,
}: {
  mode: 'leads' | 'surveys';
  leads: any[];
  surveys: any[];
  projects: any[];
  employees: any[];
  onReload: () => void;
}) {
  const [msg, setMsg] = useState('');
  const [leadAnalytics, setLeadAnalytics] = useState<any>(null);
  const [followUpLeadId, setFollowUpLeadId] = useState('');
  const [followUps, setFollowUps] = useState<any[]>([]);
  const [followUpForm, setFollowUpForm] = useState({ channel: 'PHONE', outcome: 'Interested', notes: '' });
  const [leadForm, setLeadForm] = useState({
    source: 'WHATSAPP',
    consumerName: '',
    mobile: '',
    email: '',
    city: 'Bengaluru',
    consumerType: 'RESIDENTIAL',
    monthlyBill: 4500,
    estimatedKw: 4,
    notes: '',
  });

  const [surveyForm, setSurveyForm] = useState({
    projectId: projects[0]?.id || '',
    roofArea: 520,
    areaUnit: 'SQ_FT',
    roofDirection: 'SOUTH',
    roofType: 'RCC',
    shadowPercentage: 5,
    gpsLat: 12.9121,
    gpsLng: 77.6446,
    monthlyUnitsKwh: 450,
    averageBillAmount: 3800,
    connectionType: 'SINGLE_PHASE',
    notes: '',
  });

  async function createLead(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiRequest<any>('/leads', {
      method: 'POST',
      body: JSON.stringify({
        ...leadForm,
        email: leadForm.email || undefined,
        monthlyBill: Number(leadForm.monthlyBill),
        estimatedKw: Number(leadForm.estimatedKw),
      }),
    });
    setMsg(
      `Lead ${res.leadCode} captured (${res.aiCategory}, Score ${res.aiScore}). ${
        res.existingConsumerMatched ? 'Matched existing Consumer ID automatically!' : ''
      }`,
    );
    setLeadForm({ ...leadForm, consumerName: '', mobile: '', email: '', notes: '' });
    onReload();
  }

  async function convertLead(leadId: string) {
    const res = await apiRequest<any>(`/leads/${leadId}/convert`, {
      method: 'POST',
      body: JSON.stringify({
        state: 'Karnataka',
        district: 'Bengaluru Urban',
        pinCode: '560102',
        fullAddress: 'Registered via Lead Conversion',
        systemType: 'ON_GRID',
      }),
    });
    setMsg(
      `Converted to Project ${res.project.projectCode} for Consumer ${res.consumer.consumerCode} (${
        res.reusedExistingConsumer ? 'Reused existing Consumer ID' : 'New Consumer ID'
      }).`,
    );
    onReload();
  }

  async function assignLead(leadId: string, assignedToId: string) {
    await apiRequest(`/leads/${leadId}`, {
      method: 'PATCH',
      body: JSON.stringify({ assignedToId, status: 'CONTACTED' }),
    });
    onReload();
  }

  async function createSurvey(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiRequest<any>('/surveys', {
      method: 'POST',
      body: JSON.stringify({
        ...surveyForm,
        projectId: surveyForm.projectId || projects[0]?.id,
        roofArea: Number(surveyForm.roofArea),
        shadowPercentage: Number(surveyForm.shadowPercentage),
        gpsLat: Number(surveyForm.gpsLat),
        gpsLng: Number(surveyForm.gpsLng),
        monthlyUnitsKwh: Number(surveyForm.monthlyUnitsKwh),
        averageBillAmount: Number(surveyForm.averageBillAmount),
      }),
    });
    setMsg(`Site Survey ${res.surveyCode} recorded (${res.roofAreaSqFt} sq.ft). Project moved to Solar Planning.`);
    onReload();
  }

  useEffect(() => {
    if (mode === 'leads') {
      apiRequest<any>('/v1/leads/analytics').then(setLeadAnalytics).catch(() => {});
    }
  }, [mode, leads.length]);

  async function loadLeadFollowUps(leadId: string) {
    setFollowUpLeadId(leadId);
    const list = await apiRequest<any[]>(`/v1/leads/${leadId}/follow-ups`);
    setFollowUps(list);
  }

  async function submitFollowUp(e: React.FormEvent) {
    e.preventDefault();
    if (!followUpLeadId) return;
    await apiRequest(`/v1/leads/${followUpLeadId}/follow-ups`, {
      method: 'POST',
      body: JSON.stringify(followUpForm),
    });
    setFollowUpForm({ ...followUpForm, notes: '' });
    setMsg('Lead follow-up recorded.');
    loadLeadFollowUps(followUpLeadId);
  }

  if (mode === 'leads') {
    return (
      <div className="space-y-5">
        {msg && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">{msg}</div>}
        {leadAnalytics && (
          <div className="grid sm:grid-cols-4 gap-3 text-xs">
            <div className="card p-3.5 bg-gradient-to-br from-white to-rose-50/75">
              <div className="text-rose-700 font-semibold flex items-center gap-1"><BarChart2 className="w-3.5 h-3.5" /> Total Leads</div>
              <div className="text-xl font-bold text-slate-900 mt-1">{leadAnalytics.totalLeads}</div>
            </div>
            <div className="card p-3.5 bg-gradient-to-br from-white to-emerald-50/75">
              <div className="text-emerald-700 font-semibold">Won Conversions</div>
              <div className="text-xl font-bold text-emerald-800 mt-1">{leadAnalytics.wonCount} ({leadAnalytics.conversionRatePercent}%)</div>
            </div>
            <div className="card p-3.5 bg-gradient-to-br from-white to-amber-50/75">
              <div className="text-amber-700 font-semibold">Avg AI Lead Score</div>
              <div className="text-xl font-bold text-amber-800 mt-1">{leadAnalytics.averageAiScore}/100</div>
            </div>
            <div className="card p-3.5 bg-gradient-to-br from-white to-violet-50/75">
              <div className="text-violet-700 font-semibold">Pipeline Breakdown</div>
              <div className="text-[11px] text-slate-700 mt-1 truncate">{Object.entries(leadAnalytics.byStatus || {}).map(([k, v]) => `${k}:${v}`).join(' · ')}</div>
            </div>
          </div>
        )}
        <form onSubmit={createLead} className="card p-5 space-y-3">
          <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
            <Sparkles className="w-4 h-4 text-violet-600" /> Capture New Lead (Auto AI Scoring & Duplicate Consumer Match)
          </h3>
          <div className="grid sm:grid-cols-4 gap-3 text-xs">
            <select className="input-field" value={leadForm.source} onChange={(e) => setLeadForm({ ...leadForm, source: e.target.value })}>
              <option value="WHATSAPP">WhatsApp</option>
              <option value="WEBSITE">Website</option>
              <option value="PHONE">Phone</option>
              <option value="EMPLOYEE">Employee</option>
              <option value="REFERRAL">Referral</option>
            </select>
            <input className="input-field" placeholder="Consumer Name*" value={leadForm.consumerName} onChange={(e) => setLeadForm({ ...leadForm, consumerName: e.target.value })} required />
            <input className="input-field" placeholder="Mobile*" value={leadForm.mobile} onChange={(e) => setLeadForm({ ...leadForm, mobile: e.target.value })} required />
            <input className="input-field" placeholder="City*" value={leadForm.city} onChange={(e) => setLeadForm({ ...leadForm, city: e.target.value })} required />
            <select className="input-field" value={leadForm.consumerType} onChange={(e) => setLeadForm({ ...leadForm, consumerType: e.target.value })}>
              <option value="RESIDENTIAL">Residential</option>
              <option value="COMMERCIAL">Commercial</option>
              <option value="INDUSTRIAL">Industrial</option>
              <option value="INSTITUTIONAL">Institutional</option>
            </select>
            <input type="number" className="input-field" placeholder="Monthly Bill (INR)" value={leadForm.monthlyBill} onChange={(e) => setLeadForm({ ...leadForm, monthlyBill: Number(e.target.value) })} />
            <input type="number" className="input-field" placeholder="Est. kW" value={leadForm.estimatedKw} onChange={(e) => setLeadForm({ ...leadForm, estimatedKw: Number(e.target.value) })} />
            <button type="submit" className="btn-primary text-xs">Capture Lead</button>
          </div>
        </form>

        <div className="card overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b text-slate-500">
              <tr>
                <th className="p-3 text-left">Lead ID</th>
                <th className="p-3 text-left">Enquiry</th>
                <th className="p-3 text-left">AI Category & Score</th>
                <th className="p-3 text-left">Linked Consumer</th>
                <th className="p-3 text-left">Assigned To</th>
                <th className="p-3 text-left">Status / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leads.map((l) => (
                <tr key={l.id}>
                  <td className="p-3 font-bold text-violet-700">{l.leadCode}</td>
                  <td className="p-3">
                    <div className="font-semibold text-slate-900">{l.consumerName} ({l.source})</div>
                    <div className="text-slate-500">{l.mobile} · {l.city} · Bill {formatInr(l.monthlyBill)}</div>
                  </td>
                  <td className="p-3">
                    <span className="badge bg-amber-100 text-amber-900">{l.aiCategory} ({l.aiScore}/100)</span>
                  </td>
                  <td className="p-3 font-medium">
                    {l.consumer ? l.consumer.consumerCode : <span className="text-slate-400">New Prospect</span>}
                  </td>
                  <td className="p-3">
                    <select
                      className="input-field text-xs py-1"
                      value={l.assignedToId || ''}
                      onChange={(e) => assignLead(l.id, e.target.value)}
                    >
                      <option value="">Unassigned</option>
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.id}>{emp.name} ({emp.role})</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3 space-x-2">
                    <span className="badge bg-slate-100 text-slate-800">{l.status}</span>
                    <button
                      type="button"
                      onClick={() => loadLeadFollowUps(l.id)}
                      className="inline-flex items-center gap-1 rounded bg-rose-100 hover:bg-rose-200 text-rose-800 px-2 py-1 text-[11px] font-semibold"
                    >
                      <MessageSquarePlus className="w-3 h-3" /> Follow-ups
                    </button>
                    {l.status !== 'WON' && (
                      <button
                        onClick={() => convertLead(l.id)}
                        className="inline-flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 font-semibold"
                      >
                        <ArrowRightCircle className="w-3.5 h-3.5" /> Convert
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {followUpLeadId && (
          <div className="card p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-900">Lead Follow-Up History & Logger</h4>
              <button type="button" onClick={() => setFollowUpLeadId('')} className="text-rose-600 font-semibold">Close</button>
            </div>
            <form onSubmit={submitFollowUp} className="grid sm:grid-cols-4 gap-2">
              <select className="input-field" value={followUpForm.channel} onChange={(e) => setFollowUpForm({ ...followUpForm, channel: e.target.value })}>
                <option value="PHONE">Phone Call</option>
                <option value="WHATSAPP">WhatsApp</option>
                <option value="EMAIL">Email</option>
                <option value="IN_PERSON">In Person</option>
              </select>
              <input className="input-field" placeholder="Outcome*" value={followUpForm.outcome} onChange={(e) => setFollowUpForm({ ...followUpForm, outcome: e.target.value })} required />
              <input className="input-field" placeholder="Follow-up Notes*" value={followUpForm.notes} onChange={(e) => setFollowUpForm({ ...followUpForm, notes: e.target.value })} required />
              <button type="submit" className="btn-primary text-xs">Log Follow-Up</button>
            </form>
            <div className="space-y-1.5">
              {followUps.length === 0 ? (
                <div className="text-slate-500">No follow-ups logged yet for this lead.</div>
              ) : (
                followUps.map((f) => (
                  <div key={f.id} className="rounded-lg bg-rose-50/50 border border-rose-200/70 px-3 py-2 flex justify-between">
                    <span><strong>{f.channel}</strong> · {f.outcome}: {f.notes}</span>
                    <span className="text-slate-500">{f.employee?.name || 'Staff'}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {msg && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">{msg}</div>}
      <form onSubmit={createSurvey} className="card p-5 space-y-3">
        <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
          <Compass className="w-4 h-4 text-cyan-600" /> Record Site Survey (Roof Dimensions, Shadow, GPS & Usage)
        </h3>
        <div className="grid sm:grid-cols-4 gap-3 text-xs">
          <select className="input-field" value={surveyForm.projectId || projects[0]?.id} onChange={(e) => setSurveyForm({ ...surveyForm, projectId: e.target.value })}>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.projectCode} — {p.consumer?.name}</option>
            ))}
          </select>
          <div className="flex gap-1">
            <input type="number" className="input-field" placeholder="Roof Area" value={surveyForm.roofArea} onChange={(e) => setSurveyForm({ ...surveyForm, roofArea: Number(e.target.value) })} />
            <select className="input-field w-24" value={surveyForm.areaUnit} onChange={(e) => setSurveyForm({ ...surveyForm, areaUnit: e.target.value })}>
              <option value="SQ_FT">sq.ft</option>
              <option value="SQ_M">m²</option>
            </select>
          </div>
          <select className="input-field" value={surveyForm.roofDirection} onChange={(e) => setSurveyForm({ ...surveyForm, roofDirection: e.target.value })}>
            <option value="SOUTH">South Facing</option>
            <option value="EAST">East Facing</option>
            <option value="WEST">West Facing</option>
            <option value="NORTH">North Facing</option>
          </select>
          <select className="input-field" value={surveyForm.roofType} onChange={(e) => setSurveyForm({ ...surveyForm, roofType: e.target.value })}>
            <option value="RCC">RCC Concrete</option>
            <option value="METAL">Metal Sheet</option>
            <option value="GROUND_MOUNTED">Ground-Mounted</option>
          </select>
          <input type="number" className="input-field" placeholder="Shadow %" value={surveyForm.shadowPercentage} onChange={(e) => setSurveyForm({ ...surveyForm, shadowPercentage: Number(e.target.value) })} />
          <input type="number" step="0.0001" className="input-field" placeholder="GPS Lat" value={surveyForm.gpsLat} onChange={(e) => setSurveyForm({ ...surveyForm, gpsLat: Number(e.target.value) })} />
          <input type="number" step="0.0001" className="input-field" placeholder="GPS Lng" value={surveyForm.gpsLng} onChange={(e) => setSurveyForm({ ...surveyForm, gpsLng: Number(e.target.value) })} />
          <button type="submit" className="btn-primary text-xs">Save Site Survey</button>
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b text-slate-500">
            <tr>
              <th className="p-3 text-left">Survey ID</th>
              <th className="p-3 text-left">Project & Consumer</th>
              <th className="p-3 text-left">Roof Details</th>
              <th className="p-3 text-left">Shadow & GPS</th>
              <th className="p-3 text-left">Usage & Phase</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {surveys.map((s) => (
              <tr key={s.id}>
                <td className="p-3 font-bold text-cyan-700">{s.surveyCode}</td>
                <td className="p-3">
                  <div className="font-semibold">{s.project?.projectCode}</div>
                  <div className="text-slate-500">{s.project?.consumer?.name}</div>
                </td>
                <td className="p-3">{s.roofAreaSqFt} sq.ft · {s.roofType} · {s.roofDirection}</td>
                <td className="p-3">{s.shadowPercentage}% shadow · ({s.gpsLat ?? '-'}, {s.gpsLng ?? '-'})</td>
                <td className="p-3">{s.monthlyUnitsKwh} kWh/mo · {s.connectionType}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
