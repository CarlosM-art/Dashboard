import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadLocalEnv } from './envLoader.mjs';
import { getLiveMcbServerStatus } from './a2sQuery.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CRASH_HISTORY_FILE = path.resolve(__dirname, '../.mcb-crash-reports.json');

function utcTimeToBrasilia(utcTimeStr) {
  if (!utcTimeStr) return utcTimeStr;
  const parts = utcTimeStr.split(':');
  if (parts.length !== 3) return utcTimeStr;
  const utcHour = parseInt(parts[0], 10);
  if (Number.isNaN(utcHour)) return utcTimeStr;
  const brtHour = (utcHour - 3 + 24) % 24;
  return `${String(brtHour).padStart(2, '0')}:${parts[1]}:${parts[2]}`;
}

function nowBrasiliaString() {
  return new Date().toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function convertLineTimestampToBrasilia(line) {
  return line.replace(/^(\d{2}:\d{2}:\d{2})(\.\d+)?/, (_, hms, ms = '') => {
    return `${utcTimeToBrasilia(hms)}${ms}`;
  });
}

function classifyLogLine(line) {
  if (/\(F\)|FATAL|SIGSEGV|Access violation|Out of memory|Crash|Exception|Assertion failed/i.test(line)) {
    return 'FATAL';
  }
  if (/\(E\)|ERROR|VME|NULL pointer|Init failed|Error Code:/i.test(line)) {
    return 'ERROR';
  }
  if (/\(W\)|WARNING|fps_low|Timeout/i.test(line)) {
    return 'WARN';
  }
  return 'INFO';
}

function extractCulpritsAndDiagnose({ consoleTail, errorTail, crashText, unexpectedOffline }) {
  const combined = [crashText, errorTail, consoleTail].filter(Boolean).join('\n');
  const lines = combined.split(/\r?\n/).filter(Boolean);

  const errorLines = [];
  const suspectCounts = new Map();

  const addSuspect = (label, weight = 1) => {
    const clean = label.trim();
    if (!clean || clean.length < 3) return;
    suspectCounts.set(clean, (suspectCounts.get(clean) || 0) + weight);
  };

  for (const rawLine of lines) {
    const level = classifyLogLine(rawLine);
    if (level === 'FATAL' || level === 'ERROR' || /fps_low|disconnected|Watchdog|oom/i.test(rawLine)) {
      errorLines.push(convertLineTimestampToBrasilia(rawLine));
    }

    // Identifica mods entre colchetes ex: [WCS_LoadoutEditor], [MCB Kill Feed], [LTM Shtora]
    const modBracket = rawLine.match(/\[([A-Za-z0-9_\- ]{3,36})\]/);
    if (modBracket && (level === 'FATAL' || level === 'ERROR')) {
      const tag = modBracket[1].trim();
      if (!['RCON', 'Log', 'DEBUG', 'RestApi'].includes(tag)) {
        addSuspect(`Mod/Módulo [${tag}]`, level === 'FATAL' ? 5 : 2);
      }
    }

    // Identifica scripts Enfusion (.c) ou prefabs (.et) em linhas de erro
    const scriptMatch = rawLine.match(/([A-Za-z0-9_/-]+\.(?:c|et|xob|emat))/i);
    if (scriptMatch && (level === 'FATAL' || level === 'ERROR')) {
      addSuspect(`Arquivo ${scriptMatch[1]}`, level === 'FATAL' ? 5 : 2);
    }

    // Identifica addons pelo padrão NomeAddon_HEX16
    const addonMatch = rawLine.match(/([A-Za-z0-9_-]+_[0-9A-F]{16})/i);
    if (addonMatch && (level === 'FATAL' || level === 'ERROR')) {
      addSuspect(`Addon ${addonMatch[1]}`, 4);
    }
  }

  let category = 'ESTÁVEL';
  let severity = 'LOW';
  let probableCause = 'Nenhum crash crítico detectado na sessão atual.';
  let recommendation = 'Servidor operando normalmente. Continue monitorando erros repetitivos.';

  const hasCrashContent = Boolean(crashText && crashText.trim().length > 20);

  if (/Out of memory|bad_alloc|OOM|memory allocation failed/i.test(combined)) {
    category = 'ESGOTAMENTO DE MEMÓRIA (OOM)';
    severity = 'CRITICAL';
    probableCause = 'O processo do Arma Reforger atingiu o limite de RAM do contêiner na host.';
    recommendation =
      'Verifique limpeza de veículos/corpos (MCBServerOptimizer/KiichiOptimizer), limite de IA e consumo de RAM na RazeHost.';
  } else if (/SIGSEGV|Access violation|FATAL|Segmentation fault|Crash dump/i.test(combined) || hasCrashContent) {
    category = 'CRASH NATIVO / EXCEÇÃO FATAL DA ENGINE';
    severity = 'CRITICAL';
    probableCause =
      'Exceção fatal registrada no crash.log/console.log antes da queda do processo do servidor.';
    recommendation =
      'Verifique o mod/script mais frequente abaixo e confira atualizações recentes de addons no Workshop.';
  } else if (/NULL pointer to instance|VME|Script exception/i.test(combined)) {
    category = 'ERRO CRÍTICO DE SCRIPT ENFUSION (VME / NULL POINTER)';
    severity = 'HIGH';
    probableCause =
      'Exceção de script Enfusion (referência nula ou objeto destruído) gerando instabilidade no GameMode.';
    recommendation =
      'Inspecione o arquivo .c apontado nos suspeitos abaixo e atualize ou desative temporariamente o mod causador.';
  } else if (/BackendApi|Bohemia|Error Code:50[0-4]|Error Code:400|Curl error/i.test(combined) && unexpectedOffline) {
    category = 'INSTABILIDADE DE BACKEND BOHEMIA / REDE';
    severity = 'HIGH';
    probableCause =
      'Falhas consecutivas de comunicação com o Backend da Bohemia Interactive antes da queda.';
    recommendation =
      'Acompanhe o status oficial dos serviços Bohemia; geralmente normaliza sem necessidade de alterar mods.';
  } else if (/server_fps_low|Watchdog|freeze/i.test(combined)) {
    category = 'SOBRECARGA DE CPU / QUEDA DE FPS DO SERVIDOR';
    severity = 'HIGH';
    probableCause =
      'Queda severa de FPS no servidor (possível excesso de entidades, veículos ou projéteis).';
    recommendation =
      'Reduza veículos abandonados, verifique scripts rodando em EOnFrame e cheque o uso de CPU no painel.';
  } else if (unexpectedOffline) {
    category = 'DESLIGAMENTO INESPERADO / REINÍCIO DA HOST';
    severity = 'CRITICAL';
    probableCause =
      'O servidor ficou offline inesperadamente via A2S (ou a pasta de logs foi reiniciada abruptamente pela host sem desligamento limpo).';
    recommendation =
      'Verifique o consumo de RAM/CPU e eventos da máquina na RazeHost e analise as últimas linhas capturadas antes da queda.';
  }

  const topSuspects = Array.from(suspectCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, score]) => ({
      name,
      occurrences: score,
      confidence: score >= 10 ? 'Alta' : score >= 4 ? 'Média' : 'Indício',
    }));

  if (topSuspects.length > 0 && severity !== 'LOW') {
    probableCause = `${probableCause} Principal suspeito nos logs: ${topSuspects[0].name} (${topSuspects[0].occurrences} ocorrências de erro).`;
  }

  return {
    category,
    severity,
    probableCause,
    recommendation,
    topSuspects,
    criticalEvidence: errorLines.slice(-40),
  };
}

function readCrashHistory() {
  try {
    if (!fs.existsSync(CRASH_HISTORY_FILE)) return [];
    const raw = fs.readFileSync(CRASH_HISTORY_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCrashReport(report) {
  try {
    const history = readCrashHistory();
    const exists = history.some((r) => r.fingerprint === report.fingerprint);
    if (exists) return history;
    const updated = [report, ...history].slice(0, 25);
    fs.writeFileSync(CRASH_HISTORY_FILE, JSON.stringify(updated, null, 2), 'utf8');
    return updated;
  } catch {
    return readCrashHistory();
  }
}

let lastKnownOnline = null;
let lastKnownConsoleTail = '';
let lastKnownErrorTail = '';
let lastKnownSession = null;
let cachedConsolePayload = null;
let cachedConsoleAt = 0;

async function downloadRazeFileGet(baseApiUrl, headers, filePath) {
  const dlRes = await fetch(
    `${baseApiUrl}/files/download?file=${encodeURIComponent(filePath)}`,
    { method: 'GET', headers }
  );
  if (!dlRes.ok) return '';
  const dlJson = await dlRes.json();
  const signedUrl = dlJson.attributes?.url;
  if (!signedUrl) return '';
  const fileRes = await fetch(signedUrl);
  if (!fileRes.ok) return '';
  return fileRes.text();
}

export async function getStaffConsoleAndCrashData(force = false) {
  const now = Date.now();
  if (!force && cachedConsolePayload && now - cachedConsoleAt < 10000) {
    return cachedConsolePayload;
  }

  loadLocalEnv();
  const panelUrl = (process.env.RAZEHOST_PANEL_URL || 'https://painel.razehost.com.br').replace(
    /\/+$/,
    ''
  );
  const serverId = process.env.RAZEHOST_SERVER_ID || '758ff45d';
  const apiKey = process.env.RAZEHOST_API_KEY;
  const baseApiUrl = `${panelUrl}/api/client/servers/${serverId}`;
  const headers = { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' };

  const a2s = await getLiveMcbServerStatus(force);
  const isOnlineNow = Boolean(a2s?.online);

  let sessions = [];
  let activeSession = null;
  let consoleTail = '';
  let errorTail = '';
  let crashText = '';
  let hasCrashFile = false;

  if (apiKey && apiKey !== 'COLE_SUA_CHAVE_PTLC_AQUI') {
    try {
      const listRes = await fetch(`${baseApiUrl}/files/list?directory=%2Fprofile%2Flogs`, {
        method: 'GET',
        headers,
      });
      if (listRes.ok) {
        const listJson = await listRes.json();
        sessions = (listJson.data || [])
          .map((item) => item.attributes)
          .filter((a) => !a.is_file && a.name.startsWith('logs_'))
          .sort((a, b) => new Date(b.modified_at) - new Date(a.modified_at))
          .slice(0, 8);
      }

      if (sessions.length > 0) {
        activeSession = sessions[0].name;
        const filesRes = await fetch(
          `${baseApiUrl}/files/list?directory=${encodeURIComponent(`/profile/logs/${activeSession}`)}`,
          { method: 'GET', headers }
        );
        const files = filesRes.ok
          ? ((await filesRes.json()).data || []).map((x) => x.attributes)
          : [];

        const hasConsole = files.some((f) => f.name === 'console.log' && f.size > 0);
        const hasError = files.some((f) => f.name === 'error.log' && f.size > 0);
        const crashMeta = files.find((f) => f.name === 'crash.log' && f.size > 0);
        hasCrashFile = Boolean(crashMeta);

        const [cRaw, eRaw, crRaw] = await Promise.all([
          hasConsole
            ? downloadRazeFileGet(baseApiUrl, headers, `/profile/logs/${activeSession}/console.log`).catch(() => '')
            : '',
          hasError
            ? downloadRazeFileGet(baseApiUrl, headers, `/profile/logs/${activeSession}/error.log`).catch(() => '')
            : '',
          hasCrashFile
            ? downloadRazeFileGet(baseApiUrl, headers, `/profile/logs/${activeSession}/crash.log`).catch(() => '')
            : '',
        ]);

        consoleTail = cRaw.split(/\r?\n/).slice(-250).join('\n');
        errorTail = eRaw.split(/\r?\n/).slice(-120).join('\n');
        crashText = crRaw.slice(-16000);

        if (consoleTail) {
          lastKnownConsoleTail = consoleTail;
          lastKnownErrorTail = errorTail;
          lastKnownSession = activeSession;
        }
      }
    } catch {
      // mantém fallback com último cache
    }
  }

  const unexpectedOffline = !isOnlineNow || (lastKnownOnline === true && !isOnlineNow);
  const diagnosis = extractCulpritsAndDiagnose({
    consoleTail: consoleTail || lastKnownConsoleTail,
    errorTail: errorTail || lastKnownErrorTail,
    crashText,
    unexpectedOffline,
  });

  // Se detectou crash.log OU servidor caiu inesperadamente, grava automaticamente no histórico local
  let crashReports = readCrashHistory();
  if (hasCrashFile || unexpectedOffline || diagnosis.severity === 'CRITICAL') {
    const bucket = Math.floor(Date.now() / (1000 * 60 * 15)); // agrupa mesma queda em janela de 15 min
    const fingerprint = `${activeSession || lastKnownSession || 'host-offline'}-${diagnosis.category}-${bucket}`;
    crashReports = saveCrashReport({
      id: `crash-${Date.now()}`,
      fingerprint,
      detectedAtBrasilia: nowBrasiliaString(),
      sessionFolder: activeSession || lastKnownSession || 'Sessão encerrada / rotacionada',
      serverOnlineAtDetection: isOnlineNow,
      map: a2s?.map || 'Desconhecido',
      category: diagnosis.category,
      severity: diagnosis.severity,
      probableCause: diagnosis.probableCause,
      recommendation: diagnosis.recommendation,
      topSuspects: diagnosis.topSuspects,
      criticalEvidence: diagnosis.criticalEvidence.slice(-25),
      lastConsoleLines: (consoleTail || lastKnownConsoleTail)
        .split(/\r?\n/)
        .filter(Boolean)
        .slice(-40)
        .map(convertLineTimestampToBrasilia),
    });
  }

  lastKnownOnline = isOnlineNow;

  const formattedConsoleLines = (consoleTail || lastKnownConsoleTail)
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line, idx) => ({
      id: `cl-${idx}`,
      level: classifyLogLine(line),
      text: convertLineTimestampToBrasilia(line),
    }))
    .reverse();

  cachedConsolePayload = {
    syncedAtBrasilia: nowBrasiliaString(),
    serverOnline: isOnlineNow,
    activeSession: activeSession || lastKnownSession || 'Aguardando logs da nova sessão',
    hasCrashFile,
    liveDiagnosis: diagnosis,
    consoleLines: formattedConsoleLines,
    crashReports,
  };
  cachedConsoleAt = Date.now();
  return cachedConsolePayload;
}
