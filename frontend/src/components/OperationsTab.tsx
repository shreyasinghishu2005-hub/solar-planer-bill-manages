'use client';

import React, { useEffect, useState } from 'react';
import { Wrench, Package, AlertTriangle, Printer, CheckCircle2, ListTodo } from 'lucide-react';
import { apiRequest, formatInr, openProtectedHtml } from '@/lib/api';

export default function OperationsTab({
  mode,
  projects,
  installations,
  products,
  warehouses,
  suppliers,
  lowStock,
  purchaseOrders,
  serials,
  onReload,
}: {
  mode: 'installations' | 'inventory';
  projects: any[];
  installations: any[];
  products: any[];
  warehouses: any[];
  suppliers: any[];
  lowStock: any[];
  purchaseOrders: any[];
  serials: any[];
  onReload: () => void;
}) {
  const [msg, setMsg] = useState('');
  const [taskProjectId, setTaskProjectId] = useState(projects[0]?.id || '');
  const [tasks, setTasks] = useState<any[]>([]);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState('MEDIUM');
  const [sched, setSched] = useState({
    projectId: projects[0]?.id || '',
    technicianTeam: 'Suresh Gowda, Field Crew A',
    scheduledDate: '2027-01-04',
  });
  const [move, setMove] = useState({
    productId: products[0]?.id || '',
    warehouseId: warehouses[0]?.id || '',
    movementType: 'STOCK_IN',
    quantity: 5,
    serialNumbers: '',
    notes: '',
  });
  const [alloc, setAlloc] = useState({
    projectId: projects[0]?.id || '',
    productId: products[0]?.id || '',
    warehouseId: warehouses[0]?.id || '',
    quantity: 2,
  });

  async function scheduleInstall(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest<any>('/installations', {
        method: 'POST',
        body: JSON.stringify({
          ...sched,
          projectId: sched.projectId || projects[0]?.id,
        }),
      });
      setMsg(`Scheduled Installation ${res.installationCode}`);
      onReload();
    } catch (err: any) {
      setMsg(err.message);
    }
  }

  async function updateInstallStatus(id: string, progressStatus: string) {
    await apiRequest(`/installations/${id}/progress`, {
      method: 'PATCH',
      body: JSON.stringify({
        progressStatus,
        ...(progressStatus === 'COMPLETED'
          ? {
              netMeterSerial: `NM-${Date.now().toString().slice(-6)}`,
              inverterSerial: `INV-${Date.now().toString().slice(-6)}`,
              handoverNotes: 'Commissioned via Solar Planner Ops Dashboard.',
            }
          : {}),
      }),
    });
    setMsg(`Installation updated to ${progressStatus}`);
    onReload();
  }

  async function recordStockMovement(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/inventory/movements', {
        method: 'POST',
        body: JSON.stringify({
          productId: move.productId || products[0]?.id,
          warehouseId: move.warehouseId || warehouses[0]?.id,
          movementType: move.movementType,
          quantity: Number(move.quantity),
          notes: move.notes || undefined,
          serialNumbers: move.serialNumbers
            ? move.serialNumbers.split(',').map((s) => s.trim()).filter(Boolean)
            : undefined,
        }),
      });
      setMsg(`Recorded ${move.movementType} (${move.quantity} units).`);
      setMove({ ...move, serialNumbers: '', notes: '' });
      onReload();
    } catch (err: any) {
      setMsg(err.message);
    }
  }

  async function allocateMaterial(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/inventory/allocations', {
        method: 'POST',
        body: JSON.stringify({
          projectId: alloc.projectId || projects[0]?.id,
          productId: alloc.productId || products[0]?.id,
          warehouseId: alloc.warehouseId || warehouses[0]?.id,
          quantity: Number(alloc.quantity),
        }),
      });
      setMsg(`Allocated ${alloc.quantity} units to project.`);
      onReload();
    } catch (err: any) {
      setMsg(err.message);
    }
  }

  async function loadTasks(pid: string) {
    if (!pid) return;
    const data = await apiRequest<any[]>(`/v1/projects/${pid}/tasks`).catch(() => []);
    setTasks(data);
  }

  useEffect(() => {
    const pid = taskProjectId || projects[0]?.id;
    if (mode === 'installations' && pid) {
      loadTasks(pid);
    }
  }, [mode, taskProjectId, projects.length]);

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    const pid = taskProjectId || projects[0]?.id;
    if (!pid || !taskTitle.trim()) return;
    await apiRequest(`/v1/projects/${pid}/tasks`, {
      method: 'POST',
      body: JSON.stringify({ title: taskTitle, priority: taskPriority }),
    });
    setTaskTitle('');
    setMsg('Project task created.');
    loadTasks(pid);
  }

  async function toggleTaskStatus(taskId: string, nextStatus: string) {
    const pid = taskProjectId || projects[0]?.id;
    await apiRequest(`/v1/projects/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    if (pid) loadTasks(pid);
  }

  if (mode === 'installations') {
    return (
      <div className="space-y-5">
        {msg && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">{msg}</div>}
        <form onSubmit={scheduleInstall} className="card p-5 space-y-3">
          <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
            <Wrench className="w-4 h-4 text-orange-600" /> Schedule Project Installation & Assign Crew
          </h3>
          <div className="grid sm:grid-cols-4 gap-3 text-xs">
            <select className="input-field" value={sched.projectId || projects[0]?.id} onChange={(e) => setSched({ ...sched, projectId: e.target.value })}>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.projectCode} — {p.consumer?.name}</option>
              ))}
            </select>
            <input className="input-field" placeholder="Technician Team" value={sched.technicianTeam} onChange={(e) => setSched({ ...sched, technicianTeam: e.target.value })} required />
            <input type="date" className="input-field" value={sched.scheduledDate} onChange={(e) => setSched({ ...sched, scheduledDate: e.target.value })} required />
            <button type="submit" className="btn-primary text-xs">Schedule Installation</button>
          </div>
        </form>

        <div className="grid md:grid-cols-2 gap-4">
          {installations.map((inst) => {
            let checklist: Array<{ item: string; passed: boolean }> = [];
            try {
              checklist = JSON.parse(inst.checklistJson || '[]');
            } catch {
              checklist = [];
            }
            return (
              <div key={inst.id} className="card p-4 space-y-3 text-xs">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-bold text-orange-700">{inst.installationCode} · {inst.project?.projectCode}</div>
                    <div className="font-semibold text-slate-900 text-sm">{inst.project?.consumer?.name}</div>
                    <div className="text-stone-500">{inst.project?.consumer?.fullAddress}</div>
                  </div>
                  <span className="badge bg-amber-100 text-amber-900">{inst.progressStatus}</span>
                </div>
                <div className="text-slate-700">
                  <strong>Team:</strong> {inst.technicianTeam} · <strong>Scheduled:</strong> {inst.scheduledDate?.slice(0, 10)}
                </div>
                {checklist.length > 0 && (
                  <div className="bg-slate-50 rounded-lg p-2.5 space-y-1">
                    <div className="font-semibold text-slate-700">Quality & Commissioning Checklist</div>
                    {checklist.map((c, idx) => (
                      <div key={idx} className="flex items-center gap-1.5 text-slate-600">
                        <CheckCircle2 className={`w-3.5 h-3.5 ${c.passed ? 'text-emerald-600' : 'text-slate-300'}`} />
                        <span>{c.item}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  {inst.progressStatus !== 'IN_PROGRESS' && inst.progressStatus !== 'COMPLETED' && (
                    <button onClick={() => updateInstallStatus(inst.id, 'IN_PROGRESS')} className="btn-secondary text-[11px] py-1">
                      Start Execution
                    </button>
                  )}
                  {inst.progressStatus !== 'COMPLETED' && (
                    <button onClick={() => updateInstallStatus(inst.id, 'COMPLETED')} className="rounded bg-emerald-600 text-white px-2.5 py-1 text-[11px] font-semibold">
                      Complete & Commission (Auto-Warranties)
                    </button>
                  )}
                  <button onClick={() => openProtectedHtml(`/installations/${inst.id}/certificate-html`)} className="btn-secondary text-[11px] py-1">
                    <Printer className="w-3 h-3" /> Handover Certificate
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="card p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-bold text-slate-900 flex items-center gap-1.5 text-sm">
              <ListTodo className="w-4 h-4 text-rose-500" /> Project Execution Tasks
            </h4>
            <select
              className="input-field w-64 text-xs"
              value={taskProjectId || projects[0]?.id || ''}
              onChange={(e) => setTaskProjectId(e.target.value)}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.projectCode} — {p.title}</option>
              ))}
            </select>
          </div>

          <form onSubmit={createTask} className="grid sm:grid-cols-4 gap-2">
            <input
              className="input-field sm:col-span-2"
              placeholder="New project task (e.g., Earthing Pit Testing)"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              required
            />
            <select className="input-field" value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)}>
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
            </select>
            <button type="submit" className="btn-primary text-xs">Add Task</button>
          </form>

          <div className="space-y-1.5">
            {tasks.length === 0 ? (
              <div className="text-slate-500">No tasks added for this project yet.</div>
            ) : (
              tasks.map((t) => (
                <div key={t.id} className="rounded-xl bg-rose-50/50 border border-rose-200/70 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-slate-900">{t.title}</span>
                    <span className="ml-2 badge bg-amber-100 text-amber-800">{t.priority}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="badge bg-white border border-rose-200 text-slate-700">{t.status}</span>
                    {t.status !== 'DONE' && (
                      <button
                        type="button"
                        onClick={() => toggleTaskStatus(t.id, 'DONE')}
                        className="rounded-lg bg-emerald-600 text-white px-2.5 py-1 text-[11px] font-semibold"
                      >
                        Mark Done
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {msg && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">{msg}</div>}
      {lowStock.length > 0 && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
          <div>
            <strong>Low-Stock Alerts ({lowStock.length}):</strong>{' '}
            {lowStock.map((ls) => `${ls.product.sku} (${ls.availableQuantity} left <= reorder ${ls.product.reorderLevel})`).join(' · ')}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        <form onSubmit={recordStockMovement} className="card p-4 space-y-3 text-xs">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <Package className="w-4 h-4 text-emerald-600" /> Stock In / Out / Damaged / Return
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <select className="input-field" value={move.productId || products[0]?.id} onChange={(e) => setMove({ ...move, productId: e.target.value })}>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>
              ))}
            </select>
            <select className="input-field" value={move.warehouseId || warehouses[0]?.id} onChange={(e) => setMove({ ...move, warehouseId: e.target.value })}>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>{w.code} ({w.city})</option>
              ))}
            </select>
            <select className="input-field" value={move.movementType} onChange={(e) => setMove({ ...move, movementType: e.target.value })}>
              <option value="STOCK_IN">STOCK_IN</option>
              <option value="STOCK_OUT">STOCK_OUT</option>
              <option value="DAMAGED">DAMAGED</option>
              <option value="RETURNED">RETURNED</option>
            </select>
            <input type="number" min={1} className="input-field" value={move.quantity} onChange={(e) => setMove({ ...move, quantity: Number(e.target.value) })} />
            <input className="input-field col-span-2" placeholder="Optional Serial Numbers (comma separated)" value={move.serialNumbers} onChange={(e) => setMove({ ...move, serialNumbers: e.target.value })} />
          </div>
          <button type="submit" className="btn-primary text-xs">Record Stock Movement</button>
        </form>

        <form onSubmit={allocateMaterial} className="card p-4 space-y-3 text-xs">
          <h3 className="font-bold text-slate-900">Allocate Inventory Material to Project</h3>
          <div className="grid grid-cols-2 gap-2">
            <select className="input-field" value={alloc.projectId || projects[0]?.id} onChange={(e) => setAlloc({ ...alloc, projectId: e.target.value })}>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.projectCode} — {p.consumer?.name}</option>
              ))}
            </select>
            <select className="input-field" value={alloc.productId || products[0]?.id} onChange={(e) => setAlloc({ ...alloc, productId: e.target.value })}>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>
              ))}
            </select>
            <select className="input-field" value={alloc.warehouseId || warehouses[0]?.id} onChange={(e) => setAlloc({ ...alloc, warehouseId: e.target.value })}>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>{w.code}</option>
              ))}
            </select>
            <input type="number" min={1} className="input-field" value={alloc.quantity} onChange={(e) => setAlloc({ ...alloc, quantity: Number(e.target.value) })} />
          </div>
          <button type="submit" className="btn-secondary text-xs">Allocate to Project</button>
        </form>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b text-slate-500">
            <tr>
              <th className="p-3 text-left">SKU & Category</th>
              <th className="p-3 text-left">Product</th>
              <th className="p-3 text-left">Unit Price / GST</th>
              <th className="p-3 text-left">Warehouse Stock</th>
              <th className="p-3 text-left">Reorder Level</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-3">
                  <div className="font-bold text-teal-700">{p.sku}</div>
                  <div className="text-slate-500">{p.category}</div>
                </td>
                <td className="p-3">
                  <div className="font-semibold">{p.brand} — {p.name}</div>
                  <div className="text-slate-500">{p.wattageOrCapacity} · Warranty {p.warrantyMonths}m</div>
                </td>
                <td className="p-3">{formatInr(p.unitPrice)} (+{p.gstPercent}% GST)</td>
                <td className="p-3">
                  {(p.inventoryStocks || []).map((st: any) => (
                    <div key={st.id}>
                      {st.warehouse?.code}: <strong>{st.availableQuantity}</strong> avail / {st.reservedQuantity} res
                    </div>
                  ))}
                </td>
                <td className="p-3">{p.reorderLevel} {p.unit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid md:grid-cols-2 gap-4 text-xs">
        <div className="card p-4">
          <h4 className="font-bold text-slate-900 mb-2">Purchase Orders ({purchaseOrders.length})</h4>
          {purchaseOrders.map((po) => (
            <div key={po.id} className="border-b py-2 flex justify-between">
              <div>
                <div className="font-semibold">{po.poNumber} · {po.supplier?.name}</div>
                <div className="text-slate-500">{po.warehouse?.code} · {formatInr(po.totalAmount)}</div>
              </div>
              <span className="badge bg-slate-100 text-slate-800 h-fit">{po.status}</span>
            </div>
          ))}
        </div>
        <div className="card p-4">
          <h4 className="font-bold text-slate-900 mb-2">Tracked Serial Numbers ({serials.length})</h4>
          {serials.slice(0, 8).map((s) => (
            <div key={s.id} className="border-b py-1.5 flex justify-between">
              <span><strong>{s.serialNumber}</strong> · {s.product?.sku}</span>
              <span className="badge bg-slate-100 text-slate-700">{s.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
