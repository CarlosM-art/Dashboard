import React, { useMemo, useState } from 'react';
import { Columns2, List, MessageSquare, RefreshCw, Search, Terminal } from 'lucide-react';
import { useServer } from '../../context/ServerContext';
import { LiveChatMessage } from '../../types/mcb';

type ChannelFilter = 'ALL' | 'GLOBAL' | 'TEAM' | 'SQUAD' | 'LOCAL';
type TeamFilter = 'ALL' | 'UK' | 'RUS';

const CHANNEL_STYLES: Record<string, string> = {
  GLOBAL: 'bg-[#06B6D4]/15 border-[#06B6D4]/50 text-cyan-300',
  TEAM: 'bg-[#F59E0B]/15 border-[#F59E0B]/50 text-amber-300',
  SQUAD: 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300',
  LOCAL: 'bg-slate-700/40 border-slate-600 text-slate-300',
  OTHER: 'bg-slate-700/40 border-slate-600 text-slate-300',
};

function TeamPill({ code }: { code: string }) {
  if (code === 'UK')
    return (
      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-400/50 text-sky-300 shrink-0">
        UK
      </span>
    );
  if (code === 'RUS')
    return (
      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#EF4444]/15 border border-[#EF4444]/50 text-red-300 shrink-0">
        RUS
      </span>
    );
  return (
    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 border border-[#232B35] text-slate-400 shrink-0">
      —
    </span>
  );
}

function ChatRow({ msg, onPickName }: { msg: LiveChatMessage; onPickName: (n: string) => void }) {
  return (
    <div className="bg-[#0B0E11] border border-[#232B35] hover:border-slate-700 rounded p-2.5 text-xs sm:text-sm">
      <div className="flex flex-wrap items-center gap-1.5 mb-1">
        <span className="font-mono text-[11px] text-slate-500">[{msg.time}]</span>
        <span
          className={`font-mono text-[10px] px-1.5 py-0.5 rounded border uppercase ${
            CHANNEL_STYLES[msg.channelCode] ?? CHANNEL_STYLES.OTHER
          }`}
        >
          {msg.channelLabel}
        </span>
        <TeamPill code={msg.factionCode} />
        <button
          type="button"
          onClick={() => onPickName(msg.playerName)}
          className="font-semibold text-white hover:text-[#06B6D4] truncate max-w-[200px]"
          title="Filtrar mensagens deste jogador"
        >
          {msg.playerName}
        </button>
      </div>
      <p className="text-slate-200 break-words leading-relaxed">{msg.message}</p>
    </div>
  );
}

export const StaffChatPanel: React.FC = () => {
  const { staffLogs, isSyncingStaff, refreshStaffLogs } = useServer();
  const [channel, setChannel] = useState<ChannelFilter>('ALL');
  const [team, setTeam] = useState<TeamFilter>('ALL');
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'split' | 'feed'>('split');

  const messages = staffLogs?.chatMessages ?? [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      if (channel !== 'ALL' && m.channelCode !== channel) return false;
      if (team !== 'ALL' && m.factionCode !== team) return false;
      if (q && !m.playerName.toLowerCase().includes(q) && !m.message.toLowerCase().includes(q))
        return false;
      return true;
    });
  }, [messages, channel, team, search]);

  const ukMessages = filtered.filter((m) => m.factionCode === 'UK');
  const rusMessages = filtered.filter((m) => m.factionCode === 'RUS');
  const noTeamCount = filtered.length - ukMessages.length - rusMessages.length;

  const countBy = (code: string) => messages.filter((m) => m.channelCode === code).length;

  return (
    <div className="space-y-6">
      <div className="hud-card hud-corners rounded-lg p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-[#06B6D4] flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#F59E0B]" /> COMUNICAÇÕES DO SERVIDOR // AO VIVO
            </div>
            <h1 className="font-display font-bold text-3xl text-white mt-1">CHAT DO SERVIDOR (SOMENTE STAFF)</h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Mensagens do chat Geral, de Equipe, de Esquadrão e Local, separadas por UK e RUS.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="bg-[#0B0E11] border border-[#232B35] rounded px-3 py-1.5 font-mono text-[11px] text-slate-300">
              <span className="text-cyan-300">{countBy('GLOBAL')}</span> geral ·{' '}
              <span className="text-amber-300">{countBy('TEAM')}</span> equipe ·{' '}
              <span className="text-emerald-300">{countBy('SQUAD')}</span> esquadrão
            </div>
            <button
              type="button"
              onClick={refreshStaffLogs}
              disabled={isSyncingStaff}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#4B6B43] hover:bg-[#5B8052] disabled:opacity-60 text-white text-xs font-semibold border border-[#5B8052]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingStaff ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
          </div>
        </div>

        {/* Filtros */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-2 border-t border-[#232B35]">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'ALL', label: 'Todos os canais' },
                { id: 'GLOBAL', label: 'Geral' },
                { id: 'TEAM', label: 'Equipe' },
                { id: 'SQUAD', label: 'Esquadrão' },
                { id: 'LOCAL', label: 'Local' },
              ] as const
            ).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setChannel(c.id)}
                className={`px-3 py-1.5 rounded text-xs font-semibold border transition-colors ${
                  channel === c.id
                    ? 'bg-[#4B6B43] text-white border-[#5B8052]'
                    : 'bg-[#0B0E11] text-slate-300 border-[#232B35] hover:border-slate-500'
                }`}
              >
                {c.label}
              </button>
            ))}

            <span className="w-px h-6 bg-[#232B35] mx-1 hidden sm:block" />

            {(
              [
                { id: 'ALL', label: 'Ambas equipes' },
                { id: 'UK', label: 'UK' },
                { id: 'RUS', label: 'RUS' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTeam(t.id)}
                className={`px-3 py-1.5 rounded text-xs font-semibold border transition-colors ${
                  team === t.id
                    ? t.id === 'RUS'
                      ? 'bg-[#EF4444]/25 text-red-200 border-[#EF4444]'
                      : t.id === 'UK'
                      ? 'bg-sky-500/25 text-sky-200 border-sky-400'
                      : 'bg-[#4B6B43] text-white border-[#5B8052]'
                    : 'bg-[#0B0E11] text-slate-300 border-[#232B35] hover:border-slate-500'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar jogador ou texto..."
                className="w-full pl-9 pr-3 py-1.5 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#06B6D4] focus:outline-none text-xs text-white font-mono"
              />
            </div>
            <div className="bg-[#0B0E11] p-1 rounded border border-[#232B35] flex">
              <button
                type="button"
                onClick={() => setView('split')}
                title="Separado por equipe"
                className={`p-1.5 rounded ${view === 'split' ? 'bg-[#1A212B] text-[#06B6D4]' : 'text-slate-400'}`}
              >
                <Columns2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setView('feed')}
                title="Feed único"
                className={`p-1.5 rounded ${view === 'feed' ? 'bg-[#1A212B] text-[#06B6D4]' : 'text-slate-400'}`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {messages.length === 0 ? (
        <div className="hud-card rounded-lg p-6 border-[#F59E0B]/40 space-y-2">
          <div className="flex items-center gap-2 font-mono text-xs uppercase text-[#F59E0B]">
            <Terminal className="w-4 h-4" /> Aguardando mensagens de chat
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            Nenhuma mensagem de chat foi registrada nos logs da partida atual. O registro depende da
            opção <code className="font-mono text-[#06B6D4]">m_bLogChatToConsole: "true"</code> no
            arquivo <code className="font-mono">profile/GM_Tools/gm_tools_config.json</code> e passa a
            valer após <code className="font-mono">#gmtools reload</code> no jogo ou reinício do
            servidor. Só as mensagens enviadas depois disso aparecem aqui.
          </p>
        </div>
      ) : view === 'feed' ? (
        <div className="hud-card rounded-lg p-5 space-y-2 max-h-[720px] overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="text-center font-mono text-xs text-slate-400 py-6">
              Nenhuma mensagem para os filtros selecionados.
            </div>
          ) : (
            filtered.map((m) => <ChatRow key={m.id} msg={m} onPickName={setSearch} />)
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {(['UK', 'RUS'] as const)
              .filter((code) => team === 'ALL' || team === code)
              .map((code) => {
                const list = code === 'UK' ? ukMessages : rusMessages;
                return (
                  <div
                    key={code}
                    className={`hud-card rounded-lg p-5 space-y-3 border-t-4 ${
                      code === 'UK' ? 'border-t-sky-400' : 'border-t-[#EF4444]'
                    } ${team !== 'ALL' ? 'lg:col-span-2' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <h2
                        className={`font-display font-bold text-xl ${
                          code === 'UK' ? 'text-sky-300' : 'text-red-300'
                        }`}
                      >
                        EQUIPE {code}
                      </h2>
                      <span className="font-mono text-xs text-slate-400">
                        {list.length} mensagens
                      </span>
                    </div>
                    <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
                      {list.length === 0 ? (
                        <div className="text-center font-mono text-xs text-slate-500 py-6">
                          Sem mensagens desta equipe para os filtros atuais.
                        </div>
                      ) : (
                        list.map((m) => <ChatRow key={m.id} msg={m} onPickName={setSearch} />)
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
          {noTeamCount > 0 && team === 'ALL' && (
            <p className="font-mono text-[11px] text-slate-500">
              {noTeamCount} mensagem(ns) de jogadores sem equipe definida aparecem apenas no modo
              feed único.
            </p>
          )}
        </>
      )}
    </div>
  );
};
