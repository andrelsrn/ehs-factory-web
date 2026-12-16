# AGENTS.md — EHS Factory Web

## Contexto do Projeto
Front-end em React + TypeScript + Vite para gestão de Segurança e Saúde no Trabalho (EHS/SST), consumindo a API Spring Boot em `http://localhost:8080/api/v1`.

## Padrões Técnicos
- **HTTP:** Todas as chamadas devem passar exclusivamente por `src/services/api.ts` (instância Axios com `baseURL: 'http://localhost:8080/api/v1'` e interceptor preparado para `Authorization: Bearer <token>`).
- **Tipagem:** Nunca use `any`. Crie interfaces TypeScript espelhando exatamente os DTOs de request/response do backend.
- **Idioma:** Interface, rótulos, mensagens e nomes de componentes em **Português (PT-BR)**, traduzindo os valores de enum em inglês enviados/recebidos pela API.
- **Tratamento de Erros:** Exiba mensagens amigáveis ao usuário capturando o campo `detail` do padrão `ProblemDetail` retornado pelo Spring Boot (ex.: erro `422` por CA vencido ou data inválida).