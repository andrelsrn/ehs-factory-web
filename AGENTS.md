# AGENTS.md — EHS Factory Web

## Contexto do Projeto
Front-end em React + TypeScript + Vite para gestão de Segurança e Saúde no Trabalho (EHS/SST), consumindo a API Spring Boot em `http://localhost:8080/api/v1`.

## Padrões Técnicos
- **HTTP:** Todas as chamadas devem passar exclusivamente por `src/services/api.ts` (instância Axios com `baseURL: 'http://localhost:8080/api/v1'` e interceptor preparado para `Authorization: Bearer <token>`).
- **Tipagem:** Nunca use `any`. Crie interfaces TypeScript espelhando exatamente os DTOs de request/response do backend.
- **Idioma:** Interface, rótulos, mensagens e nomes de componentes em **Português (PT-BR)**, traduzindo os valores de enum em inglês enviados/recebidos pela API.
- **Tratamento de Erros:** Exiba mensagens amigáveis ao usuário capturando o campo `detail` do padrão `ProblemDetail` retornado pelo Spring Boot (ex.: erro `422` por CA vencido ou data inválida).

## Design System (Industrial / Telemetria EHS)
Todas as telas devem seguir este padrão visual. Reutilize os componentes em `src/components/ui/` (`Card`, `Badge`, `IconBox`, `Skeleton`, `ChartTooltip`) em vez de recriar estilos.

- **Layout & superfícies:**
  - Sidebar fixa em grafite profundo `slate-950` (`#090D16`); item ativo com borda esquerda e ícone em âmbar (`amber-400`), hover com ícone esmeralda.
  - Área principal em `slate-100` (`#F1F5F9`).
  - Cards: `bg-white rounded-xl border border-slate-200/80 shadow-sm` (use `<Card>`). Nunca use sombras pesadas em estado de repouso.
- **Tipografia:** `Plus Jakarta Sans` (carregada no `index.html`, definida em `--font-sans`). Use `tabular-nums` em todos os números: KPIs, protocolos (CAT, matrícula, CA), datas e tabelas. Títulos de página: `text-2xl font-bold tracking-tight`; rótulos auxiliares: `text-xs font-medium uppercase tracking-wide text-slate-500`.
- **Cores semânticas:** sucesso/ok = esmeralda, atenção/pendente = âmbar, informativo = sky, crítico/fatal/vencido = vermelho, neutro = slate. Status e níveis de risco usam `<Badge>`/`<BadgeRisco>` com fundo translúcido (`bg-{cor}-500/10 text-{cor}-700 ring-1 ring-inset`).
- **Gráficos (Recharts):** paleta `PALETA_GRAFICOS` = `#0F172A`, `#0EA5E9`, `#10B981`, `#F59E0B`, `#EF4444`; grade `#e2e8f0` tracejada, eixos sem linha em `#64748b`; tooltip sempre `ChartTooltip` (fundo escuro `slate-900`, `rounded-lg`); barras com `radius` arredondado.
- **Microinterações:** cards clicáveis/KPIs com `transition-all hover:-translate-y-0.5 hover:shadow-md`; ícones sempre dentro de `<IconBox>` (fundo colorido suave); durante chamadas à API exiba `<Skeleton>` com o formato do conteúdo final (nunca apenas "Carregando..."); botões primários `bg-slate-900 hover:bg-slate-800`, inputs com `focus:ring-emerald-500/20`.
