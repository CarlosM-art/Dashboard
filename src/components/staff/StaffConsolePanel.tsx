import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  FileDown,
  RefreshCw,
  Search,
  TerminalSquare,
} from 'lucide-react';
import { useServer } from '../../context/ServerContext';
import { SavedCrashReport } from '../../types/mcb';
import { downloadCrashReportPdf } from '../../utils/crashPdfGenerator';

type LevelFilter = 'ALL' | 'FATAL' | 'ERROR' | 'WARN' | 'INFO';

export const StaffConsolePanel: React.FC = () => {
  const { consoleLogs, isSyncingStaff, refreshStaffLogs, pushToast } = useServer();
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const lines = consoleLogs?.consoleLines ?? [];
  const reports = consoleLogs?.crashReports ?? [];
  const liveDiag = consoleLogs?.liveDiagnosis;

  const filteredLines = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return lines.filter((l) => {
      if (levelFilter !== 'ALL' && l.level !== levelFilter) return false;
      if (q && !l.text.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [lines, levelFilter, searchTerm]);

  const handleDownloadPdf = (report: SavedCrashReport) => {
    downloadCrashReportPdf(report);
    pushToast({
      type: 'success',
      title: 'Relatório PDF Gerado',
      message: `Diagnóstico de ${report.detectedAtBrasilia} baixado com sucesso.`,
    });
  };

  const handleDownloadLiveSnapshot = () => {
    if (!consoleLogs || !liveDiag) return;
    const snapshot: SavedCrashReport = {
      id: `live-${Date.now()}`,
      fingerprint: `live-${Date.now()}`,
      detectedAtBrasilia: consoleLogs.syncedAtBrasilia,
      sessionFolder: consoleLogs.activeSession,
      serverOnlineAtDetection: consoleLogs.serverOnline,
      map: 'Sessão Atual',
      category: liveDiag.category,
      severity: liveDiag.severity,
      probableCause: liveDiag.probableCause,
      recommendation: liveDiag.recommendation,
      topSuspects: liveDiag.topSuspects,
      criticalEvidence: liveDiag.criticalEvidence,
      lastConsoleLines: lines
        .slice(0, 40)
        .reverse()
        .map((l) => l.text),
    };
    handleDownloadPdf(snapshot);
  };

  return (
    <section className="hud-card hud-corners rounded-lg p-6 space-y-6 border-[#F59E0B]/40">
      {/* Cabeçalho */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#232B35] pb-4">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-[#F59E0B] flex items-center gap-2">
            <TerminalSquare className="w-4 h-4" /> MONITORAMENTO DE CONSOLE &amp; DETECTOR DE CRASH
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white mt-1">
            LOGS DO CONSOLE &amp; RELATÓRIOS EM PDF
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Sessão: <code className="font-mono text-[#06B6D4]">{consoleLogs?.activeSession ?? '—'}</code>{' '}
            • Horário de Brasília • Salva automaticamente relatório sempre que a host cair ou crashar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadLiveSnapshot}
            disabled={!consoleLogs}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#F59E0B]/20 hover:bg-[#F59E0B]/35 disabled:opacity-50 border border-[#F59E0B]/70 text-amber-200 text-xs font-semibold transition-colors"
          >
            <FileDown className="w-4 h-4" />
            Gerar PDF do Console Atual
          </button>
          <button
            type="button"
            onClick={refreshStaffLogs}
            disabled={isSyncingStaff}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#4B6B43] hover:bg-[#5B8052] disabled:opacity-60 text-white text-xs font-semibold border border-[#5B8052]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingStaff ? 'animate-spin' : ''}`} />
            Atualizar Console
          </button>
        </div>
      </div>

      {/* DIAGNÓSTICO EM TEMPO REAL */}
      {liveDiag && (
        <div
          className={`rounded-lg p-4 border space-y-2 ${
            liveDiag.severity === 'CRITICAL'
              ? 'bg-[#261114] border-[#EF4444]/70'
              : liveDiag.severity === 'HIGH'
              ? 'bg-[#241D11] border-[#F59E0B]/60'
              : 'bg-[#0B0E11] border-emerald-500/40'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase">
              {liveDiag.severity === 'CRITICAL' ? (
                <AlertOctagon className="w-4 h-4 text-[#EF4444]" />
              ) : liveDiag.severity === 'HIGH' ? (
                <AlertTriangle className="w-4 h-4 text-[#F59E0B]" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              )}
              <span
                className={
                  liveDiag.severity === 'CRITICAL'
                    ? 'text-red-300'
                    : liveDiag.severity === 'HIGH'
                    ? 'text-amber-300'
                    : 'text-emerald-300'
                }
              >
                DIAGNÓSTICO ATUAL: {liveDiag.category}
              </span>
            </div>
            <span className="font-mono text-[11px] text-slate-400">
              Sincronizado: {consoleLogs?.syncedAtBrasilia}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            <strong>Possível causador:</strong> {liveDiag.probableCause}
          </p>
          <p className="text-xs text-slate-400">
            <strong>Ação recomendada:</strong> {liveDiag.recommendation}
          </p>

          {liveDiag.topSuspects.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="font-mono text-[10px] uppercase text-slate-400">
                Suspeitos nos logs:
              </span>
              {liveDiag.topSuspects.map((s) => (
                <span
                  key={s.name}
                  className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#0B0E11] border border-[#EF4444]/40 text-red-200"
                >
                  {s.name} ({s.occurrences}x • {s.confidence})
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* RELATÓRIOS DE CRASH / QUEDAS INESPERADAS DETECTADOS AUTOMATICAMENTE */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-xl text-white flex items-center gap-2">
            <AlertOctagon className="w-5 h-5 text-[#EF4444]" />
            RELATÓRIOS AUTOMÁTICOS DE QUEDA / CRASH ({reports.length})
          </h3>
          <span className="font-mono text-[11px] text-slate-400">
            Salvos localmente mesmo se a host limpar /profile/logs
          </span>
        </div>

        {reports.length === 0 ? (
          <div className="bg-[#0B0E11] border border-[#232B35] rounded p-4 text-xs font-mono text-slate-400">
            Nenhuma queda inesperada ou crash registrado até o momento. Assim que o servidor cair
            ou gerar um crash.log, o relatório com o causador aparecerá aqui pronto para download em
            PDF.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="bg-[#0B0E11] border border-[#EF4444]/45 rounded-lg p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-[#EF4444]/20 border border-[#EF4444]/60 text-red-300 font-bold">
                      {rep.category}
                    </span>
                    <span className="text-slate-400">{rep.detectedAtBrasilia}</span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{rep.probableCause}</p>
                  {rep.topSuspects.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {rep.topSuspects.slice(0, 3).map((s) => (
                        <span
                          key={s.name}
                          className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#141920] border border-[#232B35] text-[#F59E0B]"
                        >
                          {s.name} ({s.confidence})
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleDownloadPdf(rep)}
                  className="w-full py-2 px-3 rounded bg-[#EF4444]/20 hover:bg-[#EF4444] border border-[#EF4444]/70 text-red-200 hover:text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <FileDown className="w-4 h-4" />
                  Baixar Relatório de Crash em PDF
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* VISUALIZADOR DE LOGS DO CONSOLE AO VIVO */}
      <div className="space-y-3 pt-2 border-t border-[#232B35]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'FATAL', 'ERROR', 'WARN', 'INFO'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-2.5 py-1 rounded text-xs font-mono font-semibold border transition-colors ${
                  levelFilter === lvl
                    ? lvl === 'FATAL' || lvl === 'ERROR'
                      ? 'bg-[#EF4444] text-white border-[#EF4444]'
                      : lvl === 'WARN'
                      ? 'bg-[#F59E0B]/30 text-amber-200 border-[#F59E0B]'
                      : 'bg-[#4B6B43] text-white border-[#5B8052]'
                    : 'bg-[#0B0E11] text-slate-400 border-[#232B35] hover:text-white'
                }`}
              >
                {lvl === 'ALL' ? `Todos (${lines.length})` : lvl}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrar linhas do console (mod, erro...)"
              className="w-full pl-9 pr-3 py-1.5 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#06B6D4] focus:outline-none text-xs text-white font-mono"
            />
          </div>
        </div>

        <div className="bg-[#07090C] border border-[#232B35] rounded-lg p-3 max-h-[380px] overflow-y-auto font-mono text-[11px] space-y-1">
          {filteredLines.length === 0 ? (
            <div className="text-slate-500 text-center py-6">
              Aguardando novas linhas do console do servidor...
            </div>
          ) : (
            filteredLines.map((line) => (
              <div
                key={line.id}
                className={`px-2 py-0.5 rounded break-all ${
                  line.level === 'FATAL'
                    ? 'bg-[#EF4444]/20 text-red-200 font-semibold'
                    : line.level === 'ERROR'
                    ? 'text-red-300 bg-[#EF4444]/10'
                    : line.level === 'WARN'
                    ? 'text-amber-300'
                    : 'text-slate-300'
                }`}
              >
                {line.text}
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
};
