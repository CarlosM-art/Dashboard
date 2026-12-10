import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  applyGameSyncToPlayer,
  applyServerProfileToPlayer,
  banOperatorByAdmin,
  buildProfileFromServerSession,
  checkRconStatusApi,
  createSupportTicketApi,
  exchangeOAuthTicket,
  fetchGlobalLeaderboardApi,
  fetchInitialPortalState,
  fetchLiveKillfeedApi,
  fetchLiveServerA2S,
  fetchOAuthProvidersStatus,
  fetchServerSessionApi,
  fetchStaffConsoleLogsApi,
  fetchStaffLogsApi,
  fetchSupportTickets,
  loginAdminApiKeyApi,
  loginAsDemoAccount,
  loginWithCredentials,
  loginWithExternalProvider,
  logoutCurrentSession,
  logoutServerSessionApi,
  rconAnnounceApi,
  rconModerationApi,
  registerOperatorAccount,
  replySupportTicketApi,
  requestPlayerLinkCodeApi,
  resetSimulationState,
  simulateCombatMatch,
  syncPlayerWithServerApi,
  unbanOperatorByAdmin,
  unlinkPlayerFromServerApi,
  updateActiveServerMap,
  updateServerFavoriteWeaponApi,
  updateSupportTicketStatusApi,
} from '../services/serverApi';
import type { RconActionResult } from '../services/serverApi';
import {
  AuditLogEntry,
  GlobalLeaderboardPlayer,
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
  csrfToken: string;
  globalLeaderboard: GlobalLeaderboardPlayer[];
  oauthProviders: OAuthProvidersStatus | null;
  playerGameSync: PlayerGameSyncData | null;
  isSyncingPlayer: boolean;
  handleSyncPlayerWithServer: (force?: boolean, silent?: boolean) => Promise<PlayerGameSyncData | null>;
  handleUnlinkPlayerFromServer: () => Promise<void>;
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
  const [csrfToken, setCsrfToken] = useState<string>('');
  const [staffVerified, setStaffVerified] = useState<boolean>(false);
  const [staffLogs, setStaffLogs] = useState<StaffLogsData | null>(null);
  const [consoleLogs, setConsoleLogs] = useState<StaffConsoleLogsData | null>(null);
  const [isSyncingStaff, setIsSyncingStaff] = useState(false);
  const [rconStatus, setRconStatus] = useState<RconActionResult | null>(null);
  const [globalLeaderboard, setGlobalLeaderboard] = useState<GlobalLeaderboardPlayer[]>([]);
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
    fetchInitialPortalState().then(async ({ db }) => {
      if (!mounted) return;
      setServerStatus(db.serverStatus);
      setPlayers(db.players);
      setAuditLogs(db.auditLogs);

      // Limpa eventual chave antiga do sessionStorage (migração para HttpOnly cookie)
      sessionStorage.removeItem('mcb_staff_key_session');

      // Valida sessão real no servidor via Cookie HttpOnly assinado
      const [serverSession, live, kf, providers, globalLb] = await Promise.all([
        fetchServerSessionApi(),
        fetchLiveServerA2S(false),
        fetchLiveKillfeedApi(false),
        fetchOAuthProvidersStatus(),
        fetchGlobalLeaderboardApi(),
      ]);

      if (mounted && serverSession?.csrfToken) {
        setCsrfToken(serverSession.csrfToken);
      }
      if (mounted && live) setServerStatus(live);
      if (mounted && kf) setKillfeed(kf);
      if (mounted && providers) setOauthProviders(providers);
      if (mounted) setGlobalLeaderboard(globalLb);

      if (mounted && serverSession?.authenticated && serverSession.user) {
        const su = serverSession.user;
        const realProfile = buildProfileFromServerSession(su);
        if (mounted) {
          setCurrentUser(realProfile);
          setStaffVerified(Boolean(su.staffVerified));
        }
        const loadedTickets = await fetchSupportTickets();
        if (mounted) setTickets(loadedTickets);
      } else if (mounted) {
        setCurrentUser(null);
        setStaffVerified(false);
        setTickets([]);
      }

      if (mounted) setIsLoading(false);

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
          if (exchanged.csrfToken) setCsrfToken(exchanged.csrfToken);
          const { user, db: updatedDb, isNewAccount } = await loginWithExternalProvider(
            exchanged.profile
          );
          setPlayers(updatedDb.players);
          setCurrentUser(user);
          setStaffVerified(Boolean(exchanged.user?.staffVerified));
          setIsAuthModalOpen(false);
          setActiveTabState('dashboard');
          const loadedTickets = await fetchSupportTickets();
          if (mounted) setTickets(loadedTickets);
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
      const [live, kf, loadedTickets, globalLb] = await Promise.all([
        fetchLiveServerA2S(false),
        fetchLiveKillfeedApi(false),
        fetchSupportTickets(),
        fetchGlobalLeaderboardApi(),
      ]);
      if (mounted && live) setServerStatus(live);
      if (mounted && kf) setKillfeed(kf);
      if (mounted) setTickets(loadedTickets);
      if (mounted) setGlobalLeaderboard(globalLb);
    }, 12000);

    return () => {
      mounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  const lockStaffLogs = useCallback(() => {
    setStaffVerified(false);
    setStaffLogs(null);
    setConsoleLogs(null);
    setRconStatus(null);
  }, []);

  const checkRconStatus = useCallback(async () => {
    if (!staffVerified) return;
    try {
      setRconStatus(await checkRconStatusApi());
    } catch {
      setRconStatus({ ok: false, connected: false, error: 'Falha ao consultar status RCON.' });
    }
  }, [staffVerified]);

  const executeRconAction = useCallback(
    async (
      action: 'ban' | 'unban' | 'kick',
      payload: { guid: string; playerName: string; durationSeconds?: number; reason?: string }
    ): Promise<RconActionResult> => {
      if (!staffVerified || !csrfToken) {
        return { ok: false, error: 'Autenticação administrativa obrigatória.' };
      }
      const res = await rconModerationApi(csrfToken, action, payload);
      if (res.ok) {
        const labels = { ban: 'Banimento RCON enviado', unban: 'Desbanimento RCON enviado', kick: 'Kick RCON enviado' };
        pushToast({
          type: action === 'unban' ? 'success' : 'danger',
          title: `${labels[action]}: ${payload.playerName}`,
          message: res.response || 'Comando confirmado pelo servidor.',
        });
        setStaffLogs(await fetchStaffLogsApi(true));
      } else {
        pushToast({
          type: 'warning',
          title: 'Falha no envio RCON',
          message: res.error || 'O servidor não respondeu na porta RCON.',
        });
      }
      return res;
    },
    [staffVerified, csrfToken, pushToast]
  );

  const unlockStaffLogs = useCallback(
    async (key: string) => {
      const trimmed = key.trim();
      let token = csrfToken;
      if (!token) {
        const sess = await fetchServerSessionApi();
        token = sess?.csrfToken || '';
        if (token) setCsrfToken(token);
      }
      const authRes = await loginAdminApiKeyApi(trimmed, token);
      if (!authRes.ok) {
        throw new Error(authRes.error || 'Chave da staff inválida.');
      }
      if (authRes.csrfToken) setCsrfToken(authRes.csrfToken);
      setStaffVerified(true);

      const [data, consoleData] = await Promise.all([
        fetchStaffLogsApi(true),
        fetchStaffConsoleLogsApi(true).catch(() => null),
      ]);
      setStaffLogs(data);
      if (consoleData) setConsoleLogs(consoleData);
    },
    [csrfToken]
  );

  const refreshStaffLogs = useCallback(async () => {
    if (!staffVerified) return;
    setIsSyncingStaff(true);
    try {
      const [data, consoleData] = await Promise.all([
        fetchStaffLogsApi(true),
        fetchStaffConsoleLogsApi(true).catch(() => null),
      ]);
      setStaffLogs(data);
      if (consoleData) setConsoleLogs(consoleData);
    } catch {
      lockStaffLogs();
    } finally {
      setIsSyncingStaff(false);
    }
  }, [staffVerified, lockStaffLogs]);

  // Logs da staff: só carregam para admin com sessão HttpOnly verificada no backend
  useEffect(() => {
    if (currentUser?.role !== 'admin' || !staffVerified) {
      return;
    }
    let active = true;
    const load = async () => {
      try {
        const [data, consoleData] = await Promise.all([
          fetchStaffLogsApi(false),
          fetchStaffConsoleLogsApi(false).catch(() => null),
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
  }, [currentUser?.role, staffVerified, lockStaffLogs]);

  const sendRconAnnouncement = useCallback(
    async (payload: {
      target: 'ALL' | 'UK' | 'RUS';
      mode: 'BOTH' | 'POPUP' | 'CHAT';
      message: string;
    }): Promise<RconActionResult> => {
      if (!staffVerified || !csrfToken) {
        return { ok: false, error: 'Autenticação administrativa obrigatória.' };
      }
      const res = await rconAnnounceApi(csrfToken, payload);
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
    [staffVerified, csrfToken, pushToast]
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

      let token = csrfToken;
      if (!token) {
        const sess = await fetchServerSessionApi();
        token = sess?.csrfToken || '';
        if (token) setCsrfToken(token);
      }

      const authRes = await loginAdminApiKeyApi(clean, token);
      if (!authRes.ok || !authRes.user) {
        throw new Error(authRes.error || 'API Key da Staff inválida ou não autorizada.');
      }
      if (authRes.csrfToken) setCsrfToken(authRes.csrfToken);
      setStaffVerified(true);

      const adminProfile = buildProfileFromServerSession(authRes.user);
      setCurrentUser(adminProfile);
      setIsAuthModalOpen(false);
      setActiveTabState('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });

      const [data, cLogs, rStatus, loadedTickets] = await Promise.all([
        fetchStaffLogsApi(true).catch(() => null),
        fetchStaffConsoleLogsApi(true).catch(() => null),
        checkRconStatusApi().catch(() => ({ ok: false, connected: false })),
        fetchSupportTickets(),
      ]);
      if (data) setStaffLogs(data);
      if (cLogs && !('error' in cLogs)) setConsoleLogs(cLogs);
      setRconStatus(rStatus);
      setTickets(loadedTickets);

      pushToast({
        type: 'success',
        title: `Admin Autenticado (${adminProfile.nickname})`,
        message: 'Sessão HttpOnly ativa. Área Administrativa, Logs e RCON desbloqueados.',
      });
    },
    [csrfToken, pushToast]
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
    if (csrfToken) {
      await logoutServerSessionApi(csrfToken);
    }
    await logoutCurrentSession();
    setCurrentUser(null);
    setPlayerGameSync(null);
    setTickets([]);
    lockStaffLogs();
    const freshSess = await fetchServerSessionApi();
    if (freshSess?.csrfToken) setCsrfToken(freshSess.csrfToken);
    if (activeTab === 'dashboard' || activeTab === 'admin') {
      setActiveTabState('home');
    }
    pushToast({
      type: 'info',
      title: 'Sessão Encerrada',
      message: 'Cookie de sessão revogado com segurança.',
    });
  }, [activeTab, csrfToken, lockStaffLogs, pushToast]);

  const handleSyncPlayerWithServer = useCallback(
    async (force = true, silent = false): Promise<PlayerGameSyncData | null> => {
      if (!currentUser || !csrfToken) return null;
      setIsSyncingPlayer(true);
      try {
        const res = await syncPlayerWithServerApi(csrfToken, force);
        setPlayerGameSync(res);
        if (res.ok && res.linked) {
          setCurrentUser((prev) => {
            if (!prev) return prev;
            const merged = applyServerProfileToPlayer(
              {
                ...prev,
                faction: res.faction || prev.faction,
                status: res.status || prev.status,
              },
              res.lifetimeStats
                ? {
                    faction: res.faction || prev.faction,
                    favoriteWeapon: res.lifetimeStats.favoriteWeapon || prev.favoriteWeapon,
                    favoriteWeaponKills: prev.favoriteWeaponKills,
                    totalKills: res.lifetimeStats.totalKills,
                    totalDeaths: res.lifetimeStats.totalDeaths,
                    totalHeadshots: res.lifetimeStats.totalHeadshots,
                    longestKillM: res.lifetimeStats.longestKillM,
                    totalXp: res.lifetimeStats.totalXp,
                    hoursPlayed: prev.hoursPlayed,
                    matchesWon: prev.matchesWon,
                    matchesPlayed: prev.matchesPlayed,
                    createdAt: prev.accountCreatedAt,
                  }
                : null
            );
            return merged;
          });
          applyGameSyncToPlayer(currentUser.id, res);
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
    [currentUser, csrfToken, pushToast]
  );

  const handleUnlinkPlayerFromServer = useCallback(async () => {
    if (!currentUser || !csrfToken) return;
    const res = await unlinkPlayerFromServerApi(csrfToken);
    if (res.ok) {
      setPlayerGameSync({ ok: true, linked: false });
      pushToast({
        type: 'info',
        title: 'Vínculo Removido',
        message: 'Sua conta foi desvinculada. Você pode vincular novamente quando quiser.',
      });
    }
  }, [currentUser, csrfToken, pushToast]);

  const handleGenerateLinkCode = useCallback(async (): Promise<PlayerLinkCodeResponse | null> => {
    if (!currentUser || !csrfToken) return null;
    const res = await requestPlayerLinkCodeApi(csrfToken);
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
      if (!currentUser || !csrfToken) {
        setIsAuthModalOpen(true);
        return null;
      }
      try {
        const { ticket, tickets: updated } = await createSupportTicketApi({
          csrfToken,
          faction: currentUser.faction,
          category: payload.category,
          subject: payload.subject,
          description: payload.description,
          reportedPlayer: payload.reportedPlayer,
          evidenceUrl: payload.evidenceUrl,
        });
        setTickets(updated);
        pushToast({
          type: 'success',
          title: `Ticket ${ticket.id} Aberto`,
          message: 'Sua solicitação foi encaminhada com segurança para a equipe administrativa.',
        });
        return ticket;
      } catch (err) {
        pushToast({
          type: 'danger',
          title: 'Erro ao abrir ticket',
          message: err instanceof Error ? err.message : 'Verifique os dados informados.',
        });
        return null;
      }
    },
    [currentUser, csrfToken, pushToast]
  );

  const handleReplyTicket = useCallback(
    async (ticketId: string, body: string) => {
      if (!currentUser || !csrfToken || !body.trim()) return;
      try {
        const updated = await replySupportTicketApi({
          csrfToken,
          ticketId,
          body,
        });
        setTickets(updated);
        pushToast({
          type: 'info',
          title: `Resposta enviada (${ticketId})`,
          message: 'Mensagem registrada no histórico do ticket.',
        });
      } catch (err) {
        pushToast({
          type: 'danger',
          title: 'Erro ao responder',
          message: err instanceof Error ? err.message : 'Não foi possível enviar sua resposta.',
        });
      }
    },
    [currentUser, csrfToken, pushToast]
  );

  const handleUpdateFavoriteWeapon = useCallback(
    async (weaponName: string) => {
      if (!currentUser || !weaponName.trim()) return;
      if (csrfToken) {
        const res = await updateServerFavoriteWeaponApi(csrfToken, weaponName);
        if (!res.ok) {
          pushToast({
            type: 'danger',
            title: 'Erro ao salvar Arma Favorita',
            message: res.error || 'Tente novamente em instantes.',
          });
          return;
        }
        if (res.user) {
          setCurrentUser((prev) =>
            prev ? applyServerProfileToPlayer(prev, res.user?.profile) : prev
          );
        }
      }
      pushToast({
        type: 'success',
        title: 'Arma Favorita Salva no Banco',
        message: `${weaponName} definida como armamento principal do seu perfil.`,
      });
    },
    [currentUser, csrfToken, pushToast]
  );

  const handleUpdateTicketStatus = useCallback(
    async (ticketId: string, status: TicketStatus) => {
      if (!currentUser || currentUser.role !== 'admin' || !csrfToken) return;
      try {
        const updated = await updateSupportTicketStatusApi({
          csrfToken,
          ticketId,
          status,
        });
        setTickets(updated);
        pushToast({
          type: 'success',
          title: `Ticket ${ticketId}: ${status}`,
          message: `Status atualizado por ${currentUser.nickname}.`,
        });
      } catch (err) {
        pushToast({
          type: 'danger',
          title: 'Erro ao atualizar status',
          message: err instanceof Error ? err.message : 'Permissão insuficiente.',
        });
      }
    },
    [currentUser, csrfToken, pushToast]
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
        staffUnlocked: staffVerified && staffLogs !== null,
        isSyncingStaff,
        unlockStaffLogs,
        refreshStaffLogs,
        lockStaffLogs,
        rconStatus,
        csrfToken,
        globalLeaderboard,
        oauthProviders,
        playerGameSync,
        isSyncingPlayer,
        handleSyncPlayerWithServer,
        handleUnlinkPlayerFromServer,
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
