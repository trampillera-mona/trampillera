# NYONYA Academy & Careers — Portal Preview v0.1

**Public path:** `/nyonya/academy/`  
**Source:** `app/public/nyonya/academy/index.html`  
**Status:** STATIC FRONTEND PREVIEW / NOT LIVE IN PRODUCTION / NO BACKEND  
**Branch:** `feature/nyonya-staff-tablet-operations-v0.1`

## Delivered interface

- Standalone Academy & Careers landing portal.
- Responsive desktop and mobile layout.
- Peranakan courtyard hero image reuses the existing restaurant asset.
- Career exploration cards: Host & Reception, Guest Service, Kitchen Team, Bar & Beverage, Pass & Runner, Shift Management.
- Role preview dialogs describing indicative duties and realities.
- Candidate journey from discovery through decision, interview, written offer, legally compliant paid practical stage and onboarding.
- Academy foundation course catalogue covering heritage, hospitality, teamwork, food safety awareness, allergens, workplace safety and digital tools.
- Explanations of manager conversations and employee ambassador sessions.
- Candidate question preparation dialog.
- Demonstration interest form that does not submit or store personal data.
- Day/night theme toggle.
- Links to Guest Workspace and Staff Tablet.

## Explicitly not implemented

- Candidate account creation, authentication or profile storage.
- Application submission or vacancy database.
- Course player, quizzes, progress, certificates or LMS.
- Manager calendars, video meetings, staff ambassador messaging or chat.
- E-signature, HRIS, payroll, scheduling or employment contracts.
- Paid practical assessment scheduling or payment.
- Candidate notifications, document upload or recruitment analytics.

The demo form is local UI only. It does not send data to a server. Do not enter sensitive personal information.

## Route verification

The application serves the public directory through Express static middleware with `index.html` as the directory index. Therefore `/nyonya/academy/` resolves to the new file after the branch is deployed. This is a source-level route assessment, not a live HTTP/browser verification.

## Employment and safety guardrails

- Career cards are not active vacancies unless branch-approved vacancy records exist.
- Pre-learning is introductory and does not replace legally required paid training or accredited food-handler qualifications.
- Productive trial work must not begin until the legal employment mechanism, written terms, pay, insurance/social contributions, supervision, safety induction and assessment criteria are confirmed for the relevant country.
- Candidate learning completion is not a job offer or professional qualification.
- Hiring decisions remain human and job-related.
- Candidate records must be segregated from guest/order data and protected by role-based access.

## Deployment boundary

This change adds one public static HTML file and this documentation file. It does not alter server routes, database schema, authentication, current Guest Workspace, Admin Workspace, Staff Tablet, or any other platform module. No Render deployment has been performed.
