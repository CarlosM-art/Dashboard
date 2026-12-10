import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Gamepad2,
  RefreshCw,
  Search,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useServer } from '../../context/ServerContext';
import { calculateKdRatio, computeProgressFromTotalXp } from '../../data/progressionData';
import {
  fetchFriendsApi,
  removeFriendApi,
  respondFriendRequestApi,
  searchFriendsApi,
  sendFriendRequestApi,
} from '../../services/serverApi';
import { FriendEntry, FriendSearchResult } from '../../types/mcb';

export const FriendsPanel: React.FC = () => {
  const { currentUser, csrfToken, pushToast } = useServer();

  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [incoming, setIncoming] = useState<FriendEntry[]>([]);
  const [outgoing, setOutgoing] = useState<FriendEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FriendSearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  const loadFriends = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchFriendsApi();
      if (res.ok) {
        setFriends(res.friends || []);
        setIncoming(res.incomingRequests || []);
        setOutgoing(res.outgoingRequests || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    loadFriends();
    const id = window.setInterval(loadFriends, 15000);
    return () => window.clearInterval(id);
  }, [currentUser, loadFriends]);

  const onSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const results = await searchFriendsApi(searchQuery.trim());
      setSearchResults(results);
    } finally {
      setSearching(false);
    }
  };

  const onAddFriend = async (target: FriendSearchResult) => {
    const res = await sendFriendRequestApi(csrfToken, target.accountKey);
    if (res.ok) {
      pushToast({
        type: 'success',
        title: res.autoAccepted ? 'Amizade Confirmada!' : 'Pedido Enviado',
        message: res.autoAccepted
          ? `${target.nickname} agora está na sua lista de amigos.`
          : `Pedido enviado para ${target.nickname}.`,
      });
      setSearchResults((prev) => prev.filter((r) => r.accountKey !== target.accountKey));
      loadFriends();
    } else {
      pushToast({
        type: 'warning',
        title: 'Não foi possível adicionar',
        message: res.error || 'Tente novamente.',
      });
    }
  };

  const onRespond = async (reqEntry: FriendEntry, action: 'accept' | 'reject') => {
    const res = await respondFriendRequestApi(csrfToken, reqEntry.accountKey, action);
    if (res.ok) {
      pushToast({
        type: action === 'accept' ? 'success' : 'info',
        title: action === 'accept' ? 'Amigo Adicionado!' : 'Pedido Recusado',
        message:
          action === 'accept'
            ? `${reqEntry.nickname} foi adicionado ao seu esquadrão de amigos.`
            : `Pedido de ${reqEntry.nickname} recusado.`,
      });
      loadFriends();
    }
  };

  const onRemove = async (entry: FriendEntry) => {
    const res = await removeFriendApi(csrfToken, entry.accountKey);
    if (res.ok) {
      pushToast({
        type: 'info',
        title: 'Removido da Lista',
        message: `${entry.nickname} foi removido.`,
      });
      loadFriends();
    }
  };

  const playingCount = friends.filter((f) => f.isPlayingNow).length;

  return (
    <section className="hud-card hud-corners rounded-lg p-6 space-y-5 border-[#4B6B43]/60">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#232B35] pb-4">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-widest text-emerald-400 flex items-center gap-2">
            <Users className="w-4 h-4 text-[#F59E0B]" /> ESQUADRÃO DE AMIGOS // STATUS AO VIVO NO
            SERVIDOR
          </div>
          <h2 className="font-display font-bold text-2xl text-white mt-0.5 flex flex-wrap items-center gap-2.5">
            <span>MEUS AMIGOS ({friends.length})</span>
            {playingCount > 0 && (
              <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/50 text-emerald-300">
                {playingCount} Jogando Agora
              </span>
            )}
          </h2>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={loadFriends}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#0B0E11] hover:bg-[#1A212B] border border-[#232B35] text-xs font-mono text-slate-300 self-start md:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#06B6D4]' : ''}`} />
          Atualizar Status
        </button>
      </div>

      {/* Buscar e Adicionar Jogadores */}
      <form onSubmit={onSearch} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar operador cadastrado no portal pelo nickname..."
            className="w-full pl-9 pr-3 py-2.5 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#06B6D4] focus:outline-none text-xs sm:text-sm text-white"
          />
        </div>
        <button
          type="submit"
          disabled={searching || !searchQuery.trim()}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded bg-[#4B6B43] hover:bg-[#5B8052] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold border border-[#5B8052] shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          {searching ? 'Buscando...' : 'Buscar Jogador'}
        </button>
      </form>

      {/* Resultados da Busca */}
      {searchResults.length > 0 && (
        <div className="bg-[#0B0E11] border border-[#06B6D4]/40 rounded-lg p-3.5 space-y-2">
          <div className="font-mono text-[10px] uppercase text-[#06B6D4]">
            Operadores encontrados ({searchResults.length})
          </div>
          {searchResults.map((r) => {
            const prog = computeProgressFromTotalXp(r.totalXp);
            return (
              <div
                key={r.accountKey}
                className="flex items-center justify-between gap-3 bg-[#141920] border border-[#232B35] rounded p-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {r.avatarUrl ? (
                    <img
                      src={r.avatarUrl}
                      alt={r.nickname}
                      className="w-8 h-8 rounded object-cover border border-[#232B35]"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded bg-[#0B0E11] border border-[#232B35] flex items-center justify-center font-mono text-[10px] text-[#06B6D4]">
                      OP
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{r.nickname}</div>
                    <div className="font-mono text-[10px] text-slate-400">
                      Nv.{prog.level} • {prog.rank} • {r.faction}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onAddFriend(r)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#4B6B43] hover:bg-[#5B8052] text-white text-xs font-semibold shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Adicionar
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Pedidos Recebidos */}
      {incoming.length > 0 && (
        <div className="bg-[#F59E0B]/10 border border-[#F59E0B]/50 rounded-lg p-4 space-y-2.5">
          <div className="font-mono text-xs uppercase text-[#F59E0B] font-semibold">
            Pedidos de Amizade Recebidos ({incoming.length})
          </div>
          {incoming.map((req) => (
            <div
              key={req.accountKey}
              className="flex flex-wrap items-center justify-between gap-2 bg-[#0B0E11] border border-[#232B35] rounded p-3"
            >
              <div className="text-sm font-semibold text-white">{req.nickname}</div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRespond(req, 'accept')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-500 text-emerald-200 text-xs font-semibold"
                >
                  <Check className="w-3.5 h-3.5" /> Aceitar
                </button>
                <button
                  type="button"
                  onClick={() => onRespond(req, 'reject')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#EF4444]/15 hover:bg-[#EF4444]/30 border border-[#EF4444]/50 text-red-200 text-xs font-semibold"
                >
                  <X className="w-3.5 h-3.5" /> Recusar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lista de Amigos Aceitos com Status Jogando / Offline */}
      {friends.length === 0 ? (
        <div className="bg-[#0B0E11] border border-[#232B35] rounded p-6 text-center font-mono text-xs text-slate-400">
          Você ainda não adicionou amigos no portal. Busque um parceiro de esquadrão acima para
          acompanhar quando ele estiver jogando no servidor MCB!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {friends.map((f) => {
            const prog = computeProgressFromTotalXp(f.totalXp);
            return (
              <div
                key={f.accountKey}
                className={`rounded-lg p-3.5 border flex items-center justify-between gap-3 ${
                  f.isPlayingNow
                    ? 'bg-emerald-500/5 border-emerald-500/50'
                    : 'bg-[#0B0E11] border-[#232B35]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    {f.avatarUrl ? (
                      <img
                        src={f.avatarUrl}
                        alt={f.nickname}
                        className="w-10 h-10 rounded-lg object-cover border border-[#232B35]"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-[#141920] border border-[#232B35] flex items-center justify-center font-mono text-xs text-[#06B6D4]">
                        {f.nickname.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <span
                      className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-[#0B0E11] ${
                        f.isPlayingNow ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'
                      }`}
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-white truncate">
                        {f.nickname}
                      </span>
                      {f.isPlayingNow ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 shrink-0">
                          <Gamepad2 className="w-3 h-3" /> JOGANDO
                        </span>
                      ) : (
                        <span className="font-mono text-[10px] text-slate-500 shrink-0">
                          Offline
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-[11px] text-slate-400 truncate mt-0.5">
                      {f.isPlayingNow
                        ? `No servidor MCB • ${f.currentMap}`
                        : `Nv.${prog.level} ${prog.rank} • K/D ${calculateKdRatio(f.totalKills, f.totalDeaths)}`}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onRemove(f)}
                  title="Remover amigo"
                  className="p-2 rounded bg-[#141920] hover:bg-[#EF4444]/20 border border-[#232B35] hover:border-[#EF4444]/60 text-slate-400 hover:text-red-300 shrink-0"
                >
                  <UserMinus className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Pedidos Enviados */}
      {outgoing.length > 0 && (
        <div className="text-xs font-mono text-slate-400 pt-2 border-t border-[#232B35] flex flex-wrap items-center gap-2">
          <span>Pedidos aguardando resposta:</span>
          {outgoing.map((o) => (
            <span
              key={o.accountKey}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#0B0E11] border border-[#232B35] text-slate-300"
            >
              {o.nickname}
              <button
                type="button"
                onClick={() => onRemove(o)}
                className="text-slate-500 hover:text-red-300"
                title="Cancelar pedido"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </section>
  );
};
