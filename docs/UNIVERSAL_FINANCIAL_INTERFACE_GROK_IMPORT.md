# Universal Financial Interface — Grok workspace import

## Purpose

This branch introduces a safe, static foundation page for the TRAMPILLERA Universal Financial Interface at `/financial-workspace/`. It is intentionally isolated from the existing production portal, Commerce Desk, MBFC and PAY LAB.

## Source archive reviewed

The supplied Grok Build archive contains a separate TanStack Start / React / Vite application. Its main areas include:

- `src/components/os/`: multi-window shell, window layer, command palette and module registry.
- `src/components/os/modules/`: desk, wallets, networks, catalog, finance, payments, commerce, MBFC, PAY LAB and security modules.
- `src/lib/finance/`: catalog, local store, layout, money formatting and types.
- `src/lib/auth/` and `src/lib/app-data/`: auth and app-data integration scaffolding.
- `package.json`: React 19, TanStack Start/Router, Vite, Zustand, PGlite, Better Auth and related dependencies.
- `vite.config.ts`: Vercel/Nitro deployment assumptions.

## Compatibility findings

The existing TRAMPILLERA Render application is a Node 22+ Express application served from `app/server.js`, with static assets under `app/public/` and a Docker deployment. The Grok workspace is a separate application with a different runtime, router, auth model, database lifecycle and deployment target. Copying its root configuration or dependencies into the production app would risk breaking the existing service.

The archive also describes local persisted demo state and catalogs; it does not establish live blockchain wallet signing, provider settlement or verified live balances. No private keys, seed phrases, API secrets or user financial data are imported.

## Foundation page

The page at `app/public/financial-workspace/index.html` is a first integration checkpoint. The companion `os.js` adapts the behavior of the supplied Grok `WindowLayer` and `Frame` model to the existing static Express application: draggable and resizable module windows, focus/z-order, minimize, maximize/restore, close/reopen through a dock, three workspace presets, a command palette (`Ctrl/Cmd+K` or `/`), and local layout persistence. The six current page panels are the initial window modules. The page also provides wallet categories, a network catalog, service catalog and links to existing TRAMPILLERA modules. Every connection is explicitly marked as unconfigured or not connected. The page does not create transactions, claim balances, store secrets or call payment providers. This is a behavior-level adaptation, not a direct React component port.

## Planned integration sequence

1. Preserve this foundation as a standalone route.
2. Port the Grok multi-window UI selectively into the existing Express-served application, without importing its Vercel/Nitro configuration.
3. Add server-side session and authorization boundaries before per-user financial data.
4. Add a provider registry and read-only adapters first.
5. Connect PAY LAB only through its existing isolated service boundary.
6. Add real transaction signing or custody only after a separate security and legal design review.

## Verification status

This checkpoint is source-reviewed and statically served by the existing Express static middleware. It has not yet been built or deployed on Render. No production service, database schema, environment variable or PAY LAB code is changed by this foundation page.
