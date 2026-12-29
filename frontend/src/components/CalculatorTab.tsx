'use client';

import React, { useState } from 'react';
import { Calculator, SlidersHorizontal, Save } from 'lucide-react';
import { apiRequest, formatInr } from '@/lib/api';

export default function CalculatorTab({
  projects,
  designs,
  onReload,
}: {
  projects: any[];
  designs: any[];
  onReload: () => void;
}) {
  const [inputs, setInputs] = useState({
    projectId: projects[0]?.id || '',
    monthlyUnitsKwh: 580,
    monthlyBillAmount: 4850,
    availableRoofArea: 650,
    areaUnit: 'SQ_FT',
    roofDirection: 'SOUTH',
    roofType: 'RCC',
    connectionType: 'THREE_PHASE',
    systemType: 'ON_GRID',
    panelWattageWp: 545,
    shadowPercentage: 5,
    overrideCapacityKw: '',
    overridePanelCount: '',
    overrideInverterKw: '',
    overrideBatteryKwh: '',
    engineeringNotes: '',
  });
  const [preview, setPreview] = useState<any>(null);
  const [msg, setMsg] = useState('');

  async function runPreview(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiRequest<any>('/solar-calculator/preview', {
      method: 'POST',
      body: JSON.stringify({
        monthlyUnitsKwh: Number(inputs.monthlyUnitsKwh),
        monthlyBillAmount: Number(inputs.monthlyBillAmount),
        availableRoofArea: Number(inputs.availableRoofArea),
        areaUnit: inputs.areaUnit,
        roofDirection: inputs.roofDirection,
        roofType: inputs.roofType,
        connectionType: inputs.connectionType,
        systemType: inputs.systemType,
        panelWattageWp: Number(inputs.panelWattageWp),
        shadowPercentage: Number(inputs.shadowPercentage),
      }),
    });
    setPreview(res);
  }

  async function saveDesign() {
    const pid = inputs.projectId || projects[0]?.id;
    if (!pid) return;
    const saved = await apiRequest<any>('/solar-calculator/designs', {
      method: 'POST',
      body: JSON.stringify({
        projectId: pid,
        monthlyUnitsKwh: Number(inputs.monthlyUnitsKwh),
        monthlyBillAmount: Number(inputs.monthlyBillAmount),
        availableRoofArea: Number(inputs.availableRoofArea),
        areaUnit: inputs.areaUnit,
        roofDirection: inputs.roofDirection,
        roofType: inputs.roofType,
        connectionType: inputs.connectionType,
        systemType: inputs.systemType,
        panelWattageWp: Number(inputs.panelWattageWp),
        shadowPercentage: Number(inputs.shadowPercentage),
        ...(inputs.overrideCapacityKw ? { overrideCapacityKw: Number(inputs.overrideCapacityKw) } : {}),
        ...(inputs.overridePanelCount ? { overridePanelCount: Number(inputs.overridePanelCount) } : {}),
        ...(inputs.overrideInverterKw ? { overrideInverterKw: Number(inputs.overrideInverterKw) } : {}),
        ...(inputs.overrideBatteryKwh ? { overrideBatteryKwh: Number(inputs.overrideBatteryKwh) } : {}),
        engineeringNotes: inputs.engineeringNotes || undefined,
      }),
    });
    setMsg(`Saved Solar Design ${saved.designCode} (Version ${saved.version}, ${saved.finalCapacityKw} kW).`);
    onReload();
  }

  return (
    <div className="space-y-5">
      {msg && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">{msg}</div>}
      <div className="grid lg:grid-cols-12 gap-5">
        <form onSubmit={runPreview} className="lg:col-span-6 card p-5 space-y-4">
          <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
            <Calculator className="w-4 h-4 text-amber-600" /> Solar Planning & Sizing Inputs
          </h3>
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-600 block mb-1">Target Project</label>
              <select className="input-field" value={inputs.projectId || projects[0]?.id} onChange={(e) => setInputs({ ...inputs, projectId: e.target.value })}>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.projectCode} — {p.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Monthly Units (kWh)</label>
              <input type="number" className="input-field" value={inputs.monthlyUnitsKwh} onChange={(e) => setInputs({ ...inputs, monthlyUnitsKwh: Number(e.target.value) })} />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Average Bill (INR)</label>
              <input type="number" className="input-field" value={inputs.monthlyBillAmount} onChange={(e) => setInputs({ ...inputs, monthlyBillAmount: Number(e.target.value) })} />
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Available Roof Area</label>
              <div className="flex gap-1">
                <input type="number" className="input-field" value={inputs.availableRoofArea} onChange={(e) => setInputs({ ...inputs, availableRoofArea: Number(e.target.value) })} />
                <select className="input-field w-24" value={inputs.areaUnit} onChange={(e) => setInputs({ ...inputs, areaUnit: e.target.value })}>
                  <option value="SQ_FT">sq.ft</option>
                  <option value="SQ_M">m²</option>
                </select>
              </div>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Roof Direction</label>
              <select className="input-field" value={inputs.roofDirection} onChange={(e) => setInputs({ ...inputs, roofDirection: e.target.value })}>
                <option value="SOUTH">South</option>
                <option value="EAST">East</option>
                <option value="WEST">West</option>
                <option value="NORTH">North</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Roof Type</label>
              <select className="input-field" value={inputs.roofType} onChange={(e) => setInputs({ ...inputs, roofType: e.target.value })}>
                <option value="RCC">RCC</option>
                <option value="METAL">Metal</option>
                <option value="GROUND_MOUNTED">Ground-Mounted</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Connection Type</label>
              <select className="input-field" value={inputs.connectionType} onChange={(e) => setInputs({ ...inputs, connectionType: e.target.value })}>
                <option value="SINGLE_PHASE">Single-Phase</option>
                <option value="THREE_PHASE">Three-Phase</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">System Type</label>
              <select className="input-field" value={inputs.systemType} onChange={(e) => setInputs({ ...inputs, systemType: e.target.value })}>
                <option value="ON_GRID">On-Grid</option>
                <option value="HYBRID">Hybrid</option>
                <option value="OFF_GRID">Off-Grid</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Panel Wattage (Wp) / Shadow %</label>
              <div className="flex gap-1">
                <input type="number" className="input-field" value={inputs.panelWattageWp} onChange={(e) => setInputs({ ...inputs, panelWattageWp: Number(e.target.value) })} />
                <input type="number" className="input-field w-20" value={inputs.shadowPercentage} onChange={(e) => setInputs({ ...inputs, shadowPercentage: Number(e.target.value) })} />
              </div>
            </div>
          </div>

          <div className="border-t pt-3 space-y-2">
            <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-violet-600" /> Manual Engineering Adjustments (Optional Override)
            </div>
            <div className="grid grid-cols-4 gap-2 text-xs">
              <input type="number" step="0.1" className="input-field" placeholder="kW" value={inputs.overrideCapacityKw} onChange={(e) => setInputs({ ...inputs, overrideCapacityKw: e.target.value })} />
              <input type="number" className="input-field" placeholder="Panels" value={inputs.overridePanelCount} onChange={(e) => setInputs({ ...inputs, overridePanelCount: e.target.value })} />
              <input type="number" step="0.5" className="input-field" placeholder="Inv kW" value={inputs.overrideInverterKw} onChange={(e) => setInputs({ ...inputs, overrideInverterKw: e.target.value })} />
              <input type="number" step="0.5" className="input-field" placeholder="Bat kWh" value={inputs.overrideBatteryKwh} onChange={(e) => setInputs({ ...inputs, overrideBatteryKwh: e.target.value })} />
            </div>
            <input className="input-field text-xs" placeholder="Engineering notes / justification" value={inputs.engineeringNotes} onChange={(e) => setInputs({ ...inputs, engineeringNotes: e.target.value })} />
          </div>

          <div className="flex gap-2">
            <button type="submit" className="btn-primary text-xs flex-1">Calculate Recommended System</button>
            <button type="button" onClick={saveDesign} className="btn-secondary text-xs">
              <Save className="w-3.5 h-3.5" /> Save Version to Project
            </button>
          </div>
        </form>

        <div className="lg:col-span-6 card p-5 space-y-4">
          <h3 className="font-bold text-slate-900 text-sm">Calculated System Output</h3>
          {!preview ? (
            <div className="rounded-xl bg-slate-50 border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
              Click <strong>Calculate Recommended System</strong> to compute kW capacity, panel count, inverter, battery, generation, savings, payback, and CO₂ offset.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-gradient-to-br from-amber-50 to-orange-50/70 border border-amber-200/80 p-3">
                  <div className="text-[11px] text-amber-900 font-medium">Recommended Size</div>
                  <div className="text-xl font-bold text-slate-900">{preview.calculations.calcRecommendedKw} kW</div>
                </div>
                <div className="rounded-xl bg-gradient-to-br from-sky-50 to-indigo-50/70 border border-sky-200/80 p-3">
                  <div className="text-[11px] text-sky-900 font-medium">Panels / Inverter</div>
                  <div className="text-xl font-bold text-slate-900">
                    {preview.calculations.calcPanelCount} / {preview.calculations.calcInverterKw} kW
                  </div>
                </div>
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3">
                  <div className="text-[11px] text-emerald-800">Battery / Area</div>
                  <div className="text-xl font-bold text-slate-900">
                    {preview.calculations.calcBatteryKwh} kWh · {preview.calculations.calcRequiredAreaSqFt} ft²
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="border rounded-lg p-3">
                  <div className="text-slate-500">Estimated Generation</div>
                  <div className="font-bold mt-0.5">
                    {preview.calculations.calcMonthlyGenKwh} kWh/mo · {preview.calculations.calcAnnualGenKwh} kWh/yr
                  </div>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="text-slate-500">Estimated Savings & Payback</div>
                  <div className="font-bold mt-0.5">
                    {formatInr(preview.calculations.calcAnnualSavings)}/yr · {preview.calculations.calcPaybackYears} yrs
                  </div>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="text-slate-500">CO₂ Emission Reduction</div>
                  <div className="font-bold text-emerald-700 mt-0.5">
                    {preview.calculations.calcCo2OffsetTonsYr} tons / year
                  </div>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="text-slate-500">Est. Turnkey Gross Cost</div>
                  <div className="font-bold mt-0.5">{formatInr(preview.calculations.estimatedGrossCost)}</div>
                </div>
              </div>

              {preview.advisories?.length > 0 && (
                <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 p-3 text-xs text-amber-900 space-y-1">
                  {preview.advisories.map((a: string, i: number) => (
                    <div key={i}>• {a}</div>
                  ))}
                </div>
              )}
              <p className="text-[11px] text-slate-500">{preview.disclaimer}</p>
            </div>
          )}
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b text-slate-500">
            <tr>
              <th className="p-3 text-left">Design ID</th>
              <th className="p-3 text-left">Project</th>
              <th className="p-3 text-left">Calculated vs Final</th>
              <th className="p-3 text-left">Annual Yield & CO₂</th>
              <th className="p-3 text-left">Engineering Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {designs.map((d) => (
              <tr key={d.id}>
                <td className="p-3 font-bold text-teal-700">{d.designCode} (v{d.version})</td>
                <td className="p-3">{d.project?.projectCode} — {d.project?.consumer?.name}</td>
                <td className="p-3">
                  Auto {d.calcRecommendedKw}kW → Final <strong>{d.finalCapacityKw}kW</strong> ({d.finalPanelCount} panels)
                  {d.isManualOverride && <span className="ml-2 badge bg-violet-100 text-violet-900">Manual Override</span>}
                </td>
                <td className="p-3">{d.calcAnnualGenKwh} kWh/yr · {d.calcCo2OffsetTonsYr} tCO₂</td>
                <td className="p-3 text-slate-600">{d.engineeringNotes || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
