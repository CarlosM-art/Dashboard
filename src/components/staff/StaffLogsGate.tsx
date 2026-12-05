import React, { useState } from 'react';
import { KeyRound, Lock, ShieldAlert } from 'lucide-react';
import { useServer } from '../../context/ServerContext';

export const StaffLogsGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, staffUnlocked, unlockStaffLogs, openAuthModal } = useServer();
  const [keyInput, setKeyInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!currentUser) {
    return (
      <section className="hud-card rounded-lg p-6 border-[#EF4444]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Lock className="w-6 h-6 text-[#EF4444] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display font-bold text-xl text-white">
              LOGS DA STAFF — ACESSO RESTRITO
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              Chat do servidor, entradas/saídas e GUIDs de jogadores são visíveis somente para
              administradores. Faça login com uma conta de Administrador.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openAuthModal}
          className="px-4 py-2 rounded bg-[#4B6B43] hover:bg-[#5B8052] text-white text-sm font-semibold border border-[#5B8052] shrink-0"
        >
          Entrar como Administrador
        </button>
      </section>
    );
  }

  if (currentUser.role !== 'admin') {
    return (
      <section className="hud-card rounded-lg p-6 border-[#EF4444]/40 flex items-start gap-3">
        <ShieldAlert className="w-6 h-6 text-[#EF4444] shrink-0 mt-0.5" />
        <div>
          <h2 className="font-display font-bold text-xl text-white">
            LOGS DA STAFF — PERMISSÃO INSUFICIENTE
          </h2>
          <p className="text-sm text-slate-300 mt-1">
            Sua conta ({currentUser.nickname}) não tem permissão de Administrador para ver o chat e
            os GUIDs dos jogadores.
          </p>
        </div>
      </section>
    );
  }

  if (!staffUnlocked) {
    const onSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      setBusy(true);
      try {
        await unlockStaffLogs(keyInput);
        setKeyInput('');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Não foi possível validar a chave.');
      } finally {
        setBusy(false);
      }
    };

    return (
      <section className="hud-card hud-corners rounded-lg p-6 border-[#F59E0B]/50 space-y-4">
        <div className="flex items-start gap-3">
          <KeyRound className="w-6 h-6 text-[#F59E0B] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display font-bold text-xl text-white">
              DESBLOQUEAR LOGS DA STAFF
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              Cole a chave da staff (<code className="font-mono text-[#06B6D4]">STAFF_API_KEY</code>{' '}
              do arquivo <code className="font-mono">.env</code> do servidor do portal). Ela é
              validada no backend e convertida em um cookie de sessão{' '}
              <code className="font-mono text-emerald-300">HttpOnly</code> assinado (nunca salva no
              navegador).
            </p>
          </div>
        </div>
        <form onSubmit={onSubmit} className="flex flex-col sm:flex-row gap-3">
          <input
            type="password"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder="Chave da staff"
            autoComplete="off"
            className="flex-1 px-3.5 py-2.5 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#F59E0B] focus:outline-none text-sm text-white font-mono"
          />
          <button
            type="submit"
            disabled={busy || !keyInput.trim()}
            className="px-5 py-2.5 rounded bg-[#4B6B43] hover:bg-[#5B8052] disabled:opacity-60 text-white text-sm font-semibold border border-[#5B8052]"
          >
            {busy ? 'Validando...' : 'Desbloquear'}
          </button>
        </form>
        {error && (
          <div className="bg-[#EF4444]/10 border border-[#EF4444]/50 rounded p-3 text-xs text-red-200">
            {error}
          </div>
        )}
      </section>
    );
  }

  return <>{children}</>;
};
