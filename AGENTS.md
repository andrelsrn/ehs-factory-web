# AGENTS.md — EHS Factory Web

## Contexto do Projeto
Front-end em React + TypeScript + Vite para gestão de Segurança e Saúde no Trabalho (EHS/SST), consumindo a API Spring Boot em `http://localhost:8080/api/v1`.

## Padrões Técnicos
- **HTTP:** Todas as chamadas devem passar exclusivamente por `src/services/api.ts` (instância Axios com `baseURL: 'http://localhost:8080/api/v1'` e interceptor preparado para `Authorization: Bearer <token>`).
- **Tipagem:** Nunca use `any`. Crie interfaces TypeScript espelhando exatamente os DTOs de request/response do backend.
- **Idioma:** Interface, rótulos, mensagens e nomes de componentes em **Português (PT-BR)**, traduzindo os valores de enum em inglês enviados/recebidos pela API.
- **Tratamento de Erros:** Exiba mensagens amigáveis ao usuário capturando o campo `detail` do padrão `ProblemDetail` retornado pelo Spring Boot (ex.: erro `422` por CA vencido ou data inválida).


## Design System (SafetyCore — Azul)
Todas as telas devem seguir este padrão. Reutilize `src/components/ui/` (`Card`, `Badge`/`BadgeRisco`, `IconBox`, `Skeleton`, `ChartTooltip`) e **nunca** use cores hex fixas nos componentes: use os tokens Tailwind ligados às variáveis CSS de `src/index.css` (`bg-page`, `bg-card`, `bg-subcard`, `border-line`, `border-line-strong`, `text-main`, `text-body`, `text-muted`, `bg-anchor text-anchor-text` (ação primária), `text-accent`, `bg-mint text-mint-text` (badge azul suave), `text-risk bg-risk-bg`, `text-warn bg-warn-bg`, `shadow-card`, `shadow-hover`).

- **Layout:** largura total. Proibido `max-w-*` e `mx-auto` no container principal; use `w-full px-6 py-5`, `gap-5` entre blocos.
- **Temas:** alternados por `data-theme="light|dark"` no `<html>` (`ThemeProvider` em `src/theme/`, persistido em `localStorage`; hook `useTheme()`). Variante Tailwind `dark:` segue esse atributo. Tema padrão: claro.
  - **Claro:** página `#F4F7FB`, cartão `#FFFFFF`, borda `#E2E8F0`, primária `#2563EB`, texto/âncora `#0F172A`, badge azul `#EFF6FF` / texto `#1D4ED8`, texto secundário `#475569`.
  - **Escuro:** página `#090D16`, cartão `#111827`, sub-cartão `#172033`, bordas `rgba(255,255,255,0.08)`, primária `#3B82F6`.
  - **Semânticas:** vermelho `#E11D48` **somente** para acidente/risco; âmbar `#D97706` para alertas de EPI; verde só para "ok/sucesso" pontual.
- **Card de destaque:** apenas o primeiro card de KPI usa `<Card destaque>` (gradiente `#0F172A` → `#1E3A8A`); os demais são brancos com borda.
- **KPIs do Dashboard:** exatamente 4 cards em uma linha (`xl:grid-cols-4 gap-4`): Colaboradores Ativos, Acidentes no Período, EPIs a Vencer (15d), Kaizens & Saúde, agrupando os campos de `kpisGerais`. Rótulos sempre escritos à mão em português com acentuação; nunca gerados a partir de camelCase.
- **Sidebar:** expansível, `60px` recolhida ↔ `236px` expandida, animada com `framer-motion` (`0.28s`, `cubic-bezier(0.16,1,0.3,1)`) via botão toggle. Contém: marca, seletor de tema (Claro/Escuro), links com ícone + rótulo (rótulo só quando expandida; `title` sempre presente) e card do usuário logado no rodapé. Item ativo: `bg-anchor text-anchor-text`.
- **Cards:** `rounded-[26px] border border-line bg-card shadow-card`, padding `22px`. Sub-cartões/inputs: `bg-subcard`, `rounded-xl/2xl`. Botões e chips são pílulas (`rounded-full`); botão primário `bg-anchor text-anchor-text`, secundário `bg-subcard border-line`.
- **Tipografia:** `Plus Jakarta Sans` (texto) e `JetBrains Mono` (números), carregadas no `index.html`. Todo número (KPIs, protocolos CAT/CA/matrícula, datas, tabelas) usa `font-mono tabular-nums`. Título de página: `text-[28px] font-bold tracking-tight`; rótulos auxiliares: `text-xs font-medium uppercase tracking-wide text-muted`.
- **Gráficos (Recharts):** cores sempre de `CORES_GRAFICO[tema]` (`src/theme/theme.ts`). Barras verticais: `barSize={38}`, `radius={[8,8,0,0]}`, `margin.bottom=20`, `XAxis interval={0}` mostrando o nome completo (ex.: `nomeSetor`). Barras horizontais: `barSize={24}`, `maxBarSize={28}`, cantos arredondados. Grade tracejada sutil, eixos sem linha, tooltip sempre `ChartTooltip`.
- **Microinterações:** todo `<Card>` usa `framer-motion` (`whileHover={{ y: -4 }}`, spring) + `hover:shadow-hover`. Ícones dentro de `<IconBox>`. Durante chamadas à API use `<Skeleton>` com o formato do conteúdo final.
- **Dados:** o Dashboard deve exibir sempre dados reais de `GET /api/v1/dashboard`; nunca mantenha números fictícios.