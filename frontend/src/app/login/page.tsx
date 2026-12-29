'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Sun, ShieldCheck, UserCheck, KeyRound, Zap, Network } from 'lucide-react';
import { apiRequest, saveSession } from '@/lib/api';

const STAFF_PRESETS = [
  { label: 'Admin', email: 'admin@solarplanner.local', pass: 'Admin@123', pill: 'bg-rose-100 text-rose-800 hover:bg-rose-200' },
  { label: 'Super Admin (MFA)', email: 'superadmin@solarplanner.local', pass: 'Admin@123', mfa: '654321', pill: 'bg-violet-100 text-violet-800 hover:bg-violet-200' },
  { label: 'Sales Manager', email: 'salesmgr@solarplanner.local', pass: 'Admin@123', pill: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' },
  { label: 'Survey Engineer', email: 'survey@solarplanner.local', pass: 'Admin@123', pill: 'bg-amber-100 text-amber-800 hover:bg-amber-200' },
  { label: 'Project Manager', email: 'pm@solarplanner.local', pass: 'Admin@123', pill: 'bg-teal-100 text-teal-800 hover:bg-teal-200' },
  { label: 'Accountant (MFA)', email: 'accounts@solarplanner.local', pass: 'Admin@123', mfa: '654321', pill: 'bg-pink-100 text-pink-800 hover:bg-pink-200' },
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

  useEffect(() => {
    router.prefetch('/');
    router.prefetch('/portal');
    router.prefetch('/architecture');
  }, [router]);

  async function performLogin(
    targetMode: 'STAFF' | 'CONSUMER',
    id: string,
    pass: string,
    mfa?: string,
  ) {
    setError('');
    setLoading(true);
    try {
      if (targetMode === 'STAFF') {
        const res = await apiRequest<any>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: id,
            password: pass,
            ...(mfa ? { mfaCode: mfa } : {}),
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
          body: JSON.stringify({ identifier: id, password: pass }),
        });
        saveSession(res.accessToken, res.refreshToken, res.user);
        router.push('/portal');
      }
    } catch (err: any) {
      setError(err.message || 'Sign-in failed');
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await performLogin(mode, identifier, password, mfaCode);
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 bg-white/85 backdrop-blur-xl rounded-3xl overflow-hidden shadow-[0_20px_50px_-12px_rgba(244,114,182,0.20)] border border-rose-200/80">
        {/* Left Side: Clean Pastel Solar Brand & Instant Access Panel */}
        <div className="relative bg-gradient-to-br from-rose-100/85 via-pink-50/90 to-violet-100/80 text-slate-800 p-8 flex flex-col justify-between border-b md:border-b-0 md:border-r border-rose-200/70 overflow-hidden">
          <svg
            aria-hidden="true"
            viewBox="0 0 220 220"
            className="absolute -bottom-10 -right-10 w-52 h-52 opacity-40 pointer-events-none"
          >
            <circle cx="145" cy="145" r="34" fill="#fef3c7" stroke="#f59e0b" strokeOpacity="0.45" />
            <circle cx="145" cy="145" r="62" fill="none" stroke="#ec4899" strokeOpacity="0.3" strokeDasharray="4 6" />
            <circle cx="145" cy="145" r="92" fill="none" stroke="#8b5cf6" strokeOpacity="0.25" />
          </svg>

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/90 border border-rose-200 px-3 py-1 text-rose-700 text-xs font-semibold shadow-sm">
              <Sun className="w-4 h-4 text-amber-500" />
              <span>SOLAR ERP + BILLING SYSTEM</span>
            </div>
            <h1 className="text-3xl font-bold mt-4 tracking-tight text-slate-900">Solar Planner</h1>
            <p className="text-slate-700 text-sm mt-2 leading-relaxed">
              Centralized solar business platform: One Consumer ID → Multiple Projects → Financial History → Installation → Lifetime Service & AMC.
            </p>

            <div className="grid grid-cols-3 gap-2 mt-5 text-[11px]">
              <div className="rounded-xl bg-white/85 border border-rose-200/80 px-2.5 py-2 text-rose-900 font-medium shadow-sm">CRM & Leads</div>
              <div className="rounded-xl bg-white/85 border border-amber-200/80 px-2.5 py-2 text-amber-900 font-medium shadow-sm">Solar Calc</div>
              <div className="rounded-xl bg-white/85 border border-emerald-200/80 px-2.5 py-2 text-emerald-900 font-medium shadow-sm">Billing & AMC</div>
            </div>
          </div>

          <div className="relative z-10 space-y-3 mt-8">
            <div className="rounded-2xl bg-white/85 backdrop-blur border border-rose-200/80 p-3.5 text-xs shadow-sm">
              <div className="font-semibold text-slate-800 mb-2 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-500" /> Instant One-Click Staff Sign In
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STAFF_PRESETS.map((p) => (
                  <button
                    key={p.email}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setMode('STAFF');
                      setIdentifier(p.email);
                      setPassword(p.pass);
                      setMfaCode(p.mfa || '');
                      setMfaRequired(Boolean(p.mfa));
                      setMfaHint(p.mfa || null);
                      performLogin('STAFF', p.email, p.pass, p.mfa);
                    }}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${p.pill}`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white/85 backdrop-blur border border-emerald-200/80 p-3.5 text-xs flex flex-wrap items-center justify-between gap-2 shadow-sm">
              <div>
                <div className="font-semibold text-emerald-900 mb-1">Consumer Portal Demo</div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setMode('CONSUMER');
                    setIdentifier('CON-2026-0001');
                    setPassword('Solar@123');
                    setMfaRequired(false);
                    performLogin('CONSUMER', 'CON-2026-0001', 'Solar@123');
                  }}
                  className="rounded-full bg-emerald-100 text-emerald-900 hover:bg-emerald-200 px-3 py-1 text-[11px] font-semibold transition"
                >
                  Open Rajesh Sharma (CON-2026-0001)
                </button>
              </div>
              <Link
                href="/architecture"
                className="inline-flex items-center gap-1 rounded-full bg-violet-100 hover:bg-violet-200 text-violet-900 px-3 py-1.5 text-[11px] font-semibold transition"
              >
                <Network className="w-3.5 h-3.5" /> API Blueprint
              </Link>
            </div>
          </div>
        </div>

        {/* Right Side: Clean Creamy Pearl Sign-In Panel */}
        <div className="p-8 flex flex-col justify-center bg-white/90 backdrop-blur-md">
          <div className="flex rounded-2xl bg-rose-50/80 p-1 mb-6 border border-rose-200/70">
            <button
              type="button"
              onClick={() => {
                setMode('STAFF');
                setIdentifier('admin@solarplanner.local');
                setPassword('Admin@123');
                setMfaRequired(false);
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-semibold rounded-xl transition ${
                mode === 'STAFF' ? 'bg-white shadow-sm text-rose-700' : 'text-stone-500'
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
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-semibold rounded-xl transition ${
                mode === 'CONSUMER' ? 'bg-white shadow-sm text-emerald-700' : 'text-stone-500'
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
              <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-3">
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
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading ? 'Signing In...' : 'Sign In to Solar Planner'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
