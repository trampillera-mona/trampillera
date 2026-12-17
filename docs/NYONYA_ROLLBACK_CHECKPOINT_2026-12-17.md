# NYONYA rollback checkpoint — 17 December 2026

## Protected production baseline

- Repository: `trampillera-mona/trampillera`
- Production branch at checkpoint: `main`
- Baseline commit: `8b3a0ebbf29eded1a6c5fa1a86ec4b174ff3f837`
- Render service: `trampillera`
- Render service ID: `srv-dc1g90cs728c73cc019g`
- Last confirmed live deployment before the visual refresh: `dep-dchv4elbedkc7389a5kg`
- Last confirmed live source commit: `8b3a0ebbf29eded1a6c5fa1a86ec4b174ff3f837`
- Protected Git branch: `nyonya-rollback-2026-12-17`

The protected branch is a source-code recovery point. The Render deployment is a separate runtime rollback artifact. Neither operation reverses database migrations or external side effects.

## Restore source

To restore the repository's production branch to this exact baseline, create a reviewed revert/restore commit from the protected branch or use a GitHub PR. Do not force-push `main`.

## Restore Render

Render Dashboard → service `trampillera` → Deploys → select the retained deployment corresponding to commit `8b3a0ebbf29eded1a6c5fa1a86ec4b174ff3f837` → Rollback.

A Render rollback redeploys an earlier application build; it does not rewind PostgreSQL or external state. Confirm compatibility before using it.

## Visual refresh

The new styling is isolated on branch `nyonya-visual-refresh` until reviewed. Production is not changed by this branch alone.
