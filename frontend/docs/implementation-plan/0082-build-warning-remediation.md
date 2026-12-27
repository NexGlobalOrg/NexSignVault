---
id: IMP-0082
title: "Build warning remediation"
repository: nexsignvault/frontend
area: "build-warning-remediation"
type: "governance"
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

# IMP-0082 — Build warning remediation

## 1. Executive Summary

Investigar e remediar todos os avisos restantes de build de produção do NexSignVault, especialmente anotações Rollup do Zod, classificando origem e impacto; aplicar correções permanentes/versões suportadas quando possível; sem supressão global, sem edição manual de node_modules e sem upgrades não avaliados; documentar limitações upstream; executar instalação limpa, builds, lint, testes e registrar evidências.

## 2. Background and Context

O build NexSignVault usa Vite 7.3.8/Rollup e Zod 4.6.7; avisos atuais incluem comentários com @**PURE** em zod/v4/core/util.js e regexes.js. Também houve avisos de TypeScript multi-projeto (resolvido em config ESLint) e chunks grandes (endereçados em otimização de bundle).

## 3. Problem Statement

Avisos de build podem indicar defeito upstream, incompatibilidade de versão ou problema de tree-shaking; suprimir globalmente esconderia problemas reais.

## 4. Motivation

Build limpo e inventariado garante confiança e documentação de limitações upstream com impacto avaliado.

## 5. Objectives

Criar/validar plano/changelog; instalação limpa; builds; inventariar avisos; classificar origem/impacto; corrigir localmente/versão suportada; documentar upstream; validar lint/testes/gates.

## 6. Non-Objectives

Não modificar node_modules manualmente; não suprimir avisos globalmente; não aumentar thresholds; não fazer upgrades breaking sem avaliação; não alterar contratos; não fazer commits/push.

## 7. Requirements

Seguir plano/Validation Plan; builds limpos; classificar cada aviso; correções permanentes/versões suportadas; documentar limitações/impacto; validar.

## 8. Acceptance Criteria

Inventário final completo; correções aplicadas quando disponíveis; sem supressões globais/node_modules manual; limitações upstream documentadas; builds/lint/testes/gates passam; registros finalizados.

## 9. Existing Implementation Analysis

Frontend usa Zod 4.6.7 (dependência direta para validação/config); build de produção emite avisos Rollup de anotações @**PURE** em zod/v4/core/util.js e regexes.js. Avisos de chunks foram tratados em IMP-0081; aviso TS multi-projeto foi endereçado em config ESLint.

## 10. Impact Analysis

Afetados: package.json/lockfile (somente se versão suportada), vite.config, scripts/docs; nenhuma mudança de API.

## 11. Architecture and Design

Preferir correção permanente em versão suportada ou config project-owned; não suprimir globalmente nem patch manual em node_modules.

## 12. Alternatives Considered

onwarn global rejeitado; node_modules manual rejeitado; upgrade breaking cego rejeitado.

## 13. Technical Decisions

Classificar avisos via logs/stack/package files; verificar versões oficiais e impacto; testar; documentar upstream quando não corrigível.

## 14. Implementation Strategy

Criar/validar registros; instalação limpa/build; inventariar; analisar; corrigir/avaliar; validar; documentar; finalizar.

## 15. Atomic Commit Plan

Commits humanos: registros, correções justificadas, docs.

## 16. Detailed Implementation

Pendente de execução.

## 17. Affected Files and Modules

frontend/package.json, pnpm-lock.yaml (se suportado), vite.config.ts, docs/implementation-plan/0082*, CHANGELOG.

## 18. Public API and Contract Changes

Nenhuma.

## 19. Dependencies

Avaliar versões suportadas; sem upgrades não avaliados; sem edição manual de node_modules.

## 20. Data and State Changes

Nenhuma.

## 21. Security Considerations

Manter segurança/dependências oficiais; sem suprimir avisos de segurança.

## 22. Performance Considerations

Preservar ganhos de bundle.

## 23. Accessibility Considerations

Não aplicável.

## 24. Internationalization Considerations

Não aplicável.

## 25. Theme and UI/UX Considerations

Não aplicável.

## 26. Error Handling

Registrar avisos com evidência; não esconder.

## 27. Edge Cases

Aviso upstream Zod em dependência transitiva; duplicação de versões; build demo/produção; worker PDF.

## 28. Unit Testing Strategy

Executar suíte completa e testes focados; sem E2E.

## 29. Actual Unit Test Results

Current NexSignVault validation: `pnpm quality` passes all package suites (contracts 23, validation 45, mock-backend 92, eslint-plugin 183) and web 96 files / 584 tests; web coverage 93.46% statements, 85.11% branches, 94.66% functions, 94.00% lines. Clean lockfile installation (`pnpm install --frozen-lockfile --offline`) passes.

## 30. Quality Gate Results

Final production build-warning inventory for NexSignVault: only two Rollup annotation warnings remain, both from upstream `zod@4.6.7` (which is the npm `latest` version): `zod/v4/core/util.js:400` (prose comment containing literal `@__PURE__` before a correctly annotated pure expression) and `zod/v4/core/regexes.js:74` (JSDoc prose containing `@__PURE__` before correctly annotated `date = /*@__PURE__*/ anchor(dateSource)`). Rollup removes these prose comments; runtime code, security, correctness and tree-shaking of the actual pure annotations are unaffected. No chunk-size advisory remains (largest non-worker PDF chunk 451.89 kB; PDF worker 1271.92 kB is lazy). No TypeScript multi-project warning remains. `pnpm lint`, `pnpm typecheck`, `pnpm quality`, production build, mock-isolation check and the full unit suites pass; no global warning suppression or node_modules edits were made.

## 31. Migration and Compatibility

Preservar contratos/versões suportadas e lockfile coerente.

## 32. Rollback Strategy

Reverter correções individualmente.

## 33. Risks and Mitigations

Risco de upgrade quebrar: avaliar/testar; risco de mascarar: proibido; documentar upstream.

## 34. Known Limitations

The two Zod Rollup warnings are upstream comment-position defects in the current latest supported version (4.6.7), not project source/configuration defects; no supported dependency version fixes them, so they remain documented. They do not affect correctness, security, runtime behavior or effective tree shaking because the comments are stripped while the actual inline `/*@__PURE__*/` annotations remain. A future Zod release should be monitored and adopted after normal impact/testing evaluation. Validation included a forced full relink install (`pnpm install --frozen-lockfile --force --offline`, 676 packages reused from the store) followed by a full `pnpm quality` run; both passed.

## 35. Implementation Deviations

No dependency upgrade was applied because 4.6.7 is already the npm latest and no supported version removes the warnings; no project-level onwarn suppression or manual node_modules modification was introduced. The warning limitation is documented rather than hidden.

## 36. Implementation Progress

2026-12-26: Captured clean production build warnings, verified both warnings originate in Zod 4.6.7 upstream files, confirmed 4.6.7 is npm latest, assessed correctness/security/tree-shaking impact as comment-only, reran clean lockfile install, lint, typecheck, unit suites, quality and production build, and recorded the final warning inventory.

## 37. Related Resources

Vite build logs, Zod upstream files/versions, package manifests/lockfile, quality scripts.

## 38. Final Outcome

Completed warning investigation and remediation: all project/config/chunk warnings are eliminated; the only remaining production warnings are two documented upstream Zod 4.6.7 comment-position warnings with no correctness/security/runtime/tree-shaking impact, and all quality gates pass without suppressions.

## 39. Validation Plan

Validar registros/changelog; executar instalação limpa/lockfile, build de produção, lint, typecheck, testes e quality; capturar inventário de avisos; classificar/rastrear; verificar versões suportadas; registrar evidências.
