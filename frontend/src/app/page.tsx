'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { Network } from 'lucide-react';
import { apiRequest, clearSession, getStoredUser, StoredSessionUser } from '@/lib/api';

async function safeFetch<T>(path: string, fallback: T): Promise<T> {
  try {
    return await apiRequest<T>(path);
  } catch {
    return fallback;
  }
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<StoredSessionUser | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [allowedModules, setAllowedModules] = useState<string[]>(['overview']);
  const [tabLoading, setTabLoading] = useState(false);
  const loadedTabsRef = useRef<Set<string>>(new Set());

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

  const loadForTab = useCallback(
    async (tab: string, options?: { force?: boolean; consumerSearch?: string; currentUser?: StoredSessionUser }) => {
      if (tab === 'api-architecture') return;
      if (!options?.force && !options?.consumerSearch && loadedTabsRef.current.has(tab)) return;

      setTabLoading(true);
      try {
        if (tab === 'overview') {
          const [ov, rmx] = await Promise.all([
            safeFetch('/reports/overview', null),
            rolesMatrix.length > 0 ? Promise.resolve(rolesMatrix) : safeFetch<any[]>('/access/roles-matrix', []),
          ]);
          setOverview(ov);
          setRolesMatrix(rmx);
          const current = options?.currentUser || getStoredUser();
          if (current && Array.isArray(rmx)) {
            const entry = rmx.find((r: any) => r.role === current.role);
            if (entry?.modules) setAllowedModules(entry.modules);
          }
        } else if (tab === 'consumers') {
          const q = options?.consumerSearch;
          const cons = await safeFetch(`/consumers${q ? `?search=${encodeURIComponent(q)}` : ''}`, []);
          setConsumers(cons);
        } else if (tab === 'leads') {
          const [lds, emps] = await Promise.all([
            safeFetch('/leads', []),
            employees.length > 0 && !options?.force ? Promise.resolve(employees) : safeFetch('/access/employees', []),
          ]);
          setLeads(lds);
          setEmployees(emps);
        } else if (tab === 'surveys') {
          const [srvs, prjs] = await Promise.all([safeFetch('/surveys', []), safeFetch('/projects', [])]);
          setSurveys(srvs);
          setProjects(prjs);
        } else if (tab === 'calculator') {
          const [dsns, prjs] = await Promise.all([safeFetch('/solar-calculator/designs', []), safeFetch('/projects', [])]);
          setDesigns(dsns);
          setProjects(prjs);
        } else if (tab === 'quotations' || tab === 'orders') {
          const [qts, ords, prjs] = await Promise.all([
            safeFetch('/quotations', []),
            safeFetch('/orders', []),
            safeFetch('/projects', []),
          ]);
          setQuotations(qts);
          setOrders(ords);
          setProjects(prjs);
        } else if (tab === 'installations') {
          const [insts, prjs] = await Promise.all([safeFetch('/installations', []), safeFetch('/projects', [])]);
          setInstallations(insts);
          setProjects(prjs);
        } else if (tab === 'inventory') {
          const [prods, whs, sups, low, pos, sers, prjs] = await Promise.all([
            safeFetch('/inventory/products', []),
            safeFetch('/inventory/warehouses', []),
            safeFetch('/inventory/suppliers', []),
            safeFetch('/inventory/low-stock', []),
            safeFetch('/inventory/purchase-orders', []),
            safeFetch('/inventory/serials', []),
            projects.length > 0 && !options?.force ? Promise.resolve(projects) : safeFetch('/projects', []),
          ]);
          setProducts(prods);
          setWarehouses(whs);
          setSuppliers(sups);
          setLowStock(low);
          setPurchaseOrders(pos);
          setSerials(sers);
          setProjects(prjs);
        } else if (tab === 'finance') {
          const [fin, prjs] = await Promise.all([safeFetch('/finance/summary', null), safeFetch('/projects', [])]);
          setFinance(fin);
          setProjects(prjs);
        } else if (tab === 'subsidies') {
          const [sch, subA, prjs] = await Promise.all([
            safeFetch('/subsidies/schemes', []),
            safeFetch('/subsidies/applications', []),
            safeFetch('/projects', []),
          ]);
          setSchemes(sch);
          setSubsidyApps(subA);
          setProjects(prjs);
        } else if (tab === 'service') {
          const [tkts, wrns, amcs, cons, prjs] = await Promise.all([
            safeFetch('/service/tickets', []),
            safeFetch('/service/warranties', []),
            safeFetch('/service/amc', []),
            consumers.length > 0 && !options?.force ? Promise.resolve(consumers) : safeFetch('/consumers', []),
            projects.length > 0 && !options?.force ? Promise.resolve(projects) : safeFetch('/projects', []),
          ]);
          setTickets(tkts);
          setWarranties(wrns);
          setAmcContracts(amcs);
          setConsumers(cons);
          setProjects(prjs);
        } else if (tab === 'employees') {
          const [emps, brs] = await Promise.all([safeFetch('/access/employees', []), safeFetch('/access/branches', [])]);
          setEmployees(emps);
          setBranches(brs);
        } else if (tab === 'reports') {
          const anl = await safeFetch('/reports/analytics', null);
          setAnalytics(anl);
        } else if (tab === 'settings') {
          const [rmx, aud] = await Promise.all([
            rolesMatrix.length > 0 ? Promise.resolve(rolesMatrix) : safeFetch<any[]>('/access/roles-matrix', []),
            safeFetch('/access/audit-logs', []),
          ]);
          setRolesMatrix(rmx);
          setAuditLogs(aud);
        }
        loadedTabsRef.current.add(tab);
      } finally {
        setTabLoading(false);
      }
    },
    [consumers.length, employees.length, projects.length, rolesMatrix],
  );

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
    loadForTab('overview', { force: true, currentUser: stored });
  }, []);

  function handleSelectTab(tab: string) {
    setActiveTab(tab);
    loadForTab(tab);
  }

  function reloadCurrentTab(consumerSearch?: string) {
    loadedTabsRef.current.delete('overview');
    loadedTabsRef.current.delete(activeTab);
    loadForTab(activeTab, { force: true, consumerSearch });
    if (activeTab !== 'overview') {
      safeFetch('/reports/overview', null).then((ov) => ov && setOverview(ov));
    }
  }

  if (!user) {
    return <div className="p-8 text-sm text-stone-500">Redirecting to Solar Planner sign-in...</div>;
  }

  const currentNav = DASHBOARD_NAV.find((n) => n.id === activeTab);

  return (
    <div className="min-h-screen flex">
      <Sidebar
        activeTab={activeTab}
        onSelect={handleSelectTab}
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
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span>{currentNav?.label}</span>
              {tabLoading && (
                <span className="badge bg-rose-100 text-rose-700 text-[10px]">Syncing...</span>
              )}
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
          {activeTab === 'overview' && <OverviewTab overview={overview} onNavigate={handleSelectTab} />}
          {activeTab === 'api-architecture' && <ApiArchitectureView />}
          {activeTab === 'consumers' && (
            <ConsumersTab consumers={consumers} onReload={(q) => reloadCurrentTab(q)} />
          )}
          {(activeTab === 'leads' || activeTab === 'surveys') && (
            <LeadsAndSurveysTab
              mode={activeTab}
              leads={leads}
              surveys={surveys}
              projects={projects}
              employees={employees}
              onReload={() => reloadCurrentTab()}
            />
          )}
          {activeTab === 'calculator' && (
            <CalculatorTab projects={projects} designs={designs} onReload={() => reloadCurrentTab()} />
          )}
          {(activeTab === 'quotations' || activeTab === 'orders') && (
            <CommercialTab
              mode={activeTab}
              projects={projects}
              quotations={quotations}
              orders={orders}
              onReload={() => reloadCurrentTab()}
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
              onReload={() => reloadCurrentTab()}
            />
          )}
          {(activeTab === 'finance' || activeTab === 'subsidies') && (
            <FinanceAndSubsidyTab
              mode={activeTab}
              projects={projects}
              finance={finance}
              schemes={schemes}
              subsidyApps={subsidyApps}
              onReload={() => reloadCurrentTab()}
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
              onReload={() => reloadCurrentTab()}
            />
          )}
        </main>
      </div>
    </div>
  );
}
