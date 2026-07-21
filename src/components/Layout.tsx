import type { ReactNode } from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  Package,
  Users,
  ClipboardList,
  DollarSign,
} from 'lucide-react';
import type { TabName } from '../types';

interface LayoutProps {
  children: ReactNode;
  activeTab: TabName;
  onTabChange: (tab: TabName) => void;
}

const tabs: { id: TabName; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Inicio', icon: LayoutDashboard },
  { id: 'new-order', label: 'Pedir', icon: PlusCircle },
  { id: 'products', label: 'Productos', icon: Package },
  { id: 'employees', label: 'Empleados', icon: Users },
  { id: 'orders', label: 'Pedidos', icon: ClipboardList },
  { id: 'prices', label: 'Precios', icon: DollarSign },
];

export default function Layout({ children, activeTab, onTabChange }: LayoutProps) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-brand-200 bg-brand-500 px-4 py-3">
        <h1 className="text-center text-lg font-bold text-white tracking-tight">
          🥪 Bocata Tracker
        </h1>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 pb-24 pt-4">
        {children}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-10 mx-auto max-w-lg border-t border-gray-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
        <div className="flex items-center justify-around">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex flex-col items-center gap-0.5 px-2 py-2 text-[10px] font-medium transition-colors
                  ${isActive
                    ? 'text-brand-600'
                    : 'text-gray-400 hover:text-gray-600'
                  }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? 'text-brand-500' : ''}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
