import React from 'react';
import { RotateCcw, Server, Shield } from 'lucide-react';
import { useServer } from '../../context/ServerContext';
import { PortalTab } from '../../types/mcb';

export const Footer: React.FC = () => {
  const { serverStatus, setActiveTab, handleResetDemo } = useServer();

  const quickLinks: { tab: PortalTab; label: string }[] = [
    { tab: 'home', label: 'Início' },
    { tab: 'tutorials', label: 'Tutoriais' },
    { tab: 'wiki', label: 'Wiki & Regras' },
    { tab: 'vehicles', label: 'Blindados & Aéreo' },
    { tab: 'weapons', label: 'Arsenal Tático' },
    { tab: 'lore', label: 'Lore Oficial 2028' },
    { tab: 'tickets', label: 'Tickets de Suporte' },
    { tab: 'staff', label: 'Staff Atual' },
  ];

  return (
    <footer className="bg-[#090C0F] border-t border-[#232B35] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-[#232B35]">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded bg-[#4B6B43]/25 border border-[#4B6B43] flex items-center justify-center font-display font-bold text-white">
                MCB
              </div>
              <span className="font-display font-bold text-lg tracking-wide text-white">
                MODERN CONFLICT BRASIL
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-3 leading-relaxed">
              Portal tático oficial e central de operações para combate moderno brasileiro.
              Progressão de patentes, telemetria de esquadrões e comando administrativo unificado.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded bg-[#141920] border border-[#232B35] font-mono text-xs text-[#06B6D4]">
              <Server className="w-3.5 h-3.5 text-[#4B6B43]" />
              {serverStatus?.ip ?? '45.146.81.11:25723'}
            </div>
          </div>

          <div>
            <h4 className="font-mono text-xs uppercase tracking-widest text-slate-400 mb-3">
              Navegação Rápida do Portal
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {quickLinks.map((item) => (
                <button
                  key={item.tab}
                  type="button"
                  onClick={() => setActiveTab(item.tab)}
                  className="text-left text-xs text-slate-300 hover:text-[#F59E0B] transition-colors py-1"
                >
                  ▸ {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-mono text-xs uppercase tracking-widest text-slate-400 mb-3">
              Ambiente de Simulação Interativa
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Todos os dados de XP, insígnias, cadastros, troca de mapa e banimentos são persistidos
              localmente no navegador e prontos para futura conexão via API/RCON.
            </p>
            <button
              type="button"
              onClick={handleResetDemo}
              className="mt-4 inline-flex items-center gap-2 px-3 py-2 rounded bg-[#141920] hover:bg-[#1A212B] border border-[#232B35] text-xs text-slate-300 hover:text-white transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#F59E0B]" />
              Restaurar Dados de Demonstração
            </button>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 font-mono">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#4B6B43]" />
            <span>MCB — MODERN CONFLICT BRASIL • TODOS OS DIREITOS RESERVADOS</span>
          </div>
          <div>HUD TÁTICO v4.2 // ARQUITETURA PRONTA PARA RCON &amp; OAUTH2</div>
        </div>
      </div>
    </footer>
  );
};
