import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Solar Planner — Centralized Solar ERP + CRM',
  description:
    'Centralized platform for consumers, leads, site surveys, solar planning, quotations, orders, installations, inventory, finance, subsidies, and after-sales service.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
