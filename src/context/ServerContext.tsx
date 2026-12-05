import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  applyGameSyncToPlayer,
  banOperatorByAdmin,
  checkRconStatusApi,
  createSupportTicketApi,
  exchangeOAuthTicket,
  fetchInitialPortalState,
  fetchLiveKillfeedApi,
  fetchLiveServerA2S,
  fetchOAuthProvidersStatus,
  fetchStaffConsoleLogsApi,
  fetchStaffLogsApi,
  fetchSupportTickets,
  loginAsDemoAccount,
  loginWithCredentials,
  loginWithExternalProvider,
  logoutCurrentSession,
  rconAnnounceApi,
  rconModerationApi,
  registerOperatorAccount,
  replySupportTicketApi,
  requestPlayerLinkCodeApi,
  resetSimulationState,
  simulateCombatMatch,
  syncPlayerWithServerApi,
  unbanOperatorByAdmin,
  updateActiveServerMap,
  updatePlayerFavoriteWeapon,
  updateSupportTicketStatusApi,
} from '../services/serverApi';
import type { RconActionResult } from '../services/serverApi';
import {
  AuditLogEntry,
  LiveKillfeedData,
  OAuthProvidersStatus,
  PlayerGameSyncData,
  PlayerLinkCodeResponse,
  PlayerProfile,
  PortalTab,
  ServerLiveStatus,
  SimulatedMatchSummary,
  StaffConsoleLogsData,
  StaffLogsData,
  SupportTicket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  UserRole,
} from '../types/mcb';

const STAFF_KEY_STORAGE = 'mcb_staff_key_session';

export interface TacticalToast {
  id: string;
  type: 'success' | 'info' | 'warning' | 'danger';
  title: string;
  message: string;
}

interface ServerContextValue {
  isLoading: boolean;
  isSyncingA2S: boolean;
  refreshServerA2S: () => Promise<void>;
  killfeed: LiveKillfeedData | null;
  isSyncingKillfeed: boolean;
  refreshKillfeed: () => Promise<void>;
  staffLogs: StaffLogsData | null;
  consoleLogs: StaffConsoleLogsData | null;
  staffUnlocked: boolean;
  isSyncingStaff: boolean;
  unlockStaffLogs: (key: string) => Promise<void>;
  refreshStaffLogs: () => Promise<void>;
  lockStaffLogs: () => void;
  rconStatus: RconActionResult | null;
  oauthProviders: OAuthProvidersStatus | null;
  playerGameSync: PlayerGameSyncData | null;
  isSyncingPlayer: boolean;
  handleSyncPlayerWithServer: (force?: boolean, silent?: boolean) => Promise<PlayerGameSyncData | null>;
  handleGenerateLinkCode: () => Promise<PlayerLinkCodeResponse | null>;
  checkRconStatus: () => Promise<void>;
  executeRconAction: (
    action: 'ban' | 'unban' | 'kick',
    payload: { guid: string; playerName: string; durationSeconds?: number; reason?: string }
  ) => Promise<RconActionResult>;
  sendRconAnnouncement: (payload: {
    target: 'ALL' | 'UK' | 'RUS';
    mode: 'BOTH' | 'POPUP' | 'CHAT';
    message: string;
  }) => Promise<RconActionResult>;
  tickets: SupportTicket[];
  handleCreateTicket: (payload: {
    category: TicketCategory;
    priority: TicketPriority;
    subject: string;
    description: string;
    reportedPlayer?: string;
    evidenceUrl?: string;
  }) => Promise<SupportTicket | null>;
  handleReplyTicket: (ticketId: string, body: string) => Promise<void>;
  handleUpdateTicketStatus: (ticketId: string, status: TicketStatus) => Promise<void>;
  serverStatus: ServerLiveStatus | null;
  players: PlayerProfile[];
  currentUser: PlayerProfile | null;
  auditLogs: AuditLogEntry[];
  activeTab: PortalTab;
  setActiveTab: (tab: PortalTab) => void;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  toasts: TacticalToast[];
  pushToast: (toast: Omit<TacticalToast, 'id'>) => void;
  dismissToast: (id: string) => void;
  handleLogin: (nickname: string, password: string) => Promise<void>;
  handleDemoLogin: (role: UserRole) => Promise<void>;
  handleAdminApiKeyLogin: (apiKey: string) => Promise<void>;
  handleRegister: (
    nickname: string,
    password: string,
    faction: PlayerProfile['faction']
  ) => Promise<void>;
  handleLogout: () => Promise<void>;
  handleSimulateMatch: () => Promise<SimulatedMatchSummary | null>;
  handleUpdateFavoriteWeapon: (weaponName: string) => Promise<void>;
  handleBanPlayer: (
    targetPlayerId: string,
    reason: string,
    duration: string,
    notes?: string
  ) => Promise<void>;
  handleUnbanPlayer: (targetPlayerId: string) => Promise<void>;
  handleChangeMap: (newMap: string) => Promise<void>;
  handleResetDemo: () => Promise<void>;
}

const ServerContext = createContext<ServerContextValue | undefined>(undefined);

export const ServerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncingA2S, setIsSyncingA2S] = useState(false);
  const [killfeed, setKillfeed] = useState<LiveKillfeedData | null>(null);
  const [isSyncingKillfeed, setIsSyncingKillfeed] = useState(false);
  const [staffKey, setStaffKey] = useState<string>(
    () => sessionStorage.getItem(STAFF_KEY_STORAGE) ?? ''
  );
  const [staffLogs, setStaffLogs] = useState<StaffLogsData | null>(null);
  const [consoleLogs, setConsoleLogs] = useState<StaffConsoleLogsData | null>(null);
  const [isSyncingStaff, setIsSyncingStaff] = useState(false);
  const [rconStatus, setRconStatus] = useState<RconActionResult | null>(null);
  const [oauthProviders, setOauthProviders] = useState<OAuthProvidersStatus | null>(null);
  const [playerGameSync, setPlayerGameSync] = useState<PlayerGameSyncData | null>(null);
  const [isSyncingPlayer, setIsSyncingPlayer] = useState(false);
  const [serverStatus, setServerStatus] = useState<ServerLiveStatus | null>(null);
  const [players, setPlayers] = useState<PlayerProfile[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [currentUser, setCurrentUser] = useState<PlayerProfile | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [activeTab, setActiveTabState] = useState<PortalTab>('home');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [toasts, setToasts] = useState<TacticalToast[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<TacticalToast, 'id'>) => {
      const id = `tst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4800);
    },
    [dismissToast]
  );

  const refreshServerA2S = useCallback(async (force = true) => {
    setIsSyncingA2S(true);
    try {
      const live = await fetchLiveServerA2S(force);
      if (live) {
        setServerStatus(live);
      }
    } finally {
      setIsSyncingA2S(false);
    }
  }, []);

  const refreshKillfeed = useCallback(async (force = true) => {
    setIsSyncingKillfeed(true);
    try {
      const kf = await fetchLiveKillfeedApi(force);
      if (kf) {
        setKillfeed(kf);
      }
    } finally {
      setIsSyncingKillfeed(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    fetchInitialPortalState().then(async ({ db, currentUser: savedUser }) => {
      if (!mounted) return;
      setServerStatus(db.serverStatus);
      setPlayers(db.players);
      setAuditLogs(db.auditLogs);
      setCurrentUser(savedUser);
      setIsLoading(false);

      const [live, kf, loadedTickets, providers] = await Promise.all([
        fetchLiveServerA2S(false),
        fetchLiveKillfeedApi(false),
        fetchSupportTickets(),
        fetchOAuthProvidersStatus(),
      ]);
      if (mounted && live) setServerStatus(live);
      if (mounted && kf) setKillfeed(kf);
      if (mounted) setTickets(loadedTickets);
      if (mounted && providers) setOauthProviders(providers);

      // Processa retorno de autenticação externa (Discord OAuth2 / Steam OpenID)
      const params = new URLSearchParams(window.location.search);
      const oauthTicket = params.get('oauth_ticket');
      const oauthError = params.get('oauth_error');

      if (oauthTicket || oauthError) {
        const cleanUrl = `${window.location.pathname}${window.location.hash}`;
        window.history.replaceState({}, document.title, cleanUrl);
      }

      if (oauthError && mounted) {
        pushToast({
          type: 'warning',
          title: 'Autenticação Externa',
          message: oauthError,
        });
      } else if (oauthTicket && mounted) {
        const exchanged = await exchangeOAuthTicket(oauthTicket);
        if (exchanged.ok && exchanged.profile && mounted) {
          const { user, db: updatedDb, isNewAccount } = await loginWithExternalProvider(
            exchanged.profile
          );
          setPlayers(updatedDb.players);
          setCurrentUser(user);
          setIsAuthModalOpen(false);
          setActiveTabState('dashboard');
          const providerLabel = exchanged.profile.provider === 'discord' ? 'Discord' : 'Steam';
          pushToast({
            type: 'success',
            title: isNewAccount
              ? `Alistamento via ${providerLabel} concluído!`
              : `Conectado via ${providerLabel}: ${user.nickname}`,
            message: `Bem-vindo ao centro tático MCB, ${user.nickname}.`,
          });
        } else if (mounted) {
          pushToast({
            type: 'danger',
            title: 'Falha na Autenticação',
            message: exchanged.error || 'Não foi possível validar sua sessão externa.',
          });
        }
      }
    });

    const intervalId = window.setInterval(async () => {
      const [live, kf, loadedTickets] = await Promise.all([
        fetchLiveServerA2S(false),
        fetchLiveKillfeedApi(false),
        fetchSupportTickets(),
      ]);
      if (mounted && live) setServerStatus(live);
      if (mounted && kf) setKillfeed(kf);
      if (mounted) setTickets(loadedTickets);
    }, 12000);

    return () => {
      mounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  const lockStaffLogs = useCallback(() => {
    sessionStorage.removeItem(STAFF_KEY_STORAGE);
    setStaffKey('');
    setStaffLogs(null);
    setConsoleLogs(null);
    setRconStatus(null);
  }, []);

  const checkRconStatus = useCallback(async () => {
    if (!staffKey) return;
    try {
      setRconStatus(await checkRconStatusApi(staffKey));
    } catch {
      setRconStatus({ ok: false, connected: false, error: 'Falha ao consultar status RCON.' });
    }
  }, [staffKey]);

  const executeRconAction = useCallback(
    async (
      action: 'ban' | 'unban' | 'kick',
      payload: { guid: string; playerName: string; durationSeconds?: number; reason?: string }
    ): Promise<RconActionResult> => {
      if (!staffKey) {
        return { ok: false, error: 'Desbloqueie a chave da staff primeiro.' };
      }
      const res = await rconModerationApi(staffKey, action, payload);
      if (res.ok) {
        const labels = { ban: 'Banimento RCON enviado', unban: 'Desbanimento RCON enviado', kick: 'Kick RCON enviado' };
        pushToast({
          type: action === 'unban' ? 'success' : 'danger',
          title: `${labels[action]}: ${payload.playerName}`,
          message: res.response || 'Comando confirmado pelo servidor.',
        });
        setStaffLogs(await fetchStaffLogsApi(staffKey, true));
      } else {
        pushToast({
          type: 'warning',
          title: 'Falha no envio RCON',
          message: res.error || 'O servidor não respondeu na porta RCON.',
        });
      }
      return res;
    },
    [staffKey, pushToast]
  );

  const unlockStaffLogs = useCallback(async (key: string) => {
    const trimmed = key.trim();
    const [data, consoleData] = await Promise.all([
      fetchStaffLogsApi(trimmed, true),
      fetchStaffConsoleLogsApi(trimmed, true).catch(() => null),
    ]);
    sessionStorage.setItem(STAFF_KEY_STORAGE, trimmed);
    setStaffKey(trimmed);
    setStaffLogs(data);
    if (consoleData) setConsoleLogs(consoleData);
  }, []);

  const refreshStaffLogs = useCallback(async () => {
    if (!staffKey) return;
    setIsSyncingStaff(true);
    try {
      const [data, consoleData] = await Promise.all([
        fetchStaffLogsApi(staffKey, true),
        fetchStaffConsoleLogsApi(staffKey, true).catch(() => null),
      ]);
      setStaffLogs(data);
      if (consoleData) setConsoleLogs(consoleData);
    } catch {
      lockStaffLogs();
    } finally {
      setIsSyncingStaff(false);
    }
  }, [staffKey, lockStaffLogs]);

  // Logs da staff: só carregam para admin logado com a chave válida
  useEffect(() => {
    if (currentUser?.role !== 'admin') {
      if (staffKey) lockStaffLogs();
      return;
    }
    if (!staffKey) return;
    let active = true;
    const load = async () => {
      try {
        const [data, consoleData] = await Promise.all([
          fetchStaffLogsApi(staffKey, false),
          fetchStaffConsoleLogsApi(staffKey, false).catch(() => null),
        ]);
        if (active) {
          setStaffLogs(data);
          if (consoleData) setConsoleLogs(consoleData);
        }
      } catch {
        if (active) lockStaffLogs();
      }
    };
    load();
    const id = window.setInterval(load, 12000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [currentUser?.role, staffKey, lockStaffLogs]);

  const sendRconAnnouncement = useCallback(
    async (payload: {
      target: 'ALL' | 'UK' | 'RUS';
      mode: 'BOTH' | 'POPUP' | 'CHAT';
      message: string;
    }): Promise<RconActionResult> => {
      if (!staffKey) {
        return { ok: false, error: 'Desbloqueie a chave da staff primeiro.' };
      }
      const res = await rconAnnounceApi(staffKey, payload);
      if (res.ok) {
        pushToast({
          type: 'success',
          title: `Aviso enviado In-Game (${payload.target})`,
          message: res.response || payload.message,
        });
      } else {
        pushToast({
          type: 'warning',
          title: 'Não foi possível enviar o aviso via RCON',
          message: res.error || 'O servidor não respondeu na porta RCON.',
        });
      }
      return res;
    },
    [staffKey, pushToast]
  );

  const setActiveTab = useCallback(
    (tab: PortalTab) => {
      if (tab === 'dashboard' && !currentUser) {
        setIsAuthModalOpen(true);
        return;
      }
      if (tab === 'admin' && currentUser?.role !== 'admin') {
        pushToast({
          type: 'danger',
          title: 'Credencial Insuficiente',
          message: 'Área restrita ao Alto Comando Administrativo MCB.',
        });
        return;
      }
      setActiveTabState(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [currentUser, pushToast]
  );

  const handleLogin = useCallback(
    async (nickname: string, password: string) => {
      const user = await loginWithCredentials(nickname, password);
      const { db } = await fetchInitialPortalState();
      setServerStatus(db.serverStatus);
      setPlayers(db.players);
      setAuditLogs(db.auditLogs);
      setCurrentUser(user);
      setIsAuthModalOpen(false);
      setActiveTabState('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      pushToast({
        type: 'success',
        title: `Autenticado: ${user.nickname}`,
        message: `Bem-vindo ao centro tático, ${user.rank}.`,
      });
    },
    [pushToast]
  );

  const handleDemoLogin = useCallback(
    async (role: UserRole) => {
      const { user, db } = await loginAsDemoAccount(role);
      setServerStatus(db.serverStatus);
      setPlayers(db.players);
      setAuditLogs(db.auditLogs);
      setCurrentUser(user);
      setIsAuthModalOpen(false);
      setActiveTabState('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      pushToast({
        type: 'info',
        title:
          role === 'admin'
            ? `Comando Admin Ativo (${user.nickname})`
            : `Modo Operador (${user.nickname})`,
        message:
          role === 'admin'
            ? 'Acesso liberado ao Dashboard Pessoal e à Área Administrativa.'
            : 'Painel do Jogador carregado. Teste a simulação de XP e insígnias!',
      });
    },
    [pushToast]
  );

  const handleAdminApiKeyLogin = useCallback(
    async (rawKey: string) => {
      const clean = rawKey.trim();
      if (!clean) {
        throw new Error('Informe a STAFF_API_KEY para autenticar como Administrador.');
      }

      const data = await fetchStaffLogsApi(clean, true);
      if (!data || data.error) {
        throw new Error(data?.error || 'API Key da Staff inválida ou não autorizada.');
      }

      sessionStorage.setItem(STAFF_KEY_STORAGE, clean);
      setStaffKey(clean);
      setStaffLogs(data);

      const { user, db } = await loginAsDemoAccount('admin');
      setServerStatus((prev) => prev ?? db.serverStatus);
      setPlayers(db.players);
      setAuditLogs(db.auditLogs);
      setCurrentUser(user);
      setIsAuthModalOpen(false);
      setActiveTabState('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });

      const [cLogs, rStatus] = await Promise.all([
        fetchStaffConsoleLogsApi(clean, true),
        checkRconStatusApi(clean),
      ]);
      if (cLogs && !('error' in cLogs)) setConsoleLogs(cLogs);
      setRconStatus(rStatus);

      pushToast({
        type: 'success',
        title: `Admin Autenticado (${user.nickname})`,
        message: 'Área Administrativa, Logs da Staff e RCON desbloqueados via API Key.',
      });
    },
    [pushToast]
  );

  const handleRegister = useCallback(
    async (nickname: string, password: string, faction: PlayerProfile['faction']) => {
      const { user, db } = await registerOperatorAccount(nickname, password, faction);
      setServerStatus(db.serverStatus);
      setPlayers(db.players);
      setAuditLogs(db.auditLogs);
      setCurrentUser(user);
      setIsAuthModalOpen(false);
      setActiveTabState('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      pushToast({
        type: 'success',
        title: 'Alistamento Concluído!',
        message: `Operador ${user.nickname} registrado em ${faction}.`,
      });
    },
    [pushToast]
  );

  const handleLogout = useCallback(async () => {
    await logoutCurrentSession();
    setCurrentUser(null);
    setPlayerGameSync(null);
    if (activeTab === 'dashboard' || activeTab === 'admin') {
      setActiveTabState('home');
    }
    pushToast({
      type: 'info',
      title: 'Sessão Encerrada',
      message: 'Desconectado do terminal tático MCB.',
    });
  }, [activeTab, pushToast]);

  const handleSyncPlayerWithServer = useCallback(
    async (force = true, silent = false): Promise<PlayerGameSyncData | null> => {
      if (!currentUser) return null;
      setIsSyncingPlayer(true);
      try {
        const res = await syncPlayerWithServerApi(currentUser, force);
        setPlayerGameSync(res);
        if (res.ok && res.linked) {
          const { updatedUser, db } = applyGameSyncToPlayer(currentUser.id, res);
          if (updatedUser) {
            setCurrentUser(updatedUser);
            setPlayers(db.players);
          }
          if (!silent || res.justLinked) {
            pushToast({
              type: 'success',
              title: res.justLinked
                ? `Conta vinculada ao servidor (${res.inGameNick})!`
                : 'Dashboard sincronizado com o servidor',
              message: res.inCurrentSession
                ? `Sessão atual: ${res.kills ?? 0} kills • ${res.deaths ?? 0} deaths • ${res.headshots ?? 0} headshots.`
                : 'Conta vinculada. Entre na partida atual para atualizar suas estatísticas ao vivo.',
            });
          }
        } else if (!silent) {
          pushToast({
            type: res.ok ? 'info' : 'warning',
            title: res.ok ? 'Conta ainda não vinculada' : 'Falha ao sincronizar',
            message:
              res.error ||
              res.hint ||
              'Gere um código !vincular e envie no chat dentro do servidor.',
          });
        }
        return res;
      } finally {
        setIsSyncingPlayer(false);
      }
    },
    [currentUser, pushToast]
  );

  const handleGenerateLinkCode = useCallback(async (): Promise<PlayerLinkCodeResponse | null> => {
    if (!currentUser) return null;
    const res = await requestPlayerLinkCodeApi(currentUser);
    if (res.ok && res.command) {
      setPlayerGameSync((prev) => ({
        ok: true,
        linked: false,
        ...(prev || {}),
        pendingCode: res.code || null,
        pendingCommand: res.command || null,
      }));
      pushToast({
        type: 'info',
        title: `Código gerado: ${res.code}`,
        message: `Envie "${res.command}" no chat dentro do servidor MCB e clique em Verificar Vinculação.`,
      });
    } else {
      pushToast({
        type: 'danger',
        title: 'Erro ao gerar código',
        message: res.error || 'Tente novamente em instantes.',
      });
    }
    return res;
  }, [currentUser, pushToast]);

  const handleSimulateMatch = useCallback(async (): Promise<SimulatedMatchSummary | null> => {
    if (!currentUser) return null;
    const { updatedUser, db, summary } = await simulateCombatMatch(currentUser.id, 500);
    setCurrentUser(updatedUser);
    setPlayers(db.players);
    setServerStatus(db.serverStatus);

    if (summary.leveledUp) {
      pushToast({
        type: 'warning',
        title: `Promoção Militar: Nível ${summary.newLevel}!`,
        message: `Nova patente alcançada: ${summary.newRank}.`,
      });
    } else {
      pushToast({
        type: 'success',
        title: `+${summary.xpGained} XP Registrados`,
        message: `Relatório pós-missão: +${summary.killsAdded} abates e +1h operacional.`,
      });
    }

    if (summary.newlyUnlockedBadges.length > 0) {
      pushToast({
        type: 'warning',
        title: 'Nova Insígnia Desbloqueada!',
        message: `Condecoração recebida: ${summary.newlyUnlockedBadges.join(', ')}`,
      });
    }

    return summary;
  }, [currentUser, pushToast]);

  const handleBanPlayer = useCallback(
    async (targetPlayerId: string, reason: string, duration: string, notes?: string) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      const db = await banOperatorByAdmin({
        adminNick: currentUser.nickname,
        targetPlayerId,
        reason,
        duration,
        notes,
      });
      setPlayers([...db.players]);
      setServerStatus({ ...db.serverStatus });
      setAuditLogs([...db.auditLogs]);
      const bannedPlayer = db.players.find((p) => p.id === targetPlayerId);
      pushToast({
        type: 'danger',
        title: `Operador Banido: ${bannedPlayer?.nickname ?? ''}`,
        message: `Motivo: ${reason} (${duration}). Registrado nos Logs de Auditoria.`,
      });
    },
    [currentUser, pushToast]
  );

  const handleUnbanPlayer = useCallback(
    async (targetPlayerId: string) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      const db = await unbanOperatorByAdmin({
        adminNick: currentUser.nickname,
        targetPlayerId,
      });
      setPlayers([...db.players]);
      setServerStatus({ ...db.serverStatus });
      setAuditLogs([...db.auditLogs]);
      const target = db.players.find((p) => p.id === targetPlayerId);
      pushToast({
        type: 'success',
        title: `Banimento Revogado`,
        message: `${target?.nickname ?? 'Operador'} reabilitado para acesso ao servidor.`,
      });
    },
    [currentUser, pushToast]
  );

  const handleChangeMap = useCallback(
    async (newMap: string) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      const db = await updateActiveServerMap({
        adminNick: currentUser.nickname,
        newMap,
      });
      setServerStatus({ ...db.serverStatus });
      setAuditLogs([...db.auditLogs]);
      pushToast({
        type: 'info',
        title: 'Mapa do Servidor Atualizado',
        message: `Em rotação ao vivo: ${newMap}`,
      });
    },
    [currentUser, pushToast]
  );

  const handleResetDemo = useCallback(async () => {
    const { db, currentUser: refreshedUser } = await resetSimulationState();
    setServerStatus({ ...db.serverStatus });
    setPlayers([...db.players]);
    setAuditLogs([...db.auditLogs]);
    setCurrentUser(refreshedUser);
    pushToast({
      type: 'info',
      title: 'Estado de Demonstração Restaurado',
      message: 'Todos os dados simulados voltaram ao padrão inicial.',
    });
  }, [pushToast]);

  const handleCreateTicket = useCallback(
    async (payload: {
      category: TicketCategory;
      priority: TicketPriority;
      subject: string;
      description: string;
      reportedPlayer?: string;
      evidenceUrl?: string;
    }): Promise<SupportTicket | null> => {
      if (!currentUser) {
        setIsAuthModalOpen(true);
        return null;
      }
      const { ticket, tickets: updated } = await createSupportTicketApi({
        author: currentUser,
        ...payload,
      });
      setTickets(updated);
      pushToast({
        type: 'success',
        title: `Ticket ${ticket.id} Aberto`,
        message: 'Sua solicitação foi encaminhada para a equipe administrativa.',
      });
      return ticket;
    },
    [currentUser, pushToast]
  );

  const handleReplyTicket = useCallback(
    async (ticketId: string, body: string) => {
      if (!currentUser || !body.trim()) return;
      const updated = await replySupportTicketApi({
        ticketId,
        sender: currentUser,
        body,
      });
      setTickets(updated);
      pushToast({
        type: 'info',
        title: `Resposta enviada (${ticketId})`,
        message: 'Mensagem registrada no histórico do ticket.',
      });
    },
    [currentUser, pushToast]
  );

  const handleUpdateFavoriteWeapon = useCallback(
    async (weaponName: string) => {
      if (!currentUser || !weaponName.trim()) return;
      const { updatedUser, db } = await updatePlayerFavoriteWeapon(currentUser.id, weaponName);
      setCurrentUser(updatedUser);
      setPlayers(db.players);
      pushToast({
        type: 'success',
        title: 'Arma Favorita Atualizada',
        message: `${weaponName} definida como armamento principal do seu perfil.`,
      });
    },
    [currentUser, pushToast]
  );

  const handleUpdateTicketStatus = useCallback(
    async (ticketId: string, status: TicketStatus) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      const updated = await updateSupportTicketStatusApi({
        ticketId,
        status,
        adminNick: currentUser.nickname,
      });
      setTickets(updated);
      pushToast({
        type: 'success',
        title: `Ticket ${ticketId}: ${status}`,
        message: `Status atualizado por ${currentUser.nickname}.`,
      });
    },
    [currentUser, pushToast]
  );

  return (
    <ServerContext.Provider
      value={{
        isLoading,
        isSyncingA2S,
        refreshServerA2S: () => refreshServerA2S(true),
        killfeed,
        isSyncingKillfeed,
        refreshKillfeed: () => refreshKillfeed(true),
        staffLogs,
        consoleLogs,
        staffUnlocked: Boolean(staffKey) && staffLogs !== null,
        isSyncingStaff,
        unlockStaffLogs,
        refreshStaffLogs,
        lockStaffLogs,
        rconStatus,
        oauthProviders,
        playerGameSync,
        isSyncingPlayer,
        handleSyncPlayerWithServer,
        handleGenerateLinkCode,
        checkRconStatus,
        executeRconAction,
        sendRconAnnouncement,
        tickets,
        handleCreateTicket,
        handleReplyTicket,
        handleUpdateTicketStatus,
        serverStatus,
        players,
        currentUser,
        auditLogs,
        activeTab,
        setActiveTab,
        isAuthModalOpen,
        openAuthModal: () => setIsAuthModalOpen(true),
        closeAuthModal: () => setIsAuthModalOpen(false),
        toasts,
        pushToast,
        dismissToast,
        handleLogin,
        handleDemoLogin,
        handleAdminApiKeyLogin,
        handleRegister,
        handleLogout,
        handleSimulateMatch,
        handleUpdateFavoriteWeapon,
        handleBanPlayer,
        handleUnbanPlayer,
        handleChangeMap,
        handleResetDemo,
      }}
    >
      {children}
    </ServerContext.Provider>
  );
};

export function useServer(): ServerContextValue {
  const ctx = useContext(ServerContext);
  if (!ctx) {
    throw new Error('useServer deve ser usado dentro de <ServerProvider>.');
  }
  return ctx;
}
