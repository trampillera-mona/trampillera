# Engineering workflow and evidence gates

## Intake

A work item starts with a problem statement, not a fashionable technology choice. RIMA records the use case, constraints, alternatives and evidence sources.

## Review gates

| Gate | Required evidence | Responsible role |
|---|---|---|
| Discovery | Canonical upstream source and project identity | RIMA |
| License | License, notices, dependency and asset inventory | Maintainer + legal review if needed |
| Architecture | Fit, threat model, data flow and rollback plan | JARVISER coordinates; maintainer decides |
| Prototype | Isolated implementation and reproducible setup | OLAMAQ / engineering |
| Test | Actual commands, environment, outputs and known failures | Engineering |
| Security | Secrets scan, dependency review, data-handling review | Maintainer / security reviewer |
| Release | Version, changelog, SBOM, license notices, approval | Maintainer |
| Upstream | Contribution guide, required sign-off, PR link and upstream response | Named contributor |

## Evidence vocabulary

- **PLANNED:** described, not implemented.
- **IN_PROGRESS:** work has started; no completion claim.
- **IMPLEMENTED:** code or documentation exists in a named commit.
- **TESTED:** stated tests were executed; include results and environment.
- **DEPLOYED:** exact commit is running in a named environment.
- **VERIFIED:** expected behavior was independently checked against stated acceptance criteria.
- **UPSTREAM_SUBMITTED:** contribution submitted to the upstream project.
- **UPSTREAM_ACCEPTED:** upstream maintainers accepted or merged it.

These states are not interchangeable. A green build does not prove production behavior; a deployed service does not prove every endpoint works.

## Release record

Every public release should record:
- version and commit;
- source repository and license;
- SBOM and notices;
- test report and environment;
- known limitations;
- security contact and disclosure route;
- maintainer approval;
- artifact checksum and publication destination.

## Automation boundaries

Automation may:
- scan dependency manifests;
- propose upgrades;
- generate SBOMs;
- run tests and static checks;
- prepare release notes and contribution drafts;
- create review requests.

Automation must not, without explicit maintainer approval:
- publish a release;
- submit an upstream PR under a human's identity;
- accept a CLA or legal agreement;
- change production dependencies;
- expose private code or data;
- spend money, provision external compute or change billing policy.

## Initial acceptance criteria

The Open Technology Lab foundation is considered documented when:
- the mission, roles and workstreams are recorded;
- licensing and contribution boundaries are explicit;
- technology candidates are marked as candidates, not integrations;
- evidence states are defined;
- TOCE remains dry-run and spend-disabled;
- no existing production service is changed by this documentation work.
