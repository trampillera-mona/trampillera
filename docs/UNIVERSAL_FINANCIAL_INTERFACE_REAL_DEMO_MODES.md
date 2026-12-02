# Universal Financial Interface — REAL / DEMO operating contract

TRAMPILLERA Universal Financial Interface unifies Commerce Studio, MBFC, PAY LAB, Wallet Center, Personal Vault, Network & Service Catalog and Security Center in one workspace.

## Independent controls
- **REAL / DEMO** selects the data plane and allowed actions.
- **BEGINNER / ADVANCED / PROFESSIONAL** selects interface density only. Professional never implies production connectivity.

## DEMO
DEMO uses a browser-local namespace separate from REAL. It may create illustrative wallets, local journal entries and simulated scenarios. Every generated result remains DEMO or SIMULATED. Demo balances are not assets, revenue, liabilities, settlement or redeemable value.

## REAL
REAL is the production data plane. Until a verified server-side adapter and authorization boundary exist, it is forced read-only. Demo data is stored in a separate namespace and is not presented as real balances. No transaction signing, sending, payment acceptance or provider credentials are exposed. Missing integrations remain NOT CONNECTED / UNVERIFIED. The current client-side mode switch is a presentation and local data-isolation guard, not a security boundary; future real operations require server-side authorization, idempotency, provider verification, immutable audit evidence and explicit human confirmation.

## Ownership boundaries
- **Commerce Studio:** products, catalogues, sellers, orders and licences.
- **MBFC:** independent partner-facing financial digital twin for virtual balances, scenario modelling, fee/revenue allocation and analytics. It does not hold funds or claim to be a bank.
- **TRAMPILLERA PAY LAB:** checkout and transaction integration test layer; provider adapters, event handling, verification and idempotency. Current state remains isolated test-only.
- **Wallet Center / Personal Vault:** personal wallet metadata, watch-only connections and future self-custody integration. Personal keys and business operations remain separate.
- **Network & Service Catalog:** networks, protocols, wallet types and providers are distinct registry entities.
- **Security Center:** permissions, secrets boundary, confirmation policy, audit and connector health.

## Commerce lifecycle
Product → cart → order draft → checkout intent → provider/network event → verification → ledger posting → MBFC allocation/report. A draft, pending event, callback or simulation is not a paid order. PAID is reserved for verified provider settlement evidence.

## Current delivery boundary
This change adds REAL / DEMO selection and separate browser storage namespaces to the existing isolated workspace route. REAL is read-only because there are no verified production adapters. DEMO is the only mode where local sandbox mutations are permitted, subject to the read-only preference. It does not activate real payments, wallets, custody or banking services.
