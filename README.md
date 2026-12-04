# MCB — Modern Conflict Brasil | Portal & Comando Tático

Portal web e dashboard tático militar moderno desenvolvido em **React + TypeScript + Tailwind CSS + Lucide Icons** para o servidor **MCB — Modern Conflict Brasil** (Arma Reforger).

## Principais Funcionalidades

- **HUD Global & Status ao Vivo:** Indicador pulsante de servidor online, mapa em rotação em tempo real, contador de slots (`68 / 100 Online`) e cópia rápida do IP (`jogar.modernconflictbrasil.com.br`).
- **Autenticação & Modo Demonstração:** Login, novo alistamento (cadastro com validação) e atalhos de 1 clique (*Entrar como Jogador* e *Entrar como Administrador*).
- **Dashboard do Jogador:** Patente militar brasileira, barra de XP detalhada, botão `+ Simular Partida (+500 XP)` com promoção automática de patente, vitrine de insígnias desbloqueadas/bloqueadas por raridade e 6 cards de estatísticas de combate (Kills, Deaths, K/D Ratio automático, Horas, Vitórias e Arma Favorita).
- **Área Administrativa:** Busca e filtro de jogadores (*Todos, Online, Offline, Banidos*), modal de banimento com motivo e duração, desbanimento instantâneo, seletor de Mapa Atual em tempo real e Logs de Auditoria.
- **7 Abas Públicas Completas:** *Início*, *Tutoriais*, *Wiki* (busca instantânea), *Veículos*, *Armas* (com comparador lado a lado), *Lore* (linha do tempo geopolítica) e *Staff Atual*.
- **Arquitetura Pronta para Integração:** Estado interativo real persistido em `localStorage` através de `src/services/serverApi.ts`, com funções `async/await` e marcações `// TODO` para futura conexão RCON / API / Discord OAuth2.

## Como Rodar Localmente

```bash
npm install
npm run dev
```

Para gerar a build de produção:

```bash
npm run build
```
