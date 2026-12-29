'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sun, ShieldCheck, UserCheck, KeyRound } from 'lucide-react';
import { apiRequest, saveSession } from '@/lib/api';

const STAFF_PRESETS = [
  { label: 'Admin', email: 'admin@solarplanner.local', pass: 'Admin@123', pill: 'bg-sky-100 text-sky-800 hover:bg-sky-200' },
  { label: 'Super Admin (MFA)', email: 'superadmin@solarplanner.local', pass: 'Admin@123', mfa: '654321', pill: 'bg-violet-100 text-violet-800 hover:bg-violet-200' },
  { label: 'Sales Manager', email: 'salesmgr@solarplanner.local', pass: 'Admin@123', pill: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' },
  { label: 'Survey Engineer', email: 'survey@solarplanner.local', pass: 'Admin@123', pill: 'bg-amber-100 text-amber-800 hover:bg-amber-200' },
  { label: 'Project Manager', email: 'pm@solarplanner.local', pass: 'Admin@123', pill: 'bg-teal-100 text-teal-800 hover:bg-teal-200' },
  { label: 'Accountant (MFA)', email: 'accounts@solarplanner.local', pass: 'Admin@123', mfa: '654321', pill: 'bg-rose-100 text-rose-800 hover:bg-rose-200' },
  { label: 'Service Manager', email: 'service@solarplanner.local', pass: 'Admin@123', pill: 'bg-orange-100 text-orange-800 hover:bg-orange-200' },
];

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'STAFF' | 'CONSUMER'>('STAFF');
  const [identifier, setIdentifier] = useState('admin@solarplanner.local');
  const [password, setPassword] = useState('Admin@123');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaHint, setMfaHint] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'STAFF') {
        const res = await apiRequest<any>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: identifier,
            password,
            ...(mfaCode ? { mfaCode } : {}),
          }),
        });
        if (res.mfaRequired) {
          setMfaRequired(true);
          setMfaHint(res.demoMfaHint || '654321');
          setLoading(false);
          return;
        }
        saveSession(res.accessToken, res.refreshToken, res.user);
        router.push('/');
      } else {
        const res = await apiRequest<any>('/auth/consumer-login', {
          method: 'POST',
          body: JSON.stringify({ identifier, password }),
        });
        saveSession(res.accessToken, res.refreshToken, res.user);
        router.push('/portal');
      }
    } catch (err: any) {
      setError(err.message || 'Sign-in failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 bg-white rounded-2xl overflow-hidden shadow-lg shadow-stone-200/70 border border-stone-200">
        <div className="bg-gradient-to-br from-sky-50 via-emerald-50/75 to-amber-50/90 text-slate-800 p-8 flex flex-col justify-between border-r border-stone-200/70">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/90 border border-teal-200 px-3 py-1 text-teal-800 text-xs font-semibold shadow-sm">
              <Sun className="w-4 h-4 text-amber-500" /> SOLAR ERP + BILLING SYSTEM
            </div>
            <h1 className="text-3xl font-bold mt-4 tracking-tight text-slate-900">Solar Planner</h1>
            <p className="text-slate-600 text-sm mt-2 leading-relaxed">
              Centralized solar business platform: One Consumer ID → Multiple Projects → Financial History → Installation → Lifetime Service & AMC.
            </p>

            <div className="grid grid-cols-3 gap-2 mt-5 text-[11px]">
              <div className="rounded-lg bg-white/80 border border-sky-200/80 px-2.5 py-2 text-sky-900 font-medium">CRM & Leads</div>
              <div className="rounded-lg bg-white/80 border border-amber-200/80 px-2.5 py-2 text-amber-900 font-medium">Solar Calc</div>
              <div className="rounded-lg bg-white/80 border border-emerald-200/80 px-2.5 py-2 text-emerald-900 font-medium">Billing & AMC</div>
            </div>
          </div>

          <div className="space-y-3 mt-8">
            <div className="rounded-xl bg-white/85 backdrop-blur border border-stone-200/80 p-3.5 text-xs">
              <div className="font-semibold text-slate-800 mb-2">Quick Staff Role Presets</div>
              <div className="flex flex-wrap gap-1.5">
                {STAFF_PRESETS.map((p) => (
                  <button
                    key={p.email}
                    type="button"
                    onClick={() => {
                      setMode('STAFF');
                      setIdentifier(p.email);
                      setPassword(p.pass);
                      setMfaCode(p.mfa || '');
                      setMfaRequired(Boolean(p.mfa));
                      setMfaHint(p.mfa || null);
                    }}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${p.pill}`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-white/85 backdrop-blur border border-emerald-200/80 p-3.5 text-xs">
              <div className="font-semibold text-emerald-900 mb-1.5">Consumer Portal Demo</div>
              <button
                type="button"
                onClick={() => {
                  setMode('CONSUMER');
                  setIdentifier('CON-2026-0001');
                  setPassword('Solar@123');
                  setMfaRequired(false);
                }}
                className="rounded-full bg-emerald-100 text-emerald-900 hover:bg-emerald-200 px-3 py-1 text-[11px] font-semibold transition"
              >
                Use Rajesh Sharma (CON-2026-0001)
              </button>
            </div>
          </div>
        </div>

        <div className="p-8 flex flex-col justify-center bg-white">
          <div className="flex rounded-xl bg-stone-100 p-1 mb-6 border border-stone-200/60">
            <button
              type="button"
              onClick={() => {
                setMode('STAFF');
                setIdentifier('admin@solarplanner.local');
                setPassword('Admin@123');
                setMfaRequired(false);
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-semibold rounded-lg transition ${
                mode === 'STAFF' ? 'bg-white shadow-sm text-teal-800' : 'text-stone-500'
              }`}
            >
              <ShieldCheck className="w-4 h-4" /> Admin / Employee
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('CONSUMER');
                setIdentifier('CON-2026-0001');
                setPassword('Solar@123');
                setMfaRequired(false);
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-semibold rounded-lg transition ${
                mode === 'CONSUMER' ? 'bg-white shadow-sm text-emerald-800' : 'text-stone-500'
              }`}
            >
              <UserCheck className="w-4 h-4" /> Consumer Portal
            </button>
          </div>

          <h2 className="text-xl font-bold text-slate-900">
            {mode === 'STAFF' ? 'Staff & Operations Sign In' : 'Consumer Self-Service Portal'}
          </h2>
          <p className="text-xs text-stone-500 mt-1 mb-5">
            {mode === 'STAFF'
              ? 'Role-based access control enforces module permissions automatically.'
              : 'Access your solar project timeline, invoices, generation telemetry, warranties & tickets.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                {mode === 'STAFF' ? 'Work Email' : 'Consumer ID / Mobile / Email'}
              </label>
              <input
                className="input-field"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Password</label>
              <input
                type="password"
                className="input-field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {mfaRequired && mode === 'STAFF' && (
              <div className="rounded-lg border border-violet-200 bg-violet-50/70 p-3">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-violet-900 mb-1">
                  <KeyRound className="w-3.5 h-3.5" /> MFA Verification Code
                </label>
                <input
                  className="input-field"
                  placeholder="Enter 6-digit MFA code"
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  required
                />
                {mfaHint && (
                  <p className="text-[11px] text-violet-700 mt-1">Demo MFA code: {mfaHint}</p>
                )}
              </div>
            )}

            {error && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading ? 'Authenticating...' : 'Sign In to Solar Planner'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
