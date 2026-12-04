import {
  LoreChapter,
  StaffMember,
  TutorialStep,
  VehicleSpec,
  WeaponSpec,
  WikiArticle,
} from '../types/mcb';

export const SERVER_MAPS: string[] = [
  'Operação Frente de Donbas',
  'Cerco Urbano: Batalha de Bakhmut',
  'Ofensiva de Kharkiv — Setor Norte',
  'Trincheiras de Zaporizhzhia — FOB Leste',
  'Travessia do Rio Dnipro — Kherson',
  'Aeródromo de Hostomel: Assalto Aeromóvel',
];

export const TUTORIALS_DATA: TutorialStep[] = [
  {
    id: 'tut-instalacao',
    stage: 'Iniciante',
    duration: '8 min',
    title: '1. Alistamento e Download do Modpack MCB (Ucrânia vs Rússia)',
    summary:
      'Como localizar o servidor no Arma Reforger, baixar automaticamente os mods do teatro Leste Europeu no Modern Conflict Brasil e evitar erros de sincronização.',
    steps: [
      'Abra o Arma Reforger e acesse o menu Multiplayer -> Comunitários.',
      'Pesquise por "MCB — Modern Conflict Brasil" ou conecte diretamente pelo endereço jogar.modernconflictbrasil.com.br.',
      'Ao clicar em Entrar, o gerenciador nativo baixará o pacote MCB_EASTERN_FRONT, veículos blindados NATO/RU e armamentos modernos (~6.8 GB).',
      'Mantenha pelo menos 15 GB livres em SSD NVMe para evitar travamentos no carregamento de trincheiras, estepes e zonas industriais.',
    ],
    keybinds: [
      { keys: 'ESC -> Workshop', action: 'Verificar integridade dos addons instalados' },
      { keys: 'F1 (No Lobby)', action: 'Selecionar facção (Ucrânia AFU ou Rússia AFRF) e pelotão' },
    ],
    proTip:
      'Caso ocorra erro de "Addon Version Mismatch" após atualização semanal, apague apenas a pasta cache do mod desatualizado na oficina do jogo e reconecte.',
  },
  {
    id: 'tut-controles-medico',
    stage: 'Iniciante',
    duration: '12 min',
    title: '2. Controles Essenciais, Rádio e Sobrevivência Médica',
    summary:
      'Domine o sistema médico balístico avançado sob fogo de artilharia, estancamento de hemorragias e comunicação por rádio tático.',
    steps: [
      'Sempre carregue no mínimo 4 Bandagens Compressivas, 2 Torniquetes CAT, 1 Morfina e 1 Soro Fisiológico no colete.',
      'Ao sofrer estilhaços de morteiro ou disparo balístico, abrigue-se na trincheira, aplique Torniquete no membro atingido e em seguida enfaixe.',
      'Configure seu rádio AN/PRC-152 ou Azart antes de sair do QG: Canal 1 para o seu Esquadrão e Canal Comando (48.0 MHz) restrito a líderes.',
      'Use a bússola rápida antes de cantar contato: direção em graus + distância estimada + linha de árvores (treeline) ou prédio.',
    ],
    keybinds: [
      { keys: 'CAPS LOCK', action: 'Transmissão no Rádio Tático (VON Rádio)' },
      { keys: 'T', action: 'Fala por Proximidade Local (VON Direto)' },
      { keys: 'G', action: 'Abrir Rádio e sintonizar frequência MHz' },
      { keys: 'TAB -> Saúde', action: 'Inspecionar ferimentos próprios ou de aliados' },
    ],
    proTip:
      'Nunca remova o torniquete de um aliado inconsciente antes de fechar todas as lacerações com bandagem — a queda de pressão sanguínea pode ser fatal.',
  },
  {
    id: 'tut-esquadroes',
    stage: 'Tático',
    duration: '15 min',
    title: '3. Identificação de Facção (Fitas Táticas) e Guerra de Trincheiras',
    summary:
      'Como funcionam os papéis dentro de um Grupo de Combate (GC), identificação visual positiva (PID) por braçadeiras e limpeza de trincheiras.',
    steps: [
      'Todo jogador deve ingressar em um Esquadrão ativo e respeitar sua função (Líder de GC, Médico, Operador AT NLAW/RPG, Atirador Designado ou Engenheiro).',
      'Identifique a fita de identificação antes de atirar (PID): forças da Ucrânia (AFU/Legião) usam fitas AZUIS, AMARELAS ou VERDES; forças da Rússia (AFRF) usam fitas VERMELHAS ou BRANCAS.',
      'Ao avançar por linhas de árvores (treelines) no Donbas, mantenha espaçamento de 10 metros contra drones FPV e barragens de morteiro.',
      'Em limpeza de trincheiras, avance sempre em dupla usando granadas de fragmentação antes de dobrar cada esquina ("pie the corner").',
    ],
    keybinds: [
      { keys: 'M', action: 'Mapa Tático, marcações de esquadrão e coordenadas de artilharia' },
      { keys: 'B', action: 'Binóculos / Telêmetro Laser (medir distância do alvo)' },
    ],
    proTip:
      'Como ambos os lados podem capturar ou utilizar equipamentos da série AK e blindados soviéticos, SEMPRE confirme a cor da fita no capacete/braço antes de disparar.',
  },
  {
    id: 'tut-logistica-economia',
    stage: 'Tático',
    duration: '14 min',
    title: '4. Economia de Suprimentos e Cadeia Logística no Front',
    summary:
      'Entenda como os Pontos de Suprimento (Supply) alimentam renascimentos, munição pesada, blindados e fortificações nas linhas de frente.',
    steps: [
      'Cada equipamento retirado no Arsenal consome Suprimentos da base local — mísseis antitanque e óticas termais possuem custo elevado.',
      'Caminhões logísticos Ural/FMTV e helicópteros Mi-8 transportam suprimentos da retaguarda até as FOBs próximas a Bakhmut e Donbas.',
      'Descarregar suprimentos em bases avançadas sob disputa rende alto bônus de XP logístico e mantém o time abastecido.',
      'Evite estradas asfaltadas principais se houver relato de emboscadas com minas anticarro TM-62 ou equipes de sabotagem.',
    ],
    proTip:
      'Um operador de logística dedicado durante 30 minutos consegue sustentar dois pelotões inteiros em ataque contínuo e subir de patente rapidamente.',
  },
  {
    id: 'tut-fobs-engenharia',
    stage: 'Avançado',
    duration: '18 min',
    title: '5. Construção de FOBs, Redes de Trincheiras e Guerra Eletrônica',
    summary:
      'Guia avançado para Engenheiros e Líderes: posicionamento estratégico de Bases Operacionais Avançadas em estepes abertas.',
    steps: [
      'Para erguer uma FOB, desloque um Caminhão de Comando ou Kit de Engenharia com pelo menos 2 aliados a mais de 400m de setores inimigos.',
      'Prioridade de obras: 1º Antena de Retransmissão (habilita spawn), 2º Posto Médico Subterrâneo, 3º Depósito de Munição, 4º Posições Anticarro.',
      'Oculte a Antena de Rádio dentro de galpões industriais ou bosques fechados (treelines) para evitar localização aérea.',
      'Ao localizar uma FOB inimiga, infiltre-se pela trincheira lateral e desmonte a tenda de comando com a Pá de Sapador ou cargas C4.',
    ],
    proTip:
      'Use redes de camuflagem sobre veículos logísticos e postos de comando para dificultar o reconhecimento visual de helicópteros e observadores.',
  },
  {
    id: 'tut-operacoes-combinadas',
    stage: 'Avançado',
    duration: '20 min',
    title: '6. Armas Combinadas: Bradley/Leopard vs T-90M e Apoio Aéreo',
    summary:
      'Coordenação entre infantaria mecanizada, duelos de blindados nas estepes de Zaporizhzhia e apoio aéreo aproximado (CAS).',
    steps: [
      'Blindados nunca devem avançar em ruínas urbanas como Bakhmut sem infantaria varrendo janelas e porões contra operadores de RPG-7 e NLAW.',
      'Helicópteros Mi-24 e Mi-8 devem voar em perfil ultrabaixo (NOE — rente às copas das árvores) para escapar de mísseis antiaéreos portáteis (MANPADS).',
      'Tripulações de blindados (Motorista, Artilheiro e Comandante) devem operar obrigatoriamente em conjunto via intercomunicador do veículo.',
      'Sempre recue viaturas avariadas sob cortina de fumaça 81mm até a oficina aliada para reparo completo.',
    ],
    proTip:
      'O Comandante do blindado utilizando o periscópio termal independente aumenta drasticamente a chance de detectar tanques inimigos camuflados na linha de árvores.',
  },
];

export const WIKI_ARTICLES: WikiArticle[] = [
  {
    id: 'wiki-roe',
    category: 'Regras do Servidor',
    code: 'REG-01',
    title: 'Código de Conduta e Regras de Engajamento (ROE)',
    summary: 'Diretrizes obrigatórias da comunidade brasileira MCB, proibição de fogo amigo, identificação de fitas e conduta tática.',
    updatedAt: 'Temporada 04.3',
    tags: ['regras', 'fogo amigo', 'tk', 'banimento', 'conduta'],
    sections: [
      {
        heading: 'Conduta Geral e Respeito',
        points: [
          'Ofensas pessoais, discriminação, racismo, xenofobia ou apologia extremista fora do escopo tático do jogo resultam em banimento permanente imediato.',
          'É proibido poluir o Canal de Comando (48.0 MHz) com conversas paralelas ou músicas.',
          'Stream sniping, ghosting (passar posição de FOBs aliadas em call externa) e uso de cheats são passíveis de exclusão definitiva.',
        ],
      },
      {
        heading: 'Fogo Amigo (Teamkill) e Base Principal',
        points: [
          'Todo disparo requer identificação positiva da fita/uniforme (Azul/Amarelo para Ucrânia vs Vermelho/Branco para Rússia). Em caso de TK acidental, peça desculpas imediatamente e preste socorro médico.',
          'Destruir, roubar ou desperdiçar helicópteros e blindados na base principal (Main Base) configura Anti-Jogo grave.',
          'É estritamente proibido campar a Base Principal fixa do adversário (Main Base Camping) num raio de 600 metros.',
        ],
      },
    ],
  },
  {
    id: 'wiki-veiculos-regras',
    category: 'Regras do Servidor',
    code: 'REG-02',
    title: 'Regulamento de Blindados (MBT/IFV) e Aviação Tática',
    summary: 'Requisitos mínimos de tripulação para Leopard 2A6, Bradley, T-90M, BTR-82A e helicópteros de assalto.',
    updatedAt: 'Temporada 04.3',
    tags: ['helicóptero', 'blindado', 'piloto', 'tripulação', 'regras'],
    sections: [
      {
        heading: 'Tripulação Mínima Obrigatória',
        points: [
          'Carros de Combate e IFVs Pesados (Leopard 2A6, M2A2 Bradley, T-90M Proryv): mínimo de 2 tripulantes dedicados em esquadrão fechado de blindados ("BLD").',
          'É proibido operar blindados no modo "Solo Tanking" (trocar entre motorista e artilheiro sozinho em combate).',
          'Aeronaves Mi-24P e Mi-8 exigem piloto com experiência comprovada ou Nível 8+ no servidor.',
        ],
      },
    ],
  },
  {
    id: 'wiki-balistica-medica',
    category: 'Mecânicas de Combate',
    code: 'MEC-01',
    title: 'Sistema Balístico, Penetração de Coletes e Trauma',
    summary: 'Como calibres 5.45x39mm, 5.56x45mm, 7.62x54mmR e .50 BMG interagem com placas balísticas e capacetes Kevlar.',
    updatedAt: 'Patch 2.5',
    tags: ['balística', 'dano', 'colete', 'médico', 'calibre'],
    sections: [
      {
        heading: 'Proteção Balística e Penetração',
        points: [
          'Coletes porta-placas MM-14 e 6B45 Ratnik absorvem disparos iniciais de 5.45mm/5.56mm no tórax, convertendo o impacto em contusão.',
          'Munições perfurantes 7.62mm AP e 12.7mm (.50 BMG) atravessam muros finos, cercas e portas de viaturas leves.',
          'Médicos de Pelotão utilizam bolsas cirúrgicas em Postos Médicos de trincheira ou blindados de evacuação para restaurar 100% do vigor.',
        ],
      },
    ],
  },
  {
    id: 'wiki-captura-setores',
    category: 'Mecânicas de Combate',
    code: 'MEC-02',
    title: 'Guerra de Setores no Donbas, Rede de Rádio e Vitória',
    summary: 'Entenda a mecânica Conflict customizada do MCB: linhas de suprimento, captura de vilarejos e cronômetro estratégico.',
    updatedAt: 'Patch 2.5',
    tags: ['captura', 'setor', 'rádio', 'vitória', 'donbas'],
    sections: [
      {
        heading: 'Conexão de Sinal e Captura',
        points: [
          'Um vilarejo ou complexo industrial só pode ser capturado se estiver conectado pelo alcance de rádio das bases da sua facção.',
          'Construir Antenas de Retransmissão nas posições conquistadas permite empurrar a linha de frente em direção ao QG adversário.',
          'Controlar 5 dos 7 Setores Estratégicos inicia o cronômetro de Vitória de Campanha de 10 minutos.',
        ],
      },
    ],
  },
  {
    id: 'wiki-faccoes-afu',
    category: 'Facções',
    code: 'FAC-01',
    title: 'AFU — Forças Armadas da Ucrânia & Legião Internacional',
    summary: 'Doutrina defensiva móvel, arsenal padrão OTAN (M4A1, Bren 2, HK416) e blindados ocidentais Leopard 2A6 / Bradley.',
    updatedAt: 'Teatro Leste',
    tags: ['ucrânia', 'afu', 'legião', 'otan', 'bradley', 'leopard', 'facção'],
    sections: [
      {
        heading: 'Doutrina e Equipamento Padrão',
        points: [
          'Combina brigadas mecanizadas ucranianas com voluntários da Legião Internacional (incluindo esquadrões lusófonos/brasileiros).',
          'Armamento padrão: carabinas M4A1 Block II, HK416A5, CZ Bren 2, fuzis de precisão M110 SASS e sistemas antitanque NLAW / Javelin.',
          'Frota blindada de destaque: IFV M2A2 Bradley com canhão Bushmaster 25mm, MBT Leopard 2A6 e viaturas Humvee M1151 blindadas.',
        ],
      },
    ],
  },
  {
    id: 'wiki-faccoes-afrf',
    category: 'Facções',
    code: 'FAC-02',
    title: 'AFRF — Forças Armadas da Federação Russa',
    summary: 'Doutrina de assalto blindado pesado, poder de fogo massivo de artilharia e arsenal Ratnik modernizado (AK-12, PKP, T-90M).',
    updatedAt: 'Teatro Leste',
    tags: ['rússia', 'afrf', 'ratnik', 'ak-12', 't-90m', 'facção'],
    sections: [
      {
        heading: 'Doutrina e Poder de Fogo Pesado',
        points: [
          'Foco em superioridade de blindados pesados, aviação de ataque rasante e saturação de fogo com metralhadoras PKP e lança-granadas.',
          'Armamento padrão: fuzis Kalashnikov AK-12 Ratnik 5.45mm, AK-103 7.62mm, metralhadoras PKP Pecheneg e RPG-7VL Tandem.',
          'Frota blindada de destaque: carro de combate T-90M Proryv com blindagem reativa Relikt, BTR-82A 30mm, GAZ Tigr-M e helicópteros Mi-24P Hind.',
        ],
      },
    ],
  },
  {
    id: 'wiki-construcao-fob',
    category: 'Construção e Bases',
    code: 'ENG-01',
    title: 'Tabela de Custos de Construção de FOBs e Trincheiras',
    summary: 'Valores exatos de suprimentos para cada estrutura defensiva, bunkers cobertos, postos médicos e oficinas.',
    updatedAt: 'Temporada 04.3',
    tags: ['fob', 'suprimentos', 'construção', 'trincheira', 'engenharia'],
    sections: [
      {
        heading: 'Custos em Pontos de Suprimento (Supply)',
        points: [
          'Antena de Retransmissão de Rádio: 350 Supply | Posto de Comando Camuflado: 500 Supply.',
          'Abrigo Médico Fortificado: 250 Supply | Arsenal Tático Completo: 450 Supply.',
          'Depósito de Viaturas Leves: 400 Supply | Oficina de Blindados Pesados: 900 Supply.',
          'Ninho de Metralhadora Pesada .50 / Kord: 300 Supply | Linha de Trincheira + Barreira HESCO: 120 Supply.',
        ],
      },
    ],
  },
  {
    id: 'wiki-defesa-sabotagem',
    category: 'Construção e Bases',
    code: 'ENG-02',
    title: 'Campos de Minas TM-62, Demolição C4 e Sapadores',
    summary: 'Regras e mecânicas para uso de minas anticarro nas estepes, desarme com kit de engenharia e bloqueio de pontes no Dnipro.',
    updatedAt: 'Patch 2.5',
    tags: ['minas', 'c4', 'engenharia', 'sabotagem', 'dnipro'],
    sections: [
      {
        heading: 'Operações de Sapadores',
        points: [
          'Minas anticarro devem ser marcadas obrigatoriamente no mapa tático da própria facção para evitar baixas em blindados aliados.',
          'Duas cargas de C4 ou TNT aplicadas diretamente no gerador da Antena de Rádio inimiga neutralizam instantaneamente o spawn da FOB.',
          'Engenheiros equipados com Detector de Metais e Alicate Tático podem abrir corredores seguros em campos minados inimigos.',
        ],
      },
    ],
  },
];

export const VEHICLES_DATA: VehicleSpec[] = [
  {
    id: 'veh-leopard2',
    name: 'Leopard 2A6 (AFU)',
    designation: 'MBT Ocidental // Ponta de Lança',
    category: 'Blindados Pesados',
    faction: 'AFU — Forças Armadas da Ucrânia',
    supplyCost: 1750,
    crew: '3 Operadores (Mot / Art / Cmd)',
    primaryArmament: 'Canhão Rheinmetall L/55 120mm + MG3 7.62mm',
    description:
      'Carro de combate principal de alta precisão empregado pelas brigadas blindadas ucranianas em duelos de longa distância nas estepes de Zaporizhzhia.',
    stats: { armor: 92, speed: 72, firepower: 98, capacity: 30 },
  },
  {
    id: 'veh-t90m',
    name: 'T-90M Proryv-3 (AFRF)',
    designation: 'MBT Pesado // Blindagem Reativa Relikt',
    category: 'Blindados Pesados',
    faction: 'AFRF — Forças Armadas da Rússia',
    supplyCost: 1750,
    crew: '3 Operadores (Mot / Art / Cmd)',
    primaryArmament: 'Canhão 2A46M-5 125mm + Míssil Refleks + Kord 12.7mm',
    description:
      'Tanque de assalto russo modernizado com blindagem reativa explosiva de cobertura total, mira termal Sosna-U e torre remota antiaérea.',
    stats: { armor: 94, speed: 68, firepower: 97, capacity: 30 },
  },
  {
    id: 'veh-bradley',
    name: 'M2A2 Bradley ODS-SA',
    designation: 'IFV de Assalto // Caça-Blindados',
    category: 'Blindados Pesados',
    faction: 'AFU & Legião Internacional',
    supplyCost: 1350,
    crew: '3 Tripulantes + 6 Fuzileiros',
    primaryArmament: 'Canhão Bushmaster 25mm + Lança-Mísseis Duplo TOW-2B',
    description:
      'Veículo de combate de infantaria consagrado nas linhas de árvore do Donbas, combinando supressão devastadora de 25mm com mísseis guiados antitanque.',
    stats: { armor: 78, speed: 74, firepower: 90, capacity: 82 },
  },
  {
    id: 'veh-mi8',
    name: 'Mil Mi-8MTV-5 Hip',
    designation: 'Aviação Tática // Assalto Aeromóvel & Suprimentos',
    category: 'Helicópteros',
    faction: 'Ambas as Facções (Pintura Dedicada)',
    supplyCost: 1100,
    crew: '2 Pilotos + 1 Artilheiro + 14 Tropas',
    primaryArmament: 'Metralhadora Frontal PKT + Casulos de Foguetes S-8 (Opcional)',
    description:
      'Cavalo de batalha aéreo do conflito no Leste Europeu. Realiza inserções em baixa altitude estilo Hostomel e transporte pesado de até 1.500 suprimentos.',
    stats: { armor: 55, speed: 88, firepower: 54, capacity: 98 },
  },
  {
    id: 'veh-mi24',
    name: 'Mil Mi-24P Hind-F',
    designation: 'Helicóptero de Ataque Blindado',
    category: 'Helicópteros',
    faction: 'AFRF & Aviação de Assalto',
    supplyCost: 1850,
    crew: '1 Piloto + 1 Operador de Armas (WSO)',
    primaryArmament: 'Canhão Duplo GSh-30K 30mm + Foguetes 80mm + Ataka ATGM',
    description:
      'Conhecido como "Tanque Voador", realiza ataques rasantes com foguetes não-guiados (pitch-up) e suporte aéreo pesado sobre fortificações inimigas.',
    stats: { armor: 72, speed: 90, firepower: 98, capacity: 45 },
  },
  {
    id: 'veh-humvee',
    name: 'M1151A1 Up-Armored Humvee',
    designation: 'Viatura Tática Blindada 4x4',
    category: 'Viaturas Leves',
    faction: 'AFU & Legião Internacional',
    supplyCost: 580,
    crew: '1 Motorista + 1 Artilheiro + 3 Operadores',
    primaryArmament: 'Torre Blindada com Browning M2HB .50 BMG',
    description:
      'Viatura ágil amplamente utilizada em ofensivas rápidas em Kharkiv para flanqueamento, supressão com .50 e transporte de equipes antitanque.',
    stats: { armor: 60, speed: 88, firepower: 70, capacity: 55 },
  },
  {
    id: 'veh-tigr',
    name: 'GAZ-233114 Tigr-M Arbalet',
    designation: 'Viatura Blindada de Reconhecimento Russo',
    category: 'Viaturas Leves',
    faction: 'AFRF — Forças Armadas da Rússia',
    supplyCost: 620,
    crew: '2 Tripulantes + 4 Operadores Spetsnaz',
    primaryArmament: 'Estação Remota Arbalet-DM com Kord 12.7mm',
    description:
      'Blindado leve russo de patrulha e escolta equipado com torre giroestabilizada controlada pelo interior da cabine blindada.',
    stats: { armor: 64, speed: 86, firepower: 68, capacity: 60 },
  },
  {
    id: 'veh-cb90',
    name: 'Lancha Blindada CB90H (Operações no Dnipro)',
    designation: 'Assalto Anfíbio & Travessia Fluvial',
    category: 'Embarcações',
    faction: 'Operações Especiais / Fuzileiros',
    supplyCost: 780,
    crew: '2 Tripulantes + 12 Fuzileiros',
    primaryArmament: 'Estação .50 BMG Frontal + 2x 7.62mm na Popa',
    description:
      'Embarcação blindada de alta velocidade empregada para estabelecer cabeças-de-ponte na margem leste do Rio Dnipro sob fogo de artilharia.',
    stats: { armor: 60, speed: 84, firepower: 72, capacity: 90 },
  },
];

export const WEAPONS_DATA: WeaponSpec[] = [
  {
    id: 'wpn-m4a1',
    name: 'M4A1 Block II SOPMOD 5.56mm',
    origin: 'EUA / Padrão AFU & Legião',
    category: 'Fuzis de Assalto',
    caliber: '5.56×45mm NATO',
    fireRateRpm: 780,
    effectiveRangeM: 450,
    magazine: 'STANAG / PMAG 30 projéteis',
    description:
      'Carabina tática versátil equipada com guarda-mão RIS II, amplamente adotada pelas forças especiais ucranianas e voluntários da Legião Internacional.',
    stats: { damage: 68, fireRate: 78, range: 74, recoilControl: 85 },
  },
  {
    id: 'wpn-ak12',
    name: 'Kalashnikov AK-12 Ratnik',
    origin: 'Rússia / Padrão AFRF',
    category: 'Fuzis de Assalto',
    caliber: '5.45×39mm 7N10',
    fireRateRpm: 700,
    effectiveRangeM: 460,
    magazine: 'Polímero 30 projéteis',
    description:
      'Fuzil padrão das unidades regulares e paraquedistas VDV russos. Baixo recuo em rajadas curtas, trilhos Picatinny de fábrica e alta penetração leve.',
    stats: { damage: 66, fireRate: 72, range: 76, recoilControl: 86 },
  },
  {
    id: 'wpn-bren2',
    name: 'CZ Bren 2 Ms Tático',
    origin: 'Rep. Tcheca / Legião Internacional',
    category: 'Fuzis de Assalto',
    caliber: '5.56×45mm NATO',
    fireRateRpm: 850,
    effectiveRangeM: 440,
    magazine: 'STANAG 30 projéteis',
    description:
      'Um dos fuzis mais elogiados no front de Bakhmut e Kharkiv pela resistência à lama congelada, ergonomia ambidestra e excelente cadência em trincheiras.',
    stats: { damage: 68, fireRate: 85, range: 73, recoilControl: 81 },
  },
  {
    id: 'wpn-ak103',
    name: 'Kalashnikov AK-103 Modernizado',
    origin: 'Rússia / Tropas de Assalto',
    category: 'Fuzis de Assalto',
    caliber: '7.62×39mm PS',
    fireRateRpm: 600,
    effectiveRangeM: 480,
    magazine: 'Polímero 30 projéteis',
    description:
      'Combina a mecânica moderna da série 100 com o impacto pesado do calibre 7.62mm, ideal para combates urbanos contra alvos atrás de alvenaria.',
    stats: { damage: 80, fireRate: 60, range: 72, recoilControl: 65 },
  },
  {
    id: 'wpn-m110',
    name: 'Knight’s M110 SASS DMR',
    origin: 'EUA / Atirador Designado AFU',
    category: 'Precisão/Snipers',
    caliber: '7.62×51mm NATO Match',
    fireRateRpm: 280,
    effectiveRangeM: 800,
    magazine: 'SR-25 20 projéteis',
    description:
      'Fuzil semiautomático de precisão com supressor integrado opcional, mortal na contenção de travessias em campos abertos do Leste Europeu.',
    stats: { damage: 88, fireRate: 42, range: 90, recoilControl: 74 },
  },
  {
    id: 'wpn-barrett',
    name: 'Barrett M82A1 Anti-Material',
    origin: 'EUA / Destacamento Pesado',
    category: 'Precisão/Snipers',
    caliber: '12.7×99mm (.50 BMG)',
    fireRateRpm: 70,
    effectiveRangeM: 1500,
    magazine: '10 projéteis .50',
    description:
      'Fuzil antimaterial utilizado nas estepes de Zaporizhzhia para inutilizar BTRs leves, ninhos de metralhadora e alvos abrigados a mais de 1 km.',
    stats: { damage: 100, fireRate: 18, range: 100, recoilControl: 32 },
  },
  {
    id: 'wpn-mp5sd',
    name: 'HK MP5SD6 Silenciada',
    origin: 'Alemanha / Operações Especiais SSO',
    category: 'Submetralhadoras',
    caliber: '9×19mm Parabellum',
    fireRateRpm: 800,
    effectiveRangeM: 150,
    magazine: 'Curvo 30 projéteis',
    description:
      'Submetralhadora com supressor integral subsônico. Assinatura sonora quase nula em incursões noturnas a trincheiras e postos de comando.',
    stats: { damage: 46, fireRate: 82, range: 38, recoilControl: 94 },
  },
  {
    id: 'wpn-apc9',
    name: 'B&T APC9 Pro Tática',
    origin: 'Suíça / Tripulações & Pilotos',
    category: 'Submetralhadoras',
    caliber: '9×19mm +P',
    fireRateRpm: 1050,
    effectiveRangeM: 140,
    magazine: 'Translúcido 30 projéteis',
    description:
      'Compacta, ultraleve e com cadência explosiva para defesa pessoal de pilotos de Mi-8, médicos de linha de frente e tripulantes de blindados.',
    stats: { damage: 44, fireRate: 96, range: 35, recoilControl: 89 },
  },
  {
    id: 'wpn-minimi',
    name: 'FN Minimi Mk3 (M249)',
    origin: 'Bélgica / Apoio de Esquadrão OTAN',
    category: 'Apoio Pesado',
    caliber: '5.56×45mm NATO',
    fireRateRpm: 800,
    effectiveRangeM: 650,
    magazine: 'Cofre de Fita 200 projéteis',
    description:
      'Metralhadora leve de esquadrão essencial para fixar o inimigo dentro das trincheiras enquanto a equipe de assalto avança pelos flancos.',
    stats: { damage: 69, fireRate: 82, range: 78, recoilControl: 64 },
  },
  {
    id: 'wpn-pkp',
    name: 'PKP Pecheneg 7.62mm',
    origin: 'Rússia / Apoio Pesado AFRF',
    category: 'Apoio Pesado',
    caliber: '7.62×54mmR',
    fireRateRpm: 650,
    effectiveRangeM: 950,
    magazine: 'Caixa de Fita 100 projéteis',
    description:
      'Metralhadora geral russa com cano refrigerado a ar forçado. Dispara o poderoso cartucho 7.62x54mmR capaz de dominar linhas de árvore inteiras.',
    stats: { damage: 88, fireRate: 68, range: 91, recoilControl: 50 },
  },
];

export const LORE_CHAPTERS: LoreChapter[] = [
  {
    id: 'lore-hostomel',
    year: 'FASE 01',
    operationCode: 'ASSALTO AEROMÓVEL // NORTE',
    title: 'A Batalha pelo Aeródromo de Hostomel',
    location: 'Arredores de Kiev — Setor Norte',
    summary:
      'A abertura do conflito moderno em larga escala: dezenas de helicópteros Mi-8 e Ka-52 lançam um assalto aeromóvel para capturar a pista estratégica nos arredores da capital.',
    narrative: [
      'Nas primeiras horas da ofensiva, formações de helicópteros russos voando a baixa altitude sobre o Rio Dnipro desembarcaram tropas aerotransportadas VDV para estabelecer uma ponte aérea direta.',
      'Brigadas de reação rápida da Ucrânia responderam com artilharia pesada e contra-ataques mecanizados, transformando o terminal de cargas em um dos combates de infantaria mais intensos do século XXI.',
    ],
    keyFactions: ['AFU — Forças Armadas da Ucrânia', 'AFRF — Tropas VDV Russas'],
  },
  {
    id: 'lore-kharkiv',
    year: 'FASE 02',
    operationCode: 'CONTRAOFENSIVA RELÂMPAGO',
    title: 'Rompimento de Linhas em Kharkiv e chegada da Legião',
    location: 'Oblast de Kharkiv — Eixo Kupiansk & Izium',
    summary:
      'Unidades móveis velozes equipadas com Humvees e blindados ocidentais exploram brechas nas linhas defensivas, somando voluntários internacionais ao front.',
    narrative: [
      'Com a chegada de armamentos antitanque de última geração e a formação da Legião Internacional — integrando veteranos de diversos países, incluindo operadores brasileiros —, a guerra ganha velocidade mecanizada.',
      'Comboios rápidos cortaram rotas ferroviárias vitais de suprimento, provando no campo de batalha que logística e comunicação criptografada decidem campanhas inteiras.',
    ],
    keyFactions: ['AFU — Forças Armadas da Ucrânia', 'LEG — Legião Internacional', 'AFRF'],
  },
  {
    id: 'lore-bakhmut',
    year: 'FASE 03',
    operationCode: 'FORTALEZA URBANA // DONBAS',
    title: 'O Cerco Urbano de Bakhmut',
    location: 'Região Industrial de Donetsk (Donbas)',
    summary:
      'Combate quarteirão a quarteirão entre ruínas industriais, porões fortificados e redes de trincheiras interligadas sob chuva constante de artilharia.',
    narrative: [
      'No coração do Donbas, a guerra converteu-se em uma batalha implacável de atrito urbano. Cada prédio residencial, fábrica metalúrgica e cruzamento virou uma fortaleza disputada a curta distância.',
      'Submetralhadoras silenciadas, granadas de mão, snipers posicionados em andares altos e evacuações médicas noturnas definiram a rotina dos esquadrões em combate.',
    ],
    keyFactions: ['AFU — Brigadas Urbanas', 'AFRF — Unidades de Assalto'],
  },
  {
    id: 'lore-zaporizhzhia',
    year: 'FASE 04',
    operationCode: 'MURALHA DO SUL & DNIPRO',
    title: 'Duelos Blindados em Zaporizhzhia e Travessia do Dnipro',
    location: 'Estepes do Sul & Margem Leste de Kherson',
    summary:
      'Tanques Leopard 2A6 e IFVs M2A2 Bradley enfrentam linhas fortificadas defendidas por T-90M, campos minados densos e aviação de ataque rasante.',
    narrative: [
      'Nas vastas planícies abertas do sul ucraniano, engenharia de combate e armas combinadas tornaram-se questão de sobrevivência: avançar sem sapadores ou cobertura antiaérea significa destruição imediata.',
      'Simultaneamente, destacamentos anfíbios cruzam o Rio Dnipro em lanchas rápidas CB90 e botes Zodiac para abrir novas frentes na margem oposta.',
    ],
    keyFactions: ['AFU', 'LEG — Legião Internacional', 'AFRF — Exército Combinado'],
  },
  {
    id: 'lore-atual',
    year: 'ATUAL (MCB)',
    operationCode: 'TEMPORADA 04: FRENTE LESTE',
    title: 'O Front Decisivo no Servidor MCB — Modern Conflict Brasil',
    location: 'Rotação Completa: Donbas, Bakhmut, Kharkiv & Zaporizhzhia',
    summary:
      'No servidor brasileiro MCB, você entra diretamente neste teatro moderno de alta letalidade com comunicação em português, tática coordenada e progressão persistente.',
    narrative: [
      'Toda a campanha da Temporada 04 reproduz fielmente os equipamentos, uniformes com fitas táticas, blindados e desafios logísticos do conflito Ucrânia vs Rússia no Arma Reforger.',
      'Escolha sua facção, coordene seu Grupo de Combate pelo rádio, erga FOBs nas linhas de árvores e escreva seu histórico de patente no Modern Conflict Brasil.',
    ],
    keyFactions: ['Comunidade MCB Brasil', 'AFU / Legião', 'AFRF'],
  },
];

export const STAFF_MEMBERS: StaffMember[] = [
  {
    id: 'stf-1',
    nickname: 'Cmd_CarlosM',
    callsign: 'ALFA-01',
    roleGroup: 'Fundadores',
    roleTitle: 'Fundador & Diretor Geral MCB',
    specialty: 'Arquitetura Enfusion, Balanceamento OTAN vs RU & Direção Geral',
    shift: '18:00 — 01:00 BRT',
    isOnline: true,
    bio: 'Idealizador do servidor Modern Conflict Brasil e responsável pela curadoria de mods do teatro Ucrânia vs Rússia e infraestrutura dedicada.',
  },
  {
    id: 'stf-2',
    nickname: 'Maj_Ferreira',
    callsign: 'ALFA-02',
    roleGroup: 'Fundadores',
    roleTitle: 'Co-Fundador & Operações MilSim',
    specialty: 'Doutrina Tática de Trincheiras, Eventos de Campanha & Clãs',
    shift: '19:30 — 00:30 BRT',
    isOnline: true,
    bio: 'Veterano de simuladores militares há mais de 10 anos, coordena as ofensivas de fim de semana em Donbas e Bakhmut.',
  },
  {
    id: 'stf-3',
    nickname: 'Cap_Ribeiro',
    callsign: 'COMANDO-03',
    roleGroup: 'Administradores',
    roleTitle: 'Administrador Chefe de Segurança',
    specialty: 'Anti-Cheat, Auditoria de Logs & Estabilidade de Rede',
    shift: '14:00 — 22:00 BRT',
    isOnline: true,
    bio: 'Supervisiona a integridade competitiva do servidor, análise de telemetria contra exploits e revisão de apelações.',
  },
  {
    id: 'stf-4',
    nickname: 'Ten_Helena',
    callsign: 'COMANDO-04',
    roleGroup: 'Administradores',
    roleTitle: 'Administradora de Comunidade & Suporte',
    specialty: 'Gestão de Tickets, Integração de Recrutas & Moderação Geral',
    shift: '16:00 — 23:00 BRT',
    isOnline: false,
    bio: 'Responsável pelo acolhimento de novos esquadrões, organização da Wiki oficial e equilíbrio entre as facções AFU e AFRF.',
  },
  {
    id: 'stf-5',
    nickname: 'Sgt_Nogueira',
    callsign: 'VIGIA-01',
    roleGroup: 'Moderadores',
    roleTitle: 'Moderador Tático In-Game',
    specialty: 'Fiscalização de ROE, Identificação de Fitas (PID) & Anti-TK',
    shift: '20:00 — 02:00 BRT',
    isOnline: true,
    bio: 'Atua diretamente em campo durante o horário nobre garantindo que blindados, aviação e comunicações sigam as regras.',
  },
  {
    id: 'stf-6',
    nickname: 'Sgt_Barros',
    callsign: 'VIGIA-02',
    roleGroup: 'Moderadores',
    roleTitle: 'Moderador Diurno & Instrutor',
    specialty: 'Treinamento Básico de Recrutas & Patrulha Diurna',
    shift: '09:00 — 16:00 BRT',
    isOnline: false,
    bio: 'Ministra instruções práticas de rádio, primeiros socorros sob artilharia e logística para novos jogadores no Arma Reforger.',
  },
  {
    id: 'stf-7',
    nickname: 'Eng_Tavares',
    callsign: 'FORJA-01',
    roleGroup: 'Builders',
    roleTitle: 'Level Designer & World Builder',
    specialty: 'Criação de Mapas no Workbench, Redes de Trincheiras & Cenários Donbas',
    shift: 'Flexível / Dev Build',
    isOnline: true,
    bio: 'Arquiteto dos cenários Operação Frente de Donbas e Cerco de Bakhmut, focado em alta taxa de FPS e linhas defensivas realistas.',
  },
  {
    id: 'stf-8',
    nickname: 'Dev_Mendes',
    callsign: 'FORJA-02',
    roleGroup: 'Builders',
    roleTitle: 'Modelador 3D & Armamentos',
    specialty: 'Configuração de Blindados Bradley/T-90M, Fitas Táticas & Balística',
    shift: 'Flexível / Dev Build',
    isOnline: false,
    bio: 'Responsável pela calibração de blindagens reativas, uniformes MM-14 / EMR Ratnik e fidelidade sonora do arsenal.',
  },
];
