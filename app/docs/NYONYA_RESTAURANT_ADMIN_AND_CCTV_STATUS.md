# NYONYA Restaurant — Admin and CCTV implementation status

Implemented: administration route, eight internal/external camera channel placeholders, operator tool categories, integration status matrix, local-only event note panel, noindex/nofollow and guest-workspace navigation. Added a lightweight local Peranakan heritage SVG header illustration.

Not live: authentication, MFA, server-side RBAC, audit persistence, NVR/VMS feeds, camera playback/PTZ, POS/KDS, reservation inventory, payment gateway, delivery, WhatsApp/SMS, loyalty, CMS schema validation, TMS/ICU workflow, PostgreSQL/Redis/webhook outbox, verified branch details and approved menu/allergen records.

CCTV prerequisites: never embed RTSP credentials in public HTML; use a private NVR/VMS or authenticated gateway, short-lived scoped tokens, server-side role checks, MFA, view/export audit, download restrictions, retention/deletion rules, privacy signage and no cameras in private spaces. Follow applicable Malaysian privacy and employment requirements. The static admin page is a prototype, not a security boundary.

Status: CONCEPT / PROTOTYPE only. No real camera or restaurant integration is connected.