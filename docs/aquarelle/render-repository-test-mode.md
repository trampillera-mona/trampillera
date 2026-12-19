# AQUARELLE Repository Test Mode

This branch is based directly on the Render service's current source branch
(`feat/aquarelle-louis-atelje-integration`) and adds only the repository module,
its fake-pool unit tests, and an npm test script.

## Safety

- Tests use an in-memory fake pool; they do not open a network connection.
- No `DATABASE_URL` or `AQUARELLE_DATABASE_URL` is read by the tests.
- No migration, database, model provider, compute node, media upload, or spend is invoked.
- The service start command and application routes are unchanged.
- The repository module is not imported by the live server startup path.

## Run

From the repository's `app/` directory:

```sh
npm run test:aquarelle-repository
```

For a Render build-stage test, the build command may append
`&& npm run test:aquarelle-repository` after dependency installation.
The service's configured branch/build command must be changed deliberately in
the Render Dashboard; this branch is not auto-deployed.
