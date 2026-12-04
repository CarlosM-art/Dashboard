import React, { useState } from 'react';
import { Clock, HelpCircle, ShieldCheck, Users, Wrench } from 'lucide-react';
import { useServer } from '../../context/ServerContext';
import { STAFF_MEMBERS } from '../../data/portalContent';
import { StaffMember } from '../../types/mcb';

const ROLE_GROUPS: ('Todos' | StaffMember['roleGroup'])[] = [
  'Todos',
  'Fundadores',
  'Administradores',
  'Moderadores',
  'Builders',
];

export const StaffTab: React.FC = () => {
  const { pushToast } = useServer();
  const [selectedGroup, setSelectedGroup] =
    useState<'Todos' | StaffMember['roleGroup']>('Todos');

  const filtered = STAFF_MEMBERS.filter((m) =>
    selectedGroup === 'Todos' ? true : m.roleGroup === selectedGroup
  );

  const onlineCount = STAFF_MEMBERS.filter((m) => m.isOnline).length;

  const groupBadge: Record<StaffMember['roleGroup'], string> = {
    Fundadores: 'bg-[#F59E0B]/20 text-[#F59E0B] border-[#F59E0B]/60',
    Administradores: 'bg-[#EF4444]/15 text-red-300 border-[#EF4444]/50',
    Moderadores: 'bg-[#4B6B43]/25 text-emerald-300 border-[#4B6B43]',
    Builders: 'bg-[#06B6D4]/15 text-[#06B6D4] border-[#06B6D4]/50',
  };

  const requestSupportPing = (member: StaffMember) => {
    pushToast({
      type: member.isOnline ? 'success' : 'info',
      title: member.isOnline
        ? `Chamado encaminhado a ${member.nickname}`
        : `${member.nickname} está fora de turno`,
      message: member.isOnline
        ? `Operador ${member.callsign} disponível em plantão (${member.shift}).`
        : `Horário habitual de atendimento: ${member.shift}.`,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Cabeçalho */}
      <div className="hud-card hud-corners rounded-lg p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest text-emerald-400 flex items-center gap-2">
            <Users className="w-4 h-4 text-[#F59E0B]" /> ALTO COMANDO, MODERAÇÃO &amp; ENGENHARIA
          </div>
          <h1 className="font-display font-bold text-3xl text-white mt-1">
            STAFF ATUAL — EQUIPE OFICIAL MCB
          </h1>
          <p className="text-sm text-slate-300 mt-1 max-w-2xl">
            Conheça os responsáveis pela direção tática, moderação em tempo real, desenvolvimento de
            mods no Workbench e suporte aos jogadores.
          </p>
        </div>

        <div className="bg-[#0B0E11] border border-[#232B35] rounded-lg px-4 py-3 flex items-center gap-3 shrink-0">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
          </span>
          <div className="font-mono text-xs">
            <div className="text-white font-bold">
              {onlineCount} / {STAFF_MEMBERS.length} Staffers Online
            </div>
            <div className="text-[10px] text-slate-400">PLANTÃO ATIVO NO SERVIDOR</div>
          </div>
        </div>
      </div>

      {/* Filtro de Cargos */}
      <div className="flex flex-wrap gap-2">
        {ROLE_GROUPS.map((grp) => (
          <button
            key={grp}
            type="button"
            onClick={() => setSelectedGroup(grp)}
            className={`px-4 py-2 rounded text-xs font-semibold border transition-colors ${
              selectedGroup === grp
                ? 'bg-[#4B6B43] text-white border-[#5B8052]'
                : 'bg-[#141920] text-slate-300 border-[#232B35] hover:border-[#4B6B43]/60'
            }`}
          >
            {grp}
          </button>
        ))}
      </div>

      {/* Grid de Cards da Equipe */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {filtered.map((member) => (
          <div
            key={member.id}
            className="hud-card rounded-lg p-5 flex flex-col justify-between space-y-4 hover:border-[#4B6B43] transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-mono text-[10px] uppercase px-2 py-0.5 rounded border ${
                    groupBadge[member.roleGroup]
                  }`}
                >
                  {member.roleGroup}
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 font-mono text-[11px] px-2 py-0.5 rounded border ${
                    member.isOnline
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-800/60 border-[#232B35] text-slate-400'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      member.isOnline ? 'bg-emerald-400' : 'bg-slate-500'
                    }`}
                  />
                  {member.isOnline ? 'Online' : 'Offline'}
                </span>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <div className="w-12 h-12 rounded-lg bg-[#0B0E11] border border-[#232B35] flex flex-col items-center justify-center shrink-0">
                  {member.roleGroup === 'Builders' ? (
                    <Wrench className="w-5 h-5 text-[#06B6D4]" />
                  ) : (
                    <ShieldCheck className="w-5 h-5 text-[#F59E0B]" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-[10px] text-[#06B6D4]">{member.callsign}</div>
                  <h2 className="font-display font-bold text-xl text-white truncate">
                    {member.nickname}
                  </h2>
                  <div className="text-xs text-[#F59E0B] truncate">{member.roleTitle}</div>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{member.bio}</p>

              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-2.5 space-y-1.5 text-xs">
                <div>
                  <span className="font-mono text-[10px] text-slate-500 block uppercase">
                    Especialidade:
                  </span>
                  <span className="text-slate-200">{member.specialty}</span>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-400 pt-1 border-t border-[#232B35]">
                  <Clock className="w-3 h-3 text-[#06B6D4]" />
                  <span>Turno: {member.shift}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => requestSupportPing(member)}
              className="w-full py-2 px-3 rounded bg-[#0B0E11] hover:bg-[#1A212B] border border-[#232B35] text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#06B6D4]" />
              Solicitar Atendimento / Status
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
