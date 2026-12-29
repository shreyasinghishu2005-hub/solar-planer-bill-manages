'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Flower2, Sun } from 'lucide-react';
import ApiArchitectureView from '@/components/ApiArchitectureView';

export default function ArchitecturePage() {
  return (
    <div className="min-h-screen">
      <header className="bg-white/80 backdrop-blur-md border-b border-rose-200/70 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-rose-500 via-pink-500 to-teal-500 text-white shadow-sm">
            <Sun className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 font-bold text-slate-900 text-base">
              Solar Planner <Flower2 className="w-4 h-4 text-rose-500" />
            </div>
            <div className="text-xs text-rose-700 font-medium">
              Complete REST API Architecture Explorer
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Link href="/" className="btn-secondary text-xs py-1.5">
            <ArrowLeft className="w-3.5 h-3.5" /> Dashboard
          </Link>
          <Link href="/login" className="btn-primary text-xs py-1.5">
            Sign In / Portal
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        <ApiArchitectureView />
      </main>
    </div>
  );
}
