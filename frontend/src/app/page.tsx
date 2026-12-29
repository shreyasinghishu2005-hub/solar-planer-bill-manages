'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Sidebar, { DASHBOARD_NAV } from '@/components/Sidebar';
import OverviewTab from '@/components/OverviewTab';
import ConsumersTab from '@/components/ConsumersTab';
import LeadsAndSurveysTab from '@/components/LeadsAndSurveysTab';
import CalculatorTab from '@/components/CalculatorTab';
import CommercialTab from '@/components/CommercialTab';
import OperationsTab from '@/components/OperationsTab';
import FinanceAndSubsidyTab from '@/components/FinanceAndSubsidyTab';
import ServiceAndAdminTab from '@/components/ServiceAndAdminTab';
import ApiArchitectureView from '@/components/ApiArchitectureView';
import { Flower2, Network } from 'lucide-react';
import { apiRequest, clearSession, getStoredUser, StoredSessionUser } from '@/lib/api';

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<StoredSessionUser | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [allowedModules, setAllowedModules] = useState<string[]>(['overview']);

  const [overview, setOverview] = useState<any>(null);
  const [consumers, setConsumers] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [surveys, setSurveys] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [designs, setDesigns] = useState<any[]>([]);
  const [quotations, setQuotations] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [installations, setInstallations] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [lowStock, setLowStock] = useState<any[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
  const [serials, setSerials] = useState<any[]>([]);
  const [finance, setFinance] = useState<any>(null);
  const [schemes, setSchemes] = useState<any[]>([]);
  const [subsidyApps, setSubsidyApps] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [warranties, setWarranties] = useState<any[]>([]);
  const [amcContracts, setAmcContracts] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [rolesMatrix, setRolesMatrix] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  async function safeFetch<T>(path: string, fallback: T): Promise<T> {
    try {
      return await apiRequest<T>(path);
    } catch {
      return fallback;
    }
  }

  async function loadAll(consumerSearch?: string) {
    const [
      ov,
      cons,
      lds,
      srvs,
      prjs,
      dsns,
      qts,
      ords,
      insts,
      prods,
      whs,
      sups,
      low,
      pos,
      sers,
      fin,
      sch,
      subA,
      tkts,
      wrns,
      amcs,
      emps,
      brs,
      anl,
      rmx,
      aud,
    ] = await Promise.all([
      safeFetch('/reports/overview', null),
      safeFetch(`/consumers${consumerSearch ? `?search=${encodeURIComponent(consumerSearch)}` : ''}`, []),
      safeFetch('/leads', []),
      safeFetch('/surveys', []),
      safeFetch('/projects', []),
      safeFetch('/solar-calculator/designs', []),
      safeFetch('/quotations', []),
      safeFetch('/orders', []),
      safeFetch('/installations', []),
      safeFetch('/inventory/products', []),
      safeFetch('/inventory/warehouses', []),
      safeFetch('/inventory/suppliers', []),
      safeFetch('/inventory/low-stock', []),
      safeFetch('/inventory/purchase-orders', []),
      safeFetch('/inventory/serials', []),
      safeFetch('/finance/summary', null),
      safeFetch('/subsidies/schemes', []),
      safeFetch('/subsidies/applications', []),
      safeFetch('/service/tickets', []),
      safeFetch('/service/warranties', []),
      safeFetch('/service/amc', []),
      safeFetch('/access/employees', []),
      safeFetch('/access/branches', []),
      safeFetch('/reports/analytics', null),
      safeFetch<any[]>('/access/roles-matrix', []),
      safeFetch('/access/audit-logs', []),
    ]);

    setOverview(ov);
    setConsumers(cons);
    setLeads(lds);
    setSurveys(srvs);
    setProjects(prjs);
    setDesigns(dsns);
    setQuotations(qts);
    setOrders(ords);
    setInstallations(insts);
    setProducts(prods);
    setWarehouses(whs);
    setSuppliers(sups);
    setLowStock(low);
    setPurchaseOrders(pos);
    setSerials(sers);
    setFinance(fin);
    setSchemes(sch);
    setSubsidyApps(subA);
    setTickets(tkts);
    setWarranties(wrns);
    setAmcContracts(amcs);
    setEmployees(emps);
    setBranches(brs);
    setAnalytics(anl);
    setRolesMatrix(rmx);
    setAuditLogs(aud);

    const current = getStoredUser();
    if (current && Array.isArray(rmx)) {
      const entry = rmx.find((r: any) => r.role === current.role);
      if (entry?.modules) setAllowedModules(entry.modules);
    }
  }

  useEffect(() => {
    const stored = getStoredUser();
    if (!stored) {
      router.push('/login');
      return;
    }
    if (stored.actorType === 'CONSUMER') {
      router.push('/portal');
      return;
    }
    setUser(stored);
    loadAll();
  }, []);

  if (!user) {
    return <div className="p-8 text-sm text-stone-500">Redirecting to Solar Planner sign-in...</div>;
  }

  const currentNav = DASHBOARD_NAV.find((n) => n.id === activeTab);

  return (
    <div className="min-h-screen flex">
      <Sidebar
        activeTab={activeTab}
        onSelect={setActiveTab}
        allowedModules={allowedModules}
        user={user}
        onLogout={() => {
          clearSession();
          router.push('/login');
        }}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white/75 backdrop-blur-md border-b border-rose-200/70 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-1.5">
              <span>{currentNav?.label}</span>
              <Flower2 className="w-4 h-4 text-rose-400" />
            </h1>
            <p className="text-xs text-stone-500">
              Centralized Solar Business Management · One Consumer ID → Multiple Projects → Complete History
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Link href="/architecture" className="btn-secondary text-xs py-1.5">
              <Network className="w-3.5 h-3.5 text-rose-500" /> REST API Blueprint
            </Link>
            <Link href="/login" className="btn-secondary text-xs py-1.5">
              Switch Role / Consumer Portal
            </Link>
          </div>
        </header>

        <main className="p-6 flex-1 overflow-y-auto">
          {activeTab === 'overview' && <OverviewTab overview={overview} onNavigate={setActiveTab} />}
          {activeTab === 'api-architecture' && <ApiArchitectureView />}
          {activeTab === 'consumers' && (
            <ConsumersTab consumers={consumers} onReload={(q) => loadAll(q)} />
          )}
          {(activeTab === 'leads' || activeTab === 'surveys') && (
            <LeadsAndSurveysTab
              mode={activeTab}
              leads={leads}
              surveys={surveys}
              projects={projects}
              employees={employees}
              onReload={() => loadAll()}
            />
          )}
          {activeTab === 'calculator' && (
            <CalculatorTab projects={projects} designs={designs} onReload={() => loadAll()} />
          )}
          {(activeTab === 'quotations' || activeTab === 'orders') && (
            <CommercialTab
              mode={activeTab}
              projects={projects}
              quotations={quotations}
              orders={orders}
              onReload={() => loadAll()}
            />
          )}
          {(activeTab === 'installations' || activeTab === 'inventory') && (
            <OperationsTab
              mode={activeTab}
              projects={projects}
              installations={installations}
              products={products}
              warehouses={warehouses}
              suppliers={suppliers}
              lowStock={lowStock}
              purchaseOrders={purchaseOrders}
              serials={serials}
              onReload={() => loadAll()}
            />
          )}
          {(activeTab === 'finance' || activeTab === 'subsidies') && (
            <FinanceAndSubsidyTab
              mode={activeTab}
              projects={projects}
              finance={finance}
              schemes={schemes}
              subsidyApps={subsidyApps}
              onReload={() => loadAll()}
            />
          )}
          {(activeTab === 'service' ||
            activeTab === 'employees' ||
            activeTab === 'reports' ||
            activeTab === 'settings') && (
            <ServiceAndAdminTab
              mode={activeTab}
              consumers={consumers}
              projects={projects}
              tickets={tickets}
              warranties={warranties}
              amcContracts={amcContracts}
              employees={employees}
              branches={branches}
              analytics={analytics}
              rolesMatrix={rolesMatrix}
              auditLogs={auditLogs}
              onReload={() => loadAll()}
            />
          )}
        </main>
      </div>
    </div>
  );
}
