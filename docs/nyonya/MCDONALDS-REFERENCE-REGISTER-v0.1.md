# NYONYA — PUBLIC INDUSTRY REFERENCE REGISTER v0.1

**Purpose:** Record public sources used to inform the NYONYA Staff Tablet operating model.  
**Status:** Research notes / design inputs only.  
**Important:** These sources do not establish access to McDonald's internal systems, proprietary specifications, confidential workflows, or a commercial relationship. NYONYA is not affiliated with or endorsed by McDonald's.

## 1. McDonald's > NEXT / Restaurant > NEXT

**Source:** McDonald's corporate FAQ, “What is McDonald's > NEXT?”  
**URL:** https://corporate.mcdonalds.com/corpmcd/our-stories/article/what-is-mcdonalds-next.html  
**Published:** 23 September 2026 (as displayed by source; checked 19 December 2026).

Publicly described themes include simplifying operations, modernising restaurant design, restaurant productivity, AI-enabled restaurant operating capabilities, voice ordering, inventory automation, order accuracy and predictive maintenance.

**NYONYA design implications**
- Keep routine work simple and make exceptions visible.
- Treat inventory, equipment and order accuracy as connected operational concerns, not unrelated admin pages.
- Do not claim AI, sensors or predictive maintenance until an actual provider/device integration exists.
- Avoid using productivity claims from another chain as NYONYA targets.

## 2. McDonald's Investor Day 2026 — restaurant operating model

**Source:** Investor Day 2026 transcript (third-party transcript of public investor presentation).  
**URL:** https://stockanalysis.com/stocks/mcd/transcripts/746101-investor-day-2026/  
**Checked:** 19 December 2026.

The transcript describes restaurant layout and workflow changes, production/assembly stations, beverage cells, delivery lockers, an AI-enabled restaurant operating system, connected equipment, automated inventory and order accuracy tools.

**NYONYA design implications**
- Model work by station and handoff, not merely by department.
- Keep production routing configurable by branch.
- Track equipment incidents separately from food tickets.
- Add a final accuracy checkpoint before an order is released.
- Use real restaurant observation to validate whether the proposed station model fits the physical kitchen.

## 3. Speedee Labs — testing and operational research

**Source:** McDonald's corporate story, “Speedee Labs: Where McDonald's Innovation Comes to Life.”  
**URL:** https://corporate.mcdonalds.com/corpmcd/our-stories/article/speedee-labs-where-mcdonalds-innovation-comes-to-life.html  
**Published:** 20 November 2025.

The public story describes a configurable restaurant / drive-through simulation and prototyping environment used to test layouts, equipment, processes, menus and technology with restaurant teams.

**NYONYA design implications**
- Test the Staff Tablet with realistic role-play and scripted orders before connecting live operations.
- Include rush periods, missing items, allergy escalation, stock-outs, delayed stations, network loss and shift handover in test scenarios.
- Observe staff completing tasks; do not validate only by reviewing screenshots.
- Collect crew feedback and iterate before wider rollout.

## 4. McDonald's Technical Blog — crew experience and order flow

**Source:** McDonald's Global Technology, “Revolutionizing Quick Service Restaurants (QSR): How McDonald's is defining the future of convenience.”  
**URL:** https://medium.com/mcdonalds-technical-blog/revolutionizing-quick-service-restaurants-qsr-how-mcdonalds-is-defining-the-future-of-826708f0062d  
**Checked:** 19 December 2026.

The public article discusses order injection timing, preparation closer to pickup, digital order channels and reducing friction for restaurant teams.

**NYONYA design implications**
- Consider fulfilment channel and guest arrival/check-in state when deciding when to release production work.
- Avoid preparing too early and holding food without an explicit rule.
- Keep the customer-facing order state and kitchen production state connected but distinct.
- A mobile/QR order does not automatically mean the guest has arrived.

## 5. Public case study — digital ordering and job design

**Source:** Enterprise Singapore, Food Services Industry Transformation / public report, McDonald's case study.  
**URL:** https://www.enterprisesg.gov.sg/-/media/esg/files/industries/food-services/food-services-jtm_public-report.pdf#page=58  
**Published:** approximately 2022 (report date should be confirmed from the PDF cover before formal citation).

The report describes mobile ordering and payment, dine-in table service or pickup choices, and the relationship between digital ordering and front-of-house work.

**NYONYA design implications**
- Guest digital ordering changes staff workload and task allocation; it does not remove the need for a coordinated staff workspace.
- Keep table delivery, takeaway and pickup as distinct fulfilment channels.
- Design staffing around the actual channel mix and branch layout.

## 6. McDonald's Technical Blog — order-taking UX research

**Source:** McDonald's Global Technology, “From Concept to Restaurant Pilot in Under a Year.”  
**URL:** https://medium.com/mcdonalds-technical-blog/from-concept-to-restaurant-pilot-in-under-a-year-028f049dbbbe  
**Checked:** 19 December 2026.

The article describes research and prototype iteration to reduce cognitive load for order takers, including easier item discovery, clearer customisation and review before completion.

**NYONYA design implications**
- Keep item search and modifiers consistent.
- Show a clear review step before order submission.
- Design for new and experienced employees, not only expert users.
- Use staff observation and feedback to validate screen flow.

## 7. Reference-to-feature traceability

| Reference insight | NYONYA artifact / feature |
|---|---|
| Simplified restaurant operations | Role-first home screen and My Work queue |
| Multi-station production and assembly | Configurable station routing and parent order |
| Order accuracy before handoff | Pass & Expo accuracy checklist |
| Inventory and equipment visibility | Future Availability, Inventory and Incident modules |
| Digital order timing | Channel-aware fulfilment and explicit guest arrival state |
| Crew cognitive-load reduction | Clear verbs, large touch targets, review-before-submit |
| Realistic prototyping | Phase 0 scenarios and test-shift acceptance |
| Connected operating model | Shared order timeline and auditable events |

## 8. Research limitations and guardrails

- Public descriptions are high-level and may refer to selected markets, pilots or planned deployments.
- McDonald's practices vary by country, restaurant format, franchisee, equipment and operating model.
- Public material does not disclose a complete technical architecture or all station-level procedures.
- Third-party articles may simplify or infer operational details; primary corporate sources take precedence.
- Do not copy trademarks, logos, visual identity, proprietary software, confidential documents or protected interface assets.
- Do not represent public research as a partnership, endorsement, benchmark certification or direct access.
- All NYONYA process decisions must be validated against its menu, kitchen layout, local food-safety law, staffing model, POS/payment requirements and actual pilot observations.

## 9. Follow-up research

Before implementation, collect NYONYA-specific answers for:
1. Branch service model and order channels.
2. Real kitchen station map and menu-to-station routing.
3. Staff roles, permissions and shift handover.
4. Food-safety and allergen escalation procedure.
5. POS, payment, printer and display compatibility.
6. Local fiscalisation, tax and data-protection requirements.
7. Network coverage and offline tolerance.
8. Staff device availability and screen sizes.

No live integration is implied by this reference register.
