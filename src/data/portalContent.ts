import {
  LoreChapter,
  StaffMember,
  TutorialStep,
  VehicleSpec,
  WeaponSpec,
  WikiArticle,
} from '../types/mcb';

export const SERVER_MAPS: string[] = [
  'Operação Fronteira Amazônica',
  'Cerco Urbano: Porto de Santos',
  'Vale do Araguaia — FOB Bravo',
  'Incursão Noturna: Ilha da Trindade',
  'Corredor Atlântico — Everon Sul',
  'Planalto Central: Operação Alvorada',
];

export const TUTORIALS_DATA: TutorialStep[] = [
  {
    id: 'tut-instalacao',
    stage: 'Iniciante',
    duration: '8 min',
    title: '1. Alistamento e Download do Modpack MCB',
    summary:
      'Como localizar o servidor no Arma Reforger, baixar automaticamente os mods oficiais do Modern Conflict Brasil e evitar erros de sincronização.',
    steps: [
      'Abra o Arma Reforger e acesse o menu Multiplayer -> Comunitários.',
      'Pesquise por "MCB — Modern Conflict Brasil" ou conecte diretamente pelo endereço jogar.modernconflictbrasil.com.br.',
      'Ao clicar em Entrar, o gerenciador nativo baixará o pacote MCB_CORE, MCB_VEHICLES e MCB_WEAPONS (~6.4 GB).',
      'Mantenha pelo menos 15 GB livres em SSD NVMe para evitar travamentos no carregamento de texturas de selva e áreas urbanas.',
    ],
    keybinds: [
      { keys: 'ESC -> Workshop', action: 'Verificar integridade dos addons instalados' },
      { keys: 'F1 (No Lobby)', action: 'Selecionar facção e pelotão disponível' },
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
      'Domine o sistema médico balístico avançado, estancamento de hemorragias e comunicação por proximidade e rádio tático.',
    steps: [
      'Sempre carregue no mínimo 4 Bandagens Compressivas, 2 Torniquetes, 1 Morfina e 1 Soro Fisiológico no colete.',
      'Ao sofrer impacto balístico, abrigue-se primeiro, aplique Torniquete no membro atingido para conter sangramento severo e em seguida enfaixe.',
      'Configure o seu rádio AN/PRC-152 antes de sair do QG: Canal 1 para o seu Esquadrão e Canal Comando (48.0 MHz) restrito a líderes.',
      'Use a bússola rápida antes de cantar contato: direção em graus + distância estimada + ponto de referência.',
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
    title: '3. Doutrina de Esquadrão, Classes e Regras de Engajamento',
    summary:
      'Como funcionam os papéis dentro de um Grupo de Combate (GC) de 8 operadores, hierarquia de comando e disciplina de tiro.',
    steps: [
      'Todo jogador deve ingressar em um Esquadrão ativo e respeitar a função escolhida (Líder de GC, Médico, Fuzileiro AT, Atirador Designado ou Engenheiro).',
      'Armamentos especiais (Snipers .50 e Lança-Mísseis Guiados) exigem aprovação do Líder de Esquadrão e nível mínimo no servidor.',
      'Identifique o uniforme antes de abrir fogo (PID): a FTB opera com camuflagem multiterreno verde-oliva; forças hostis utilizam padrão cinza/árido.',
      'Mantenha espaçamento mínimo de 8 a 10 metros em deslocamentos abertos para evitar baixas múltiplas por granadas ou morteiros.',
    ],
    keybinds: [
      { keys: 'M', action: 'Mapa Tático, marcações de esquadrão e régua milimétrica' },
      { keys: 'B', action: 'Binóculos / Telêmetro Laser (medir distância do alvo)' },
    ],
    proTip:
      'Use fumaça branca apenas para ocultar seu avanço; fumaça vermelha e violeta são reservadas para marcar posições inimigas ou zonas de pouso (LZ).',
  },
  {
    id: 'tut-logistica-economia',
    stage: 'Tático',
    duration: '14 min',
    title: '4. Economia de Suprimentos e Cadeia Logística',
    summary:
      'Entenda como os Pontos de Suprimento (Supply) alimentam renascimentos, arsenais, blindados e fortificações do time.',
    steps: [
      'Cada equipamento retirado no Arsenal consome Suprimentos da base local — evite montar loadouts excessivamente pesados sem necessidade.',
      'Caminhões logísticos (5t) e helicópteros HM-4 Jaguar transportam caixas de suprimento dos Depósitos Verdes até as FOBs da linha de frente.',
      'Descarregar suprimentos em bases avançadas rende alto bônus de XP logístico e garante que o time não fique sem munição ou tickets de spawn.',
      'Proteja as rotas de comboio: emboscadas inimigas em estradas principais são a principal causa de colapso de frente.',
    ],
    proTip:
      'Um operador de logística dedicado durante 30 minutos consegue sustentar dois pelotões inteiros em ataque contínuo e subir de patente rapidamente.',
  },
  {
    id: 'tut-fobs-engenharia',
    stage: 'Avançado',
    duration: '18 min',
    title: '5. Construção de FOBs, Antenas de Rádio e Defesa Perimetral',
    summary:
      'Guia avançado para Engenheiros e Líderes: posicionamento estratégico de Bases Operacionais Avançadas e bloqueio de sinal.',
    steps: [
      'Para erguer uma FOB, desloque um Caminhão de Comando ou Kit de Engenharia com pelo menos 2 aliados a mais de 400m de bases inimigas.',
      'Prioridade de obras: 1º Antena de Retransmissão (habilita spawn), 2º Posto Médico, 3º Depósito de Munição Leve, 4º Ninhos de Metralhadora .50.',
      'Oculte a Antena de Rádio em depressões de terreno ou galpões fechados para protegê-la contra ataques de morteiro e drones.',
      'Ao localizar uma FOB inimiga, aproxime-se da tenda de comando e desmonte com a Pá de Trincheira ou cargas explosivas C4.',
    ],
    proTip:
      'Evite cercar toda a base com sacos de areia sem saídas laterais — uma FOB sem rotas secundárias vira uma armadilha caso fique sob cerco.',
  },
  {
    id: 'tut-operacoes-combinadas',
    stage: 'Avançado',
    duration: '20 min',
    title: '6. Armas Combinadas: CAS Aéreo e Colunas Blindadas',
    summary:
      'Coordenação entre infantaria mecanizada, blindados Guarani/Leopard e apoio aéreo aproximado (Close Air Support).',
    steps: [
      'Blindados nunca devem entrar em áreas urbanas densas sem escolta de infantaria varrendo janelas e telhados contra fuzileiros anticarro.',
      'Para solicitar apoio aéreo (CAS), o Líder de Esquadrão deve transmitir no Canal Comando: Grid de 6 dígitos, direção de aproximação segura e marcação com fumaça.',
      'Tripulações de blindados (Motorista, Artilheiro e Comandante) devem operar obrigatoriamente em conjunto via intercomunicador do veículo.',
      'Sempre retorne viaturas avariadas à Base de Manutenção em vez de abandoná-las no campo.',
    ],
    proTip:
      'O Comandante do blindado no periscópio termal aumenta em mais de 300% a sobrevivência do veículo ao detectar emboscadas AT antes do disparo.',
  },
];

export const WIKI_ARTICLES: WikiArticle[] = [
  {
    id: 'wiki-roe',
    category: 'Regras do Servidor',
    code: 'REG-01',
    title: 'Código de Conduta e Regras de Engajamento (ROE)',
    summary: 'Diretrizes obrigatórias de convivência, proibição de fogo amigo, respeito à cadeia de comando e conduta tática.',
    updatedAt: 'Temporada 04.2',
    tags: ['regras', 'fogo amigo', 'tk', 'banimento', 'conduta'],
    sections: [
      {
        heading: 'Conduta Geral e Respeito',
        points: [
          'Ofensas pessoais, discriminação, racismo, xenofobia ou assédio no chat ou VON resultam em banimento permanente imediato.',
          'É proibido poluir o Canal de Comando (48.0 MHz) com conversas paralelas ou músicas.',
          'Stream sniping, ghosting (passar posição aliada em call externa) e uso de qualquer software terceiro são passíveis de exclusão definitiva.',
        ],
      },
      {
        heading: 'Fogo Amigo (Teamkill) e Ativos do Time',
        points: [
          'Todo disparo requer identificação visual positiva do alvo (PID). Em caso de TK acidental, peça desculpas imediatamente no rádio/local e preste socorro médico.',
          'Destruir, roubar ou desperdiçar helicópteros e blindados na base principal (Main Base) configura Anti-Jogo grave.',
          'É estritamente proibido atacar a Base Principal fixa do adversário (Main Base Camping) num raio de 600 metros.',
        ],
      },
    ],
  },
  {
    id: 'wiki-veiculos-regras',
    category: 'Regras do Servidor',
    code: 'REG-02',
    title: 'Regulamento de Blindados e Aviação Tática',
    summary: 'Requisitos mínimos de tripulação, prioridade de reivindicação (claim) e restrições para aeronaves de ataque.',
    updatedAt: 'Temporada 04.2',
    tags: ['helicóptero', 'blindado', 'piloto', 'tripulação', 'regras'],
    sections: [
      {
        heading: 'Tripulação Mínima Obrigatória',
        points: [
          'Blindados Pesados (Leopard 1A5BR / T-72B3): mínimo de 2 tripulantes dedicados em esquadrão fechado de blindados ("BLD").',
          'É proibido operar blindados no modo "Solo Tanking" (trocar entre motorista e artilheiro sozinho em combate).',
          'Aeronaves de ataque e transporte pesado exigem piloto com certificação básica ou Nível 8+ no servidor.',
        ],
      },
    ],
  },
  {
    id: 'wiki-balistica-medica',
    category: 'Mecânicas de Combate',
    code: 'MEC-01',
    title: 'Sistema Balístico, Penetração de Coletes e Trauma',
    summary: 'Como calibres 5.56mm, 7.62mm e .50 BMG interagem com placas balísticas Nível III/IV e capacetes táticos.',
    updatedAt: 'Patch 2.4',
    tags: ['balística', 'dano', 'colete', 'médico', 'calibre'],
    sections: [
      {
        heading: 'Proteção Balística e Penetração',
        points: [
          'Placas cerâmicas Nível IV absorvem até 2 disparos diretos de 5.56x45mm no tórax, convertendo o impacto em contusão sem sangramento letal.',
          'Calibres pesados como 7.62x51mm AP e 12.7x99mm (.50 BMG) atravessam paredes leves de madeira/alvenaria fina e reduzem drasticamente a durabilidade do colete.',
          'Médicos de Pelotão utilizam bolsas cirúrgicas para restaurar 100% da integridade física em Postos Médicos ou ambulâncias Marruá.',
        ],
      },
    ],
  },
  {
    id: 'wiki-captura-setores',
    category: 'Mecânicas de Combate',
    code: 'MEC-02',
    title: 'Guerra de Setores, Rede de Rádio e Vitória Tática',
    summary: 'Entenda a mecânica Conflict customizada do MCB: linhas de conexão de rádio, setores estratégicos e contagem regressiva.',
    updatedAt: 'Patch 2.4',
    tags: ['captura', 'setor', 'rádio', 'vitória', 'conflict'],
    sections: [
      {
        heading: 'Conexão de Sinal e Captura',
        points: [
          'Um ponto estratégico só pode ser capturado se estiver dentro do alcance de sinal de rádio da cadeia de bases da sua facção.',
          'Construir Antenas de Retransmissão nas bases conquistadas expande o alcance operacional para setores profundos.',
          'Controlar 5 dos 7 Objetivos Primários (estrelas douradas no mapa) inicia o cronômetro de Vitória Estratégica de 10 minutos.',
        ],
      },
    ],
  },
  {
    id: 'wiki-faccoes-ftb',
    category: 'Facções',
    code: 'FAC-01',
    title: 'FTB — Força Tarefa Brasil & Coalizão Atlântico Sul',
    summary: 'Doutrina, arsenal padrão IMBEL/NATO e unidades blindadas Guarani das forças regulares de defesa.',
    updatedAt: 'Lore Oficial',
    tags: ['ftb', 'brasil', 'guarani', 'ia2', 'facção'],
    sections: [
      {
        heading: 'Doutrina e Equipamento Padrão',
        points: [
          'Foco em mobilidade aeromóvel, infantaria de selva e blindados sobre rodas de resposta rápida (VBTP-MR Guarani e Guaicurus).',
          'Armamento padrão da infantaria: fuzis IMBEL IA2 5.56mm, ParaFAL 7.62mm modernizado e metralhadoras FN Minimi.',
          'Vantagem tática: rádios criptografados de maior alcance e helicópteros utilitários HM-4 Jaguar de grande capacidade logística.',
        ],
      },
    ],
  },
  {
    id: 'wiki-faccoes-dif',
    category: 'Facções',
    code: 'FAC-02',
    title: 'DIF — Diretório Fronteiriço & Contratados Vanguard',
    summary: 'Força paramilitar pesada apoiada por conglomerados internacionais, equipada com armamento oriental modernizado.',
    updatedAt: 'Lore Oficial',
    tags: ['dif', 'insurgentes', 'pmc', 'ak-103', 'facção'],
    sections: [
      {
        heading: 'Doutrina Assimetria e Poder de Fogo',
        points: [
          'Combina unidades de choque PMC altamente equipadas com redes descentralizadas de emboscada e guerra eletrônica.',
          'Armamento padrão: AK-103 7.62mm com trilhos Picatinny, metralhadoras PKP Pecheneg, RPG-7VL Tandem e blindados pesados sobre lagartas.',
          'Vantagem tática: custo reduzido de fortificações camufladas e redes de túneis/esconderijos de desdobramento rápido.',
        ],
      },
    ],
  },
  {
    id: 'wiki-construcao-fob',
    category: 'Construção e Bases',
    code: 'ENG-01',
    title: 'Tabela de Custos de Construção e Limites de FOB',
    summary: 'Valores exatos de suprimentos para cada estrutura defensiva, bunkers, postos médicos e helipontos.',
    updatedAt: 'Temporada 04.2',
    tags: ['fob', 'suprimentos', 'construção', 'bunker', 'engenharia'],
    sections: [
      {
        heading: 'Custos em Pontos de Suprimento (Supply)',
        points: [
          'Antena de Retransmissão de Rádio: 350 Supply | Posto de Comando Avançado: 500 Supply.',
          'Tenda Médica de Campanha: 250 Supply | Arsenal Tático Completo: 450 Supply.',
          'Depósito de Viaturas Leves: 400 Supply | Oficina de Blindados Pesados: 900 Supply.',
          'Ninho de Metralhadora M2HB .50: 300 Supply | Barreira HESCO / Bunker Reforçado: 120 Supply.',
        ],
      },
    ],
  },
  {
    id: 'wiki-defesa-sabotagem',
    category: 'Construção e Bases',
    code: 'ENG-02',
    title: 'Minas Terrestres, Demolição C4 e Contra-Engenharia',
    summary: 'Regras e mecânicas para uso de explosivos, desarme com kit de engenharia e bloqueio de pontes.',
    updatedAt: 'Patch 2.4',
    tags: ['minas', 'c4', 'engenharia', 'sabotagem', 'pontes'],
    sections: [
      {
        heading: 'Operações de Sapadores',
        points: [
          'Minas anticarro devem ser marcadas obrigatoriamente no mapa tático da própria facção para evitar baixas em comboios aliados.',
          'Duas cargas de C4 aplicadas diretamente no gerador da Antena de Rádio inimiga neutralizam instantaneamente o spawn da FOB.',
          'Engenheiros equipados com Detector de Metais e Alicate Tático podem desarmar e recolher minas inimigas intactas.',
        ],
      },
    ],
  },
];

export const VEHICLES_DATA: VehicleSpec[] = [
  {
    id: 'veh-leopard',
    name: 'Leopard 1A5BR Modernizado',
    designation: 'CC-MBT // Cavalo de Aço',
    category: 'Blindados Pesados',
    faction: 'FTB — Força Tarefa Brasil',
    supplyCost: 1650,
    crew: '3 Operadores (Mot / Art / Cmd)',
    primaryArmament: 'Canhão Raiado L7A3 105mm + MAG 7.62mm Coaxial',
    description:
      'Carro de combate principal modernizado com ótica termal de 3ª geração e blindagem adicional modular para suporte direto de fogo pesado.',
    stats: { armor: 88, speed: 65, firepower: 96, capacity: 30 },
  },
  {
    id: 'veh-guarani',
    name: 'VBTP-MR Guarani 6x6 UT30BR',
    designation: 'IFV Anfíbio // Torre Remota',
    category: 'Blindados Pesados',
    faction: 'FTB — Força Tarefa Brasil',
    supplyCost: 1250,
    crew: '3 Tripulantes + 8 Fuzileiros',
    primaryArmament: 'Canhão Automático Mk44 Bushmaster II 30mm',
    description:
      'Blindado anfíbio nacional 6x6 equipado com estação de armas remota estabilizada de 30mm, capaz de transpor rios amazônicos com um GC completo.',
    stats: { armor: 76, speed: 78, firepower: 84, capacity: 88 },
  },
  {
    id: 'veh-jaguar',
    name: 'HM-4 Jaguar (H225M Tático)',
    designation: 'Aviação do Exército // Transporte & Logística',
    category: 'Helicópteros',
    faction: 'FTB — Força Tarefa Brasil',
    supplyCost: 1100,
    crew: '2 Pilotos + 2 Artilheiros + 14 Tropas',
    primaryArmament: '2x Metralhadoras Laterais MAG 7.62mm + Casulos de Flares',
    description:
      'Espinha dorsal aeromóvel do MCB. Realiza inserções rápidas de esquadrões em clareiras densas e transporte pesado de até 1.500 pontos de suprimento.',
    stats: { armor: 52, speed: 92, firepower: 48, capacity: 98 },
  },
  {
    id: 'veh-sabre',
    name: 'AH-2 Sabre (Mi-35M Hind)',
    designation: 'Helicóptero de Ataque Pesado',
    category: 'Helicópteros',
    faction: 'CAS / Operações Especiais',
    supplyCost: 1850,
    crew: '1 Piloto + 1 Operador de Armas (WSO)',
    primaryArmament: 'Canhão Duplo GSh-23L 23mm + Foguetes S-8 80mm + Ataka ATGM',
    description:
      'Plataforma aérea blindada de ataque ao solo e caça-tanques, capaz de suprimir fortificações inteiras em apoio aéreo aproximado (CAS).',
    stats: { armor: 70, speed: 89, firepower: 98, capacity: 45 },
  },
  {
    id: 'veh-guaicurus',
    name: 'VBMT-LSR Guaicurus 4x4 REMAX',
    designation: 'Viatura Blindada Multitarefa Leve',
    category: 'Viaturas Leves',
    faction: 'FTB — Força Tarefa Brasil',
    supplyCost: 650,
    crew: '2 Tripulantes + 3 Operadores',
    primaryArmament: 'Torre Remota REMAX com M2HB .50 BMG',
    description:
      'Alta proteção contra minas e emboscadas (MRAP leve), equipada com metralhadora pesada controlada internamente com câmera termal.',
    stats: { armor: 64, speed: 86, firepower: 68, capacity: 55 },
  },
  {
    id: 'veh-marrua',
    name: 'Agrale Marruá AM21 Reconhecimento',
    designation: 'Viatura Tática 4x4 Rápida',
    category: 'Viaturas Leves',
    faction: 'FTB — Força Tarefa Brasil',
    supplyCost: 240,
    crew: '1 Motorista + 1 Artilheiro + 4 Passageiros',
    primaryArmament: 'Reparo Pedestal FN MAG 7.62mm (Opcional)',
    description:
      'Viatura off-road extremamente ágil e silenciosa para patrulhas de reconhecimento profundo, infiltração de snipers e evacuação rápida.',
    stats: { armor: 28, speed: 94, firepower: 42, capacity: 65 },
  },
  {
    id: 'veh-cotovi',
    name: 'Lancha Blindada Cotovi (CB90H)',
    designation: 'Assalto Ribeirinho & Patrulha Fluvial',
    category: 'Embarcações',
    faction: 'Operações Ribeirinhas MCB',
    supplyCost: 780,
    crew: '2 Tripulantes + 12 Fuzileiros Navais',
    primaryArmament: 'Estação .50 BMG Frontal + 2x 7.62mm na Popa',
    description:
      'Embarcação de assalto fluvial blindada propulsada a hidrojato, projetada para desembarque rápido sob fogo em margens de rios e zonas portuárias.',
    stats: { armor: 60, speed: 84, firepower: 72, capacity: 90 },
  },
  {
    id: 'veh-zodiac',
    name: 'Bote Tático Zodiac Milpro F470',
    designation: 'Infiltração Anfíbia Furtiva',
    category: 'Embarcações',
    faction: 'Todas as Facções',
    supplyCost: 150,
    crew: '1 Piloto + 5 Operadores Comandos',
    primaryArmament: 'Armamento Individual da Guarnição',
    description:
      'Assinatura acústica e visual mínima para travessias noturnas, sabotagem costeira e flanqueamento silencioso por trás das linhas inimigas.',
    stats: { armor: 15, speed: 76, firepower: 20, capacity: 60 },
  },
];

export const WEAPONS_DATA: WeaponSpec[] = [
  {
    id: 'wpn-ia2',
    name: 'IMBEL IA2 5.56mm Tático',
    origin: 'Brasil (IMBEL)',
    category: 'Fuzis de Assalto',
    caliber: '5.56×45mm NATO',
    fireRateRpm: 750,
    effectiveRangeM: 450,
    magazine: 'STANAG 30 projéteis',
    description:
      'Fuzil padrão da Força Tarefa Brasil. Excelente confiabilidade em ambientes úmidos e de selva, com recuo previsível e trilhos para miras holográficas e ACOG.',
    stats: { damage: 68, fireRate: 76, range: 74, recoilControl: 84 },
  },
  {
    id: 'wpn-hk416',
    name: 'HK416A5 SOPMOD',
    origin: 'Alemanha / Operações Especiais',
    category: 'Fuzis de Assalto',
    caliber: '5.56×45mm NATO',
    fireRateRpm: 850,
    effectiveRangeM: 420,
    magazine: 'PMAG 30 projéteis',
    description:
      'Carabina de pistão curto usada pelos destacamentos de Comandos e GRUMEC no servidor. Altíssima cadência em combate aproximado (CQB).',
    stats: { damage: 67, fireRate: 86, range: 71, recoilControl: 80 },
  },
  {
    id: 'wpn-parafal',
    name: 'IMBEL M964A1 ParaFAL Mod.',
    origin: 'Brasil (IMBEL)',
    category: 'Fuzis de Assalto',
    caliber: '7.62×51mm NATO',
    fireRateRpm: 650,
    effectiveRangeM: 600,
    magazine: '20 / 30 projéteis',
    description:
      'Clássico fuzil de batalha modernizado com guarda-mão tático em alumínio. Poder de parada devastador capaz de perfurar coberturas leves e coletes.',
    stats: { damage: 85, fireRate: 62, range: 84, recoilControl: 56 },
  },
  {
    id: 'wpn-ak103',
    name: 'Kalashnikov AK-103 Fronteira',
    origin: 'Rússia / Diretório DIF',
    category: 'Fuzis de Assalto',
    caliber: '7.62×39mm M43',
    fireRateRpm: 600,
    effectiveRangeM: 480,
    magazine: 'Polímero 30 projéteis',
    description:
      'Fuzil principal das tropas de choque do Diretório Fronteiriço, combinando alto dano por disparo em média distância com extrema robustez mecânica.',
    stats: { damage: 79, fireRate: 60, range: 72, recoilControl: 66 },
  },
  {
    id: 'wpn-m110',
    name: 'Knight’s M110 SASS DMR',
    origin: 'EUA / Atirador Designado',
    category: 'Precisão/Snipers',
    caliber: '7.62×51mm Match',
    fireRateRpm: 280,
    effectiveRangeM: 800,
    magazine: 'SR-25 20 projéteis',
    description:
      'Fuzil semiautomático de precisão com supressor integrado opcional, ideal para Atiradores Designados dando cobertura contínua ao esquadrão.',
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
      'Fuzil antimaterial capaz de neutralizar motores de viaturas leves, rotores de helicópteros estacionados e alvos abrigados a mais de 1 km.',
    stats: { damage: 100, fireRate: 18, range: 100, recoilControl: 32 },
  },
  {
    id: 'wpn-mp5sd',
    name: 'HK MP5SD6 Silenciada',
    origin: 'Alemanha / Infiltração Noturna',
    category: 'Submetralhadoras',
    caliber: '9×19mm Parabellum',
    fireRateRpm: 800,
    effectiveRangeM: 150,
    magazine: 'Curvo 30 projéteis',
    description:
      'Submetralhadora com supressor integral subsônico. Assinatura sonora quase nula em invasões noturnas a FOBs e limpeza de edificações.',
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
      'Compacta, ultraleve e com cadência explosiva para defesa pessoal de pilotos, médicos de linha de frente e tripulantes de blindados.',
    stats: { damage: 44, fireRate: 96, range: 35, recoilControl: 89 },
  },
  {
    id: 'wpn-minimi',
    name: 'FN Minimi Mk3 Tática',
    origin: 'Bélgica / Apoio de Esquadrão',
    category: 'Apoio Pesado',
    caliber: '5.56×45mm NATO',
    fireRateRpm: 800,
    effectiveRangeM: 650,
    magazine: 'Cofre de Fita 200 projéteis',
    description:
      'Metralhadora leve de esquadrão para supressão contínua de janelas e matas fechadas, mantendo o inimigo de cabeça baixa durante o avanço aliado.',
    stats: { damage: 69, fireRate: 82, range: 78, recoilControl: 64 },
  },
  {
    id: 'wpn-mag',
    name: 'FN MAG M971 7.62mm',
    origin: 'Bélgica / Brasil',
    category: 'Apoio Pesado',
    caliber: '7.62×51mm NATO',
    fireRateRpm: 720,
    effectiveRangeM: 900,
    magazine: 'Fita Metálica 100 projéteis',
    description:
      'Metralhadora média de emprego geral com bipé pesado. Quando posicionada em terreno elevado, trava o avanço de pelotões inteiros.',
    stats: { damage: 86, fireRate: 74, range: 89, recoilControl: 48 },
  },
];

export const LORE_CHAPTERS: LoreChapter[] = [
  {
    id: 'lore-2026',
    year: '2026',
    operationCode: 'INCIDENTE NIOBIO-SUL',
    title: 'A Crise dos Recursos Estratégicos',
    location: ' Tríplice Fronteira & Bacia Amazônica',
    summary:
      'A descoberta das maiores reservas globais de terras raras de alta pureza e lítio na faixa fronteiriça sul-americana desencadeia uma corrida geopolítica silenciosa.',
    narrative: [
      'Em meados de 2026, levantamentos geológicos de satélite revelaram megajazidas de minerais críticos indispensáveis para semicondutores militares e baterias aeroespaciais no corredor norte-oeste.',
      'Conglomerados paramilitares estrangeiros passaram a financiar milícias armadas locais, criando zonas cinzentas fora do controle alfandegário e sabotando torres de monitoramento do SIVAM.',
    ],
    keyFactions: ['Governo Federal Brasileiro', 'Consórcios Mineradores Clandestinos'],
  },
  {
    id: 'lore-2027',
    year: '2027',
    operationCode: 'DIRETIVA ÉGIDE VERDE',
    title: 'Ativação da Força Tarefa Brasil (FTB)',
    location: 'Brasília & Comando Militar da Amazônia',
    summary:
      'O Alto Comando unifica brigadas paraquedistas, fuzileiros navais e cavalaria mecanizada sob uma estrutura permanente de pronta-resposta: a FTB.',
    narrative: [
      'Diante da escalada de ataques a comboios logísticos e hidrelétricas, é sancionada a Diretiva Égide Verde, integrando Exército, Marinha e Força Aérea sob comando tático digital unificado.',
      'Lotes emergenciais de blindados Guarani UT30BR, fuzis IA2 modernizados e helicópteros HM-4 Jaguar são enviados para estabelecer Bases Operacionais Avançadas (FOBs) permanentes.',
    ],
    keyFactions: ['FTB — Força Tarefa Brasil', 'Aviação do Exército'],
  },
  {
    id: 'lore-2028',
    year: '2028',
    operationCode: 'RUPTURA DE FRONTEIRA',
    title: 'O Surgimento do Diretório Fronteiriço (DIF)',
    location: 'Corredor Araguaia — Setor Norte',
    summary:
      'Antigos comandantes desertores e a companhia militar privada internacional "Vanguard Group" fundem suas forças, formando o Diretório Insurgente Fronteiriço.',
    narrative: [
      'Diferente de guerrilhas convencionais, o DIF surge equipado com sistemas antiaéreos portáteis, blindados pesados adquiridos no mercado paralelo e guerra eletrônica capaz de interferir em rádios táticos.',
      'Em novembro de 2028, o DIF lança uma ofensiva coordenada simultânea contra três aeródromos regionais, iniciando oficialmente o conflito aberto em larga escala.',
    ],
    keyFactions: ['DIF — Diretório Fronteiriço', 'Vanguard PMC'],
  },
  {
    id: 'lore-2029',
    year: '2029',
    operationCode: 'PACTO DO ATLÂNTICO SUL',
    title: 'Bloqueio Naval e Cerco Portuário',
    location: 'Litoral Paulista & Ilha da Trindade',
    summary:
      'O conflito atinge a costa atlântica quando células sabotadoras tentam interromper o escoamento marítimo nos portos estratégicos do Sudeste.',
    narrative: [
      'Para proteger as rotas marítimas e plataformas offshore, é firmada a Coalizão Atlântico Sul (CAS), somando operadores especiais aliados aos batalhões da FTB.',
      'Batalhas urbanas intensas ocorrem nos terminais de contêineres do Porto de Santos e nas instalações de radar da Ilha da Trindade, exigindo operações anfíbias noturnas.',
    ],
    keyFactions: ['FTB — Força Tarefa Brasil', 'CAS — Coalizão Atlântico Sul', 'DIF'],
  },
  {
    id: 'lore-2031',
    year: '2031 (ATUAL)',
    operationCode: 'TEMPORADA 04: FRONTEIRA DE AÇO',
    title: 'A Ofensiva Decisiva — Teatro Atual do Servidor',
    location: 'Múltiplos Teatros Operacionais MCB',
    summary:
      'O conflito entra em sua fase crítica. Cada FOB erguida, comboio escoltado e setor capturado pelos jogadores define o controle territorial da temporada.',
    narrative: [
      'Com ambas as forças operando no limite industrial, a guerra tornou-se uma disputa implacável por linhas de suprimento, antenas de retransmissão e pontos elevados.',
      'No servidor MCB — Modern Conflict Brasil, você assume o papel de um operador ativo nesta campanha: cada partida alimenta o histórico da sua patente e o domínio estratégico da sua facção.',
    ],
    keyFactions: ['Operadores MCB (Jogadores)', 'FTB', 'DIF'],
  },
];

export const STAFF_MEMBERS: StaffMember[] = [
  {
    id: 'stf-1',
    nickname: 'Cmd_CarlosM',
    callsign: 'ALFA-01',
    roleGroup: 'Fundadores',
    roleTitle: 'Fundador & Diretor Geral MCB',
    specialty: 'Arquitetura Enfusion, Balanceamento de Guerra & Direção Geral',
    shift: '18:00 — 01:00 BRT',
    isOnline: true,
    bio: 'Idealizador do projeto Modern Conflict Brasil e responsável pelos addons táticos exclusivos e infraestrutura dedicada do servidor.',
  },
  {
    id: 'stf-2',
    nickname: 'Maj_Ferreira',
    callsign: 'ALFA-02',
    roleGroup: 'Fundadores',
    roleTitle: 'Co-Fundador & Operações MilSim',
    specialty: 'Doutrina Tática, Eventos Oficiais de Campanha & Clãs',
    shift: '19:30 — 00:30 BRT',
    isOnline: true,
    bio: 'Veterano de simuladores militares há mais de 10 anos, coordena as campanhas de fim de semana e diretrizes de comando de pelotão.',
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
    bio: 'Responsável pelo acolhimento de novos esquadrões, organização da Wiki oficial e mediação entre facções.',
  },
  {
    id: 'stf-5',
    nickname: 'Sgt_Nogueira',
    callsign: 'VIGIA-01',
    roleGroup: 'Moderadores',
    roleTitle: 'Moderador Tático In-Game',
    specialty: 'Fiscalização de ROE, Prevenção de TK & Apoio em Partida',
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
    bio: 'Ministra instruções práticas de rádio, primeiros socorros e logística para jogadores recém-chegados ao Arma Reforger.',
  },
  {
    id: 'stf-7',
    nickname: 'Eng_Tavares',
    callsign: 'FORJA-01',
    roleGroup: 'Builders',
    roleTitle: 'Level Designer & World Builder',
    specialty: 'Criação de Mapas no Workbench, Bases & Cenários Amazônicos',
    shift: 'Flexível / Dev Build',
    isOnline: true,
    bio: 'Arquiteto dos cenários Operação Fronteira Amazônica e Cerco Urbano, focado em performance de FPS e design tático de coberturas.',
  },
  {
    id: 'stf-8',
    nickname: 'Dev_Mendes',
    callsign: 'FORJA-02',
    roleGroup: 'Builders',
    roleTitle: 'Modelador 3D & Armamentos',
    specialty: 'Texturização de Viaturas Brasileiras, Uniformes FTB & Sons',
    shift: 'Flexível / Dev Build',
    isOnline: false,
    bio: 'Responsável pela fidelidade visual dos uniformes camuflados nacionais, blindados Guarani e calibração balística do arsenal.',
  },
];
