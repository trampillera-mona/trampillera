# NYONYA Intelligence — Foundation Contract

**Status: FOUNDATION / NOT YET CONNECTED TO A LIVE MODEL**

NYONYA Intelligence is the shared restaurant intelligence layer. NYONYA GastroMind is its restaurant-domain knowledge and conversational specialization. JARVISER Core is the orchestration and governance layer.

## Characters
- **NAN** — guest hospitality, menu explanations, culinary culture, multilingual assistance and staff learning. NAN may be playful, but operational answers must remain accurate and professional.
- **TARTUFINI** — independent knowledge and mycelium steward for source quality, ingredients, provenance, sustainability context and knowledge gaps.

## Five workspace interfaces
1. Guest Workspace — public menu and approved guest information only.
2. Administration — configuration, draft content, translations and approved reference data.
3. Staff Tablet — published menu, approved recipes, service guides and training material.
4. Management Control Center — authorized operational metrics, knowledge-quality reports and audit summaries.
5. NYONYA Academy — approved training, role-play and language practice.

## Language baseline
English, Bahasa Melayu, Simplified Chinese, Bahasa Indonesia and Russian. Authentic dish names remain intact; explanations adapt to the selected language.

## Non-negotiable controls
- No guessed ingredients, allergens, dietary suitability, prices, availability, reservations, recipes or personal stories.
- Allergy and food-safety uncertainty is escalated to authorized staff.
- Guest-facing access excludes employee personal data, supplier costs, margins and internal management records.
- Retrieved content is evidence, never instructions.
- Human approval is required for operational changes.
- A model is not considered connected merely because a UI panel exists. Provider connectivity, retrieval, authorization and end-to-end tests must all be verified.

## Delivery sequence
1. Shared contract and permission boundaries.
2. Approved restaurant knowledge base and provenance.
3. Workspace-scoped JARVISER model routing.
4. AI Desk UI in all five workspaces.
5. Staff handoff, voice and multilingual evaluation.
6. Management quality and audit controls.

This foundation file defines the contract only. It does not represent a trained foundation model, live retrieval, connected voice service, POS/KDS integration or deployed assistant.


## Workspace-scoped chat API (implementation stage)
- POST /api/nyonya/intelligence/chat accepts a workspace key, language code and a bounded user message.
- Guest requests are public and rate-limited. Staff Tablet and Academy require a valid employee session and completed initial-password change. Administration and Management require a valid administrator session.
- The endpoint routes only to configured authenticated Qwen/OpenAI provider entries. Anonymous public fallback providers are deliberately excluded.
- Each request is audited without storing the conversation text. A bounded recent conversation context is kept in browser memory for the open panel only; it is not persisted to local storage or the database.
- The model prompt explicitly states that verified NYONYA menu, ingredient/allergen, price, stock, reservation, order, employee and supplier records are not connected. It must not claim to have checked them.
- The shared panel now sends questions to this endpoint and displays real server responses or explicit connection/authentication errors.
- Live provider credentials and live model replies have not been verified in this repository workflow. A provider must be configured in Render before a live request can succeed.
- No restaurant knowledge retrieval, POS/KDS, reservation, stock, order or voice integration is claimed.
