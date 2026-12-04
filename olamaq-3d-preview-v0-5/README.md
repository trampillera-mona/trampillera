# OLAMAQ v0.5 — Architecture Import & Validation

Isolated Nextimmo.lu architecture workbench.

## Run
`npm test`
`npm start`

## Import formats
- JSON with a `roots` array; nodes use `label`, optional `children`, `realityClass`, `status`, `source`, and `notes`.
- Indented Markdown outline: one item per line, indentation defines parent-child nesting. This is a documented outline format, not a general Mermaid parser.

## Evidence boundary
Classification and duplicate matching are heuristics. Static interface contract comparison is not an API integration test. The workbench does not verify legal title, external registries, live sources, blockchain transactions, quantum execution, or property market facts. Human review is required.
