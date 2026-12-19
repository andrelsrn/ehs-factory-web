# AGENTS.md — Orbis (EHS Factory Web)

## Contexto do Projeto
Front-end do **Orbis** ("360° Protection • Health • Compliance • Kaizen") em React + TypeScript + Vite para gestão de Segurança e Saúde no Trabalho (EHS/SST), consumindo a API Spring Boot em `http://localhost:8080/api/v1`.

## Padrões Técnicos
- **HTTP:** Todas as chamadas devem passar exclusivamente por `src/services/api.ts` (instância Axios com `baseURL: 'http://localhost:8080/api/v1'` e interceptor preparado para `Authorization: Bearer <token>`).
- **Tipagem:** Nunca use `any`. Crie interfaces TypeScript espelhando exatamente os DTOs de request/response do backend.
- **Idioma:** Interface, rótulos, mensagens e nomes de componentes em **Português (PT-BR)**, traduzindo os valores de enum em inglês enviados/recebidos pela API.
- **Tratamento de Erros:** Exiba mensagens amigáveis ao usuário capturando o campo `detail` do padrão `ProblemDetail` retornado pelo Spring Boot (ex.: erro `422` por CA vencido ou data inválida).


## Identidade Visual Oficial — Orbis
Plataforma SaaS de Saúde, Segurança e Melhoria Contínua. Título do app: `Orbis — Saúde, Segurança e Gestão 360°`. Logo em `src/components/ui/OrbisLogo.tsx` (`OrbisMark`/`OrbisLogo`; escudo + cruz clínica + órbita; anel branco no escuro). Nome sempre grafado **Orbis**.

### Tipografia
**Plus Jakarta Sans** (Regular 400, Medium 500, SemiBold 600, Bold 700) para títulos e corpo — carregada no `index.html`; não use pesos acima de 700 nem outras famílias. Títulos: Bold; corpo: Regular. Todo número (KPIs, protocolos CAT/CA/matrícula, datas, tabelas) usa `tabular-nums`. Título de página: `text-[28px] font-bold tracking-tight`; rótulos auxiliares: `text-xs font-medium uppercase tracking-wide text-muted`.

### Paleta
| Papel | Claro | Escuro |
|---|---|---|
| Fundo da aplicação | `#F8FAFC` | `#0F172A` (Slate 900) |
| Sidebar | `#FFFFFF` (borda `#E2E8F0`) | `#0B1220` (borda `slate-800` `#1E293B`) |
| Cartões / modais / tabelas | `#FFFFFF` (borda `#E2E8F0`) | `#1E293B` (Slate 800, borda `slate-700/60`, sem sombras pesadas) |
| Sub-cartões / inputs | `#F1F5F9` | `#152033` |
| Primária / Âncora (logo, menu ativo, botão principal, card destaque) | `#0B2545` | `#0B2545` preservado como destaque de marca (card Hero); menu ativo/botão em `#38BDF8` |
| Saúde & Segurança / Prevenção (Kaizens, ativo/apto) | `#10B981` | `#10B981` |
| Clínico / Acento (ASO, gráficos secundários) | `#38BDF8` | `#38BDF8` |
| Alerta / Atenção (EPIs vencendo em 15d) | `#F59E0B` | `#F59E0B` |
| Crítico / Ocorrências (acidentes, afastamentos, risco alto) | `#EF4444` | `#EF4444` |

Texto: principal `#0B2545` (claro) / `#F1F5F9` (escuro, evitando `#FFFFFF` puro em excesso); secundário `#475569` / `#94A3B8`. Vermelho **somente** para acidente/risco; âmbar para alertas de EPI; verde para ok/prevenção. Em texto sobre fundo claro o âmbar usa `#B45309` (token `text-warn`) por legibilidade.

### Regras gerais
- **Tokens, não hex:** use os tokens Tailwind ligados às variáveis de `src/index.css` (`bg-page`, `bg-card`, `bg-subcard`, `border-line`, `text-main`, `text-body`, `text-muted`, `bg-anchor text-anchor-text`, `bg-brand`, `text-accent`, `text-success`, `bg-mint text-mint-text`, `text-risk bg-risk-bg`, `text-warn bg-warn-bg`, `shadow-card`, `shadow-hover`). Reutilize `src/components/ui/` (`Card`, `Badge`/`BadgeRisco`, `IconBox`, `Skeleton`, `ChartTooltip`, `OrbisLogo`).
- **Full width:** proibido `max-w-*` e `mx-auto` no container principal; use `w-full px-6 py-5`, `gap-5` entre blocos.
- **Temas:** `data-theme="light|dark"` no `<html>` (`ThemeProvider`/`useTheme()` em `src/theme/`, persistido em `localStorage`). Padrão: claro.
- **Sidebar:** expansível `60px` ↔ `236px`, `framer-motion` (`0.28s`, `cubic-bezier(0.16,1,0.3,1)`), com marca Orbis, seletor de tema, links (ícone + rótulo, `title` sempre) e usuário logado no rodapé. Item ativo: `bg-anchor text-anchor-text`.
- **Cards:** `rounded-[26px] border border-line bg-card shadow-card`, padding `22px`; hover `framer-motion` (`y: -4`, spring) + `hover:shadow-hover`. Botões e chips são pílulas (`rounded-full`). Ícones em `<IconBox>`. Chamadas à API usam `<Skeleton>` no formato do conteúdo final.
- **KPIs do Dashboard:** exatamente 4 cards em uma linha (`xl:grid-cols-4 gap-4`): Colaboradores Ativos (único `<Card destaque>`, `#0B2545` com texto branco), Acidentes no Período, EPIs a Vencer (15d), Kaizens & Saúde, agrupando `kpisGerais`. Rótulos escritos à mão em português com acentuação; nunca gerados a partir de camelCase.
- **Gráficos (Recharts):** cores de `CORES_GRAFICO[tema]` (`src/theme/theme.ts`). Barras verticais: `barSize={38}`, `radius={[8,8,0,0]}`, `margin.bottom=20`, `XAxis interval={0}` com o nome completo (`nomeSetor`). Horizontais: `barSize={24}`, `maxBarSize={28}`, cantos arredondados. Grade tracejada sutil, eixos sem linha, tooltip sempre `ChartTooltip`.
- **Dados:** o Dashboard exibe sempre dados reais de `GET /api/v1/dashboard`; nunca números fictícios.