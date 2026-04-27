# CondoManager — SaaS de Gestão de Condomínios

Plataforma simples e moderna para administradores de condomínios não-profissionais. Substitui ficheiros Excel, dossiers de papéis e contactos espalhados por uma interface única e intuitiva.

## 🚀 Stack Tecnológica

- **Frontend:** Next.js 16 (App Router) + TypeScript
- **UI:** Tailwind CSS 4 + shadcn/ui
- **Backend:** Next.js API Routes
- **Base de dados:** PostgreSQL + Prisma ORM
- **Autenticação:** NextAuth.js v5 (credenciais + Google OAuth)
- **Validação:** Zod + React Hook Form

## 📋 Funcionalidades

- ✅ Dashboard com visão geral do condomínio
- ✅ Gestão de cotas ordinárias e extraordinárias
- ✅ Controlo de despesas pontuais e recorrentes
- ✅ Diretório de condóminos e fornecedores
- ✅ Relatórios para assembleias (PDF)
- ✅ Gestão de frações com permilagem
- ✅ Upload de comprovativos
- ✅ Interface em Português de Portugal (PT-PT)

## 🛠️ Setup

### Pré-requisitos
- Node.js 20+
- PostgreSQL 14+

### Instalação

```bash
# Instalar dependências
npm install

# Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com os dados do PostgreSQL

# Criar as tabelas na base de dados
npm run db:push

# Popular com dados de exemplo
npm run db:seed

# Iniciar em desenvolvimento
npm run dev
```

### Scripts Disponíveis

| Script | Descrição |
|--------|-----------|
| `npm run dev` | Iniciar em modo de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run db:push` | Sincronizar schema com a base de dados |
| `npm run db:seed` | Popular base de dados com dados de exemplo |
| `npm run db:studio` | Abrir Prisma Studio (GUI da BD) |
| `npm run db:reset` | Reset completo da BD + seed |

### Credenciais de Teste

Após executar o seed:
- **Email:** `admin@condomanager.pt`
- **Password:** `123456`

## 📁 Estrutura do Projeto

```
src/
├── app/
│   ├── (auth)/          # Páginas de login e registo
│   ├── (dashboard)/     # Layout e páginas do dashboard
│   │   └── dashboard/
│   │       ├── configuracoes/   # Dados do condomínio + frações
│   │       ├── contactos/       # Condóminos e fornecedores
│   │       ├── cotas/           # Gestão de cotas
│   │       ├── despesas/        # Gestão de despesas
│   │       └── relatorios/      # Geração de relatórios
│   └── api/             # API Routes
├── components/
│   ├── ui/              # Componentes shadcn/ui
│   ├── dashboard/       # Componentes do dashboard
│   ├── fees/            # Componentes de cotas
│   ├── expenses/        # Componentes de despesas
│   ├── contacts/        # Componentes de contactos
│   └── reports/         # Componentes de relatórios
├── lib/                 # Utilitários (Prisma, auth, validações)
├── types/               # Tipos TypeScript
└── prisma/              # Schema e seed da base de dados
```
