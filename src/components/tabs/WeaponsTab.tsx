import React, { useState } from 'react';
import { Crosshair, Scale, X } from 'lucide-react';
import { WEAPONS_DATA } from '../../data/portalContent';
import { WeaponSpec } from '../../types/mcb';

const WEAPON_CATEGORIES: ('Todas' | WeaponSpec['category'])[] = [
  'Todas',
  'Fuzis de Assalto',
  'Precisão/Snipers',
  'Submetralhadoras',
  'Apoio Pesado',
];

function WeaponMetricBar({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between font-mono text-[11px]">
        <span className="text-slate-400 uppercase">{label}</span>
        <span className="text-slate-200 font-semibold">{value}</span>
      </div>
      <div className="w-full h-1.5 bg-[#0B0E11] border border-[#232B35] rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${accent}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export const WeaponsTab: React.FC = () => {
  const [selectedCategory, setSelectedCategory] =
    useState<'Todas' | WeaponSpec['category']>('Todas');
  const [compareIds, setCompareIds] = useState<string[]>(['wpn-m4a1', 'wpn-ak12']);

  const filtered = WEAPONS_DATA.filter((w) =>
    selectedCategory === 'Todas' ? true : w.category === selectedCategory
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const comparedWeapons = compareIds
    .map((id) => WEAPONS_DATA.find((w) => w.id === id))
    .filter((w): w is WeaponSpec => Boolean(w));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Cabeçalho */}
      <div className="hud-card hud-corners rounded-lg p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-[#06B6D4] flex items-center gap-2">
            <Crosshair className="w-4 h-4 text-[#F59E0B]" /> ARSENAL BALÍSTICO OFICIAL
          </div>
          <h1 className="font-display font-bold text-3xl text-white mt-1">
            CATÁLOGO E COMPARADOR DE ARMAS
          </h1>
          <p className="text-sm text-slate-300 mt-1 max-w-2xl">
            Analise calibre, cadência de tiro (RPM), alcance efetivo e estabilidade. Selecione até 2
            armamentos para comparativo direto lado a lado.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {WEAPON_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded text-xs font-semibold border transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#4B6B43] text-white border-[#5B8052]'
                  : 'bg-[#0B0E11] text-slate-300 border-[#232B35] hover:border-[#4B6B43]/60'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* PAINEL DE COMPARATIVO DE STATUS (2 ARMAS) */}
      {comparedWeapons.length > 0 && (
        <section className="hud-card rounded-lg p-6 border-[#06B6D4]/50 bg-gradient-to-r from-[#141920] to-[#111B24] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Scale className="w-5 h-5 text-[#06B6D4]" />
              <h2 className="font-display font-bold text-xl text-white">
                COMPARATIVO BALÍSTICO DIRETO ({comparedWeapons.length}/2)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="font-mono text-xs text-slate-400 hover:text-white flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Limpar Comparador
            </button>
          </div>

          {comparedWeapons.length === 1 ? (
            <div className="text-xs text-slate-300 font-mono bg-[#0B0E11] border border-[#232B35] rounded p-3">
              Selecionada: <strong className="text-[#F59E0B]">{comparedWeapons[0].name}</strong> —
              Clique em <strong>&ldquo;Comparar&rdquo;</strong> em outra arma abaixo para visualizar
              as diferenças lado a lado.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {comparedWeapons.map((wpn, idx) => {
                const other = comparedWeapons[idx === 0 ? 1 : 0];
                const diffBadge = (myVal: number, theirVal: number) => {
                  const diff = myVal - theirVal;
                  if (diff === 0) return <span className="text-slate-500">=</span>;
                  return diff > 0 ? (
                    <span className="text-emerald-400">+{diff}</span>
                  ) : (
                    <span className="text-red-400">{diff}</span>
                  );
                };

                return (
                  <div
                    key={wpn.id}
                    className="bg-[#0B0E11] border border-[#232B35] rounded-lg p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-display font-bold text-xl text-white">{wpn.name}</div>
                        <div className="font-mono text-xs text-[#F59E0B]">{wpn.caliber}</div>
                      </div>
                      <span className="font-mono text-xs text-[#06B6D4]">
                        {wpn.fireRateRpm} RPM • {wpn.effectiveRangeM}m
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                      <div className="p-2 rounded bg-[#141920] border border-[#232B35] flex justify-between">
                        <span className="text-slate-400">DANO:</span>
                        <span>
                          <strong className="text-white">{wpn.stats.damage}</strong>{' '}
                          {diffBadge(wpn.stats.damage, other.stats.damage)}
                        </span>
                      </div>
                      <div className="p-2 rounded bg-[#141920] border border-[#232B35] flex justify-between">
                        <span className="text-slate-400">CADÊNCIA:</span>
                        <span>
                          <strong className="text-white">{wpn.stats.fireRate}</strong>{' '}
                          {diffBadge(wpn.stats.fireRate, other.stats.fireRate)}
                        </span>
                      </div>
                      <div className="p-2 rounded bg-[#141920] border border-[#232B35] flex justify-between">
                        <span className="text-slate-400">ALCANCE:</span>
                        <span>
                          <strong className="text-white">{wpn.stats.range}</strong>{' '}
                          {diffBadge(wpn.stats.range, other.stats.range)}
                        </span>
                      </div>
                      <div className="p-2 rounded bg-[#141920] border border-[#232B35] flex justify-between">
                        <span className="text-slate-400">CONTROLE RECUO:</span>
                        <span>
                          <strong className="text-white">{wpn.stats.recoilControl}</strong>{' '}
                          {diffBadge(wpn.stats.recoilControl, other.stats.recoilControl)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Cards do Arsenal */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((wpn) => {
          const isCompared = compareIds.includes(wpn.id);
          return (
            <div
              key={wpn.id}
              className={`hud-card rounded-lg p-6 flex flex-col justify-between space-y-5 transition-all ${
                isCompared ? 'border-[#06B6D4]' : 'hover:border-[#4B6B43]/80'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#06B6D4]">
                      {wpn.category} • {wpn.origin}
                    </span>
                    <h3 className="font-display font-bold text-2xl text-white mt-0.5">
                      {wpn.name}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleCompare(wpn.id)}
                    className={`px-3 py-1.5 rounded border font-mono text-xs font-semibold transition-colors ${
                      isCompared
                        ? 'bg-[#06B6D4]/20 border-[#06B6D4] text-cyan-200'
                        : 'bg-[#0B0E11] border-[#232B35] text-slate-300 hover:border-[#06B6D4]'
                    }`}
                  >
                    {isCompared ? '✓ Em Comparação' : '+ Comparar'}
                  </button>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {wpn.description}
                </p>

                {/* Especificações Monoespaçadas */}
                <div className="grid grid-cols-3 gap-2 font-mono text-xs pt-1">
                  <div className="bg-[#0B0E11] border border-[#232B35] rounded p-2.5">
                    <div className="text-[10px] text-slate-500">CALIBRE</div>
                    <div className="text-[#F59E0B] font-semibold mt-0.5 truncate">
                      {wpn.caliber}
                    </div>
                  </div>
                  <div className="bg-[#0B0E11] border border-[#232B35] rounded p-2.5">
                    <div className="text-[10px] text-slate-500">CADÊNCIA</div>
                    <div className="text-white font-semibold mt-0.5">{wpn.fireRateRpm} RPM</div>
                  </div>
                  <div className="bg-[#0B0E11] border border-[#232B35] rounded p-2.5">
                    <div className="text-[10px] text-slate-500">ALCANCE EFETIVO</div>
                    <div className="text-[#06B6D4] font-semibold mt-0.5">
                      {wpn.effectiveRangeM}m
                    </div>
                  </div>
                </div>
              </div>

              {/* Barras de Status */}
              <div className="pt-4 border-t border-[#232B35] grid grid-cols-2 gap-3.5">
                <WeaponMetricBar label="Dano Balístico" value={wpn.stats.damage} accent="bg-[#EF4444]" />
                <WeaponMetricBar
                  label="Cadência de Tiro"
                  value={wpn.stats.fireRate}
                  accent="bg-[#F59E0B]"
                />
                <WeaponMetricBar label="Alcance" value={wpn.stats.range} accent="bg-[#06B6D4]" />
                <WeaponMetricBar
                  label="Estabilidade / Recuo"
                  value={wpn.stats.recoilControl}
                  accent="bg-[#4B6B43]"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
