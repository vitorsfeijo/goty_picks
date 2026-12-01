# Implementação Detalhada do Frontend Web 🌐

Este documento detalha a arquitetura, estrutura de componentes, hooks e fluxo de estado da aplicação React/Vite localizada em **`web/`**.

---

## 1. Estrutura de Diretórios

```text
web/src/
├── App.tsx                     # Componente raiz, layout mestre e roteamento por abas
├── main.tsx                    # Ponto de entrada React (StrictMode e renderização no DOM)
├── types/                      # Definições de tipos TypeScript
│   ├── index.ts                # Modelos da aplicação (Edition, Nominee, UserVotes, etc.)
│   └── database.ts             # Tipagem estrita completa do Supabase gerada do schema
├── lib/
│   └── supabase.ts             # Instanciação tipada do Supabase Client
├── hooks/                      # Camada de lógica e estado assíncrono
│   ├── useEditions.ts          # Carregamento do manifesto e JSONs de cada ano
│   ├── useBallot.ts            # Gerenciamento de votos, progresso e sync local/nuvem
│   ├── useAuth.ts              # Sessão de usuário e login (Discord, GitHub, E-mail)
│   ├── useEditionLifecycle.ts  # Override do status da edição vindo do Supabase
│   ├── useLeaderboard.ts       # Chamada da RPC do Leaderboard
│   ├── useGotyHistory.ts       # JSONs + distribuição de votos de todas as edições (aba Jogo do Ano)
│   └── useEditionBallots.ts    # Quem votou no quê em uma edição (RPC get_edition_ballots)
├── components/                 # Componentes de interface do usuário (UI)
│   ├── Navbar.tsx              # Barra superior, seletor de anos, contador e badges
│   ├── AuthButton.tsx          # Botão "Entrar" da navbar com painel de Discord, GitHub e Magic Link
│   ├── ProfileAvatar.tsx       # Avatar com foto ou iniciais do usuário
│   ├── CategoryCard.tsx        # Card expansível com os indicados de cada categoria
│   ├── NomineeItem.tsx         # Item individual selecionável/votável
│   ├── BallotProgress.tsx      # Barra de progresso, botão de limpar e compartilhar
│   ├── StatsView.tsx           # Aba Comunidade: escolhas de todos, por categoria ou por pessoa
│   ├── PlayersView.tsx         # Lista de participantes e a cédula completa de cada um
│   ├── VoterChips.tsx          # Nomes de quem escolheu cada indicado
│   ├── GotyStatsView.tsx       # Aba Jogo do Ano: edição aberta ao vivo + histórico
│   ├── ScoreSummary.tsx        # Card de desempenho individual (acertos, erros, acurácia)
│   ├── CategoryStatsTable.tsx  # Tabela com barras de porcentagem de votos da comunidade
│   └── LeaderboardView.tsx     # Pódio Top 3 e ranking geral pesquisável
└── utils/
    ├── communityStats.ts       # Agregação matemática dos votos reais
    └── shareCard.ts            # Formatação de texto para compartilhamento
```

---

## 2. Ciclo de Inicialização e Carregamento

1. **`main.tsx`**: Monta o `<App />` no elemento `#root`.
2. **`useEditions`**:
   - Lê parâmetros de URL (ex: `?year=2025`).
   - Faz o fetch de `./data/editions.json` para obter a lista de edições disponíveis.
   - Faz o fetch do arquivo específico do ano: `./data/<ano>/nominees.json`.
3. **`useEditionLifecycle`**:
   - Consulta a tabela `editions` no Supabase para saber se o status foi alterado dinamicamente (ex: de `'open'` para `'locked'` durante o evento ao vivo).
4. **`useAuth`**:
   - Verifica se há sessão ativa salva nos cookies/localStorage pelo Supabase Auth.
   - Escuta eventos `onAuthStateChange` para atualizar o estado do usuário em tempo real.
5. **`useBallot`**:
   - Carrega os votos salvos no `localStorage`.
   - Se o usuário estiver logado, faz merge com os votos salvos na nuvem e ativa a sincronização contínua.

---

## 3. Detalhamento dos Hooks Principais

### 3.1. `useBallot(activeEdition, user)`
Responsável pela experiência de votação:
- **`setVote(categoryId, nomineeId)`**:
  - Valida se a edição não está `'locked'`.
  - Atualiza o estado local imediatamente (UI otimista).
  - Persiste no `localStorage`.
  - Se `user` existir, dispara `supabase.from('votes').upsert(...)`.
- **`clearVotes()`**:
  - Remove os palpites da edição atual tanto localmente quanto do banco remoto.
- **`score`**:
  - Compara `votes[categoryId]` com os vencedores oficiais da edição e computa acertos, erros e percentual de aproveitamento.

### 3.2. `useAuth()`
- Fornece:
  - `user`: Dados do usuário logado (email, ID, metadata).
  - `signInWithOAuth(provider)`: Executa `supabase.auth.signInWithOAuth` para `'discord'` ou `'github'`.
  - `sendMagicLink(email)`: Envia link de acesso sem senha por e-mail via `supabase.auth.signInWithOtp`.
  - `signOut()`: Limpa a sessão.

### 3.3. `useLeaderboard(year, status, currentUserId)`
- Quando a edição está concluída (`status === 'concluded'`), chama a RPC `get_leaderboard`.
- Identifica a posição do usuário logado (`userEntry`) para destacar no topo da tela.

### 3.4. `useEditionBallots(year)`
- Busca quem votou no quê via RPC `get_edition_ballots` (uma linha por pessoa, paginada de 1000 em 1000).
- Os votos são públicos em todas as fases, então funciona também com a edição aberta.
- A aba Comunidade troca a cédula da própria pessoa logada pelas escolhas atuais dela, para que um voto novo apareça na hora.

### 3.5. Escolhas antes do login (`utils/localBallots.ts`)
- Sem login, as escolhas ficam no `localStorage` (`goty_picks_ballot_<ano>`).
- No login, `useBallot` envia as escolhas de **todas** as edições guardadas no navegador, não só a da tela. Em conflito, vale o que já estava na conta.
- Cada edição é enviada separadamente; se uma for recusada (por exemplo, edição já encerrada), as outras seguem e o erro da edição na tela é mostrado.
- Ao sair da conta, as escolhas guardadas no navegador são apagadas, para não passarem para a próxima pessoa que entrar no mesmo aparelho.

---

## 4. Componentes Chave

### 4.1. `AuthButton.tsx`
- Fica no canto direito da `Navbar` (prop `authSlot`), visível em todas as abas.
- Se o Supabase não estiver configurado (sem credenciais), exibe o indicativo gracioso `"Modo local"`.
- Quando configurado e deslogado:
  - Exibe o botão em destaque `"Entrar"` (âmbar, preenchido).
  - Abre um painel com **Discord** e **GitHub** (1 clique) e, abaixo, o formulário de **Magic Link por e-mail**; fecha ao clicar fora ou com `Esc`.
- Quando autenticado:
  - Exibe o nome (ou o início do e-mail) com botão de logout rápido.

### 4.2. `StatsView.tsx` e `CategoryStatsTable.tsx` (aba Comunidade)
- Mostra quantas pessoas votaram e quantas escolhas foram feitas, com botão **Atualizar**.
- **Por categoria**: barras de porcentagem de cada indicado e, embaixo, os nomes de quem o escolheu. Clicar em um nome abre a cédula da pessoa.
- **Por pessoa**: lista de participantes com busca; cada um mostra quantas categorias preencheu e quantas escolhas tem em comum com você, e abre a cédula completa.
- Se não houver votos ainda na edição, exibe um estado limpo convidando a votar, sem números fictícios.

### 4.3. `GotyStatsView.tsx` (aba Jogo do Ano)
- Quando há uma edição aberta com indicados, mostra no topo o **Jogo do Ano ao vivo**: contagem de cada indicado e quem o escolheu.
- Abaixo, a soma histórica e o resumo ano a ano, incluindo os votos da edição aberta.

### 4.3. `LeaderboardView.tsx`
- **Pódio (Top 3)**: Cards com medalhas dourada, prateada e bronze, integrados ao `ProfileAvatar`.
- **Banner do Jogador**: Se o usuário logado estiver participando, exibe uma faixa de destaque com sua posição exata, acertos e aproveitamento.
- **Tabela Completa**: Com busca textual rápida por nome de participante.
