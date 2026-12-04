import React, { useState } from 'react';
import { Anchor, Gauge, Plane, Shield, Truck, Users, Zap } from 'lucide-react';
import { VEHICLES_DATA } from '../../data/portalContent';
import { VehicleSpec } from '../../types/mcb';

const VEHICLE_CLASSES: ('Todos' | VehicleSpec['category'])[] = [
  'Todos',
  'Blindados Pesados',
  'Helicópteros',
  'Viaturas Leves',
  'Embarcações',
];

function StatBar({
  label,
  value,
  colorClass,
}: {
  label: string;
  value: number;
  colorClass: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between font-mono text-[11px]">
        <span className="text-slate-400 uppercase">{label}</span>
        <span className="text-slate-200 font-semibold">{value}/100</span>
      </div>
      <div className="w-full h-2 bg-[#0B0E11] border border-[#232B35] rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${colorClass}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

export const VehiclesTab: React.FC = () => {
  const [selectedClass, setSelectedClass] =
    useState<'Todos' | VehicleSpec['category']>('Todos');

  const filtered = VEHICLES_DATA.filter((v) =>
    selectedClass === 'Todos' ? true : v.category === selectedClass
  );

  const renderCategoryIcon = (category: VehicleSpec['category']) => {
    switch (category) {
      case 'Blindados Pesados':
        return <Shield className="w-5 h-5 text-[#F59E0B]" />;
      case 'Helicópteros':
        return <Plane className="w-5 h-5 text-[#06B6D4]" />;
      case 'Viaturas Leves':
        return <Truck className="w-5 h-5 text-emerald-400" />;
      case 'Embarcações':
        return <Anchor className="w-5 h-5 text-blue-400" />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Cabeçalho */}
      <div className="hud-card hud-corners rounded-lg p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-[#F59E0B] flex items-center gap-2">
            <Gauge className="w-4 h-4" /> FROTA BLINDADA, AÉREA &amp; ANFÍBIA (OTAN VS RU)
          </div>
          <h1 className="font-display font-bold text-3xl text-white mt-1">
            CATÁLOGO DE VEÍCULOS TÁTICOS MCB
          </h1>
          <p className="text-sm text-slate-300 mt-1 max-w-2xl">
            Consulte especificações de blindagem, armamento primário, capacidade de tropa e custo em
            Pontos de Suprimento (Supply) nas oficinas das FOBs.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {VEHICLE_CLASSES.map((cls) => (
            <button
              key={cls}
              type="button"
              onClick={() => setSelectedClass(cls)}
              className={`px-3.5 py-2 rounded text-xs font-semibold border transition-colors ${
                selectedClass === cls
                  ? 'bg-[#4B6B43] text-white border-[#5B8052]'
                  : 'bg-[#0B0E11] text-slate-300 border-[#232B35] hover:border-[#4B6B43]/60'
              }`}
            >
              {cls}
            </button>
          ))}
        </div>
      </div>

      {/* Grid de Cards de Veículos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((veh) => (
          <div
            key={veh.id}
            className="hud-card rounded-lg p-6 flex flex-col justify-between space-y-5 hover:border-[#4B6B43]/80 transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-lg bg-[#0B0E11] border border-[#232B35] flex items-center justify-center shrink-0">
                    {renderCategoryIcon(veh.category)}
                  </div>
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#06B6D4]">
                      {veh.category} • {veh.designation}
                    </span>
                    <h2 className="font-display font-bold text-2xl text-white leading-tight">
                      {veh.name}
                    </h2>
                  </div>
                </div>

                <div className="bg-[#0B0E11] border border-[#F59E0B]/40 rounded px-2.5 py-1 text-right shrink-0">
                  <div className="font-mono text-[10px] text-slate-400">CUSTO FOB</div>
                  <div className="font-mono font-bold text-xs text-[#F59E0B]">
                    {veh.supplyCost} SUP
                  </div>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {veh.description}
              </p>

              {/* Metadados Operacionais */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 font-mono text-xs">
                <div className="bg-[#0B0E11] border border-[#232B35] rounded p-2.5">
                  <div className="text-[10px] text-slate-500 flex items-center gap-1">
                    <Users className="w-3 h-3 text-[#06B6D4]" /> GUARNIÇÃO / CAPACIDADE
                  </div>
                  <div className="text-slate-200 mt-0.5">{veh.crew}</div>
                </div>
                <div className="bg-[#0B0E11] border border-[#232B35] rounded p-2.5">
                  <div className="text-[10px] text-slate-500 flex items-center gap-1">
                    <Zap className="w-3 h-3 text-[#F59E0B]" /> ARMAMENTO PRINCIPAL
                  </div>
                  <div className="text-slate-200 mt-0.5 truncate" title={veh.primaryArmament}>
                    {veh.primaryArmament}
                  </div>
                </div>
              </div>
            </div>

            {/* Barras Visuais de Atributos */}
            <div className="pt-4 border-t border-[#232B35] grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <StatBar label="Blindagem" value={veh.stats.armor} colorClass="bg-[#4B6B43]" />
              <StatBar label="Velocidade" value={veh.stats.speed} colorClass="bg-[#06B6D4]" />
              <StatBar label="Poder de Fogo" value={veh.stats.firepower} colorClass="bg-[#EF4444]" />
              <StatBar label="Capacidade" value={veh.stats.capacity} colorClass="bg-[#F59E0B]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
