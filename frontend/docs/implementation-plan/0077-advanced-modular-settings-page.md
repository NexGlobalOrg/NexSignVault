---
id: IMP-0077
title: "Advanced modular settings page"
repository: nexsignvault/frontend
area: "settings-experience"
type: "feature"
status: COMPLETED
created: 2026-12-26
updated: 2026-12-26
completed: 2026-12-26
related_implementations: []
related_issues: []
related_pull_requests: []
related_decisions: []
breaking_change: false
affected_versions: []
---

# IMP-0077 — Advanced modular settings page

## 1. Executive Summary

Criar uma página avançada e modular de configurações em `/settings`, movendo as preferências de idioma e tema (claro/escuro/sistema) para fora do popup de perfil. A página será composta por seções registradas de forma extensível para acomodar futuras configurações sem reescrever a página, usando componentes públicos do Nex UI, i18n existente, persistência HTTP de idioma e os padrões de layout/acessibilidade do produto.

## 2. Background and Context

Atualmente `ProfilePopover` exibe o `ThemeSwitcher` do Nex UI e os controles de idioma (`ProfileLanguageSwitcher`), que chamam `updateLanguage` (persistência via sessão HTTP) e `changeLanguage`. A navegação usa `AppSections` e `sectionPaths`; o perfil é um overlay ancorado. O usuário solicitou uma página de configuração dedicada e modular, sem configurações dentro de popup, preparada para novas seções futuras.

## 3. Problem Statement

Configurações de aparência/idioma estão misturadas à identidade do usuário em um popup estreito, não oferecem uma superfície escalável para novas preferências e dificultam descoberta e manutenção. Adicionar novas configurações ao popup não é sustentável.

## 4. Motivation

Uma página de configurações dedicada melhora descoberta, acessibilidade, organização e escalabilidade das preferências do produto, separando identidade de perfil de configuração da conta/aplicação.

## 5. Objectives

Criar plano e changelog; adicionar rota `/settings` e item de navegação; criar módulo `settings` com página e registro modular de seções; mover tema e idioma para seções da página preservando comportamento de persistência e feedback; remover controles de configuração do popup de perfil (podendo manter atalho para Configurações); atualizar traduções, estilos responsivos, testes e documentação; executar gates de qualidade.

## 6. Non-Objectives

Não adicionar novas preferências de backend nem alterar contratos HTTP; não inventar seletor de cor de marca customizada sem contrato; não introduzir bibliotecas ou suítes E2E; não mover outras configurações ainda inexistentes; não alterar autenticação ou permissões.

## 7. Requirements

Seguir o plano e o plano de validação; usar `PageHeader`, `ThemeSwitcher`, `Button` e tokens semânticos do Nex UI; manter persistência de idioma somente após sucesso HTTP; preservar feedback de carregamento/erro e bloqueio de duplicidade; remover idioma/tema do popup; manter rota, histórico e fallback de rotas desconhecidas; manter ambas as locales sincronizadas; adicionar testes unitários; sem E2E.

## 8. Acceptance Criteria

`/settings` resolve para uma página dedicada com `SettingsPage` modular composta por seções registradas; seção de aparência oferece tema claro/escuro/sistema via `ThemeSwitcher`; seção de idioma oferece English/Português (Brasil) com persistência HTTP, loading, bloqueio de duplicidade e erro recuperável; popup de perfil não contém mais esses controles e oferece acesso às configurações; navegação/rota/breadcrumb exibem Configurações; traduções pt-BR/en completas; layout responsivo e acessível; testes novos/atualizados passam; lint, typecheck, docs/design, cobertura e build passam.

## 9. Existing Implementation Analysis

`AppSections`, `sectionPaths`, `resolveSection`, `appSectionTranslationKeys` e `AppSidebarNavigation` controlam rotas e navegação. `ProfilePopover` contém `ProfileThemeSwitcher` e `ProfileLanguageSwitcher`; `AppMenuPopovers` injeta `ProfilePopover`; `AppState` expõe `updateLanguage` via `useCurrentSessionQuery`; `AppShellRegions`/`AppOverlayLayers` encaminham `updateLanguage`. `App.tsx` seleciona `DocumentsPage`, `TemplatesPage`, `ContactsPage` ou `AppPage`. `main.tsx` envolve o app em `ThemeProvider` com `nexSignVaultTheme` e `defaultMode: system`.

## 10. Impact Analysis

Afetados: `src/app/navigation.ts`, `navigation-translation-keys.ts`, `AppSidebarNavigation.tsx`, `App.tsx`, `AppMenuPopovers.tsx`, `ProfilePopover.tsx`, `AppOverlayLayers.tsx`, `AppShellRegions.tsx`, `src/styles.css`, locales `common/navigation` (e novo namespace `settings` se adotado), novo módulo `src/modules/settings/**`, testes de navegação/sidebar/popover/App e documentação de registro.

## 11. Architecture and Design

Novo módulo `src/modules/settings/presentation/` com: `SettingsPage.tsx` (layout e renderização), `settings-sections.tsx` (registro modular e tipos), `SettingsAppearanceSection.tsx`, `SettingsLanguageSection.tsx`. A página recebe `updateLanguage` da composição do app e renderiza uma lista de seções registradas; novas configurações entram apenas adicionando uma definição/seção ao registro. Nenhuma seção acessa HTTP diretamente; idioma usa o callback de sessão existente e tema usa o provider do Nex UI. O popup de perfil deixa de renderizar controles de configuração e ganha um atalho para `/settings`.

## 12. Alternatives Considered

Manter tudo no popup foi rejeitado pelo requisito. Criar uma página monolítica com condicionais para cada preferência foi rejeitado por dificultar a extensão futura. Criar novas APIs/contratos de preferência de cor foi rejeitado por não haver contrato documentado; usa-se a preferência de tema existente (light/dark/system).

## 13. Technical Decisions

Usar `AppSections.Settings` e rota `/settings`; usar `PageHeader` e `ThemeSwitcher` do Nex UI; definir `SettingsSectionDefinition` com `id`, chaves de título/descrição e componente; passar `SettingsPageProps.updateLanguage`; manter estado de loading/erro de idioma em componente de seção com `usePendingAction`; remover props de idioma do fluxo de overlays; atualizar testes existentes que afirmavam presença de tema/idioma no popup.

## 14. Implementation Strategy

Criar/validar registro e changelog; adicionar rota/navegação/traduções; criar módulo modular e seções; conectar `App.tsx`; remover controles do popup e adicionar atalho de configurações; ajustar estilos responsivos; atualizar/adicionar testes; executar `pnpm quality` e validar visualmente em desktop/mobile; finalizar registros.

## 15. Atomic Commit Plan

Commits humanos (runtime proíbe Git): (1) registro/changelog; (2) rota/navegação/i18n; (3) módulo settings + integração app; (4) remoção de controles do popup + testes; (5) estilos e documentação final.

## 16. Detailed Implementation

Pendente de implementação.

## 17. Affected Files and Modules

src/app/navigation.ts, src/app/navigation-translation-keys.ts, src/app/components/AppSidebarNavigation.tsx, src/app/components/AppMenuPopovers.tsx, src/app/components/ProfilePopover.tsx, src/app/components/AppOverlayLayers.tsx, src/app/components/AppShellRegions.tsx, src/App.tsx, src/modules/settings/presentation/**, src/locales/{en,pt-BR}/{navigation,common,settings}.json, src/i18n/resources.ts (se novo namespace), src/styles.css, testes e docs/implementation-plan/0077*.

## 18. Public API and Contract Changes

Nenhuma mudança em contratos HTTP. Adiciona `AppSections.Settings`, rota `/settings` e componente de página pública do módulo settings; `ProfilePopover` deixa de expor controles de idioma/tema e passa a receber callback de abertura de configurações.

## 19. Dependencies

Usar dependências existentes (Nex UI, React, react-i18next, React Query); sem novas dependências.

## 20. Data and State Changes

Sem alteração de persistência. O tema continua persistido pelo Nex UI storage adapter; o idioma continua sendo atualizado via `updateLanguage` da sessão HTTP antes de `changeLanguage`.

## 21. Security Considerations

Nenhuma nova superfície sensível; manter escopo de workspace/sessão e não expor dados de conta na página além do que a sessão já fornece.

## 22. Performance Considerations

Página leve, sem novas requisições; seções renderizadas apenas na rota `/settings`; manter bundle e padrões de carregamento atuais.

## 23. Accessibility Considerations

Página com `main`/`PageHeader` e seções com headings `h2` nomeados; `ThemeSwitcher` mantém rótulo acessível; idioma tem grupo rotulado, botões com `loading`/disabled e erro `role=alert`; link de navegação com `aria-current=page`; foco e histórico preservados.

## 24. Internationalization Considerations

Adicionar traduções em `pt-BR` e `en` para navegação/seção de configurações e textos descritivos; manter labels de idioma/tema existentes. Tipos de tradução serão verificados pelo TypeScript.

## 25. Theme and UI/UX Considerations

Usar tokens semânticos (surface, border-subtle, text, spacing, radius); página com `page-content`, seções neutras e padding consistente; tema claro/escuro/sistema via Nex UI. Layout responsivo empila seções e controles em telas estreitas.

## 26. Error Handling

Falha ao atualizar idioma exibe mensagem localizada `role=alert`, mantém idioma atual e botões reabilitados; falha de sessão/perfil continua disponível no popup; rota desconhecida mantém not-found existente.

## 27. Edge Cases

Aba/rota direta `/settings`; navegação via sidebar, histórico e link do perfil; troca de idioma concorrente bloqueada; falha de rede; troca de tema controlada pelo provider; viewport mobile; futuro acréscimo de seções sem alterar o layout base.

## 28. Unit Testing Strategy

Adicionar testes para: resolução de rota/navegação/breadcrumb de Settings; renderização modular e ordem das seções (incluindo seção customizada injetada); controles de aparência via ThemeSwitcher; troca de idioma (sucesso, falha, loading, bloqueio de duplicidade); ausência dos controles no popup e atalho para configurações; atualização de testes existentes de navegação/sidebar/popover. Sem testes E2E/browser.

## 29. Actual Unit Test Results

Settings tests pass in current `pnpm quality` (96 test files / 584 web tests; coverage 93.61% statements, 85.11% branches, 95.29% functions, 94.11% lines). Focused settings tests cover default/custom section registries, selected/pending/failure language states, and the profile popup removal/settings shortcut.

## 30. Quality Gate Results

Current full `pnpm quality` exits 0 after completing the settings module and fixing lint, knip and test failures. Running `/settings` at 390px shows two settings sections (Appearance and Language), no page-level horizontal overflow (`scrollWidth=390`, `clientWidth=390`), and the expected mobile layout.

## 31. Migration and Compatibility

Rota/nav novos aditivos; remoção dos controles do popup é mudança de UI intencional. URLs existentes preservadas.

## 32. Rollback Strategy

Reverter módulo settings, rota/nav e alterações do popup independentemente, restaurando controles no popup se necessário.

## 33. Risks and Mitigations

Risco de quebrar testes que esperam controles no popup: atualizar testes de forma intencional e cobrir a nova página. Risco de layout/estilo inconsistente: usar tokens e verificar responsividade. Risco de tradução ausente: atualizar ambos locales e rodar typecheck/qualidade. Risco de acoplamento de seções: registro via definições e props explícitas.

## 34. Known Limitations

A página implementa as preferências atualmente disponíveis: tema (claro/escuro/sistema) e idioma (pt-BR/en). Preferência de cor de marca customizada e outras configurações futuras exigem novos contratos/requisitos e apenas se encaixam no registro modular quando definidos. Runtime pode proibir commits Git; registrar limites.

## 35. Implementation Deviations

Pendente de implementação.

## 36. Implementation Progress

2026-12-26: Criado plano e entrada de changelog; iniciando implementação da rota e do módulo modular.

- 2026-12-26 reconciliation (IMP-0079): classified IMP-0077 as COMPLETED. Reconciled as COMPLETED (IMP-0079): SettingsPage with extensible section registry, appearance and language sections, profile settings shortcut, updated navigation/i18n/styles and focused tests are implemented; pnpm quality passes and /settings mobile smoke check shows no overflow.

## 37. Related Resources

src/app/navigation.ts, src/app/components/ProfilePopover.tsx, src/app/components/AppMenuPopovers.tsx, src/modules/*, docs/ux/GUIDELINES.md, .github/skills/frontend-architecture/SKILL.md, .github/skills/frontend-development/SKILL.md.

## 38. Final Outcome

Reconciled as COMPLETED (IMP-0079): SettingsPage with extensible section registry, appearance and language sections, profile settings shortcut, updated navigation/i18n/styles and focused tests are implemented; pnpm quality passes and /settings mobile smoke check shows no overflow.

## 39. Validation Plan

Validar registro/changelog; implementar e executar testes focados de settings/navegação/popover; executar `pnpm typecheck`, `pnpm lint`, `pnpm docs:check`, `pnpm design:check`, `pnpm test:coverage`, `pnpm format:check`, `pnpm --filter @nexsignvault/web build` e `pnpm quality`; inspecionar `/settings` em desktop e mobile (390px) e registrar evidências. Sem E2E.
