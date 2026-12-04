# LUXIMMO Access Control Matrix

Access is deny-by-default. Every non-public operation must be authenticated, tenant-scoped, permission-checked and audited. The first release exposes source configuration and sync operations only through the existing administrator session.

| Role | Data scope | Allowed capabilities | Restricted actions |
|---|---|---|---|
| Platform Admin | Global | Manage sources, secrets, roles, orchestration, audits, approve publication | No silent bypass of legal/rights review |
| Data Steward | Assigned tenant | Review sources, run sync, inspect records, approve evidence and media rights | Cannot manage platform secrets or cross-tenant data |
| Agency Manager | Own agency tenant | Create/update listings, assign agents, submit records for review, manage team | Cannot mark independently verified without evidence |
| Agent | Assigned records | Draft/update assigned listings, upload media, manage assigned leads | Cannot publish or view other agency tenants |
| Customer | Public + own account | Read published/approved listings, save own searches, submit own enquiries | No draft listings, CRM, other users or raw feeds |
| Market Analyst | Assigned tenant | Read market/spatial data, prepare reports | No private client data or listing PII |
| Media Editor | Assigned tenant | Manage media and rights evidence | Cannot approve property title or legal claims |
| JARVISER REALTOR | Explicitly granted read-only scope | Retrieve approved knowledge, published listings, approved market/spatial observations | No write, publish, client contact, secrets, or cross-tenant access |
| System Integrator | Explicit integration scope | Run allowlisted connectors and scheduled jobs | No unrestricted SQL, arbitrary URL fetching, or user impersonation |

## Identity mapping
- Platform Admin: existing requireAdmin session.
- Employee roles: existing employee identity plus luximmo_user_role_assignments.
- Agency users and customers: future identity provider integration; no public account access is implied by this schema.
- JARVISER: service identity with explicit tenant and read-only grants.

## Mandatory controls
1. Tenant key on all business records and tenant-scoped queries.
2. Least privilege, no implicit role inheritance.
3. Server-side authorization; hiding UI controls is not security.
4. Secrets only in Render Environment Variables.
5. Audit syncs, data changes, review decisions and publication.
6. Require human approval for publishing, outreach, rights decisions and consequential actions.
7. Public APIs return only published records whose verification and rights states meet policy.
8. The initial API routes are administrator-only; other roles are policy definitions, not yet provisioned identities.
