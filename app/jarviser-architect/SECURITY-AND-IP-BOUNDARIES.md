# JARVISER — Security and Intellectual Property Boundaries

## Objective

Protect TRAMPILLERA's source code, operational secrets, client information, and reusable JARVISER skill definitions while allowing controlled delegation to client instances.

## Practical protection layers

1. **Repository access:** keep proprietary repositories private where possible; grant collaborators the minimum role and repository access needed; periodically review access and revoke it when no longer required.
2. **Separation:** keep reusable core logic and skill specifications separate from client profiles, client assets, and deployment secrets.
3. **Secret management:** use deployment environment secrets or a dedicated secret manager. Never commit API keys, passwords, access tokens, signing keys, or client credentials.
4. **Instance isolation:** each client instance receives only its assigned skills, knowledge, tools, and permissions. Do not distribute the full core or unrelated client data.
5. **Version history:** use protected branches, pull requests, reviewable commits, release tags, and audit history. Preserve known-good recovery points.
6. **Distribution control:** provide a client with the agreed instance package and interface, not unrestricted access to the central repository or other tenants.
7. **Provenance:** maintain authorship, copyright notices, license terms, version identifiers, and a record of what was delivered to each client.
8. **Operational monitoring:** record sensitive administrative actions and unusual access; avoid storing secret values in logs.

## Limits

No technical arrangement can guarantee that code or know-how will never be copied by someone who is authorized to see it. Private repositories, access controls, contracts, licensing, separation, and audit trails reduce exposure and improve the ability to detect and respond to misuse; they do not make theft impossible.

## Delegation rule

A JARVISER instance is a scoped derivative deployment, not an unrestricted clone of the central core. It receives only the approved skill packages and client-specific configuration. Updates are versioned and delivered deliberately; client-local changes do not silently flow back into shared core knowledge.

## Recovery rule

Every promoted skill or policy version must have an identifiable prior version and a documented rollback path. No automatic learning process may directly rewrite the central core or its access controls.
