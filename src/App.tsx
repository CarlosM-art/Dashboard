import React from 'react';
import { AdminPanel } from './components/admin/AdminPanel';
import { AdminTicketsTab } from './components/admin/AdminTicketsTab';
import { AuthModal } from './components/auth/AuthModal';
import { PlayerDashboard } from './components/dashboard/PlayerDashboard';
import { Footer } from './components/layout/Footer';
import { ToastContainer } from './components/layout/ToastContainer';
import { TopHeader } from './components/layout/TopHeader';
import { HomeTab } from './components/tabs/HomeTab';
import { KillfeedTab } from './components/tabs/KillfeedTab';
import { LoreTab } from './components/tabs/LoreTab';
import { StaffTab } from './components/tabs/StaffTab';
import { TicketsTab } from './components/tabs/TicketsTab';
import { TutorialsTab } from './components/tabs/TutorialsTab';
import { VehiclesTab } from './components/tabs/VehiclesTab';
import { WeaponsTab } from './components/tabs/WeaponsTab';
import { WikiTab } from './components/tabs/WikiTab';
import { ServerProvider, useServer } from './context/ServerContext';

const PortalRouter: React.FC = () => {
  const { isLoading, activeTab } = useServer();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0B0E11] flex flex-col items-center justify-center gap-3 font-mono text-sm text-[#06B6D4]">
        <div className="w-10 h-10 rounded border-2 border-[#4B6B43] border-t-[#F59E0B] animate-spin" />
        <span>INICIALIZANDO HUD TÁTICO MCB...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0E11] text-slate-100">
      <TopHeader />
      <main className="flex-1">
        {activeTab === 'home' && <HomeTab />}
        {activeTab === 'killfeed' && <KillfeedTab />}
        {activeTab === 'tutorials' && <TutorialsTab />}
        {activeTab === 'wiki' && <WikiTab />}
        {activeTab === 'vehicles' && <VehiclesTab />}
        {activeTab === 'weapons' && <WeaponsTab />}
        {activeTab === 'lore' && <LoreTab />}
        {activeTab === 'tickets' && <TicketsTab />}
        {activeTab === 'staff' && <StaffTab />}
        {activeTab === 'dashboard' && <PlayerDashboard />}
        {activeTab === 'admin' && <AdminPanel />}
        {activeTab === 'admin-tickets' && <AdminTicketsTab />}
      </main>
      <Footer />
      <AuthModal />
      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <ServerProvider>
      <PortalRouter />
    </ServerProvider>
  );
}

export default App;
