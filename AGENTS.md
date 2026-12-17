# AGENTS.md — EHS Factory Web

## Contexto do Projeto
Front-end em React + TypeScript + Vite para gestão de Segurança e Saúde no Trabalho (EHS/SST), consumindo a API Spring Boot em `http://localhost:8080/api/v1`.

## Padrões Técnicos
- **HTTP:** Todas as chamadas devem passar exclusivamente por `src/services/api.ts` (instância Axios com `baseURL: 'http://localhost:8080/api/v1'` e interceptor preparado para `Authorization: Bearer <token>`).
- **Tipagem:** Nunca use `any`. Crie interfaces TypeScript espelhando exatamente os DTOs de request/response do backend.
- **Idioma:** Interface, rótulos, mensagens e nomes de componentes em **Português (PT-BR)**, traduzindo os valores de enum em inglês enviados/recebidos pela API.
- **Tratamento de Erros:** Exiba mensagens amigáveis ao usuário capturando o campo `detail` do padrão `ProblemDetail` retornado pelo Spring Boot (ex.: erro `422` por CA vencido ou data inválida).


## Design System (SafetyCore — Finance Green / Grafite)
Todas as telas devem seguir este padrão. Reutilize `src/components/ui/` (`Card`, `Badge`/`BadgeRisco`, `IconBox`, `Skeleton`, `ChartTooltip`) e **nunca** use cores hex fixas nos componentes: use os tokens Tailwind ligados às variáveis CSS de `src/index.css` (`bg-page`, `bg-card`, `bg-subcard`, `border-line`, `border-line-strong`, `text-main`, `text-body`, `text-muted`, `bg-anchor text-anchor-text`, `text-accent`, `bg-mint text-mint-text`, `text-risk bg-risk-bg`, `text-warn bg-warn-bg`, `shadow-card`, `shadow-hover`). Referência visual: o antigo `preview.html` (removido).

- **Temas:** alternados por `data-theme="light|dark"` no `<html>` (`ThemeProvider` em `src/theme/`, persistido em `localStorage`; hook `useTheme()`). Variante Tailwind `dark:` segue esse atributo. Tema padrão: claro.
  - **Claro (Finance Green):** página `#F0FDF4`, cartão `#FFFFFF`, âncora/texto principal `#0F2E24`, destaque `#22C55E`, menta `#BBF7D0`, texto secundário `#334155`.
  - **Escuro (grafite neutro):** página `#0A0A0C`, cartão `#121417`, sub-cartão `#181B20`, bordas `rgba(255,255,255,0.07)`. O verde `#22C55E` aparece **apenas em acentos pontuais** (item ativo, botão primário, barras, chips) e no destaque sutil do card principal (`<Card destaque>`). Nunca pinte superfícies inteiras de verde no escuro.
- **Sidebar:** expansível, `60px` recolhida ↔ `236px` expandida, animada com `framer-motion` (`0.28s`, `cubic-bezier(0.16,1,0.3,1)`) via botão toggle. Contém: marca, seletor de tema (Claro/Escuro), links com ícone + rótulo (rótulo só quando expandida; `title` sempre presente) e card do usuário logado no rodapé. Item ativo: `bg-anchor text-anchor-text`. Conteúdo ao lado: `max-w-[1520px]`, `gap-5`, `p-5`.
- **Cards:** `rounded-[26px] border border-line bg-card shadow-card`, padding `22px`. Sub-cartões/inputs: `bg-subcard`, `rounded-xl/2xl`. Botões e chips são pílulas (`rounded-full`); botão primário `bg-anchor text-anchor-text`, secundário `bg-subcard border-line`.
- **Tipografia:** `Plus Jakarta Sans` (texto) e `JetBrains Mono` (números), ambas carregadas no `index.html`. Todo número (KPIs, protocolos CAT/CA/matrícula, datas, tabelas) usa `font-mono tabular-nums`. Título de página: `text-[28px] font-bold tracking-tight`; rótulos auxiliares: `text-xs font-medium uppercase tracking-wide text-muted`.
- **Cores semânticas:** ok = menta/verde (`Badge tom="sucesso"`), atenção = `warn`, crítico/vencido = `risk`, informativo = sky, neutro = slate. Chips/badges com fundo translúcido e `ring-1 ring-inset`.
- **Gráficos (Recharts):** cores sempre de `CORES_GRAFICO[tema]` (`src/theme/theme.ts`), pois atributos SVG precisam de valores concretos. Barras com `radius` arredondado (pílula), grade tracejada sutil, eixos sem linha em `muted`, tooltip sempre `ChartTooltip` (fundo `#0A0A0C`, `rounded-xl`).
- **Microinterações:** todo `<Card>` usa `framer-motion` (`whileHover={{ y: -4 }}`, spring) + `hover:shadow-hover`; transições de cor/borda de 0.2s globais. Ícones dentro de `<IconBox>` (fundo colorido suave). Durante chamadas à API use `<Skeleton>` com o formato do conteúdo final (nunca apenas "Carregando...").
- **Dados:** o Dashboard deve exibir sempre dados reais de `GET /api/v1/dashboard`; nunca mantenha números fictícios do protótipo.
