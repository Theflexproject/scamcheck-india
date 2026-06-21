# Analytical Extraction and Validation Report for ScamCheck India Product Description

## Executive summary

The supplied document is not an end-user specification or a legal memo. It is a short, versioned foundation note for a proposed India-focused, web-first scam-checking product, working-titled **ScamCheck India**, with a strong emphasis on **pre-transaction risk checking**, **India-specific fraud patterns**, **fact-based verification**, and **conservative legal framing**. Its core thesis is that prevention matters more than post-fraud recovery, so the product should help users **check before acting**, not promise certainty after the fact. fileciteturn0file0

Structurally, the document is clear and internally coherent. It defines the product problem, proposed solution, pipeline, MVP scope, legal posture, monetization path, stack, and open product decisions. Its most important strategic idea is that the defensible moat is **not the AI verdict alone**, but the combination of AI pattern detection, **India-native payment/business verification**, and a **compounding scam database**. fileciteturn0file0

The strongest externally validated parts of the document are its reliance on official Indian remediation and reporting infrastructure. Current official sources confirm that the National Cyber Crime Reporting Portal supports complaint registration for financial fraud and other cybercrime, includes suspect-search and suspect-reporting functions, and is managed under the Ministry of Home Affairs. Official sources also confirm that Sanchar Saathi and its **Chakshu** facility exist under the Department of Telecommunications for reporting suspected fraud communications, and that people who have **already lost money** should be directed to `1930` or the NCRP portal rather than Chakshu. RBI’s official Complaint Management System also confirms the continued existence of the **Reserve Bank – Integrated Ombudsman Scheme, 2021** and related complaint pathways. citeturn2view0turn21view2turn23view0turn23view2turn12view0turn12view1turn27view0

The least-supported parts of the document are the **market-size and recovery-rate claim** (“tens of thousands of crores” and “~6% recovery”), the implied availability/scope of some verification capabilities via named vendors, and the statement about **Feb 2026 NPCI UPI-Collect deprecation** as a current basis for UPI-VPA validation logic. Those items are directionally plausible, but in this research pass they were not fully verifiable from directly accessible primary documents, so they should be treated as **unconfirmed dependencies** rather than settled facts. fileciteturn0file0 citeturn16news2turn14news1turn4news3

No raster images, scanned tables, or embedded charts were present in the supplied Markdown file. The only “visual” in the source is a text-based pipeline diagram, so **OCR extraction from the source document itself was not required and produced no additional text**. However, official NCRP guidance PDFs were reviewed in parsed-text form; screenshot attempts timed out, which limits visual verification of those PDFs. fileciteturn0file0 citeturn25view0turn27view0turn26view0turn28view0

## Document profile and detailed extractions

The source is a **Markdown product description**, labeled **v0.1**, explicitly presented as a **foundation document** and **working title**, with open naming and scope decisions still unresolved. It is therefore best read as a strategic product brief, not a finalized requirements document. fileciteturn0file0

All extraction tables in this section are drawn from the supplied document itself unless otherwise noted. Extraction confidence is **High** when the item is a literal or very close paraphrase of the source text. fileciteturn0file0

| Field | Extraction | Notes | Extraction confidence |
|---|---|---|---|
| Document title | *ScamCheck India — Product Description* | Working title only | High |
| Version | `v0.1` | Early-stage draft | High |
| Document purpose | Foundation doc describing what is being built, how it works, and safety rules | Paired with a separate research document | High |
| Product category | Web-based “Is this legit?” checker for India | Focused on scammers, suspicious communications, and transaction risk | High |
| Primary product posture | Decision-support, not guarantee | Repeatedly framed conservatively | High |
| Geography | India | India-specific fraud patterns and official workflows | High |
| Launch languages | English and Hindi | Regional languages later | High |
| Source format | Native text Markdown | No embedded raster visuals | High |

| Entity type | Distinct entities extracted | Notes | Extraction confidence |
|---|---|---|---|
| People | **None explicitly named in the document** | No personal names appear in the source text | High |
| Organizations and institutions | RBI, NPCI, I4C, DoT, NCRP, banks, NBFCs | Some are shorthand references to official institutions or sectors | High |
| Products, platforms, and systems | ScamCheck India, UPI, Next.js, Supabase, Postgres, Drizzle, Claude API, OCR.space, Google Vision, Google Safe Browsing, VirusTotal, URLScan.io, PhishTank, URLhaus, Razorpay, Cashfree, Vercel, Truecaller, Sanchar Saathi, Chakshu | Mix of internal product, external vendors, and official/reporting platforms | High |
| Places | India | No subnational places are named in the document body | High |
| Scam-type entities | digital arrest, fake job, fake loan app, KYC scam, UPI/QR scam, fake delivery, electricity-bill scam, matrimony scam, rental/PG scam, fake e-commerce, lottery, sextortion | Used as taxonomy seeds for the future research doc | High |
| Legal/regulatory entities | DPDP Act 2023, IT Act, BNS, ombudsman mechanism, cyber FIR | The document asks for legal grounding, but does not fully define each item | High |

| Fact ID | Structured fact extracted from the document | Notes | Extraction confidence |
|---|---|---|---|
| F1 | The product lets users submit suspicious text, screenshots, links, phone numbers, UPI IDs, or job/offer details | Multi-modal, but v1 narrows scope | High |
| F2 | The system returns a risk verdict, reasons, and next-step guidance | Output is explanation-first, not score-only | High |
| F3 | The differentiated layer is “real fact-verification” for India-specific identifiers | Presented as the moat | High |
| F4 | The pipeline is: input → OCR if image → AI analysis → link checks if applicable → payment/business verification if applicable → own scam DB matching → verdict → anonymized logging | Core operating model | High |
| F5 | Verdicts must never state that a named real business/person is “a scam” as fact | Central defamation-safe design principle | High |
| F6 | The product must avoid false “Safe” outputs and prefer “Could Not Verify” when uncertain | Central risk-calibration rule | High |
| F7 | The response module should point users to official channels rather than improvised legal guidance | Important compliance choice | High |
| F8 | Monetization path is free basic check → paid deep check/monthly pass → later B2B/API | Implies consumer wedge, enterprise expansion later | High |
| F9 | MVP includes text, screenshot, and link input; UPI/payment verification is deferred to `v1.1` | Notably, the alleged moat is partly deferred | High |
| F10 | The document explicitly requests a companion research doc covering scam taxonomy, official remediation flows, legal grounding, data sources, and compliance | This report is that bridge artifact | High |

| Date or time reference | Extracted value | Context | Extraction confidence |
|---|---|---|---|
| Version marker | `v0.1` | Document maturity | High |
| Regulatory reference | 2023 | DPDP Act 2023 | High |
| Regulatory reference | Nov 2025 | Claimed timing of final DPDP rules notification | High as extraction; validation addressed later |
| Product roadmap marker | `v1` | Initial MVP | High |
| Product roadmap marker | `v1.1` | Fast-follow verification layer | High |
| External dependency marker | Feb 2026 | NPCI UPI-Collect deprecation cited as research dependency | High as extraction; validation addressed later |
| Time window | “golden hour” | Implied fund-freeze urgency after payment | High |
| Pre-launch task | one paid legal consult | Explicit action before public launch | High |

| Numeric or quantitative datum | Value | Meaning | Extraction confidence |
|---|---|---|---|
| Claimed recovery rate | `~6%` | Recovery after scams claimed to be near-zero | High as extraction; validation low |
| Helpline number | `1930` | Immediate post-payment reporting guidance | High |
| Launch languages | `2` | English + Hindi | High |
| Output components | `3` | Verdict, reasons, next steps | High |
| Moat components | `3` | India-native intelligence, fact-verification, compounding DB | High |
| Pricing symbol | `₹` | Paid deep-check/monthly pass envisioned, amount unspecified | High |

| Acronym or shorthand | Meaning in document context | Notes | Extraction confidence |
|---|---|---|---|
| UPI | Payment identifier / payment ecosystem context | Expansion not spelled out in source | High |
| OCR | Image-to-text processing layer | Used in pipeline and tooling | High |
| NCRP | National Cyber Crime Reporting Portal | Document explicitly ties it to `cybercrime.gov.in` | High |
| RBI | Reserve Bank of India | Complaint and ombudsman context | High |
| I4C | Indian Cyber Crime Coordination Centre | Official scam/fraud advisory source requested | High |
| DoT | Department of Telecommunications | Official advisory/reporting source requested | High |
| DPDP | Digital Personal Data Protection | Act and rules context | High |
| GST / GSTIN | Business/tax verification context | India-specific verification layer | High |
| IFSC | Bank verification context | Payments/banking identity checks | High |
| PAN | Identity/business verification context | Mentioned as future verification input | High |
| API | Technical and later B2B distribution model | Multiple usages in document | High |
| NBFC | Enterprise customer segment | Later B2B/API monetization | High |
| FIR | Police complaint context | Part of remediation workflow research agenda | High |
| BNS | Criminal-law section reference | Mentioned as legal grounding to research | High |
| WHOIS | Domain-age / domain-registration context | Used in link checks | High |
| VPA | UPI identifier validation context | Mentioned in research dependency | High |

## Relationships, operating model, and timeline

The document describes a product architecture with three interacting layers: a **user-facing checking interface**, a **backend verification and intelligence layer**, and an **official post-incident action layer**. The most important relationship is that the product is supposed to sit **before** irreversible user action, while still routing already-harmed users toward official reporting and grievance channels. fileciteturn0file0 Official sources support the existence of those routing targets: NCRP for cybercrime complaints, Chakshu for suspected fraud communications, and RBI complaint channels for regulated-entity grievances. citeturn2view0turn21view2turn23view0turn12view0turn12view1

```mermaid
flowchart TD
    U[User] --> CE[Check Engine]
    CE --> OCR[OCR layer for images]
    CE --> AI[AI scam-pattern analysis]
    CE --> LC[Link and domain checks]
    CE --> IV[India-specific verification layer]
    LC --> V[Risk verdict and reasons]
    AI --> V
    IV --> V
    DB[Scam database and reported identifiers] --> V
    V --> RP[Response playbook]
    RP --> NCRP[NCRP and 1930]
    RP --> CH[Sanchar Saathi and Chakshu]
    RP --> RBI[RBI complaint and ombudsman path]
    V --> LOG[Anonymized logging]
    LOG --> DB
    LEG[Legal and compliance rules] --> V
    LEG --> LOG
```

The source also has an implicit timeline: a current-state problem framing, an MVP, a fast-follow verification release, and a longer-term enterprise distribution strategy. Separately, it anchors itself to specific legal and ecosystem milestones, especially DPDP implementation and the cited UPI policy dependency. fileciteturn0file0 Current public reporting is consistent with the document’s statement that India’s DPDP Rules were notified in November 2025, though the Gazette text itself was not directly retrievable in this session. citeturn4news3turn29search5turn29search9

```mermaid
timeline
    title Product and dependency timeline
    Source document drafted : Product Description v0.1 foundation note
    2023 : DPDP Act 2023 referenced as core compliance anchor
    Nov 2025 : Document says final DPDP rules were notified
    MVP v1 : Text, screenshot, link input; OCR, AI analysis, link checks, verdicts, English/Hindi, anonymized logging
    v1.1 : Payment and identity verification layer
    Feb 2026 dependency : Document asks to confirm status of UPI VPA validation under cited NPCI UPI-Collect change
    Later phase : B2B/API for banks, NBFCs, marketplaces, rental and matrimony platforms
```

A key relationship inversion is worth highlighting: the document says the **verification layer is the moat**, yet that very layer is deferred out of the first MVP. That creates a near-term dependency on AI explanation quality and link checks, while the claimed long-term defensibility depends on integrations and compliance work that are postponed until after launch. fileciteturn0file0

## Validation and confidence annotations

The table below separates **literal extraction confidence** from **external factual validation confidence**. “High” means directly supported by either the uploaded document or an accessible official source. “Medium” means partly supported but with scope or source limitations. “Low” means I could not validate the item adequately from primary or clearly authoritative sources in this pass.

| Item | Document position | External validation result | Evidence | Validation confidence |
|---|---|---|---|---|
| NCRP exists and is the product’s official reporting destination | Central to post-scam guidance | **Validated**. The official portal supports complaint registration for financial fraud and other cybercrime and is managed under Government of India / MHA branding. It also exposes suspect-search and suspect-report functions. | citeturn2view0turn21view2turn24view0turn27view0 | High |
| Users can report suspect identifiers through NCRP | Included in product response flow | **Validated**. The NCRP portal lists suspect search for mobile/email/account/URL and “Report Suspect to I4C.” | citeturn21view2 | High |
| Users who already paid should move quickly and use `1930` / NCRP | Central remediation advice | **Partly validated**. Official NCRP materials support financial-fraud reporting through the portal and via helpline-linked workflows; one official PDF explicitly says victims can dial `1930`, but that PDF is labeled “For Delhi Only,” so national generalization should be done carefully. | citeturn25view0turn27view0 | Medium |
| Chakshu is an appropriate channel for reporting suspect fraud communications | Included in product response flow | **Validated**. The official Sanchar Saathi portal says Chakshu is for reporting suspected fraud communications via call, SMS, or WhatsApp. | citeturn23view0turn23view1 | High |
| Chakshu is not the correct channel when money has already been lost | Implied by document’s separation of pre/post loss actions | **Validated**. Sanchar Saathi explicitly says Chakshu is **not** for reporting financial fraud/cybercrime cases after money loss and directs users to `1930` or the cybercrime portal instead. | citeturn23view0 | High |
| RBI complaint and ombudsman pathways exist for payment-fraud grievances | Requested in research brief and response playbook | **Validated**. RBI’s official complaints page and Complaint Management System reference the Reserve Bank – Integrated Ombudsman Scheme, 2021 and complaint filing against regulated entities. | citeturn12view0turn12view1 | High |
| RBI maintains a complaint-management contact center | Implied remediation infrastructure | **Validated**. RBI CMS states contact center `14448`, with 24x7 IVRS and live personnel during specified hours. | citeturn12view0 | High |
| NCRP complaint ID is not an FIR | Relevant to user guidance accuracy | **Validated**. The official NCRP manual says the complaint ID is a confirmation of portal registration and is not an FIR number. | citeturn27view0 | High |
| NCRP complaints are routed by complainant address to State/UT law enforcement | Relevant to workflow design | **Validated**. The NCRP manual states assignment is based on complainant address, with status updates from jurisdictional State/UT agencies. | citeturn27view0 | High |
| DPDP Act 2023 is the correct compliance anchor | Central legal/compliance premise | **Validated**. The Act exists and public reporting shows rules operationalizing it were notified in November 2025. I could not directly retrieve the Gazette text in-session, so this is strong but not perfect validation. | citeturn4news3turn29search5turn29search9 | Medium-High |
| “Final rules notified Nov 2025” | Specific date claim in document | **Consistent with current public reporting**. Public reporting and secondary legal summaries match the November 2025 timing. Direct primary-text retrieval was not successful. | citeturn4news3turn29search5 | Medium |
| “Indians lose tens of thousands of crores a year” | Problem-size claim | **Not adequately validated here**. I did not retrieve a directly authoritative statistical source in this session that cleanly substantiates this exact framing. | fileciteturn0file0 | Low |
| “Recovery after the fact is near-zero (~6%)” | Problem-size / urgency claim | **Not adequately validated here**. I did not find a primary source confirming this exact rate. | fileciteturn0file0 | Low |
| Feb 2026 NPCI UPI-Collect deprecation materially affects UPI VPA validation | Explicit research dependency | **Partly supported, not fully validated**. Secondary reporting indicates UPI collect-flow changes around late 2025 / Feb 2026, but I could not directly access an official NPCI circular in this session. | citeturn16news2turn14news1 | Medium-Low |
| Razorpay / Cashfree can provide the listed India verification checks in the exact way described | Tech-stack assumption | **Not validated in this pass** from directly accessible official documentation. Treat as a vendor due-diligence item, not a settled assumption. | fileciteturn0file0 | Low |
| “No tool today does this well for India” | Competitive positioning claim | **Not validated in this pass**. Requires separate market scan and competitor benchmarking. | fileciteturn0file0 | Low |

The highest-confidence operational external facts are therefore these: NCRP complaint infrastructure exists, Chakshu exists and is scoped to suspected communications rather than confirmed financial-loss cases, and RBI complaint/ombudsman pathways exist for regulated entities. citeturn2view0turn23view0turn12view0turn12view1 The most uncertain essential-business facts are the market-size statistics, exact recovery-rate number, exact vendor verification capabilities, and the current NPCI rule state relevant to UPI-VPA validation. fileciteturn0file0 citeturn16news2turn14news1

## Inferred insights, assumptions, and unstated dependencies

The document’s core strategic insight is implicit rather than explicit: it is trying to build an **intervention product for the decision moment**, not an after-the-fact investigative tool. The phraseology around “checking before they act,” the conservative verdicts, and the “what to do now” response playbook all point to one operating assumption: the product’s value comes from **interrupting irreversible user action**. fileciteturn0file0

A second inferred insight is that the proposed product is not really an “AI scam detector” in the narrow sense. Its architecture makes AI just one component. The actual defensibility logic is: **LLM pattern recognition + structured external verification + proprietary incident memory**. That is materially different from a chatbot wrapper and suggests the venture thesis depends more on data access, identity/payment verification, operations, and legal control than on model choice alone. fileciteturn0file0

A third inference is that **legal asymmetry** is shaping product design more than accuracy asymmetry. The document explicitly treats a false “safe” verdict as more dangerous than a false “suspicious” result, and it forbids categorical accusations against named parties. That means the product is implicitly optimizing for **loss avoidance and defamation avoidance**, not for maximal recall or strong affirmative trust labels. From a product perspective, that likely pushes the system toward abstention-heavy outcomes and a narrower trust envelope. fileciteturn0file0

| Inferred item | Why it is a reasonable inference | Implication |
|---|---|---|
| The product is optimized for **pre-payment intervention** | Prevention language dominates; remediation is a secondary branch | UX should minimize latency and maximize explainability before action |
| The proprietary moat is expected to come from **verified-identity/payment evidence** and accumulated reports | The document explicitly distinguishes “sounds suspicious” from “registered to a different name than claimed” | API access and data rights are mission-critical |
| The initial MVP may underdeliver on the stated moat | `v1.1` defers payment/identity verification even though it is framed as the differentiator | Early product-market feedback may reflect a weaker product than the long-term thesis |
| A content-operations layer will be necessary | The “what to do now” module must be curated, sourced, and dated | This cannot be left entirely to model generation |
| The business likely needs a defensible internal moderation process | The document mentions takedown paths and no factual accusations against named parties | User-submitted reports are not self-authenticating and create legal exposure |
| Compliance risk is not just privacy risk | The document separately flags DPDP, defamation, disclaimers, and legal consult | Policy review, retention policy, and legal copy are part of the product, not afterthoughts |
| The system assumes continued access to third-party verification rails | Many checks depend on external services and payment/business data sources | Commercial terms, rate limits, and regulatory changes can directly degrade product value |

The document also makes several unstated assumptions that need to be surfaced before build-out. It assumes that bank-account-name or UPI-name matching can be performed in a legally and operationally reliable way; that official guidance can be converted into concise user-facing action steps without drifting; that multilingual fraud detection will work adequately at launch with only English/Hindi coverage; and that anonymized logging can still support a useful scam database while remaining privacy-compliant. None of those are impossible, but none are trivial. fileciteturn0file0

## Gaps, ambiguities, and follow-up research priorities

The document is strategically sharp, but it leaves major implementation questions unresolved. Several of those gaps are not minor details; they directly affect product reliability, legal safety, or core differentiation.

| Gap or ambiguity | Why it matters | Recommended follow-up research |
|---|---|---|
| Problem-size claim and `~6%` recovery statistic are unsourced | These are opening-pitch claims and may appear in investor, user, or press materials | Validate against official MHA/I4C/NCRB/Parliamentary sources before reuse |
| No formal verdict rubric or thresholds | “Safe / Caution / High Risk / Could Not Verify” is defined rhetorically, not operationally | Create a rulebook: evidence classes, thresholds, abstention rules, override logic |
| Verification layer is underspecified | “UPI name-match,” “bank name-match,” and company verification are the moat but are not operationally defined | Map each desired check to a lawful source, API, fallback path, error state, and audit log |
| Guidance module freshness is unspecified | Official procedures, contact points, and bank processes change | Build a source register with last-verified date, owner, and review cadence |
| Data minimization is asserted but not designed | DPDP compliance depends on actual field-level decisions, retention periods, and consent design | Define data classes, retention schedules, deletion flows, and grievance contact process |
| User-report ingestion lacks moderation design | Reports can be noisy, malicious, defamatory, or privacy-invasive | Add moderation pipeline, abuse-handling rules, dispute/takedown process, provenance flags |
| NPCI / UPI policy dependency is unresolved | The document itself flags this as important for future verification design | Obtain and archive the current NPCI circular or official advisory before building VPA-dependent flows |
| Bank freeze / reversal workflow is too high-level | This is the highest-stakes “what to do now” path | Build bank-by-bank or RE-category guidance, with RBI-backed dispute escalation logic |
| Competitive claim is untested | “No tool today does this well for India” may be wrong or outdated | Run a competitor matrix across India-focused scam-check, UPI-check, fraud-report, and cyber-safety products |
| MVP scope may be strategically inconsistent | The MVP excludes part of the moat | Decide whether speed-to-market outweighs launching a less differentiated product |

A tighter follow-up research sequence would be: first, validate the **official remediation stack** in detail; second, resolve the **verification-layer feasibility and legality**; third, build the **verdict rulebook**; fourth, complete the **privacy/retention/takedown framework**; and fifth, benchmark real competitors. That sequence matches the document’s actual risk concentration better than starting with UI or generic prompting work. fileciteturn0file0

The document is therefore strong as a **direction-setting product brief**, but still incomplete as a build-ready specification. Its strongest parts are its product framing, legal caution, and asymmetry-aware decision design. Its weakest parts are the unsupported headline statistics, the deferred moat, and the unresolved dependencies around payment verification, policy changes, and operational compliance. fileciteturn0file0