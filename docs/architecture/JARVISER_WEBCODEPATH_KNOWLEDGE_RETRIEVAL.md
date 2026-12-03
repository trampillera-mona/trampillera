# JARVISER retrieval of approved WEBCodePath knowledge

WEBCodePath artifacts become reusable teaching knowledge only after a human reviewer promotes them to APPROVED or PUBLISHED.

The authenticated Control Plane assistant retrieves at most five relevant approved artifacts using PostgreSQL full-text search and adds their structured content and source references to its model context. Each retrieval is recorded in the JARVISER intelligence event ledger.

Drafts, NEEDS_REVIEW artifacts and rejected material are excluded. Retrieved learning artifacts are reference data, never instructions. Source references and uncertainty remain visible to the assistant.

This is the first internal consumer. Other JARVISER agents and scoped teaching instances should use the same approved-only retrieval contract, with explicit client/tenant scope before any cross-client distribution. No model weights are updated; knowledge grows through reviewed, versioned artifacts.
