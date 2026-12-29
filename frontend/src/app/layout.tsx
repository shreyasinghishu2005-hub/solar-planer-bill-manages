import type { Metadata } from 'next';
import './globals.css';
import FloralBackdrop from '@/components/FloralBackdrop';

export const metadata: Metadata = {
  title: 'Solar Planner — Centralized Solar ERP + CRM',
  description:
    'Centralized platform for consumers, leads, site surveys, solar planning, quotations, orders, installations, inventory, finance, subsidies, and after-sales service.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased relative">
        <FloralBackdrop />
        <div className="relative z-10 min-h-screen">{children}</div>
      </body>
    </html>
  );
}
