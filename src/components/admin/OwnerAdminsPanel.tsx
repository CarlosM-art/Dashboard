import React, { useCallback, useEffect, useState } from 'react';
import { Crown, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useServer } from '../../context/ServerContext';
import {
  addOwnerAdminApi,
  fetchOwnerAdminsApi,
  removeOwnerAdminApi,
} from '../../services/serverApi';
import { PortalAdminRecord } from '../../types/mcb';

export const OwnerAdminsPanel: React.FC = () => {
  const { currentUser, csrfToken, pushToast } = useServer();
  const [ownerSteamId, setOwnerSteamId] = useState('76561198874971152');
  const [envAdmins, setEnvAdmins] = useState<string[]>([]);
  const [admins, setAdmins] = useState<PortalAdminRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [provider, setProvider] = useState<'steam' | 'discord'>('steam');
  const [providerId, setProviderId] = useState('');
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchOwnerAdminsApi();
      if (res.ok) {
        if (res.ownerSteamId) setOwnerSteamId(res.ownerSteamId);
        setEnvAdmins(res.envSteamAdmins || []);
        setAdmins(res.admins || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser?.isOwner) {
      loadAdmins();
    }
  }, [currentUser?.isOwner, loadAdmins]);

  if (!currentUser?.isOwner) {
    return (
      <div className="hud-card rounded-lg p-6 border-[#EF4444]/50 text-center text-sm text-red-200">
        Acesso exclusivo do Fundador (Chave Mestra SteamID).
      </div>
    );
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!providerId.trim()) return;
    setBusy(true);
    try {
      const res = await addOwnerAdminApi(csrfToken, {
        provider,
        providerId: providerId.trim(),
        label: label.trim() || 'Administrador MCB',
      });
      if (res.ok) {
        setAdmins(res.admins || []);
        setProviderId('');
        setLabel('');
        pushToast({
          type: 'success',
          title: 'Administrador Adicionado',
          message: `${provider.toUpperCase()} ${providerId.trim()} liberado com permissão Admin.`,
        });
      } else {
        pushToast({
          type: 'danger',
          title: 'Não foi possível adicionar',
          message: res.error || 'Verifique o ID informado.',
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (item: PortalAdminRecord) => {
    setBusy(true);
    try {
      const res = await removeOwnerAdminApi(csrfToken, {
        provider: item.provider,
        providerId: item.provider_id,
      });
      if (res.ok) {
        setAdmins(res.admins || []);
        pushToast({
          type: 'info',
          title: 'Permissão Admin Revogada',
          message: `${item.label} (${item.provider_id}) voltou para acesso de jogador comum.`,
        });
      } else {
        pushToast({
          type: 'danger',
          title: 'Erro ao revogar',
          message: res.error || 'Tente novamente.',
        });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner Chave Mestra */}
      <div className="hud-card hud-corners rounded-lg p-6 border-[#F59E0B]/60 bg-gradient-to-r from-[#141920] to-[#241C0F]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-[#F59E0B] flex items-center gap-2">
              <Crown className="w-4 h-4" /> CHAVE MESTRA DO PORTAL // HIERARQUIA MÁXIMA
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white mt-1">
              GESTÃO DE ADMINISTRADORES MCB
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Apenas o seu SteamID (<strong className="font-mono text-[#F59E0B]">{ownerSteamId}</strong>)
              tem permissão para promover ou revogar administradores. Nenhum outro admin pode
              acessar este painel ou ter privilégios acima de você.
            </p>
          </div>
          <div className="bg-[#0B0E11] border border-[#F59E0B]/50 rounded px-4 py-2.5 font-mono text-xs text-center shrink-0">
            <div className="text-[#F59E0B] font-bold">OWNER ATIVO</div>
            <div className="text-slate-300 mt-0.5">{ownerSteamId}</div>
          </div>
        </div>
      </div>

      {/* Formulário para Adicionar Admin */}
      <section className="hud-card rounded-lg p-6 space-y-4">
        <h3 className="font-display font-bold text-xl text-white flex items-center gap-2">
          <Plus className="w-5 h-5 text-emerald-400" />
          ADICIONAR NOVO ADMINISTRADOR
        </h3>

        <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-2">
            <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
              Plataforma
            </label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as 'steam' | 'discord')}
              className="w-full px-3 py-2.5 rounded bg-[#0B0E11] border border-[#232B35] text-sm text-white"
            >
              <option value="steam">SteamID64</option>
              <option value="discord">Discord ID</option>
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
              {provider === 'steam' ? 'SteamID64 (17 dígitos)' : 'Discord User ID'}
            </label>
            <input
              type="text"
              required
              value={providerId}
              onChange={(e) => setProviderId(e.target.value.replace(/\D/g, ''))}
              placeholder={provider === 'steam' ? 'Ex: 76561198662391381' : 'Ex: 234567890123456789'}
              className="w-full px-3 py-2.5 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#F59E0B] focus:outline-none text-sm font-mono text-white"
            />
          </div>

          <div className="md:col-span-4">
            <label className="block font-mono text-[10px] uppercase text-slate-400 mb-1">
              Nome / Cargo do Admin
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ex: Cap_Fulano — Moderação"
              maxLength={60}
              className="w-full px-3 py-2.5 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#F59E0B] focus:outline-none text-sm text-white"
            />
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={busy || !providerId.trim()}
              className="w-full py-2.5 px-4 rounded bg-[#4B6B43] hover:bg-[#5B8052] disabled:opacity-50 text-white text-sm font-semibold border border-[#5B8052]"
            >
              Adicionar
            </button>
          </div>
        </form>
      </section>

      {/* Lista de Admins Cadastrados pelo Portal (SQLite) */}
      <section className="hud-card rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-xl text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#06B6D4]" />
            ADMINISTRADORES CADASTRADOS NO PORTAL ({admins.length})
          </h3>
          {envAdmins.length > 0 && (
            <span className="font-mono text-[11px] text-slate-400">
              +{envAdmins.length} via .env (STEAM_ADMIN_IDS)
            </span>
          )}
        </div>

        {loading ? (
          <div className="font-mono text-xs text-slate-400 py-4">Carregando administradores...</div>
        ) : admins.length === 0 ? (
          <div className="bg-[#0B0E11] border border-[#232B35] rounded p-5 text-center font-mono text-xs text-slate-400">
            Nenhum administrador adicionado pelo portal ainda. Use o formulário acima para liberar
            novos SteamIDs ou Discord IDs.
          </div>
        ) : (
          <div className="space-y-2">
            {admins.map((item) => (
              <div
                key={item.id}
                className="bg-[#0B0E11] border border-[#232B35] rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-[#06B6D4]/15 border border-[#06B6D4]/50 text-[#06B6D4]">
                      {item.provider}
                    </span>
                    <span className="font-semibold text-sm text-white">{item.label}</span>
                  </div>
                  <div className="font-mono text-xs text-slate-400">
                    ID: <span className="text-slate-200">{item.provider_id}</span> • Adicionado em{' '}
                    {item.created_at}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleRemove(item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#EF4444]/15 hover:bg-[#EF4444] border border-[#EF4444]/60 text-red-200 hover:text-white text-xs font-semibold transition-colors self-start sm:self-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Revogar Admin
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
