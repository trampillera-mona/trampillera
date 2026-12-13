# LUXIMMO 12-language rollout — implementation status

## Scope

The target locale set is:
- en — English (source language)
- fr — French
- de — German
- nl — Dutch
- lb — Luxembourgish
- ru — Russian
- uk — Ukrainian
- sr — Serbian
- es — Spanish
- it — Italian
- pt — Portuguese
- ar — Arabic

## Implemented in this branch

- Added `app/public/luximmo/luximmo-i18n.js`, a shared, local-only language core.
- Added a persistent locale selector and browser-language detection.
- Sets the document `lang` attribute and switches to RTL for Arabic.
- Exposes `window.LUXIMMO_I18N.setLocale(code)` and `window.LUXIMMO_I18N.audit()`.
- Loaded the shared module on:
  - `index.html`
  - `discover.html`
  - `market.html`
  - `property.html`
  - `services.html`
  - `spatial.html`
  - `workspace.html`
  - `global-assets/index.html`

## Important coverage qualification

This is the first shared localization layer, not a claim that every sentence and every generated value on every page is fully translated. The current catalog covers shared navigation, common property actions, core property categories, and several major page headings/tools. Remaining work includes exhaustive page-by-page copy coverage, dynamic status and event messages, validation/error strings, generated property cards, metadata, form help, currency/date/number locale formatting, and full Arabic layout review.

Unknown strings intentionally remain in their source language rather than being replaced with invented translations. Use `window.LUXIMMO_I18N.audit()` after selecting a locale to enumerate unmapped visible text nodes. A locale must not be labelled production-complete until the audit is clean for every supported route and interactive state, followed by human linguistic review.

## Safety and deployment

- Work is isolated on `feat/luximmo-12-language-core`.
- No production service, domain, database, environment variable, or deployment was changed.
- Browser-level visual and interaction verification is still required before merge or release.
