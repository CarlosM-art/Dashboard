import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Crown,
  Flame,
  Keyboard,
  Lightbulb,
  Shield,
  TrendingUp,
} from 'lucide-react';
import { TUTORIALS_DATA } from '../../data/portalContent';
import { TutorialStep } from '../../types/mcb';

const COMPLETED_TUTORIALS_KEY = 'mcb_completed_tutorials_v1';

const ULTRA_HARDCORE_XP_TIPS = [
  {
    code: '00',
    highlight: true,
    text: 'AQUI SUA PATENTE DURA ATÉ 1 MÊS, ENTÃO LEIA COM ATENÇÃO.',
  },
  {
    code: '01',
    text: 'CUMPRIR OBJETIVOS DE ATAQUE (O LÍDER DE GRUPO MARCA O OBJETIVO NO MAPA E TODOS DO GRUPO QUE CAPTURAREM GANHAM O DOBRO DE PONTOS).',
  },
  {
    code: '02',
    text: 'ELIMINAR INIMIGOS E DESTRUIR VEÍCULOS.',
  },
  {
    code: '03',
    text: 'TRANSPORTE DE TROPAS: SAIR COM O VEÍCULO LOTADO DÁ MAIS PONTOS, NO CASO DE PILOTOS CASO AS TROPAS SEJAM DEIXADAS PRÓXIMO AO OBJETIVO E SOBREVIVAM, O PILOTO GANHA O TRIPLO DE PONTOS.',
  },
  {
    code: '04',
    text: 'MÉDICO DE COMBATE: CURAR ALIADOS DÁ XP, MAS NÃO ESPERE VIRAR GENERAL EM UMA HORA DE JOGATINA.',
  },
];

const ULTRA_HARDCORE_GENERAL_TIPS = [
  {
    code: '01',
    text: 'Chegou agora como um "zé ruela" sem miras longas, silenciadores ou visão noturna? Cumpra objetivo juntos dos seus parceiros, se necessário saqueie cadáveres e a noite se abrigue, armas são abundantes no campo de batalha, acessórios nem sempre.',
  },
  {
    code: '02',
    text: 'Use rádio, binóculos e mapa SEMPRE. A punição por TK é alta, então tenha certeza antes de atirar.',
  },
  {
    code: '03',
    text: 'Comunique-se com sua equipe, tanto no rádio quanto através de marcações de mapa.',
  },
  {
    code: '04',
    text: 'Leia as regras do servidor, isso vai te poupar muito tempo in-game.',
  },
  {
    code: '05',
    text: 'LOADOUTS pesados vão consumir mais STAMINA, pense bem antes de se equipar.',
  },
  {
    code: '06',
    text: 'Evite ficar sozinho: trabalhe em equipe, aqui um ferimento pode ser fatal, tenha certeza que vai ter apoio em seus avanços.',
  },
  {
    code: '07',
    text: 'Conheça os arsenais, jogue em ambos os times, conheça os uniformes e veículos, isso vai te fazer errar menos na batalha.',
  },
  {
    code: '08',
    text: 'Pilotos: usem e abusem dos seus gunners, peçam ajuda de navegadores e planejem seu vôo antes de decolar, o campo de batalha é hostil e perder seu veículo que custa XP pode ser bem ruim!',
  },
  {
    code: '09',
    text: 'Motoristas: vocês ganham XP por transportar tropas, assim como os pilotos, evite sair de carro sozinho.',
  },
  {
    code: '10',
    text: 'Supressão na guerra é tão essencial quanto as pernas para andar, se você está avançando em direção ao inimigo, use o máximo de supressão possível.',
  },
];

const ULTRA_HARDCORE_COMMANDER_TIPS = [
  {
    code: '01',
    text: 'Vocês podem usar BOTs (alojamento) para levar suprimentos, realizar apoio de morteiros e até mesmo atacar bases! Se os players estão em falta (ou dormindo no rádio).',
  },
  {
    code: '02',
    text: 'Usem marcações de mapa e rádio de costas para maior alcance, coordene ataques usando a comunicação com veículos de ataque também, lembre-se, isso é uma GUERRA.',
  },
  {
    code: '03',
    text: 'Caminhões de comando aumentam o sinal, lembre disso quando a situação for crítica.',
  },
  {
    code: '04',
    text: 'Use fogo de morteiros, são letais e fazem muita diferença no campo de batalha.',
  },
];

export const TutorialsTab: React.FC = () => {
  const [stageFilter, setStageFilter] = useState<'Todos' | TutorialStep['stage']>('Todos');
  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(COMPLETED_TUTORIALS_KEY);
      return saved ? (JSON.parse(saved) as string[]) : ['tut-instalacao'];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(COMPLETED_TUTORIALS_KEY, JSON.stringify(completedIds));
  }, [completedIds]);

  const toggleCompleted = (id: string) => {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filtered = TUTORIALS_DATA.filter((t) =>
    stageFilter === 'Todos' ? true : t.stage === stageFilter
  );

  const stageBadgeStyle: Record<TutorialStep['stage'], string> = {
    Iniciante: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    Tático: 'bg-[#06B6D4]/15 text-[#06B6D4] border-[#06B6D4]/40',
    Avançado: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/50',
  };

  const progressPct = Math.round((completedIds.length / TUTORIALS_DATA.length) * 100);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Cabeçalho e Progresso de Instrução */}
      <div className="hud-card hud-corners rounded-lg p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="font-mono text-xs uppercase tracking-widest text-[#4B6B43] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#F59E0B]" /> ACADEMIA DE INSTRUÇÃO MILITAR MCB
          </div>
          <h1 className="font-display font-bold text-3xl text-white">
            TUTORIAIS &amp; DOUTRINA DE CAMPO
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Siga os módulos progressivos para configurar seus arquivos sem erros, dominar o sistema
            médico/rádio e operar em esquadrões táticos de alto nível.
          </p>
        </div>

        <div className="bg-[#0B0E11] border border-[#232B35] rounded-lg p-4 min-w-[260px]">
          <div className="flex items-center justify-between font-mono text-xs mb-2">
            <span className="text-slate-400">PREPARO DO RECRUTA</span>
            <span className="text-[#06B6D4] font-bold">
              {completedIds.length}/{TUTORIALS_DATA.length} ({progressPct}%)
            </span>
          </div>
          <div className="w-full h-2.5 bg-[#141920] rounded-full overflow-hidden border border-[#232B35]">
            <div
              className="h-full bg-gradient-to-r from-[#4B6B43] to-[#06B6D4] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* GUIA OFICIAL — MODO ULTRA HARDCORE */}
      <section className="space-y-6">
        <div className="hud-card hud-corners rounded-lg p-6 border-[#EF4444]/50 bg-gradient-to-r from-[#141920] via-[#1C1518] to-[#141920]">
          <div className="flex items-start gap-3">
            <Flame className="w-6 h-6 text-[#EF4444] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-mono text-xs uppercase tracking-widest text-[#F59E0B]">
                MANUAL OFICIAL DE CAMPO // MODO ULTRA HARDCORE
              </div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
                SENHORES(AS), BEM-VINDOS AO MODO ULTRA HARDCORE!
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                Vamos dar umas dicas pra vocês de como jogar no servidor, subir de patente e
                sobreviver na linha de frente.
              </p>
            </div>
          </div>
        </div>

        {/* COMO GANHAR XP */}
        <div className="hud-card rounded-lg p-6 border-[#F59E0B]/40 space-y-4">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#F59E0B]">
            <TrendingUp className="w-4 h-4" /> DICAS — COMO GANHAR XP
          </div>
          <div className="space-y-2.5">
            {ULTRA_HARDCORE_XP_TIPS.map((tip) => (
              <div
                key={tip.code}
                className={`flex items-start gap-3 rounded p-3.5 border text-xs sm:text-sm ${
                  tip.highlight
                    ? 'bg-[#EF4444]/15 border-[#EF4444]/60 text-red-100 font-semibold'
                    : 'bg-[#0B0E11]/80 border-[#232B35] text-slate-200'
                }`}
              >
                <span
                  className={`font-mono font-bold shrink-0 px-2 py-0.5 rounded text-xs ${
                    tip.highlight
                      ? 'bg-[#EF4444] text-white'
                      : 'bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/40'
                  }`}
                >
                  {tip.code}
                </span>
                <span className="leading-relaxed flex items-start gap-2">
                  {tip.highlight && (
                    <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
                  )}
                  {tip.text}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* DICAS DE COMBATE & SOBREVIVÊNCIA (01 a 10) */}
        <div className="hud-card rounded-lg p-6 border-[#06B6D4]/40 space-y-4">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#06B6D4]">
            <Shield className="w-4 h-4" /> DICAS ESSENCIAIS NO CAMPO DE BATALHA
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ULTRA_HARDCORE_GENERAL_TIPS.map((tip) => (
              <div
                key={tip.code}
                className="flex items-start gap-3 rounded p-3.5 bg-[#0B0E11]/80 border border-[#232B35] text-xs sm:text-sm text-slate-200"
              >
                <span className="font-mono font-bold shrink-0 px-2 py-0.5 rounded text-xs bg-[#06B6D4]/15 text-[#06B6D4] border border-[#06B6D4]/40">
                  {tip.code}
                </span>
                <span className="leading-relaxed">{tip.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* DICAS PARA COMANDANTES (01 a 04) */}
        <div className="hud-card rounded-lg p-6 border-[#4B6B43]/60 space-y-4">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-emerald-300">
            <Crown className="w-4 h-4 text-[#F59E0B]" /> DICAS PARA COMANDANTES
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ULTRA_HARDCORE_COMMANDER_TIPS.map((tip) => (
              <div
                key={tip.code}
                className="flex items-start gap-3 rounded p-3.5 bg-[#0B0E11]/80 border border-[#4B6B43]/40 text-xs sm:text-sm text-slate-200"
              >
                <span className="font-mono font-bold shrink-0 px-2 py-0.5 rounded text-xs bg-[#4B6B43]/30 text-emerald-200 border border-[#4B6B43]">
                  {tip.code}
                </span>
                <span className="leading-relaxed">{tip.text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Filtros por Etapa */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#232B35]">
        {(['Todos', 'Iniciante', 'Tático', 'Avançado'] as const).map((stage) => (
          <button
            key={stage}
            type="button"
            onClick={() => setStageFilter(stage)}
            className={`px-4 py-2 rounded text-xs sm:text-sm font-semibold border transition-colors ${
              stageFilter === stage
                ? 'bg-[#4B6B43] text-white border-[#5B8052]'
                : 'bg-[#141920] text-slate-300 border-[#232B35] hover:border-[#4B6B43]/60'
            }`}
          >
            {stage === 'Todos' ? `Todas as Etapas (${TUTORIALS_DATA.length})` : `Módulo ${stage}`}
          </button>
        ))}
      </div>

      {/* Lista de Guias */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filtered.map((item) => {
          const isDone = completedIds.includes(item.id);
          return (
            <article
              key={item.id}
              className={`hud-card rounded-lg p-6 flex flex-col justify-between space-y-5 transition-colors ${
                isDone ? 'border-[#4B6B43]/80' : ''
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[11px] uppercase px-2.5 py-0.5 rounded border ${
                      stageBadgeStyle[item.stage]
                    }`}
                  >
                    Etapa: {item.stage}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-400">
                    <Clock className="w-3.5 h-3.5 text-[#06B6D4]" /> Leitura: {item.duration}
                  </span>
                </div>

                <div>
                  <h2 className="font-display font-bold text-2xl text-white">{item.title}</h2>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                {/* Passo a Passo */}
                <ol className="space-y-2.5">
                  {item.steps.map((step, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-300 bg-[#0B0E11]/70 border border-[#232B35] rounded p-3"
                    >
                      <span className="font-mono font-bold text-xs text-[#F59E0B] shrink-0 mt-0.5">
                        0{i + 1}.
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>

                {/* Atalhos se houver */}
                {item.keybinds && item.keybinds.length > 0 && (
                  <div className="bg-[#0B0E11] border border-[#232B35] rounded p-3.5 space-y-2">
                    <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase text-[#06B6D4]">
                      <Keyboard className="w-3.5 h-3.5" /> Atalhos Padrão Recomendados
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {item.keybinds.map((kb) => (
                        <div key={kb.keys} className="text-xs flex flex-col">
                          <kbd className="font-mono text-[11px] text-[#F59E0B] font-semibold">
                            [{kb.keys}]
                          </kbd>
                          <span className="text-slate-400">{kb.action}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-3 pt-2 border-t border-[#232B35]">
                <div className="flex items-start gap-2 text-xs text-amber-200/90 bg-[#F59E0B]/10 border border-[#F59E0B]/30 rounded p-3">
                  <Lightbulb className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
                  <span>
                    <strong>Dica de Veterano:</strong> {item.proTip}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => toggleCompleted(item.id)}
                  className={`w-full py-2 px-3 rounded border text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                    isDone
                      ? 'bg-[#4B6B43]/30 border-[#4B6B43] text-emerald-200'
                      : 'bg-[#0B0E11] border-[#232B35] text-slate-300 hover:border-[#4B6B43]'
                  }`}
                >
                  {isDone ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      Instrução Concluída (Clique para desmarcar)
                    </>
                  ) : (
                    <>
                      <Circle className="w-4 h-4 text-slate-500" />
                      Marcar Etapa como Concluída
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
