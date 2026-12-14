# Jeopardy Club

Um clone do Jeopardy! multiplayer em tempo real, construído com React 19 + TypeScript (frontend), Node.js + Express + Socket.IO (backend) e PostgreSQL + Prisma (banco de dados).

---

## 🎮 Visão Geral

- **Lobby**: Criar sala (host) ou entrar com código + nome (jogadores)
- **Host Setup**: Selecionar 10 temas (5 por fase) com ≥ 5 perguntas cada
- **Game**: Tabuleiro 5×5 por fase; fase 2 dobra os pontos; buzzer via Space/click; host julga respostas
- **Gerenciar Perguntas** (`/manage/questions`): CRUD completo com filtro por tema, criação de temas novos, mídia (imagem/áudio/YouTube)

---

## 📁 Estrutura do Monorepo

```
JeopardyClone/
├── frontend/          # React + Vite + TS (porta 5173)
├── backend/           # Express + Socket.IO + Prisma (porta 3000)
├── shared/            # Tipos TypeScript compartilhados (Socket payloads)
├── compose.yaml       # PostgreSQL via Docker
├── package.json       # Workspaces + script `dev` (concurrently)
└── README.md
```

---

## 🚀 Como Rodar

### Pré-requisitos

- **Node.js** ≥ 20
- **npm** ≥ 10
- **Docker** + Docker Compose (para PostgreSQL)
- (Opcional) **Radmin VPN** / **Tailscale** / **ZeroTier** para jogar em LAN virtual

### 1. Subir o Banco de Dados

```bash
docker compose up -d postgres
```
Cria container `jeopardyclone-postgres-1` na porta 5432.

### 2. Instalar Dependências (raiz do monorepo)

```bash
npm install
```

### 3. Gerar Prisma Client (backend)

```bash
cd backend && npx prisma generate
```

### 4. Rodar Tudo (backend + frontend)

```bash
# Na raiz do projeto
npm run dev
```

Ou separadamente:

```bash
# Terminal 1 - Backend
cd backend && npm run dev

# Terminal 2 - Frontend
cd frontend && npm run dev
```

### 5. Acessar

- **Frontend**: http://localhost:5173
- **API Backend**: http://localhost:3000
- **Gerenciar Perguntas**: http://localhost:5173/manage/questions

---

## 🌐 Jogando com Amigos (Rede Local / VPN)

O backend escuta em `0.0.0.0:3000`. Para que outros dispositivos conectem:

### Opção A: Mesma Rede Física (Wi-Fi / Cabo)
1. Descubra o IP da máquina host: `ipconfig` (Windows) → `IPv4 Address` (ex.: `192.168.1.42`)
2. No `.env` do frontend (ou variável de build), defina:
   ```env
   VITE_SOCKET_URL=http://192.168.1.42:3000
   VITE_API_URL=http://192.168.1.42:3000
   ```
3. Rebuild do frontend: `npm run build -w frontend`
4. Amigos acessam `http://192.168.1.42:5173` (se servirem o build) ou rodam o frontend localmente apontando para o backend do host.

### Opção B: Radmin VPN (Recomendado para Internet)
1. Todos instalam **Radmin VPN** (gratuito, Windows/Linux/Wine).
2. Host cria uma rede: *Network → Create Network* → nome + senha.
3. Convidados entram na mesma rede: *Network → Join Network*.
4. O Radmin atribui um IP virtual (ex.: `26.123.45.67`).
5. Configure no `.env` do frontend:
   ```env
   VITE_SOCKET_URL=http://26.123.45.67:3000
   VITE_API_URL=http://26.123.45.67:3000
   ```
6. Rebuild e sirva o frontend (ou rode `npm run dev` no host).
7. Convidados abrem `http://26.123.45.67:5173` no navegador.

> **Dica**: No Windows Firewall, libere as portas **3000** (backend) e **5173** (frontend dev server) para a rede Radmin.

### Opção C: Tailscale / ZeroTier
Mesmo princípio: instale, entre na mesma *tailnet*/rede, use o IP atribuído (ex.: `100.x.y.z`) nas variáveis `VITE_SOCKET_URL` e `VITE_API_URL`.

---

## ⚙️ Variáveis de Ambiente

### Backend (`backend/.env`)
```env
POSTGRES_USER=postgres
POSTGRES_PASSWORD=123123
POSTGRES_DB=jeopardy-clone
POSTGRES_PORT=5432
DATABASE_URL=postgres://postgres:123123@localhost:5432/jeopardy-clone
```

### Frontend (build time)
Crie `frontend/.env` ou defina no shell:
```env
VITE_API_URL=http://localhost:3000
VITE_SOCKET_URL=http://localhost:3000
```
Em produção/VPN, troque `localhost` pelo IP da VPN (Radmin/Tailscale/ZeroTier).

---

## 🎯 Fluxo de Jogo

1. **Host** entra no Lobby → "Criar sala" → nome → recebe código (ex.: `aBcD`).
2. Host vai para **Host Setup** → escolhe 10 temas (5 por fase) → "Ir para o tabuleiro".
3. **Jogadores** entram no Lobby → "Entrar na sala" → código + nome.
4. Todos vão para **Game** → fase 1 (pontos normais).
5. Host clica num card → pergunta abre para todos.
6. Jogadores apertam **Space** (buzzer) → host vê quem buzzerou → julga **Correta / Incorreta**.
7. Host "Encerra pergunta" ou "Revelar resposta".
8. Quando quiser, host clica **Fase 2** (dobro) → mesmos 5 temas, pontos ×2.
9. Fim: host pode sair; jogadores voltam ao Lobby.

---

## 🛠️ Scripts Úteis

```bash
# Raiz
npm run dev          # Sobe backend + frontend (concurrently)
npm run build        # Build de todos workspaces (se configurado)

# Frontend
cd frontend
npm run dev          # Vite dev server (proxy /questions + /socket.io → localhost:3000)
npm run build        # tsc + vite build → dist/
npm run lint         # oxlint
npm run preview      # Servir build local

# Backend
cd backend
npm run dev          # tsx watch src/index.ts
npm run build        # tsc → dist/
npm run start        # node dist/index.js
npx prisma generate  # Gerar client
npx prisma migrate dev  # Migrações
npx prisma studio    # UI do banco
```

---

## 🧱 Tech Stack

| Camada | Tecnologias |
|--------|-------------|
| Frontend | React 19, TypeScript, Vite 8, React Router 7, Socket.IO Client |
| Backend | Node.js, Express 5, Socket.IO 4, Prisma 7 (PostgreSQL adapter) |
| Banco | PostgreSQL 17 (Docker), Prisma ORM |
| Shared | Typescript types (Socket payloads, Question, Player) |
| Estilo | CSS Modules + design system Lo-Fi (paper-yellow, Courier/Helvetica/Times, rotações, halftone, misregistration RGB) |

---

## 🐛 Problemas Conhecidos / TODO

- [ ] Persistir estado da partida no banco (atual: memória no backend)
- [ ] Reconexão automática + remoção de jogadores órfãos
- [ ] Testes automatizados (Vitest + Playwright)
- [ ] Internacionalização (i18n)
- [ ] Tema escuro/claro toggle (hoje usa `prefers-color-scheme`)

---

**Dúvidas?** Abra uma *Issue* no GitHub.