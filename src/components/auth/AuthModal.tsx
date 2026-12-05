import React, { useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useServer } from '../../context/ServerContext';
import { PlayerProfile } from '../../types/mcb';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    closeAuthModal,
    handleLogin,
    handleDemoLogin,
    handleRegister,
    oauthProviders,
    pushToast,
  } = useServer();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [faction, setFaction] = useState<PlayerProfile['faction']>('UK — Ucrânia');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const resetForm = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setErrorMsg(null);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!nickname.trim() || !password) {
      setErrorMsg('Preencha seu Nickname operacional e sua senha.');
      return;
    }

    if (mode === 'register' && password !== confirmPassword) {
      setErrorMsg('As senhas informadas não coincidem.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await handleLogin(nickname, password);
      } else {
        await handleRegister(nickname, password, faction);
      }
      setNickname('');
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Falha ao autenticar no terminal.');
    } finally {
      setSubmitting(false);
    }
  };

  const triggerDemo = async (role: 'player' | 'admin') => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await handleDemoLogin(role);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao carregar perfil demo.');
    } finally {
      setSubmitting(false);
    }
  };

  const triggerDiscordLogin = () => {
    if (oauthProviders && !oauthProviders.discordConfigured) {
      pushToast({
        type: 'warning',
        title: 'Configure o Discord no .env',
        message: `Adicione DISCORD_CLIENT_ID e DISCORD_CLIENT_SECRET no .env e registre o redirect ${oauthProviders.callbacks.discord}`,
      });
      return;
    }
    window.location.href = '/api/auth/discord';
  };

  const triggerSteamLogin = () => {
    window.location.href = '/api/auth/steam';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="hud-card hud-corners rounded-lg w-full max-w-lg shadow-2xl overflow-hidden my-8">
        {/* Topo do Modal */}
        <div className="bg-[#10151C] px-6 py-4 border-b border-[#232B35] flex items-center justify-between">
          <div>
            <div className="font-mono text-[10px] tracking-widest uppercase text-[#06B6D4]">
              TERMINAL DE ACESSO // CRIPTOGRAFIA MILSIM
            </div>
            <h2 className="font-display font-bold text-xl text-white tracking-wide">
              IDENTIFICAÇÃO DE OPERADOR MCB
            </h2>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            className="p-1.5 rounded bg-[#141920] border border-[#232B35] text-slate-400 hover:text-white"
            aria-label="Fechar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* ATALHOS DE TESTE RÁPIDO (MODO DEMONSTRAÇÃO) */}
          <div className="bg-[#0B0E11] border border-[#232B35] rounded-lg p-3.5">
            <div className="flex items-center justify-between mb-2.5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#F59E0B] font-semibold">
                ⚡ Acesso Rápido — Modo Demonstração
              </span>
              <span className="font-mono text-[10px] text-slate-500">1 CLIQUE</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => triggerDemo('player')}
                className="flex items-center gap-2.5 p-2.5 rounded bg-[#4B6B43]/20 hover:bg-[#4B6B43]/35 border border-[#4B6B43] text-left transition-all group"
              >
                <UserCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-white group-hover:text-emerald-200">
                    Entrar como Jogador (Exemplo)
                  </div>
                  <div className="font-mono text-[10px] text-slate-400">
                    Sgt_Viana • Nv.14 (1º Sgt)
                  </div>
                </div>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => triggerDemo('admin')}
                className="flex items-center gap-2.5 p-2.5 rounded bg-[#F59E0B]/10 hover:bg-[#F59E0B]/20 border border-[#F59E0B]/60 text-left transition-all group"
              >
                <ShieldCheck className="w-5 h-5 text-[#F59E0B] shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-white group-hover:text-amber-200">
                    Entrar como Administrador (Exemplo)
                  </div>
                  <div className="font-mono text-[10px] text-slate-400">
                    Cmd_CarlosM • Painel Admin
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Seletor Login / Cadastro */}
          <div className="grid grid-cols-2 bg-[#0B0E11] p-1 rounded border border-[#232B35]">
            <button
              type="button"
              onClick={() => resetForm('login')}
              className={`flex items-center justify-center gap-2 py-2 rounded text-xs font-semibold uppercase tracking-wider transition-colors ${
                mode === 'login'
                  ? 'bg-[#141920] text-white border border-[#232B35]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5 text-[#4B6B43]" />
              Entrar na Conta
            </button>
            <button
              type="button"
              onClick={() => resetForm('register')}
              className={`flex items-center justify-center gap-2 py-2 rounded text-xs font-semibold uppercase tracking-wider transition-colors ${
                mode === 'register'
                  ? 'bg-[#141920] text-white border border-[#232B35]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 text-[#06B6D4]" />
              Novo Alistamento
            </button>
          </div>

          {errorMsg && (
            <div className="bg-[#EF4444]/10 border border-[#EF4444]/50 rounded p-3 flex items-start gap-2.5 text-xs text-red-200">
              <AlertCircle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Formulário Tradicional */}
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-slate-300 mb-1.5">
                Nickname Tático
              </label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={mode === 'login' ? 'Ex: Sgt_Viana ou Cmd_CarlosM' : 'Ex: Cb_Silveira'}
                className="w-full px-3.5 py-2.5 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#4B6B43] focus:outline-none text-sm text-white font-mono placeholder:text-slate-600"
              />
            </div>

            {mode === 'register' && (
              <div>
                <label className="block font-mono text-xs uppercase tracking-wider text-slate-300 mb-1.5">
                  Facção de Alistamento Inicial
                </label>
                <select
                  value={faction}
                  onChange={(e) => setFaction(e.target.value as PlayerProfile['faction'])}
                  className="w-full px-3.5 py-2.5 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#4B6B43] focus:outline-none text-sm text-white"
                >
                  <option value="UK — Ucrânia">UK — Ucrânia</option>
                  <option value="RUS — Rússia">RUS — Rússia</option>
                </select>
              </div>
            )}

            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-slate-300 mb-1.5">
                Senha de Acesso
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'login' ? 'Senha (ex: mcb123)' : 'Mínimo de 4 caracteres'}
                  className="w-full px-3.5 py-2.5 pr-10 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#4B6B43] focus:outline-none text-sm text-white font-mono placeholder:text-slate-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="block font-mono text-xs uppercase tracking-wider text-slate-300 mb-1.5">
                  Confirmar Senha
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita a senha escolhida"
                  className="w-full px-3.5 py-2.5 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#4B6B43] focus:outline-none text-sm text-white font-mono placeholder:text-slate-600"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded bg-[#4B6B43] hover:bg-[#5B8052] disabled:opacity-60 text-white font-semibold text-sm tracking-wide transition-colors shadow"
            >
              {submitting
                ? 'Sincronizando Credencial...'
                : mode === 'login'
                ? 'Autenticar e Abrir Dashboard'
                : 'Concluir Alistamento e Entrar'}
            </button>
          </form>

          {/* Divisor e Botões Discord + Steam */}
          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[#232B35]" />
            <span className="shrink-0 px-3 font-mono text-[10px] uppercase tracking-widest text-slate-500">
              ENTRAR COM DISCORD OU STEAM
            </span>
            <div className="flex-grow border-t border-[#232B35]" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={triggerDiscordLogin}
              className="w-full py-2.5 px-4 rounded bg-[#5865F2]/20 hover:bg-[#5865F2]/35 border border-[#5865F2]/70 text-indigo-100 flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold transition-colors"
            >
              <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028z" />
              </svg>
              <span>Entrar com Discord</span>
            </button>

            <button
              type="button"
              onClick={triggerSteamLogin}
              className="w-full py-2.5 px-4 rounded bg-[#1b2838] hover:bg-[#2a475e] border border-[#66c0f4]/60 text-[#c7d5e0] hover:text-white flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold transition-colors"
            >
              <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658a3.387 3.387 0 0 1 1.912-.59c.064 0 .127.003.19.008l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.031 4.524 4.527s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.606 0 11.979 0zM7.54 18.21l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012zm11.415-9.303c0-1.662-1.353-3.015-3.015-3.015-1.665 0-3.015 1.353-3.015 3.015 0 1.665 1.35 3.015 3.015 3.015 1.663 0 3.015-1.35 3.015-3.015zm-5.273-.005c0-1.252 1.013-2.266 2.265-2.266 1.249 0 2.266 1.014 2.266 2.266 0 1.251-1.017 2.265-2.266 2.265-1.252 0-2.265-1.014-2.265-2.265z" />
              </svg>
              <span>Entrar com Steam</span>
            </button>
          </div>

          {oauthProviders && !oauthProviders.discordConfigured && (
            <div className="bg-[#0B0E11] border border-[#232B35] rounded p-2.5 text-[11px] font-mono text-slate-400">
              Steam OpenID já está ativo! Para ativar o botão do Discord, adicione{' '}
              <span className="text-[#06B6D4]">DISCORD_CLIENT_ID</span> e{' '}
              <span className="text-[#06B6D4]">DISCORD_CLIENT_SECRET</span> no{' '}
              <span className="text-slate-200">.env</span>.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
