import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Crosshair,
  FileText,
  Home,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Radio,
  RefreshCw,
  ScrollText,
  ShieldAlert,
  Skull,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useServer } from '../../context/ServerContext';
import { PortalTab } from '../../types/mcb';

const PUBLIC_NAV_ITEMS: { id: PortalTab; label: string; icon: React.ReactNode; live?: boolean }[] = [
  { id: 'home', label: 'Início', icon: <Home className="w-4 h-4" /> },
  { id: 'killfeed', label: 'Killfeed', icon: <Skull className="w-4 h-4" />, live: true },
  { id: 'tutorials', label: 'Tutoriais', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'wiki', label: 'Wiki', icon: <FileText className="w-4 h-4" /> },
  { id: 'vehicles', label: 'Veículos', icon: <Truck className="w-4 h-4" /> },
  { id: 'weapons', label: 'Armas', icon: <Crosshair className="w-4 h-4" /> },
  { id: 'lore', label: 'Lore', icon: <ScrollText className="w-4 h-4" /> },
  { id: 'tickets', label: 'Tickets', icon: <LifeBuoy className="w-4 h-4" /> },
  { id: 'staff', label: 'Staff Atual', icon: <Users className="w-4 h-4" /> },
];

export const TopHeader: React.FC = () => {
  const {
    serverStatus,
    isSyncingA2S,
    refreshServerA2S,
    currentUser,
    tickets,
    activeTab,
    setActiveTab,
    openAuthModal,
    handleLogout,
    pushToast,
  } = useServer();

  const openTicketsCount = tickets.filter(
    (t) => t.status === 'Aberto' || t.status === 'Em Atendimento'
  ).length;

  const [copiedIp, setCopiedIp] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleCopyIp = async () => {
    const ip = serverStatus?.ip ?? '45.146.81.11:26920';
    try {
      await navigator.clipboard.writeText(ip);
    } catch {
      const input = document.createElement('input');
      input.value = ip;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopiedIp(true);
    pushToast({
      type: 'info',
      title: 'Endereço IP Copiado',
      message: `${ip} pronto para colar na conexão direta do Arma Reforger.`,
    });
    setTimeout(() => setCopiedIp(false), 2200);
  };

  const occupancyPct = serverStatus
    ? Math.min(100, Math.round((serverStatus.onlinePlayers / serverStatus.maxPlayers) * 100))
    : 68;

  const selectNav = (tab: PortalTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0B0E11]/95 backdrop-blur-md border-b border-[#232B35]">
      {/* WIDGET DE STATUS DO SERVIDOR SEMPRE VISÍVEL NO TOPO */}
      <div className="bg-[#10151C] border-b border-[#232B35] text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            {/* Indicador Real de Servidor Online / Offline */}
            {serverStatus?.isOnline !== false ? (
              <div className="flex items-center gap-2 bg-[#141920] border border-emerald-500/40 px-2.5 py-1 rounded">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                </span>
                <span className="font-mono font-semibold tracking-wider text-emerald-400 uppercase">
                  Servidor Online
                </span>
                <span className="hidden md:inline text-slate-400 font-mono">
                  • {serverStatus?.region ?? 'BR/LATAM'}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 bg-[#241215] border border-[#EF4444]/60 px-2.5 py-1 rounded">
                <span className="inline-flex rounded-full h-2.5 w-2.5 bg-[#EF4444]" />
                <span className="font-mono font-semibold tracking-wider text-[#EF4444] uppercase">
                  Servidor Offline
                </span>
              </div>
            )}

            {/* Mapa Atual Real */}
            <div className="flex items-center gap-1.5 text-slate-300">
              <MapPin className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
              <span className="text-slate-500 uppercase tracking-wider text-[11px] hidden sm:inline">
                Mapa:
              </span>
              <span className="font-medium text-slate-100 truncate max-w-[200px] sm:max-w-none">
                {serverStatus?.currentMap ?? 'Orlivka 7'}
              </span>
            </div>

            {/* Jogadores Online Reais via A2S */}
            <div className="flex items-center gap-2">
              <Radio className="w-3.5 h-3.5 text-[#06B6D4]" />
              <span className="font-mono font-semibold text-[#06B6D4]">
                {serverStatus?.onlinePlayers ?? 0} / {serverStatus?.maxPlayers ?? 128} Online
              </span>
              <div className="hidden lg:block w-20 h-1.5 bg-[#0B0E11] border border-[#232B35] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#06B6D4] transition-all duration-500"
                  style={{ width: `${occupancyPct}%` }}
                />
              </div>
              <button
                type="button"
                onClick={refreshServerA2S}
                title={
                  serverStatus?.lastSyncedAt
                    ? `Telemetria A2S real • Última leitura: ${serverStatus.lastSyncedAt} (Clique para atualizar)`
                    : 'Atualizar status A2S agora'
                }
                className="p-1 rounded bg-[#141920] border border-[#232B35] text-slate-400 hover:text-[#06B6D4] transition-colors"
              >
                <RefreshCw className={`w-3 h-3 ${isSyncingA2S ? 'animate-spin text-[#06B6D4]' : ''}`} />
              </button>
            </div>
          </div>

          {/* Botão de Clique Único para Copiar IP */}
          <button
            type="button"
            onClick={handleCopyIp}
            className={`group flex items-center gap-2 px-2.5 py-1 rounded border font-mono text-xs transition-all ${
              copiedIp
                ? 'bg-[#4B6B43]/30 border-[#4B6B43] text-emerald-300'
                : 'bg-[#141920] border-[#232B35] hover:border-[#06B6D4]/60 text-slate-200'
            }`}
            title="Clique para copiar o IP do servidor"
          >
            <span className="text-slate-400 hidden sm:inline">IP:</span>
            <span className="text-[#06B6D4] group-hover:text-cyan-300">
              {serverStatus?.ip ?? '45.146.81.11:26920'}
            </span>
            {copiedIp ? (
              <span className="inline-flex items-center gap-1 text-emerald-400 font-sans font-semibold">
                <Check className="w-3.5 h-3.5" /> Copiado!
              </span>
            ) : (
              <Copy className="w-3.5 h-3.5 text-slate-400 group-hover:text-white" />
            )}
          </button>
        </div>
      </div>

      {/* BARRA DE NAVEGAÇÃO PRINCIPAL */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand Logo MCB */}
        <button
          type="button"
          onClick={() => selectNav('home')}
          className="flex items-center gap-3 text-left group shrink-0"
        >
          <div className="w-10 h-10 rounded bg-[#4B6B43]/20 border border-[#4B6B43] flex flex-col items-center justify-center relative overflow-hidden group-hover:bg-[#4B6B43]/35 transition-colors">
            <span className="font-display font-bold text-base leading-none tracking-wider text-white">
              MCB
            </span>
            <span className="font-mono text-[9px] text-[#F59E0B] tracking-widest leading-none mt-0.5">
              BRASIL
            </span>
          </div>
          <div className="hidden sm:block">
            <div className="font-display font-bold text-lg tracking-wide leading-tight text-white">
              MODERN CONFLICT BRASIL
            </div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
              Comando Tático &amp; Operações MilSim
            </div>
          </div>
        </button>

        {/* Links Desktop */}
        <nav className="hidden xl:flex items-center gap-1">
          {PUBLIC_NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectNav(item.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#4B6B43]/25 text-white border border-[#4B6B43]/70 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-[#141920] border border-transparent'
                }`}
              >
                <span className={isActive ? 'text-[#F59E0B]' : 'text-slate-400'}>{item.icon}</span>
                {item.label}
                {item.live && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444] animate-pulse" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Ações de Conta / Dashboard / Admin */}
        <div className="flex items-center gap-2">
          {currentUser ? (
            <>
              <button
                type="button"
                onClick={() => selectNav('dashboard')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs sm:text-sm font-semibold border transition-all ${
                  activeTab === 'dashboard'
                    ? 'bg-[#4B6B43] text-white border-[#5B8052]'
                    : 'bg-[#141920] text-slate-100 border-[#232B35] hover:border-[#4B6B43]'
                }`}
              >
                <LayoutDashboard className="w-4 h-4 text-[#F59E0B]" />
                <span>Dashboard</span>
                <span className="hidden md:inline font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#0B0E11]/70 text-[#F59E0B]">
                  Nv.{currentUser.level}
                </span>
              </button>

              {currentUser.role === 'admin' && (
                <>
                  <button
                    type="button"
                    onClick={() => selectNav('admin-tickets')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs sm:text-sm font-semibold border transition-all ${
                      activeTab === 'admin-tickets'
                        ? 'bg-[#F59E0B]/25 text-amber-200 border-[#F59E0B]'
                        : 'bg-[#141920] text-amber-200 border-[#F59E0B]/40 hover:bg-[#F59E0B]/15'
                    }`}
                    title="Fila exclusiva de Tickets Abertos (Somente Admin)"
                  >
                    <Inbox className="w-4 h-4 text-[#F59E0B]" />
                    <span className="hidden sm:inline">Tickets Abertos</span>
                    {openTicketsCount > 0 && (
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#EF4444] text-white font-bold">
                        {openTicketsCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => selectNav('admin')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs sm:text-sm font-semibold border transition-all ${
                      activeTab === 'admin'
                        ? 'bg-[#EF4444]/25 text-red-200 border-[#EF4444]'
                        : 'bg-[#141920] text-red-300 border-[#EF4444]/40 hover:bg-[#EF4444]/15'
                    }`}
                  >
                    <ShieldAlert className="w-4 h-4 text-[#EF4444]" />
                    <span className="hidden sm:inline">Admin</span>
                  </button>
                </>
              )}

              <div className="hidden md:flex flex-col items-end px-2 border-l border-[#232B35]">
                <span className="text-xs font-semibold text-white leading-tight">
                  {currentUser.nickname}
                </span>
                <span className="text-[10px] font-mono text-[#F59E0B] leading-tight">
                  {currentUser.rank}
                </span>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                title="Encerrar sessão (Logout)"
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#141920] hover:bg-[#EF4444]/15 text-slate-300 hover:text-red-300 border border-[#232B35] hover:border-[#EF4444]/50 text-xs font-medium transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sair</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={openAuthModal}
              className="flex items-center gap-2 px-4 py-2 rounded bg-[#4B6B43] hover:bg-[#5B8052] text-white text-sm font-semibold border border-[#5B8052] shadow transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>Login / Alistar</span>
            </button>
          )}

          {/* Menu Mobile / Tablet */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="xl:hidden p-2 rounded bg-[#141920] border border-[#232B35] text-slate-200 hover:text-white"
            aria-label="Abrir navegação"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Gaveta de Navegação Responsiva */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-[#141920] border-b border-[#232B35] px-4 py-3 space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PUBLIC_NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectNav(item.id)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded text-sm font-medium border text-left ${
                    isActive
                      ? 'bg-[#4B6B43]/30 text-white border-[#4B6B43]'
                      : 'bg-[#0B0E11]/70 text-slate-300 border-[#232B35]'
                  }`}
                >
                  <span className={isActive ? 'text-[#F59E0B]' : 'text-slate-400'}>
                    {item.icon}
                  </span>
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
};
