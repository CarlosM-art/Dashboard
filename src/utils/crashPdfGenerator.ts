import { jsPDF } from 'jspdf';
import { SavedCrashReport } from '../types/mcb';

export function downloadCrashReportPdf(report: SavedCrashReport): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const maxWidth = pageWidth - margin * 2;
  let y = 16;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 16;
    }
  };

  // Cabeçalho Tático MCB
  doc.setFillColor(11, 14, 17);
  doc.rect(0, 0, pageWidth, 30, 'F');
  doc.setDrawColor(75, 107, 67);
  doc.setLineWidth(0.8);
  doc.line(0, 30, pageWidth, 30);

  doc.setTextColor(245, 158, 11);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('MCB — MODERN CONFLICT BRASIL', margin, 12);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.text('RELATORIO TECNICO DE QUEDA / CRASH DO SERVIDOR', margin, 19);

  doc.setTextColor(148, 163, 184);
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `Gerado em (Brasilia): ${report.detectedAtBrasilia}  |  Sessao: ${report.sessionFolder}`,
    margin,
    25.5
  );

  y = 39;

  // Resumo da Ocorrência
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. RESUMO DO INCIDENTE', margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const metaLines = [
    `Classificacao: ${report.category} (Severidade: ${report.severity})`,
    `Data/Hora (Brasilia): ${report.detectedAtBrasilia}`,
    `Mapa / Cenario: ${report.map}`,
    `Status A2S no momento: ${report.serverOnlineAtDetection ? 'Online (Crash/Erro Detectado)' : 'Offline / Desligamento Inesperado'}`,
  ];
  for (const ml of metaLines) {
    ensureSpace(6);
    doc.text(ml, margin, y);
    y += 5.2;
  }

  y += 3;

  // Causador Provável
  ensureSpace(22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(185, 28, 28);
  doc.text('2. POSSIVEL CAUSADOR / DIAGNOSTICO', margin, y);
  y += 6;

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const causeWrapped = doc.splitTextToSize(report.probableCause, maxWidth);
  ensureSpace(causeWrapped.length * 5 + 4);
  doc.text(causeWrapped, margin, y);
  y += causeWrapped.length * 5 + 3;

  doc.setFont('helvetica', 'bold');
  doc.text('Recomendacao Tecnica:', margin, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  const recWrapped = doc.splitTextToSize(report.recommendation, maxWidth);
  ensureSpace(recWrapped.length * 5 + 5);
  doc.text(recWrapped, margin, y);
  y += recWrapped.length * 5 + 5;

  // Lista de Mods / Scripts Suspeitos
  ensureSpace(18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('3. MODS / ARQUIVOS SUSPEITOS IDENTIFICADOS', margin, y);
  y += 6;

  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  if (report.topSuspects.length === 0) {
    doc.text('- Nenhum mod/script especifico isolado nos logs desta queda.', margin, y);
    y += 6;
  } else {
    for (const s of report.topSuspects) {
      ensureSpace(6);
      doc.text(
        `- ${s.name} | Peso/Ocorrencias: ${s.occurrences} | Confianca: ${s.confidence}`,
        margin,
        y
      );
      y += 5;
    }
  }

  y += 4;

  // Evidências Críticas
  if (report.criticalEvidence.length > 0) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('4. LINHAS CRITICAS / ERROS ANTES DA QUEDA (BRASILIA)', margin, y);
    y += 6;

    doc.setFont('courier', 'normal');
    doc.setFontSize(7.5);
    for (const line of report.criticalEvidence) {
      const wrapped = doc.splitTextToSize(line, maxWidth);
      ensureSpace(wrapped.length * 3.8 + 1);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 3.8 + 1;
    }
    y += 4;
  }

  // Últimas Linhas do Console
  if (report.lastConsoleLines.length > 0) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('5. ULTIMAS LINHAS DO CONSOLE CAPTURADAS (BRASILIA)', margin, y);
    y += 6;

    doc.setFont('courier', 'normal');
    doc.setFontSize(7.2);
    for (const line of report.lastConsoleLines) {
      const wrapped = doc.splitTextToSize(line, maxWidth);
      ensureSpace(wrapped.length * 3.6 + 1);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 3.6 + 1;
    }
  }

  const safeDate = report.detectedAtBrasilia.replace(/[^0-9]/g, '_');
  doc.save(`MCB_Relatorio_Crash_${safeDate}.pdf`);
}
