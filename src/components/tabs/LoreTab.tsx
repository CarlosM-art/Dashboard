import React, { useState } from 'react';
import { Compass, Flag, Globe, MapPin, ScrollText } from 'lucide-react';
import { LORE_CHAPTERS } from '../../data/portalContent';

export const LoreTab: React.FC = () => {
  const [selectedChapterId, setSelectedChapterId] = useState<string>(LORE_CHAPTERS[0].id);

  const activeChapter =
    LORE_CHAPTERS.find((c) => c.id === selectedChapterId) ?? LORE_CHAPTERS[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Cabeçalho Geopolítico */}
      <div className="hud-card hud-corners rounded-lg p-6 sm:p-8 bg-gradient-to-r from-[#141920] via-[#141920] to-[#1A241E]">
        <div className="font-mono text-xs uppercase tracking-widest text-[#F59E0B] flex items-center gap-2">
          <ScrollText className="w-4 h-4" /> ARQUIVO CONFIDENCIAL // DOSSIÊ GEOPOLÍTICO
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mt-1">
          UNIVERSO NARRATIVO — MODERN CONFLICT BRASIL
        </h1>
        <p className="text-sm sm:text-base text-slate-300 mt-2 max-w-3xl leading-relaxed">
          Navegue pelos eventos cronológicos que transformaram disputas por minerais críticos e
          rotas marítimas na maior campanha militar moderna do continente sul-americano.
        </p>
      </div>

      {/* LINHA DO TEMPO INTERATIVA */}
      <section className="space-y-6">
        <div className="font-mono text-xs uppercase tracking-widest text-[#06B6D4]">
          SELECIONE UM MARCO HISTÓRICO NA LINHA DO TEMPO
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {LORE_CHAPTERS.map((chap, idx) => {
            const isSelected = chap.id === activeChapter.id;
            return (
              <button
                key={chap.id}
                type="button"
                onClick={() => setSelectedChapterId(chap.id)}
                className={`text-left p-4 rounded-lg border transition-all relative ${
                  isSelected
                    ? 'bg-[#4B6B43]/25 border-[#F59E0B] shadow-lg'
                    : 'bg-[#141920] border-[#232B35] hover:border-[#4B6B43]'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className={isSelected ? 'text-[#F59E0B] font-bold' : 'text-[#06B6D4]'}>
                    {chap.year}
                  </span>
                  <span className="text-slate-500">CAP. 0{idx + 1}</span>
                </div>
                <div className="font-display font-bold text-lg text-white mt-1.5 leading-snug">
                  {chap.title}
                </div>
                <div className="font-mono text-[10px] text-slate-400 mt-2 uppercase truncate">
                  {chap.operationCode}
                </div>
              </button>
            );
          })}
        </div>

        {/* Leitor do Capítulo Ativo */}
        <article className="hud-card rounded-lg p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#232B35] pb-5">
            <div>
              <div className="font-mono text-xs text-[#F59E0B] uppercase tracking-wider">
                {activeChapter.year} // {activeChapter.operationCode}
              </div>
              <h2 className="font-display font-bold text-3xl text-white mt-1">
                {activeChapter.title}
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-[#0B0E11] border border-[#232B35] font-mono text-xs text-slate-300">
              <MapPin className="w-3.5 h-3.5 text-[#06B6D4]" />
              {activeChapter.location}
            </div>
          </div>

          <p className="text-base font-medium text-emerald-200/90 bg-[#4B6B43]/15 border-l-4 border-[#4B6B43] p-4 rounded-r">
            {activeChapter.summary}
          </p>

          <div className="space-y-4 text-sm sm:text-base text-slate-300 leading-relaxed">
            {activeChapter.narrative.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>

          <div className="pt-4 border-t border-[#232B35] flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-slate-400 mr-1">FORÇAS ENVOLVIDAS:</span>
            {activeChapter.keyFactions.map((fac) => (
              <span
                key={fac}
                className="font-mono text-xs px-3 py-1 rounded bg-[#0B0E11] border border-[#232B35] text-[#06B6D4]"
              >
                {fac}
              </span>
            ))}
          </div>
        </article>
      </section>

      {/* DOSSIÊ DE FACÇÕES DO TEATRO MCB */}
      <section className="space-y-4">
        <h2 className="font-display font-bold text-2xl text-white">
          BLOCOS MILITARES EM CONFRONTO
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="hud-card rounded-lg p-5 border-t-4 border-t-[#4B6B43] space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs">
              <Flag className="w-4 h-4" /> DEFESA SOBERANA
            </div>
            <h3 className="font-display font-bold text-xl text-white">
              FTB — Força Tarefa Brasil
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Comando conjunto das forças regulares brasileiras. Especializada em guerra de selva,
              assalto aeromóvel e colunas mecanizadas Guarani 6x6.
            </p>
          </div>

          <div className="hud-card rounded-lg p-5 border-t-4 border-t-[#06B6D4] space-y-2.5">
            <div className="flex items-center gap-2 text-[#06B6D4] font-mono text-xs">
              <Globe className="w-4 h-4" /> APOIO EXPEDICIONÁRIO
            </div>
            <h3 className="font-display font-bold text-xl text-white">
              CAS — Coalizão Atlântico Sul
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Destacamentos navais e forças de operações especiais aliadas encarregadas da proteção
              costeira, inteligência de sinais e incursões cirúrgicas.
            </p>
          </div>

          <div className="hud-card rounded-lg p-5 border-t-4 border-t-[#EF4444] space-y-2.5">
            <div className="flex items-center gap-2 text-red-400 font-mono text-xs">
              <Compass className="w-4 h-4" /> FORÇA OPOSITORA
            </div>
            <h3 className="font-display font-bold text-xl text-white">
              DIF — Diretório Fronteiriço
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Coalizão paramilitar fortemente armada apoiada pela Vanguard PMC. Utiliza táticas
              assimétricas, blindados pesados e bloqueio de linhas de rádio.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
