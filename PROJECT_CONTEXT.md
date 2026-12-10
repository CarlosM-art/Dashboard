# PROJECT_CONTEXT — Portal MCB (Modern Conflict Brasil)

## 1. Tecnologias Utilizadas
- **Frontend:** React 18, TypeScript, Tailwind CSS, Vite 6, Lucide Icons, jsPDF (`src/`).
- **Backend:** Node.js ESM (`server/index.mjs` em produção, middleware Vite em dev), zero frameworks externos de HTTP.
- **Banco de Dados:** SQLite 3 via `sql.js` (WebAssembly, zero compilação nativa), arquivo `.mcb-database.sqlite` (gitignored, `chmod 600` em Linux).
- **Infra Produção:** AWS EC2 Ubuntu 24.04 (`18.119.143.70` / `https://18-119-143-70.sslip.io`), PM2 (`mcb-portal`, porta interna `3000`), Caddy (proxy reverso + HTTPS Let's Encrypt automático).
- **Repositório:** `https://github.com/CarlosM-art/Dashboard.git` (local: `C:\Users\USER\Documents\Dashboard`).

## 2. Arquitetura do Portal
- **Roteador único de API:** `server/apiRouter.mjs` serve tanto produção (`server/index.mjs`) quanto dev (`vite.config.ts`), garantindo paridade total de segurança e rotas.
- **Telemetria Game Server (Arma Reforger — `45.146.81.11`):**
  - **Game Port:** `25723` | **UDP A2S:** `27077` (`server/a2sQuery.mjs`, cache 5s).
  - **BattlEye RCON v2:** `25577/UDP` (`server/rconClient.mjs` — `kick`, `ban`, `unban`, `message` só chat via ServerAdminTools, `warnall`/`warnfaction` popup via GM_Tools).
  - **RazeHost Pterodactyl API (100% READ-ONLY / GET):** `server/killfeedService.mjs` (Killfeed UK vs RUS, conexões/GUIDs, chat UK/RUS, bans CGG+SAT, histórico CGG) e `server/consoleLogsService.mjs` (logs console + detector de crash + PDF).
- **Segurança (OWASP):** `server/security.mjs` (sessões HMAC-SHA256 em cookie `HttpOnly` com `jti`, CSRF via `Origin`/`Referer` + `X-CSRF-Token`, rate limiting por IP, headers `CSP`/`HSTS`/`X-Frame-Options: DENY`/`nosniff`, CORS restritivo, validação estrita de payload/URLs).

## 3. Estrutura de Pastas
```text
├── server/
│   ├── index.mjs              # Servidor HTTP de produção + arquivos estáticos dist/
│   ├── apiRouter.mjs          # Roteador unificado /api/* (RBAC, CSRF, Rate Limit)
│   ├── security.mjs           # Sessões HttpOnly, CSRF, rate limiter, headers, sanitizers
│   ├── database.mjs           # SQLite (sql.js), schema, prepared statements, auditoria
│   ├── oauthService.mjs       # Steam OpenID 2.0 e Discord OAuth2
│   ├── playerSyncService.mjs  # Sincronização SteamID64 / !vincular + acúmulo de XP
│   ├── ticketsService.mjs     # CRUD de tickets com RBAC e anti-IDOR
│   ├── a2sQuery.mjs           # Cliente UDP A2S_INFO
│   ├── killfeedService.mjs    # Parser read-only de logs e bans da RazeHost
│   ├── consoleLogsService.mjs # Analisador de console e detector de crash
│   ├── rconClient.mjs         # Cliente BattlEye RCON v2 UDP
│   └── envLoader.mjs          # Carregador local de .env
├── src/
│   ├── context/ServerContext.tsx
│   ├── services/serverApi.ts
│   ├── types/mcb.ts
│   ├── data/                  # portalContent.ts, progressionData.ts
│   ├── utils/crashPdfGenerator.ts
│   └── components/
│       ├── auth/              # AuthModal.tsx (Steam, Discord, Admin API Key)
│       ├── dashboard/         # PlayerDashboard.tsx (XP real, Arma Favorita, Sync)
│       ├── admin/             # AdminPanel.tsx, AdminTicketsTab.tsx
│       ├── staff/             # StaffLogsGate.tsx, StaffChatPanel.tsx, StaffConsolePanel.tsx
│       ├── layout/            # TopHeader.tsx, Footer.tsx, ToastContainer.tsx
│       └── tabs/              # Home, Killfeed, Tutorials, Wiki, Vehicles, Weapons, Lore, Tickets, Staff
└── PROJECT_CONTEXT.md
```

## 4. Banco de Dados e Relacionamentos (SQLite)
- `player_profiles` (`PK account_key`): perfil persistente, facção, `favorite_weapon`, `total_kills/deaths/headshots/xp`, `last_session_folder/kills/deaths/headshots` (evita duplicação dentro da mesma sessão).
- `player_links` (`PK account_key`, `UNIQUE bohemia_guid`): vincula conta web (`steam:...` / `discord:...`) ao Bohemia GUID in-game (impede sequestro de vínculo).
- `pending_link_codes` (`PK code` → `account_key`): códigos temporários `!vincular MCB-XXXX` (TTL 15 min).
- `tickets` (`PK id`, `INDEX author_id`) 1:N `ticket_messages` (`PK id`, `INDEX ticket_id`).
- `revoked_sessions` (`PK jti`): blacklist de sessões encerradas no logout.
- `security_audit_logs` (`PK id`): auditoria de logins, falhas admin e logouts (retém últimos 2000 eventos).
- `portal_admins` (`PK id`, `UNIQUE(provider, provider_id)`): admins adicionados pela Chave Mestra (Owner SteamID `76561198874971152`).
- `player_friends` (`PK id`, `UNIQUE(owner_account_key, friend_account_key)`): amizades e pedidos pendentes entre operadores.

## 5. Funcionalidades Implementadas (Fase Alpha)
- Telemetria A2S em tempo real + Killfeed UK vs RUS + Ranking real Top 5 na Home.
- Login via **Steam OpenID 2.0** (ativo), **Discord OAuth2** (pronto no código) e **Admin via `STAFF_API_KEY`**.
- **Chave Mestra (Owner SteamID `76561198874971152`):** hierarquia máxima imutável; somente o Owner gerencia admins via **Admin → Gerenciar Admins (Chave Mestra)** (`/api/owner/admins`).
- **Sistema de Amigos no Dashboard:** busca de jogadores, pedidos Aceitar/Recusar e status em tempo real **`JOGANDO`** quando o amigo está online no servidor MCB (`/api/friends/*`).
- **Top Global de Players:** ranking geral acumulado no SQLite + alternador para **Sessão Atual** na Home (`/api/leaderboard/global`).
- Dashboard do player com XP/patente real, Arma Favorita salva no SQLite e sincronização automática (SteamID64) ou via `!vincular` no chat.
- Sistema de Tickets (membros veem só os próprios; Admins gerenciam todos em **Admin → Tickets Abertos**).
- Área Staff/Admin: Logs de conexão/GUID, Chat UK/RUS ao vivo, Logs do Console com diagnóstico de crash + exportação PDF, moderação RCON (Kick/Ban/Unban) e avisos in-game (Só Chat / Pop-up / Ambos).
- Abas de conteúdo: Tutoriais (incluindo guia oficial Ultra Hardcore), Wiki, Veículos, Armas (com comparador) e Lore oficial 2028.

## 6. Funcionalidades Pendentes
- Configurar `DISCORD_CLIENT_ID` e `DISCORD_CLIENT_SECRET` no `.env` da EC2 (quando criar o app no Discord Developer Portal).
- Adicionar os SteamID64 dos demais administradores em `STEAM_ADMIN_IDS` (atualmente 2 de 8).
- Associar **Elastic IP** + domínio oficial próprio na AWS EC2 (substituindo `18-119-143-70.sslip.io`).
- Preencher quadro nominal oficial da Staff em `StaffTab.tsx` / `portalContent.ts` quando definido.
- Trocar senha RCON padrão por senha forte após testes Alpha.

## 7. Decisões Técnicas Importantes
- **RazeHost estritamente READ-ONLY:** nunca modificar arquivos ou configs na RazeHost sem autorização explícita.
- **Sem dados fictícios:** todos os players demo, staff fake e simulação de XP foram removidos para o Alpha.
- **Horário padrão:** todas as datas/horas formatadas em `America/Sao_Paulo` (UTC-3).
- **`sql.js` em vez de `better-sqlite3`:** garante portabilidade Windows ↔ Ubuntu EC2 sem compilação C++.
- **Deploy AWS EC2 (1 linha):** `cd ~/Dashboard && git pull && npm ci && npm run build && pm2 restart mcb-portal --update-env`.
