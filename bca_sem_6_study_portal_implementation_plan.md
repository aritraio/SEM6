# Implementation Blueprint: BCA Semester-VI Study Portal (v2 — Reviewed & Hardened)

> **What changed from v1 (review summary)**
> 1. **Syllabus is now embedded as canonical data** (exact codes, credits, hours, COs, CO→module→Bloom mapping, textbooks, per-module must-cover keywords), eliminating ambiguity and hallucinated curriculum facts.
> 2. **Realistic tech baseline**: current stable React/Vite, **Tailwind CSS v4 CSS-first config** (v1's "class strategy" instruction is v3-only), self-hosted fonts, no `rehype-raw` (safer custom directive pipeline for callouts/exercises), Zod-validated AI output, and lazy-loaded Mermaid/content chunks.
> 3. **Security honesty**: `localStorage` is *not* "secure". Added a threat model, `x-goog-api-key` header (not URL), CSP, restricted-key guidance, session-only key option, and "exports never include the API key".
> 4. **Accessibility & mobile rigor**: corrected contrast tokens (v1's `#6366F1` as text fails AA on dark surfaces), safe-area utilities (Tailwind has no built-in `pb-safe`), focus management, reduced motion, 320px reflow, dialog focus traps, non-color status cues.
> 5. **Architecture made concrete**: route table, state/storage schemas with versioning + migrations, export/import, error taxonomy, code-splitting and explicit performance budgets.
> 6. **Quiz engine redesigned** as a full-screen route (not a fragile modal), with structured JSON schemas, deterministic MCQ grading, separate grading rubric for math/viva, abort/timeout/retry, safety-block handling, offline guard, and attempt history.
> 7. **Content engine specified**: exact module template, directory conventions, KaTeX currency rules (`₹` / `\$`), Mermaid mobile-authoring rules, an automated `validate:content` script, and a pilot-module vertical slice before authoring all 25 modules.
> 8. **Testing & CI added**: Vitest unit/component tests, Playwright mobile E2E (overflow check on every module with answers expanded, mocked Gemini, offline), contrast unit test, content validation, Lighthouse gates.
> 9. **Project-II Hub grounded in BCA68120 COs** (CO1–CO4): CO-tagged milestones, work log, expense tracker (CO2), static + AI viva prep, export.
> 10. **Phased plan with exit criteria, risks, assumptions, and expanded release checklist**; search, TOC, prev/next, install/update UX added.

---

## 0. How to Use This Document (Agent Instructions)

**Authority order (highest first):**
1. `syllabus.md` in the repo root — the only source of curriculum facts. If anything in this plan conflicts with `syllabus.md`, `syllabus.md` wins and this plan's Section 2 must be corrected.
2. This blueprint for architecture, UX, security, and quality requirements.
3. Existing code conventions once the project is initialized.

**Rules:**
- Use RFC 2119 keywords: **MUST** = release blocker, **SHOULD** = expected unless a documented reason, **MAY** = optional.
- Do **not** invent course codes, module titles, COs, credits, or exam marks. Coverage of every syllabus keyword in Section 2 is mandatory; extra background/examples are allowed only inside clearly labeled `:::exam-tip`/`:::example` enrichment and must not contradict the syllabus or textbooks.
- Content is pre-authored as Markdown at build time. The app MUST NOT generate lesson content at runtime with AI; AI is used only for the BYOK quizzer and Project-II viva prep.
- The app is an **unofficial study aid**, not affiliated with Brainware University. Show this disclaimer in Settings → About.
- Never commit a real API key, `.env` secret, or personal data. The app has no backend.
- Verify package versions at initialization (`npm view <pkg> version`) and commit `package-lock.json`. Do not copy version numbers from memory.
- Markdown content MUST be authored subject-by-subject (Section 9, Phase 5), after the Phase 3 vertical slice passes.

---

## 1. Product Summary

### 1.1 Problem & Target User
A single BCA Semester-VI student (Brainware University, 2024 scheme) needs a fast, offline-capable, phone-first revision hub for **5 theory subjects (25 modules)** plus **Project-II**, with exam-oriented notes, worked math, diagrams, self-testing, and viva preparation.

Primary device: Android/iPhone browser at 360–430px width, often on slow/metered networks and late at night. Secondary: laptop browser for longer reading and Project-II work.

### 1.2 Goals
- **G1 — Complete & accurate:** All 25 modules exist, grounded in `syllabus.md`, each covering every listed topic.
- **G2 — Exam-ready:** Every module has structured notes, diagrams, worked examples (mandatory in math-heavy modules), formula boxes, and collapsible practice questions with answers.
- **G3 — Offline-first PWA:** After first load, the entire curriculum (text, math, diagrams, fonts) works with zero network. Only AI features require the internet.
- **G4 — Safe BYOK AI:** A student-supplied Gemini API key powers MCQ, numerical, and viva-style practice plus Project viva simulation, with clear privacy/security boundaries and graceful failure.
- **G5 — Mobile excellence:** No horizontal page overflow at 320px+, thumb-friendly targets, fast loads, accessible in dark (default) and light themes.
- **G6 — Progress that motivates:** Per-module completion, subject/overall progress, quiz history, Project-II milestones, all persisted locally and exportable.

### 1.3 Non-Goals (explicitly out of scope)
- User accounts, cloud sync, multi-user collaboration, or any server/database.
- Scraping or reproducing copyrighted textbook content verbatim; content is original explanation written against the syllabus.
- Official university affiliation, certificate issuance, or claims of official marks/weightage.
- Payments, ads, analytics, tracking, or third-party runtime scripts/CDNs.
- Runtime AI lesson generation, PDF/photo uploads, or RAG over external documents.
- Native iOS/Android store apps (the PWA covers installation).

### 1.4 Scope & Priority (MoSCoW)

| Priority | Items |
|---|---|
| **Must** | 25 syllabus-grounded modules + Project-II hub; Markdown/KaTeX/Mermaid/directive engine; HashRouter shell + bottom nav (mobile) / sidebar (desktop); Home/Subject/Module/Quiz/Project/Settings routes; progress persistence; dark default + light theme; PWA offline (full curriculum) + installable manifest/icons; BYOK quiz (MCQ, Math/Numerical, Viva) with key management; error taxonomy; a11y baseline; automated content validation + unit + mobile E2E + offline checks; disclaimer + privacy notes. |
| **Should** | Global search (MiniSearch over prebuilt index); module TOC + prev/next + "Continue studying"; quiz history & weak-topic tags; JSON export/import (excluding key); install prompt + update toast; font-scale preference; strict CSP; print stylesheet for modules; `prefers-reduced-motion`; CI workflow. |
| **Could** | Scroll-position resume; bookmarks; build-time pre-rendered Mermaid SVGs (if runtime bundle/precache exceeds budgets); AI-generated report/PPT outline for Project-II; flashcards from quiz mistakes. |
| **Won't** | Any backend, login, sync, payments, social, analytics, official affiliation. |

### 1.5 Key User Journeys
1. **Daily revision:** Open PWA offline → Home shows "Continue: Cyber Security · M3" → read → expand a worked example → open Contents sheet → mark complete → next module.
2. **Exam drill (AI):** Module page → "Quiz me" → choose MCQ (5 Qs) → answer → instant local grading + explanations → result saved; missing key → friendly banner linking to Settings.
3. **Math practice (AI):** Big Data M1 → Math mode → AI generates a numerical problem grounded in module text → student enters working + final answer → deterministic check or rubric-based grading → step-by-step feedback.
4. **Viva prep:** Project-II Hub → add title/stack/members → static checklist + AI viva questions → type answer → graded out of 5 with missing points → history saved.
5. **First-time setup:** Open app → Settings → paste Gemini key (masked) → Test connection → optionally choose model → read privacy note. Export backup before clearing browser data.

### 1.6 Success Metrics (release gates)
- 25/25 modules pass `npm run validate:content` (coverage, structure, math compile, min length, diagrams, exercises).
- Lighthouse mobile (production build, throttled): Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, PWA installable; LCP ≤ 2.5s, CLS < 0.1, INP < 200ms.
- Zero horizontal overflow at 375px **and 320px** on every route with all exercise answers expanded, tables, formulas, and diagrams visible.
- Initial shell JS ≤ 150 KB gzip; Mermaid JS absent from shell and module initial chunks (lazy); full precache documented and ≤ 6 MB uncompressed (or diagrams pre-rendered instead).
- `axe` scan: zero serious/critical violations on Home, Module, Quiz, Project, Settings.
- E2E: offline reload + module navigation + diagram render + KaTeX render pass; mocked Gemini success/error paths pass.
- Contrast unit test passes for all text/UI token pairs.

---

## 2. Source of Truth: Curriculum (extracted from `syllabus.md`)

### 2.1 Program Structure

Brainware University — School of Computational & Applied Sciences — BCA / BCA (Honours) / BCA (Honours with Research), 2024 — Semester VI. Evaluation: **CIA 40 + ESE 60 = 100** per course.

| # | Code | Course (exact official name) | Type | L–T–P | Credits | Contact hrs | CIA | ESE | Total |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | `BCA60116` | E-Commerce Technologies | Major | 4–0–0 | 4 | 60L | 40 | 60 | 100 |
| 2 | `BCA60117` | Cyber Security | Major | 2–0–0 | 2 | 30L | 40 | 60 | 100 |
| 3 | `BCA60118` | IT Enabled Services and Entrepreneurship | Major | 4–0–0 | 4 | 60L | 40 | 60 | 100 |
| 4 | `BCA60119` | Cloud Computing | Major | 4–0–0 | 4 | 60L | 40 | 60 | 100 |
| 5 | `BCA68120` | Project-II | Major | 0–0–0 | 2 | NA | 40 | 60 | 100 |
| 6 | `BCA60206` | Big Data Analytics | **Minor** | 4–0–0 | 4 | 60L | 40 | 60 | 100 |
| | | **TOTAL** | | **18L** | **20** | | **240** | **360** | **600** |

### 2.2 Normalization Rules & Canonical IDs
- Subject slug = short stable ASCII slug; `urlPath` uses the **course code** (canonical, unambiguous).
- `ModuleId = "<CODE>/m<N>"`, e.g. `BCA60117/m3`. Content path = `src/content/<slug>/m<N>.md`.
- Slugs: `ecommerce` (BCA60116), `cyber-security` (BCA60117), `ites` (BCA60118), `cloud-computing` (BCA60119), `big-data` (BCA60206).
- Official titles: use **"IT Enabled Services and Entrepreneurship"** (not "&"); normalize trailing colon in "Digital Entrepreneurship:" → "Digital Entrepreneurship"; normalize Bloom typo "K2. K3" in Cloud CO4 → `K2, K3` (record normalization in a comment).
- CO→module→Bloom mappings below are **derived from the syllabus mapping tables** (inverted to per-module). Where a CO maps to multiple modules, each mapped module lists that CO; Bloom levels are the union of its mapped COs' levels.
- Do not derive or display per-module exam marks (not provided in the syllabus). Display contact hours and CO/Bloom tags only.

### 2.3 Subject & Module Manifest (authoritative content checklist)

Each row's final column is the **must-cover keyword list** used by `scripts/validate-content.ts`. Every term (or an approved synonym in `scripts/syllabus-synonyms.ts`) MUST appear in that module's Markdown.

#### BCA60116 — E-Commerce Technologies (Major, 4 credits, 60L)

**COs:** CO1 Define fundamental concepts of E-Commerce systems and illustrate the architecture of Commerce (K1–K3). CO2 Understand and elaborate the technologies of the World Wide Web in E-Commerce (K2, K6). CO3 Inspect, summarize security issues, threats, and challenges of E-Commerce (K2, K4). CO4 Explain Mobile Commerce Applications and classify e-commerce software and e-payment types (K2, K4, K5).

| # | Module title | Hrs | COs · Bloom | Must-cover syllabus keywords |
|---|---|---:|---|---|
| M1 | Introduction to E-Commerce | 12 | CO1 · K1,K2,K3 | definition; scope; architectural framework of e-commerce; meaning and concept; types of e-commerce; importance in today's business; technical components; functions; advantages vs traditional commerce; disadvantages; e-commerce vs e-business; Internet and its relation to e-commerce; state of e-commerce in India; problems and opportunities of e-commerce in India |
| M2 | E-Commerce Technologies of WWW | 12 | CO1, CO2 · K1,K2,K3,K6 | framework: B2B, B2C, C2C, C2B; supply chain management; product and service digitization; enabling technologies of WWW; World Wide Web; Internet client-server applications; networks and internets; software agents; Internet standards and specifications; ISP; e-marketing; traditional marketing; identifying web presence goals; online marketing; e-advertising; e-branding |
| M3 | E-Security | 12 | CO3 · K2,K4 | information system security; security on the Internet; e-business risk management issues; information security environment in India; legal and ethical issues; cyberstalking; privacy at risk in the Internet age; phishing; application fraud; skimming; copyright; Internet gambling; threats in e-commerce; security of clients and service-provider; Cyber Law — Information Technology Act 2000 overview of major provisions |
| M4 | Mobile Commerce | 12 | CO3, CO4 · K2,K4,K5 | what is mobile commerce; wireless applications; cellular network; wireless spectrum; technologies for mobile commerce; wireless technologies; generations in wireless communication; security issues about cellular technology |
| M5 | E-Payment System | 12 | CO3, CO4 · K2,K4,K5 | special features required in payment systems for e-commerce; types of e-payment systems; digital signature and certification authority; risk management options for e-payment systems; main concerns in Internet banking; digital payment requirements; digital token-based e-payment systems; classification of new payment systems; properties of electronic cash; cheque payment systems on the Internet; risk and e-payment systems; designing e-payment systems; digital signature; online financial services in India; online stock trading |

**Books (as listed in syllabus):** Text: P. T. Joseph, S.J., *E-Commerce: An Indian Perspective*, PHI, 4th ed., 2012. References: Chaffey, *E-Business and E-Commerce Management: Strategy, Implementation and Practice*, Pearson, 5th ed., 2013; Elias M. Awad, *Electronic Commerce: From Vision to Fulfilment*, PHI; Strauss, El-Ansary & Frost, *E-Marketing*, 3rd ed., Pearson; M. M. Oka, *E-Commerce*, Everest, 15th ed., 2014.

#### BCA60117 — Cyber Security (Major, 2 credits, 30L)

**COs:** CO1 Describe technical, social, political aspects of Computer Security (K2, K5). CO2 Define operational security and illustrate organizational security (K1, K2). CO3 Describe fundamentals of cryptography and elaborate applications (K2, K6). CO4 Identify and evaluate authentication methods (K3, K5). CO5 Organize and explain purposes and functionalities of Intrusion Detection Systems (K2, K3, K5).

| # | Module title | Hrs | COs · Bloom | Must-cover syllabus keywords |
|---|---|---:|---|---|
| M1 | Introduction to Security Trends | 7 | CO1 · K2,K5 | computer security problem; targets and attacks; approaches to computer security; ethics; basic security terminology; security models; cybercrime and necessity for cyber security; data storage concepts: DAS, NAS, cloud storage, physical and cloud-based data centres; CIA triad; cybercrime severity levels |
| M2 | Operational and Organizational Security | 6 | CO2 · K1,K2 | policies, procedures, standards, guidelines; security awareness and training; interoperability agreements; security perimeter; physical security; environmental issues; wireless; electromagnetic eavesdropping; people as a security problem; people as a security tool |
| M3 | Cryptography | 7 | CO3 · K2,K6 | cryptography in practice; historical perspectives; algorithms; hashing functions; symmetric encryption; asymmetric encryption; quantum cryptography; cryptography algorithm use; construction and cryptanalysis; RSA cryptosystem; digital signature definitions and applications; how to sign using RSA; discrete logarithm problem (DLP); Diffie-Hellman key exchange; cryptanalysis of DLP |
| M4 | Authentication and Remote Access | 5 | CO4 · K3,K5 | user, group, and role management; password policies; single sign-on; security controls and permissions; preventing data loss or theft; remote access process; remote access methods |
| M5 | Intrusion Detection Systems | 5 | CO5 · K2,K3,K5 | history of intrusion detection systems; IDS overview; network-based IDS; host-based IDS; intrusion prevention systems; honeypots and honeynets; tools |

**Books:** Texts: W. A. Conklin & G. White, *Principles of Computer Security*, McGraw-Hill, 4th ed.; Atul Kahate, *Cryptography and Network Security*, TMH, 3rd ed. References: William Stallings, *Effective Cybersecurity*, Addison-Wesley, 2018; William Stallings, *Cryptography and Network Security: Principles and Practice*, Pearson, 7th ed.

#### BCA60118 — IT Enabled Services and Entrepreneurship (Major, 4 credits, 60L)

**COs:** CO1 Understand/recall Internet essentials: office suite, document scanning, file compression, Internet (K1, K2). CO2 Understand and apply Internet applications (e-commerce, Internet marketing) for business (K2, K3). CO3 Identify characteristics, functions, types of entrepreneurs and role of entrepreneurship in economic development; importance of women entrepreneurs (K3, K4). CO4 Analyze and evaluate Intellectual Property Rights (K4, K5). CO5 Justify and elaborate new opportunities and challenges in digital entrepreneurship (K5, K6).

| # | Module title | Hrs | COs · Bloom | Must-cover syllabus keywords |
|---|---|---:|---|---|
| M1 | IT Awareness | 12 | CO1 · K1,K2 | MS-Office: MS-Word, MS-Excel, MS-PowerPoint; software usage: Acrobat Reader, scanning of documents and pictures, WinZip, photo editor; Internet essentials: financial transactions, real-time updates |
| M2 | E-Commerce and Internet Marketing | 12 | CO2 · K2,K3 | e-commerce concept and role; difference traditional market vs e-commerce; Internet marketing introduction; Internet user behavior; advertising on the Internet |
| M3 | Introduction to Entrepreneurship | 12 | CO3 · K3,K4 | evolution, concept and definition of entrepreneur; characteristics, functions, types of entrepreneurs; qualities of an entrepreneur; growth of entrepreneurship in India; role of entrepreneurship in economic development; entrepreneurship development process; women entrepreneurship in India; problems faced by women entrepreneurs |
| M4 | Intellectual Property Rights (IPR) | 12 | CO4 · K4,K5 | introduction to IPRs; basic concepts and need for intellectual property; patents; copyrights; geographical indications; IPR in India and abroad; genesis and development; WTO to WIPO; TRIPS; nature of intellectual property; industrial property; technological research, inventions and innovations; examples of IPR |
| M5 | Digital Entrepreneurship | 12 | CO5 · K5,K6 | meaning and introduction; new opportunities and challenges; choosing a digital business idea; importance of digital marketing for entrepreneurs; creating a digital business design; digital business model; digital business platforms; electronic interfaces to consumers; components of a business website |

**Books:** Texts: Abha Mathur, *Entrepreneurship Development*, Taxmann, 2021; C. B. Gupta & N. P. Srinivasan, *Entrepreneurial Development*, Sultan Chand, 2020; V. Scople Vinod, *Managing Intellectual Property*, PHI, 2012. Reference: Deborah E. Bouchoux, *Intellectual Property: The Law of Trademarks, Copyrights, Patents and Trade Secrets*, Cengage, 3rd ed., 2012.

#### BCA60119 — Cloud Computing (Major, 4 credits, 60L)

**COs:** CO1 Understand/compare basic principles of cloud computing, services, architecture (K2, K4). CO2 Apply cloud services to explain cloud management (K2, K3, K5). CO3 Evaluate/analyze programming and storage models with real-life examples (K4, K5). CO4 Outline cloud programming and application models with NoSQL (K2, K3). CO5 Categorize cloud security and predict security breaches (K4, K5).

| # | Module title | Hrs | COs · Bloom | Must-cover syllabus keywords |
|---|---|---:|---|---|
| M1 | Introduction to Cloud Computing | 8 | CO1 · K2,K4 | computer network basics; concepts of distributed systems; concepts of cloud computing and its necessity; cloud service providers in use and their significance |
| M2 | Cloud Implementations and Management | 20 | CO2 · K2,K3,K5 | deployment models: public, private, hybrid; organizational scenarios of clouds; deploy application over cloud; workload distribution; resource pooling; dynamic scalability; elasticity; service load balancing; cloud bursting; service technology: SOAP, service middleware; IaaS; cloud delivery model; PaaS; SaaS; administering and monitoring cloud services; benefits and limitations; cloud computing platforms: infrastructure as a service, utility computing, elastic computing, remote administration system, resource management system, SLA management system, data management system |
| M3 | Cloud Storage Management | 10 | CO3 · K4,K5 | virtualization; types of virtualization; server virtualization; storage virtualization; network virtualization; application virtualization; importance of virtualization in cloud; hypervisors; machine image; virtual machine (VM); resource virtualization: server, storage; architectural design of computer and storage clouds; SOA for cloud applications |
| M4 | Cloud Programming and Application Models | 10 | CO4 · K2,K3 | parallel and distributed programming concepts; handling large data; big data issues; storage models: GFS, HDFS; NoSQL; big data spreadsheets |
| M5 | Cloud Security and Advanced Cloud Concepts | 12 | CO5 · K4,K5 | fundamental cloud security terms and concepts; network level security; host level security; application level security; threat agents; cloud security threats; advanced clouds; mobile cloud; media cloud; data privacy and security issues; access control and authentication in cloud computing |

**Books:** Text: Barrie Sosinsky, *Cloud Computing Bible*, Wiley, 2010. References: Anthony T. Velte, Toby J. Velte & Robert Elsenpeter, *Cloud Computing: A Practical Approach*, TMH, 2009; Dan C. Marinescu, *Cloud Computing: Theory and Practice*, MK/Elsevier, 2nd ed., 2017.

#### BCA60206 — Big Data Analytics (Minor, 4 credits, 60L)

**COs:** CO1 Define/understand statistical methods: measures of centre, correlation, skewness, probability distributions (K1, K2). CO2 Understand Big Data, types, massive datasets, evolution, best practices, challenges (K2, K4). CO3 Illustrate Hadoop, MapReduce, HDFS installation/configuration and solutions (K2, K3). CO4 Evaluate real-life issues via case studies and Hadoop ecosystem tools: Hive, Mahout, Pig (K2, K4, K5). CO5 Examine data visualization techniques and standard tools (K4, K5).

| # | Module title | Hrs | COs · Bloom | Must-cover syllabus keywords |
|---|---|---:|---|---|
| M1 | Introduction to Data Analysis | 12 | CO1 · K1,K2 | elementary data analysis; measures of centre: mean, median, mode, variance, standard deviation, range; normal distribution: center, spread, skewed left, skewed right, outlier; correlation patterns, magnitude and direction in the relationship; introduction to Bayesian model |
| M2 | Introduction to Big Data | 12 | CO2, CO3 · K2,K3,K4 | introduction to Big Data; types of digital data; characteristics of Big Data; evolution of Big Data; definition of Big Data; data appliance; challenges with Big Data; Big Data sources; best practices in Big Data analytics; introduction to data modelling |
| M3 | Big Data Processing | 12 | CO2, CO3 · K2,K3,K4 | introduction to Big Data processing; HDFS concepts; MapReduce framework; anatomy of a MapReduce job run; job scheduling; shuffle and sort; task execution |
| M4 | Hadoop Eco System | 12 | CO4 · K2,K4,K5 | Hadoop ecosystem; Apache Hive; Apache Mahout; Apache Pig; case studies: analyzing Big Data with Twitter, Big Data for E-commerce, Big Data for blogs; mining massive datasets: mining data streams, frequent datasets, recommendation systems |
| M5 | Visualization and Tools | 12 | CO5 · K4,K5 | history of visualization; goals of visualization; types: scientific visualization, information visualization, visual analytics; impact of visualization; Big Data visualization tools: Tableau, Google Charts |

**Books:** Text: Seema Acharya & Subhasini Chellappan, *Big Data Analytics*, Wiley, 2nd ed., 2019. References: Reingruber & Gregory, *The Data Modeling Handbook*, Wiley; Bobko, *Correlation and Regression*, 1st ed.; Leskovec, Rajaraman & Ullman, *Mining of Massive Datasets*, Cambridge, 3rd ed., 2020; *Big Data: Black Book*, Dreamtech, 2016; Frank J. Ohlhorst, *Big Data and Analytics*, Wiley/SAS, 2013.

#### BCA68120 — Project-II (Major, 2 credits, CIA 40 + ESE 60, no listed modules)

**COs:** CO1 Apply and analyze new technologies and design techniques (platform, database, etc.) for a solution to a problem statement. CO2 Evaluate and apply project management skills (scheduling, procuring parts, documenting expenditures, working within deadlines). CO3 Collaborate with teammates, sharing fair credit and collective effort. CO4 Predict and validate technical information via written and oral reports.
**Note:** Syllabus lists no modules or books for Project-II. The hub (Section 6.7) is a student-organizable workspace with CO-aligned default templates — clearly label templates as non-official.

### 2.4 Mandatory Worked Examples & Diagrams

| Module | Worked examples (LaTeX, every step shown, independently verified) | Diagrams (Mermaid, mobile-first `TD`/`LR` ≤ 6 nodes wide) |
|---|---|---|
| E-Commerce M1 | — (compare table: e-commerce vs e-business; advantages vs traditional) | E-commerce architectural framework; types of e-commerce (B2C/B2B/C2C/C2B) map |
| E-Commerce M2 | — | B2B/B2C/C2C/C2B flows; online marketing/e-advertising funnel |
| E-Commerce M3 | — (security threat→countermeasure table; IT Act 2000 key provisions table) | E-security threat landscape; client–provider trust boundary |
| E-Commerce M4 | — (generations 1G→5G comparison table) | Mobile commerce system (device → cellular network → gateway → merchant) |
| E-Commerce M5 | — (e-cash properties checklist; payment classification table) | Digital signature + CA verification flow; online payment transaction sequence |
| Cyber Security M1 | — | CIA triad; cybercrime severity levels ladder |
| Cyber Security M2 | — | Security perimeter layers (defense in depth); physical vs operational controls |
| Cyber Security M3 | **RSA keygen/encrypt/decrypt (e.g., p=61, q=53, e=17, d=2753, m=65 → c=2790, verify decryption); RSA digital signature sign/verify; Diffie–Hellman with small numbers (e.g., p=23, g=5, a=4, b=3 → shared 18) and why DLP protects it; toy DLP brute-force** | Symmetric vs asymmetric encryption flow; RSA signature flow; Diffie–Hellman exchange sequence |
| Cyber Security M4 | — | Remote access process; SSO interaction sequence |
| Cyber Security M5 | — | NIDS vs HIDS placement; honeynet topology; IDS→IPS response loop |
| ITES M1 | Practical Excel/Word examples (formulas like SUM, AVERAGE, VLOOKUP with sample data; file compression ratio example) | Internet essentials workflow; document scanning/compression pipeline |
| ITES M2 | — | Traditional vs e-commerce channel; Internet marketing mix touchpoints |
| ITES M3 | — | Entrepreneurship development process; women entrepreneurship ecosystem (challenges → enablers) |
| ITES M4 | — (comparison table: patents/copyrights/GIs/trademarks; WTO→TRIPS→WIPO timeline) | IPR classification tree; WTO-to-WIPO evolution timeline |
| ITES M5 | — (digital business model canvas table) | Digital business platform ecosystem; business website components |
| Cloud M1 | — | Centralized → distributed → cloud evolution; cloud service providers landscape |
| Cloud M2 | SLA uptime/downtime calculation (e.g., 99.9% → 8.76 h/yr; 99.99% → 52.6 min/yr); deployment model selection decision flow | IaaS/PaaS/SaaS responsibility stack; cloud bursting; load balancing + elasticity |
| Cloud M3 | — (VM vs container comparison table; type-1 vs type-2 hypervisor table) | Virtualization architecture (type-1 vs type-2 hypervisor); VM lifecycle from machine image |
| Cloud M4 | — (GFS/HDFS vs NoSQL comparison) | HDFS architecture (NameNode/DataNode); MapReduce on cloud cluster |
| Cloud M5 | — (shared responsibility matrix) | Cloud threat model (threat agents → attack surfaces); layered cloud security |
| Big Data M1 | **Mean, median, mode (odd & even n); range, variance (population vs sample), SD; normal distribution empirical rule; outliers (z-score/IQR); left vs right skew with mean/median/mode ordering; Pearson correlation with magnitude + direction; Bayes' theorem worked example (spam filter or diagnostic test with prior/likelihood/posterior)** | Measures of centre/spread decision flow; skewness shapes; correlation strength chart |
| Big Data M2 | — (5 V's/characteristics table; types of digital data table) | Big Data evolution timeline; Big Data sources → analytics pipeline |
| Big Data M3 | HDFS block split example (e.g., 150 MB file with 64/128 MB blocks → blocks + replication factor math); MapReduce word-count walkthrough | HDFS architecture; MapReduce job run anatomy; shuffle-and-sort stages |
| Big Data M4 | — (Hive vs Pig vs Mahout comparison) | Hadoop ecosystem components map; Hive query → MapReduce execution; recommendation system flow |
| Big Data M5 | — (visualization tool comparison: Tableau vs Google Charts) | Visualization taxonomy tree; analytics maturity visual flow |

> All numeric examples MUST be independently recomputed during authoring (a quick Python/Node check is fine) and verified again in the Phase 5 QA gate. Show formula → substitution → computation → verification/interpretation; flag common exam mistakes.

### 2.5 Content Integrity Rules
- `src/data/curriculum.ts` is the **single code-level source of truth** for codes, names, credits, hours, COs, Bloom tags, module titles, keyword lists, and book lists. Markdown files do not duplicate metadata; they start with `# Module N: <Exact Module Title>`.
- Changing `curriculum.ts` without updating `syllabus.md` (or vice versa) is a defect.
- Automated validation enforces keyword coverage; human/agent review enforces conceptual accuracy, especially legal facts (IT Act 2000 sections — verify with authoritative sources, avoid over-specific claims), IPR statutes, and cryptography math.
- Prefer Indian context for India-specific syllabus items (UPI/NPCI/RBI, IRCTC, ONDC, Digital India, CERT-In, IT Act, Indian IPR statutes), labeled as examples.

---
## 3. Tech Stack & Architecture

### 3.1 Stack Decisions

| Concern | Decision | Notes / rationale |
|---|---|---|
| Build | Vite + React + TypeScript (`strict: true`, `noUncheckedIndexedAccess`) | Client-only SPA; no backend. Baseline: current stable React 19 + Vite (verify at init; pin in lockfile). |
| Styling | **Tailwind CSS v4** via `@tailwindcss/vite` + `@tailwindcss/typography` | CSS-first config: `@import "tailwindcss"; @plugin "@tailwindcss/typography";` tokens with `@theme inline`. Do **not** use v3 `tailwind.config.js`/`darkMode: 'class'` patterns. |
| Theme switching | `data-theme="light"` on `<html>`; dark tokens on `:root` default | Dark is default with zero FOUC; tiny external `public/theme-init.js` in `<head>` (no inline script, CSP-friendly) resolves saved `light`/`system`. |
| Routing | `react-router-dom` v7, **HashRouter** | Works on any static host/subpath (`base: './'`) without rewrite rules; URLs like `/#/subject/BCA60116/module/1`. |
| Icons | `lucide-react` | Named imports only (tree-shaken). |
| Markdown | `react-markdown` + `remark-gfm` + `remark-math` + `remark-directive` + custom directive plugin + `rehype-katex` + `rehype-slug` + `katex` | **No `rehype-raw`** (no raw HTML). Callouts/exercises via directive → React components. AI text rendered with the same renderer in `variant="ai"` (no Mermaid, no directives). |
| Math | KaTeX (`rehype-katex`, `throwOnError: false` at runtime; strict compile in validation) | Import `katex/dist/katex.min.css` alongside the lazy Markdown chunk; fonts self-hosted/precached. |
| Diagrams | `mermaid` **lazy-loaded** | Never in shell/module initial chunk. Dynamic `import('mermaid')`, lazy render on intersection, theme-synced, expand modal, error fallback showing source. |
| PWA | `vite-plugin-pwa` (Workbox) | `registerType: 'prompt'` + update toast; manifest, icons (192/512/maskable/apple-touch), offline precache of all content/fonts/chunks. |
| Fonts | `@fontsource-variable/plus-jakarta-sans` + `@fontsource-variable/jetbrains-mono` (Latin subset, self-hosted) | No Google Fonts/CDN at runtime; preload only the body font. |
| Validation | `zod` | AI responses, storage reads/imports, model configs. |
| Search (Should) | `minisearch` over prebuilt `public/search-index.json` | Index generated by script; loaded on first search; precached. |
| State | React Context + typed `storageService` + hooks (`useSettings`, `useProgress`, `useProject`) | No Redux/Zustand needed. Secrets separate from settings; cross-tab sync via `storage` event (SHOULD). |
| Testing | Vitest + Testing Library + user-event + jsdom; Playwright (mobile emulation); optional `@axe-core/playwright` | See Section 8. |
| Tooling | ESLint (type-aware), Prettier, `tsx` for scripts | Scripts: `dev`, `build` (`tsc -b && vite build`), `preview`, `lint`, `typecheck`, `test`, `test:e2e`, `validate:content`, `build:index`. |

**Phase-6 spike (do first):** confirm the Gemini REST endpoint accepts direct browser requests with the `x-goog-api-key` header (CORS) for the chosen model. If blocked, stop and surface the constraint to the user before altering the no-backend architecture.

### 3.2 Dependencies

- **Runtime:** `react`, `react-dom`, `react-router-dom`, `react-markdown`, `remark-gfm`, `remark-math`, `remark-directive`, `rehype-katex`, `rehype-slug`, `unist-util-visit`, `katex`, `mermaid`, `lucide-react`, `zod`, `@fontsource-variable/plus-jakarta-sans`, `@fontsource-variable/jetbrains-mono`, `minisearch`, `clsx`, `tailwind-merge`.
- **Dev:** `vite`, `@vitejs/plugin-react`, `typescript`, `tailwindcss`, `@tailwindcss/vite`, `@tailwindcss/typography`, `vite-plugin-pwa`, `eslint` + plugins, `prettier`, `vitest`, `@vitest/coverage-v8`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `@playwright/test`, `@axe-core/playwright`, `tsx`.
- Keep the dependency list lean; justify any addition. No UI kit, no date library (use `Intl`), no heavy state library.

### 3.3 Directory Structure

```text
/
├── syllabus.md                      # Source of truth (never edit except by owner)
├── README.md                        # Setup, scripts, deploy, privacy, disclaimers
├── index.html                       # meta, manifest links, theme-init.js, splash colors
├── vite.config.ts                   # react, tailwindcss, VitePWA
├── public/
│   ├── theme-init.js                # sets data-theme before paint
│   ├── icons/                       # icon-192.png, icon-512.png, maskable-512.png, apple-touch-icon.png
│   └── search-index.json            # generated (gitignored or committed — pick one and document)
├── scripts/
│   ├── validate-content.ts          # coverage/structure/math/diagram/exercise checks
│   ├── build-search-index.ts        # content + curriculum → search-index.json
│   └── syllabus-synonyms.ts         # approved synonym map for coverage checks
├── e2e/                             # Playwright specs + fixtures
└── src/
    ├── main.tsx
    ├── App.tsx                      # Router, providers, ErrorBoundary, Suspense
    ├── index.css                    # Tailwind v4, tokens, base styles, KaTeX overflow, utilities
    ├── types/index.ts               # Subject, ModuleMeta, CO, Quiz, Project, Settings…
    ├── data/
    │   ├── curriculum.ts            # CANONICAL syllabus data (Section 2)
    │   └── models.ts                # curated Gemini model list + default
    ├── content/                     # 25 pure-markdown modules
    │   ├── ecommerce/m1.md … m5.md
    │   ├── cyber-security/m1.md … m5.md
    │   ├── ites/m1.md … m5.md
    │   ├── cloud-computing/m1.md … m5.md
    │   └── big-data/m1.md … m5.md
    ├── contentRegistry.ts           # lazy import.meta.glob map (ModuleId → () => Promise<string>)
    ├── lib/
    │   ├── schema.ts                # zod schemas (storage, AI)
    │   ├── markdown/                # remarkDirectiveToComponents, extractHeadings, mermaidTheme
    │   ├── text.ts                  # slugify, clamp, normalizeAnswer
    │   └── contrast.ts              # token pairs for contrast unit test
    ├── services/
    │   ├── storageService.ts        # versioned read/write/migrate/export/import
    │   ├── progressService.ts       # selectors: subject/overall progress, next module
    │   ├── searchService.ts         # MiniSearch load/query
    │   └── ai/
    │       ├── geminiClient.ts      # fetch, headers, timeout, retry, error taxonomy
    │       ├── prompts.ts           # system/user prompt builders
    │       ├── quizService.ts       # generate MCQs / math problem / viva Q / grade answer
    │       └── vivaService.ts       # Project-II viva generator/grader (reuses client)
    ├── context/
    │   ├── SettingsContext.tsx      # theme, model, font scale, install/update flags
    │   └── ProgressContext.tsx      # completions, quiz attempts, last visited
    ├── hooks/                       # useLocalStorageState, useOnline, useMediaQuery, useDialog, useRegisterSW
    ├── components/
    │   ├── ui/                      # Button, IconButton, Card, Badge, ProgressBar, Modal/Dialog, Sheet, SegmentedControl, Toast, Skeleton, EmptyState, ErrorState
    │   ├── layout/                  # AppShell, TopHeader, MobileBottomNav, DesktopSidebar, ThemeToggle, OfflineBanner, UpdateToast, SkipLink, RouteAnnouncer, ScrollToTop
    │   ├── study/                   # MarkdownRenderer, MermaidBlock, DiagramModal, Callout, Exercise, TableScroll, TocSheet, ReadingProgress, ModuleActions
    │   ├── quiz/                    # QuizLauncher, QuizSession, McqCard, MathCard, VivaCard, GradingResult, AttemptHistory, ApiKeyBanner
    │   └── project/                 # ProjectOverview, MilestoneList, MilestoneItem, WorkLog, ExpenseTracker, VivaPrep, VivaPractice
    ├── pages/
    │   ├── HomePage.tsx
    │   ├── SubjectPage.tsx
    │   ├── ModulePage.tsx
    │   ├── QuizLauncherPage.tsx
    │   ├── QuizSessionPage.tsx
    │   ├── SearchPage.tsx           # or overlay (Should)
    │   ├── ProjectHubPage.tsx
    │   ├── SettingsPage.tsx
    │   └── NotFoundPage.tsx
    └── test/                        # setup, factories, mocks (fetch, mermaid)
```

### 3.4 Route Table (HashRouter)

| Path (after `#`) | Page | Notes |
|---|---|---|
| `/` | Home | Progress ring, subject cards, Continue, quick actions |
| `/subject/:code` | Subject | Validate `code` against curriculum; unknown → NotFound |
| `/subject/:code/module/:n` | Module | `n` ∈ 1..5; lazy markdown + lazy renderer chunk; `<h1>` updates document.title |
| `/quiz` | Quiz Launcher | Pick subject/module/mode; recent attempts; key status banner |
| `/quiz/:code/:n` | Quiz Session | `?mode=mcq\|math\|viva`; full-screen route so mobile Back works; confirm before leaving mid-quiz |
| `/project` | Project-II Hub | Section tabs via local state or `?tab=` |
| `/search` | Search | Optional overlay route; query in `?q=` |
| `/settings` | Settings | Theme, key, model, data, install, about |
| `*` | NotFound | Helpful links home |

Every route: sets `document.title` (`<Page> · BCA Sem-6 Hub`), moves focus to `<main>`/`<h1>` and announces route via `aria-live` (RouteAnnouncer), scrolls to top (except browser back on lists where restoration is acceptable).

### 3.5 State Management & Data Flow
- **SettingsContext:** `{ theme, resolvedTheme, model, fontScale, setTheme, setModel, setFontScale }`; persists to `bca6:v1:settings`.
- **ProgressContext:** `{ completed: Record<ModuleId, { at: string }>, attempts: QuizAttempt[], lastVisited?: { moduleId, at }, toggleComplete, recordAttempt, markVisited }`; persists to `bca6:v1:progress`.
- **ProjectHubPage** owns `bca6:v1:project` via a `useProject` hook (debounced writes, zod-validated).
- **API key** is *not* in React context and *never* in exported data. Read on demand in `geminiClient` via `apiKeyStore` (`localStorage` `bca6:geminiKey` when "remember" ON, else `sessionStorage` `bca6:geminiKey:session`). Settings holds only key presence/masked hint in component state.
- **Content loading:** `contentRegistry.ts`:
  ```ts
  const loaders = import.meta.glob('./content/**/*.md', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>;
  export const loadModuleContent = (slug: string, n: number) => loaders[`./content/${slug}/m${n}.md`]!;
  ```
  Each Markdown file becomes its own lazy chunk. Module page wraps renderer in `<Suspense>` with a reading skeleton.
- **Derived selectors** (`progressService`): `completedCount`, `subjectProgress(code)` (0–5), `overallProgress()` (0–25), `nextModule()` (first incomplete in curriculum order, else last visited), `lastVisited()`. Project-II progress is separate (not part of /25).
- No global loading spinners; use skeletons and inline error states.

### 3.6 Persistence Schemas (`localStorage` / `sessionStorage`)

All keys prefixed `bca6:`; every JSON payload has `schemaVersion: 1`. All reads go through safe parse (try/catch + zod); corrupt data → return fallback, keep a copy at `bca6:corrupt:<key>` (best-effort) and show a one-time toast.

```ts
type ThemePref = 'dark' | 'light' | 'system';
type FontScale = 100 | 110 | 125;

interface SettingsData {            // bca6:v1:settings
  schemaVersion: 1;
  theme: ThemePref;                 // default 'dark'
  model: string;                    // default from data/models.ts
  fontScale: FontScale;             // default 100
  installPromptDismissedAt?: string;
}

interface ProgressData {            // bca6:v1:progress
  schemaVersion: 1;
  completed: Record<string, { at: string }>;       // ModuleId → completion
  attempts: QuizAttempt[];                        // capped at last 200
  lastVisited?: { moduleId: string; at: string };
}

interface QuizAttempt {
  id: string; moduleId: string;
  mode: 'mcq' | 'math' | 'viva';
  score: number; maxScore: number;
  weakTopics?: string[]; createdAt: string;
}

interface ProjectData {             // bca6:v1:project
  schemaVersion: 1;
  title: string; problemStatement: string; objectives: string[];
  techStack: string[]; guide: string;
  members: { id: string; name: string; role: string; contribution: string }[];
  repoUrl: string; demoUrl: string; budget?: number;
  milestones: { id: string; title: string; co: string[]; due?: string; status: 'todo'|'doing'|'done'; notes: string }[];
  workLog: { id: string; date: string; minutes?: number; done: string; blockers: string; next: string }[];
  expenses: { id: string; date: string; item: string; category: string; amount: number }[];
  vivaSessions: { id: string; createdAt: string; round: string; score?: number; maxScore?: number; question: string; answer?: string; feedback?: string }[]; // cap 100
}
```

- **Export:** JSON `{ app: 'bca6-portal', exportedAt, settings (minus key), progress, project }` — **MUST exclude API keys**. Download via Blob. **Import:** file picker → zod validate → show summary → user chooses Replace (confirm) or Cancel; never auto-merge partial schemas.
- **Reset options:** reset progress only; clear Project data; remove API key; clear all app data (double-confirm).
- **Quota/private mode:** catch `QuotaExceededError` and unavailable storage; fall back to in-memory store + persistent warning banner ("Progress won't be saved in this browser mode").
- **Project defaults:** pre-populate CO-tagged milestone templates on first visit (Section 6.7); user edits/deletes freely.
- `storage` event listener syncs settings/progress changes across tabs (SHOULD).

### 3.7 Error Handling & Resilience
- **Route-level ErrorBoundary** (per lazy page) with friendly message, "Reload" and "Go home"; `Suspense` fallbacks are skeletons.
- **Offline:** `useOnline` + `window` `online/offline` events; non-blocking OfflineBanner; AI actions disabled with explanation while offline; content remains fully readable.
- **Content errors:** missing module file → ErrorState with link back to subject; Mermaid render failure → inline fallback with source + "Copy"; KaTeX runtime errors render source text (validation prevents these from shipping).
- **AI errors:** typed taxonomy in Section 6.6; every failure has user-readable copy + recovery action (Retry / Open Settings / Dismiss). Never show raw stack traces or API responses containing the key.
- **Network requests:** `AbortController` timeout (default 45s) + abort on unmount/close; retry only idempotent generation calls, max 2, on 429/5xx with backoff respecting `Retry-After` when present; no retry on 400/401/403/404 or safety blocks.

### 3.8 Performance Budgets & Code Splitting

| Budget | Target | How |
|---|---|---|
| Shell JS (Home, gzip) | ≤ 150 KB | Route lazy-loading; no Markdown/Mermaid/KaTeX in shell |
| Module route JS (gzip, excl. Mermaid) | ≤ 350 KB | Markdown pipeline + KaTeX loaded only on module/quiz routes |
| Mermaid | Not in initial/module chunk | `import('mermaid')` only when a diagram nears viewport (IntersectionObserver, `rootMargin: 300px`); module-level init/queue; one render at a time; cached per `(code, theme)` |
| Content | One chunk per module | `import.meta.glob` lazy `?raw` |
| Fonts | ≤ ~150 KB total WOFF2 | Latin variable subsets via Fontsource; preload body font only |
| Precache | Document exact total; ≤ 6 MB raw | `maximumFileSizeToCacheInBytes` raised explicitly if needed (Mermaid chunk may exceed Workbox's 2 MB default); verify full offline after install |
| Images/icons | SVGs + small PNG icons | No large hero images |
| CLS | < 0.1 | Reserve space for diagrams/cards; font `size-adjust`/fallback stack; avoid injecting content above viewport |

- Document `npm run build` chunk output in README/release notes. If Mermaid precache/performance is unacceptable, evaluate build-time pre-rendered SVGs as a follow-up (Could), but do not block v1.
- Memoize `MarkdownRenderer` per content string; avoid re-rendering markdown on quiz-state changes; keep progress context selectors narrow.

---
## 4. Design System: "Midnight Scholar" (v2)

### 4.1 Design Principles
1. **Reading first:** content is the hero; chrome recedes while scrolling; generous line height; constrained measure (`max-w-3xl`, ~65–75ch).
2. **Calm dark default:** deep slate surfaces, restrained indigo accents, amber only for formulas/key math, emerald for mastery, rose for errors — never neon overload.
3. **Thumb-friendly & interruptible:** primary actions reachable at the bottom; quiz is a resumable full route; progress is always one glance away.
4. **Honest states:** every async action shows loading, empty, offline, or error state with a next step.
5. **Accessible by default:** contrast-verified tokens, semantic HTML, keyboard/focus, reduced motion, 320px reflow.

### 4.2 Theme Tokens (contrast-corrected)

Tokens are CSS custom properties: dark on `:root` (default), light under `html[data-theme="light"]`. Components use **semantic utilities only** (`bg-bg`, `bg-surface`, `bg-surface-2`, `border-line`, `text-fg`, `text-muted`, `text-accent`, `bg-accent-solid`, `text-accent-on-solid`) — no `dark:` sprinkles; themes switch automatically. Define in `index.css`:

```css
@import "tailwindcss";
@plugin "@tailwindcss/typography";
@theme inline {
  --color-bg: var(--bg); --color-surface: var(--surface); --color-surface-2: var(--surface-2);
  --color-line: var(--line); --color-fg: var(--fg); --color-muted: var(--muted);
  --color-accent: var(--accent); --color-accent-solid: var(--accent-solid);
  --color-success: var(--success); --color-warning: var(--warning); --color-danger: var(--danger);
  --font-sans: "Plus Jakarta Sans Variable", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono Variable", ui-monospace, monospace;
}
:root { color-scheme: dark; --bg:#0B0F19; /* …dark tokens… */ }
html[data-theme="light"] { color-scheme: light; /* …light tokens… */ }
```

| Token | Dark (default) | Light | Usage rule |
|---|---|---|---|
| `--bg` | `#0B0F19` | `#FAF9F6` | App background |
| `--surface` | `#131B2E` | `#FFFFFF` | Cards, sheets, nav bar |
| `--surface-2` | `#1A2338` | `#F3F1EB` | Nested surfaces, inputs, code blocks |
| `--line` | `#263248` | `#E2E8F0` | Decorative borders/dividers (not sole cue) |
| `--fg` | `#F1F5F9` | `#0F172A` | Primary text — always use for body copy, **including inside tinted callouts** |
| `--muted` | `#94A3B8` | `#475569` | Secondary text, captions, metadata |
| `--accent` | `#818CF8` | `#4338CA` | Accent **text/icons** on bg/surface (AA ≥ 4.5:1) |
| `--accent-solid` | `#4F46E5` | `#4F46E5` | Filled buttons/active pills; pair with `#FFFFFF` text (≈6.3:1) |
| `--accent-on-solid` | `#FFFFFF` | `#FFFFFF` | Text/icons on `--accent-solid` |
| `--success` | `#6EE7B7` | `#047857` | Success text/icons; fills: `#10B981` dark / `#059669` light with white only for large icons |
| `--warning` | `#FCD34D` | `#B45309` | Formula/math headings & icons (amber) |
| `--danger` | `#FDA4AF` | `#BE123C` | Error text/icons; fill `#F43F5E` used only for borders/icons/backgrounds behind `--fg` text |

**Callout tinting:** backgrounds at 8–12% alpha of the accent over `--surface`, 1px accent border at 35% alpha, **body text in `--fg`**, title/icon in accent color. This guarantees contrast even where the pure accent would fail as text in one theme.
- `:::formula` → amber (`--warning`), `:::exam-tip` → indigo (`--accent`), `:::warning` → rose (`--danger`), `:::definition` → neutral (`--surface-2`).
- **Test-driven tokens:** `src/lib/contrast.ts` lists every text/bg pair actually used; `src/lib/contrast.test.ts` computes WCAG ratios and fails if text pairs < 4.5:1 or focus/UI boundaries < 3:1. Update both together.
- **Forbidden:** using `--accent`, `--success`, `--warning`, or `--danger` as long-form body text on tinted backgrounds; using `#6366F1` as small text on dark surfaces (v1 palette issue: ≈3.8:1 on `#131B2E`).

### 4.3 Typography
- **UI & body:** Plus Jakarta Sans Variable, self-hosted via Fontsource (Latin subset); fallback `ui-sans-serif, system-ui, sans-serif`.
- **Code, formulas, numeric tables:** JetBrains Mono Variable (Latin subset); KaTeX uses its own math fonts (precached).
- Base: `html { font-size: 100%; }` = 16px; body prose `1.0625rem` (17px), `line-height: 1.75`; UI labels 0.875–1rem; headings: h1 `clamp(1.5rem, 1.25rem + 1vw, 1.875rem)` / 1.25, h2 1.375rem, h3 1.125rem, h4 1rem. Prose max-width ~68ch.
- Inputs/textarea/select font-size **≥ 16px** on mobile (prevents iOS zoom). `text-wrap: balance` for headings (progressive), `overflow-wrap: anywhere` for long URLs/identifiers.
- In-app **font scale** setting (100/110/125%) sets `document.documentElement.style.fontSize`; persisted in settings. Pinch-zoom stays enabled (never `user-scalable=no`).
- Font loading: import only Latin WOFF2 files; `font-display: swap`; preload the Plus Jakarta Sans Latin WOFF2 in `index.html`; verify emitted font files are precached.

### 4.4 Spacing, Radius, Elevation, Motion
- Spacing scale: 4px base; page gutters `px-4` (mobile), `sm:px-6`; vertical rhythm between prose sections `my-8`; card padding `p-4`/`p-5`.
- Radius: cards `rounded-2xl` (16px), buttons/inputs `rounded-xl` (12px), chips `rounded-full`, callouts `rounded-xl`.
- Elevation: avoid heavy shadows in dark mode; use surface contrast + 1px border; modals/sheets use subtle shadow + overlay `bg-black/60 backdrop-blur-sm`.
- Motion: 150–200ms ease-out for sheets/toasts/accordions only; respect `prefers-reduced-motion: reduce` (disable transforms/animations and `scroll-behavior: smooth`). No parallax or decorative loops. Theme change is instant (no transition flicker).
- Touch targets: interactive controls ≥ 44×44px (`min-h-11 min-w-11`), ≥ 8px spacing; bottom nav items each ≥ 48px tall.

### 4.5 Component Inventory (`components/ui/`)
`Button` (primary/secondary/ghost/danger; loading state with `aria-busy`), `IconButton` (requires `aria-label`), `Card`, `Badge`/`Chip`, `ProgressBar` (`role="progressbar"`, `aria-valuenow/min/max`, visible label), `Dialog` (native `<dialog>` or portal with focus trap, Escape, overlay click optional, restore focus, scroll lock, `aria-labelledby`), `Sheet` (mobile bottom sheet with drag handle optional, still keyboard accessible), `SegmentedControl` (radiogroup semantics for mode switching), `Toast` (`aria-live="polite"`), `Skeleton`, `EmptyState`, `ErrorState`, `SectionHeading`, `KeyValueRow`, `StatCard`.

### 4.6 Accessibility Requirements (target WCAG 2.2 AA)
- **Landmarks:** skip link ("Skip to content") → `<header>`, `<nav aria-label="Primary">`, `<main id="main">`; one `<h1>` per page; logical heading order in content (H2 → H3, never skip levels in authored Markdown).
- **Navigation state:** active tab uses `aria-current="page"`; icons always paired with visible text labels in nav; back button has accessible name.
- **Dialogs/modals (diagram expand, TOC sheet, confirmations):** focus moves in, is trapped, Escape closes, focus returns to trigger, background inert, body scroll locked; `aria-modal="true"`, labelled by title.
- **Exercises:** use native `<details>/<summary>` (or button with `aria-expanded`/`aria-controls`); summary text "Show answer"/"Hide answer" visibly; answers reachable by keyboard.
- **Quiz:** each MCQ in `<fieldset>` with `<legend>` (question); options are radio inputs or buttons with `aria-pressed`; after submit, correct/incorrect indicated by **icon + text + color** (never color alone); result region `aria-live="polite"`; grading shows text feedback near the input; inputs labelled, hints via `aria-describedby`, errors via `aria-invalid`.
- **Diagrams:** Mermaid blocks include accessible title/description (`accTitle`/`accDescr` in diagram source or caption) and rendered wrapper `role="img"` + `aria-label`; provide a "View diagram source" fallback. Exam-tip tables need header rows (`<th scope="col">`) — authored Markdown tables always include headers.
- **Progress:** progress bars have text equivalents ("8 of 25 modules · 32%"); completion toggles expose pressed state and announce changes.
- **Forms/settings:** visible labels, show/hide key toggle with `aria-pressed`, Test button busy state, inline success/error messages, no placeholder-only labels.
- **Zoom/reflow:** usable at 320 CSS px width and 200% text zoom without loss of content/function (except 2D tables/diagrams/code which may scroll within labeled regions).
- **Status messages:** offline banner, update toast, save confirmations use appropriate `role="status"`/`aria-live`; avoid assertive alerts except blocking errors.
- **Focus visible:** 2px `--accent` ring with 2px offset on all focusable elements (never remove outlines); focus ring visible on both themes.
- **Language:** `<html lang="en-IN">`; abbreviations (CIA, ESE, CO, DLP, HDFS) expanded on first use in content.
- **Motion:** `prefers-reduced-motion` respected; no auto-playing carousels/videos.

### 4.7 Mobile & Responsive Layout Rules
- **Viewport meta:** `width=device-width, initial-scale=1, viewport-fit=cover` (no maximum-scale/user-scalable restrictions). Theme-color meta for dark (`#0B0F19`) and light (`#FAF9F6`) via `media` queries.
- **Safe areas:** Tailwind v4 includes `min-h-dvh`/`h-dvh`; it has no `pb-safe`/`pt-safe` utilities, so define them explicitly:
  ```css
  @utility pt-safe { padding-top: env(safe-area-inset-top); }
  @utility pb-safe { padding-bottom: env(safe-area-inset-bottom); }
  ```
- **Mobile shell (`< md`):**
  - Sticky `TopHeader` (`h-14`, back button on subroutes, title truncated, optional TOC action). Respects top safe area.
  - `<main>` inside `mx-auto w-full max-w-3xl px-4 sm:px-6`, bottom padding `calc(4rem + env(safe-area-inset-bottom) + 1.5rem)` (plus extra clearance on ModulePage for the FAB).
  - Fixed 4-tab `MobileBottomNav`: Subjects (`/`), AI Quiz (`/quiz`), Project-II (`/project`), Settings (`/settings`); height 4rem + `pb-safe`; translucent `--surface` with border-top; `aria-current`; active icon+label in `--accent`; labels always visible.
  - Module FAB "Quiz me" sits **above** the nav: `bottom: calc(4rem + env(safe-area-inset-bottom) + 1rem)`, right `1rem`, z-index below dialogs; never overlaps nav or last content (extra bottom padding). Hide while a dialog is open.
- **Desktop shell (`≥ md`):** fixed left sidebar 240px (`DesktopSidebar`) with brand, 4 nav items, theme toggle, offline indicator; `<main class="md:pl-60">` containing `max-w-3xl mx-auto px-6 py-8`; bottom nav hidden; module FAB becomes an inline sticky action or stays bottom-right within the content column.
- **Overflow prevention (fix causes, don't hide with `overflow-x: hidden`):**
  - Flex/grid children containing prose need `min-w-0`; `img, svg, video { max-width: 100%; height: auto; }`.
  - Tables: wrapper `div.table-scroll` with `overflow-x: auto; -webkit-overflow-scrolling: touch;` and `role="region"` + `aria-label="Table"` + `tabindex="0"`.
  - Display math: `.katex-display { overflow-x: auto; overflow-y: hidden; padding-block: 0.5rem; }`; inline math wraps naturally.
  - Code blocks and Mermaid wrappers scroll horizontally inside their own boxes.
  - Long URLs/words: `overflow-wrap: anywhere` in prose.
  - E2E asserts `document.documentElement.scrollWidth <= window.innerWidth` at 375px and 320px on every route, **after expanding all answers and opening tables/diagrams**.
- **Dialogs on mobile:** full-screen sheet (`inset-0`, `overflow-y-auto`, `pb-safe`) for diagram expand and TOC; centered max-w-lg dialog on `sm+`. Body scroll lock; `100dvh` (not `100vh`) to avoid iOS URL-bar clipping.
- **Print (Should):** `@media print` hides nav/header/FAB/dialogs, forces light ink-on-white, expands details content? (native details print only if open; provide "Print module" button that opens all details before `window.print()`? Optional; at minimum clean header/footer hiding.)

---
## 5. Content Engine & Authoring Specification

### 5.1 Markdown Pipeline (`MarkdownRenderer.tsx`)
- **Input:** raw Markdown string + `variant: 'study' | 'ai'` (default `'study'`). Memoized by `(content, variant, resolvedTheme)`; theme only affects Mermaid, so isolate Mermaid in `MermaidBlock` to avoid re-parsing Markdown on theme change.
- **Plugins:**
  - `remarkPlugins`: `remarkGfm`, `remarkMath`, `remarkDirective`, `remarkDirectivesToComponents` (custom, Section 5.2). In `variant="ai"`: same minus directives, and Mermaid fences render as plain code (never execute diagrams from AI output).
  - `rehypePlugins`: `rehypeSlug`, `[rehypeKatex, { throwOnError: false, strict: false }]`. **No `rehype-raw`, no `dangerouslySetInnerHTML` anywhere.**
- **Component mapping:**
  - `h2/h3`: slug ids (from `rehype-slug`) + subtle anchor link; collected for TOC. The leading `h1` of study content is not rendered (ModulePage supplies the single page H1 from `curriculum.ts`).
  - `table`: wrapped in labeled, focusable `div.table-scroll` (`overflow-x-auto`, `tabIndex={0}`, `role="region"`).
  - `a`: external links get `target="_blank" rel="noopener noreferrer"` and an external-link icon hint; internal links use router where applicable.
  - `img`: `loading="lazy"`, `decoding="async"`, `max-width: 100%`.
  - `pre`/`code`: inspect child `code` props; if `className` contains `language-mermaid` and `variant === 'study'`, render `<MermaidBlock code={…} />` **instead of** `<pre>` (avoid invalid `<pre><div>`); other code blocks render `<pre class="code-block"><code /></pre>` with horizontal scroll and a copy button (optional).
  - Custom directive nodes: `Callout` and `Exercise` (below).
- **TOC:** after render (or from mdast), collect `h2,h3` into `{ id, text, level }[]`; ModulePage shows a "Contents" button opening `TocSheet` (focus-managed); clicking scrolls to heading and closes sheet. TOC is hidden/empty if < 2 headings.
- **AI variant safety:** AI strings are never interpreted as HTML, directives, or Mermaid; only GFM + math render. Cap rendered AI text length (e.g., 20k chars); truncate defensively.

### 5.2 Directives (callouts & exercises) — replaces raw HTML `<details>`

Syntax (powered by `remark-directive`; outer exercise uses four colons so it can contain a three-colon answer):

```md
:::formula{title="RSA key generation"}
$$ n = p \times q,\quad \varphi(n)=(p-1)(q-1),\quad e\cdot d \equiv 1 \pmod{\varphi(n)} $$
:::

:::exam-tip{title="Exam tip"}
Compare symmetric vs asymmetric encryption in a table — asked often for 5 marks.
:::

::::exercise{title="Q1 · RSA encryption (5 marks)"}
Encrypt the message $m = 65$ using $p=61$, $q=53$, $e=17$. Show every step.
:::answer
**Step 1 — modulus.** $n = 61 \times 53 = 3233$. …
:::
::::
```

- **Callout types (fixed set):** `formula` (amber), `exam-tip` (indigo), `warning` (rose), `definition` (neutral). Optional `title` attribute; default titles ("Formula", "Exam tip", "Watch out", "Definition"). Body is normal Markdown (math, lists, tables allowed). Rendered as `<aside class="callout callout-<type>" aria-label="<title>">` with icon + title + body (body text in `--fg`).
- **Exercise:** rendered as `<section class="exercise">` with title, question body, then native `<details class="exercise-answer"><summary>Show answer</summary><div class="exercise-answer-body">…answer…</div></details>`. Answer Markdown supports math/tables/diagrams. The directive plugin converts the `exercise` container and extracts its `answer` child; see Appendix B for the implementation sketch. Validation requires every exercise to contain exactly one non-empty `answer`.
- Callouts/exercises may be nested only as allowed by the directive syntax; no raw HTML is supported in content.

### 5.3 Math Authoring Rules (KaTeX)
- Inline `$...$`, display `$$...$$` on their own lines with blank lines around them. Do not put blank lines inside a `$$` block.
- **Currency:** use **`₹` or `INR`** in prose/tables (e.g., `₹500`, `INR 1,200`). If `$` must be used for currency, escape it: `\$500`. Never write unescaped `$100 … $200` — KaTeX/remark-math will parse the text between them as math. This rule is part of the validator.
- Use `\text{...}` for units/words inside math (`\text{ms}`, `\text{mod}` via `\pmod{n}`), `\times` not `*`, `\le`, `\ge`, `\ne`, `\approx`; percentages as `\%`; multi-step derivations in `\begin{aligned} … \end{aligned}`; wide equations split with `aligned` or rendered as steps in prose.
- Prefer `\pmod{n}` for modular arithmetic, `\varphi(n)` for Euler's totient (define it first), `\gcd`, `\mid`. Use `\operatorname{Var}`/`\sigma^2` consistently per module.
- Runtime renders errors as visible source (`throwOnError: false`); the validator compiles every math node with `throwOnError: true` so broken TeX never ships.
- Don't use math for layout/colored boxes; callouts exist for that.

### 5.4 Mermaid Rules
- **Runtime behavior (`MermaidBlock`):**
  - Dynamic `import('mermaid')` only when the block is within ~300px of viewport (`IntersectionObserver`); show a skeleton placeholder with reserved min-height (reduces CLS).
  - Single module-level render queue; unique DOM id from `useId()`; `mermaid.initialize()` once per resolved theme with `securityLevel: 'strict'`, `theme: 'base'`, and `themeVariables` mapped from the active token palette (dark/light map in `src/lib/markdown/mermaidTheme.ts`), `fontFamily` = Plus Jakarta Sans; `flowchart: { useMaxWidth: true, curve: 'basis' }`.
  - Re-render on theme change (re-init + render), caching last successful SVG per `(code, theme)` in memory. Never cache in `localStorage`.
  - Render errors: `<pre>` fallback with original source, short "Diagram couldn't render" note, and **Copy source** button; never crash the page.
  - Wrapper: horizontally scrollable container; caption/figure (`<figure>` with `<figcaption>` if a caption paragraph follows? Simpler: wrapper has `role="img"` + `aria-label` from diagram `accTitle` or "Diagram"; visible "Tap to expand" button opens `DiagramModal`).
  - **`DiagramModal`:** full-screen on mobile (centered on desktop), scroll + zoom controls (100% / 150% / 200% / reset) with transform scaling, "View source" toggle, close button + Escape + overlay click, focus trap, restores focus. Never sets `maximum-scale=1`.
- **Authoring guidelines (mobile-first):**
  - Default to `flowchart TD` (or `LR` only for short 3–4 node flows). Keep ≤ 6–7 nodes per rank, ≤ ~18 nodes total; short labels (≤ 4 words) with `<br/>` only when needed.
  - Supported: `flowchart`, `sequenceDiagram` (≤ 6 participants, short aliases), `classDiagram` (small), `stateDiagram-v2`, `erDiagram` (only when essential; keep attribute lists short, it scrolls inside expand modal), `pie`, `timeline`/`mindmap` sparingly.
  - Quote labels containing punctuation/parentheses: `A["Name (v2)"]`. Avoid `click` actions, external images/links, raw HTML styling, and heavy `classDef`/`style` overrides — let the theme tokens style fills/strokes. If a specific highlight is needed in both themes, use `classDef` only with colors that pass in both themes, or avoid it.
  - Include accessibility metadata where supported (`accTitle:` / `accDescr:` frontmatter or directives) — validator warns if missing on unlabeled diagrams; every diagram also has a visible **Figure N. Caption** paragraph after it explaining what to notice.
  - Syntax is verified by the Playwright diagram smoke test (all diagrams render, zero `.mermaid-error` placeholders) and by manual preview.

### 5.5 Module File Template (mandatory order/headings)

Every `src/content/<slug>/m<N>.md` MUST start with the exact H1 and contain these H2 sections in order:

````md
# Module 3: Cryptography

## 0. Syllabus Map
- [ ] Historical perspectives and cryptography in practice
- [ ] …every syllabus keyword/topic for this module, check-boxed…

## 1. Simple Overview
Plain-English explanation (≈100–180 words): what this module is about, why it matters, how it connects to previous/next modules.

## 2. Core Concepts
### 2.1 <topic>
…covers every syllabus keyword, with definitions (use `:::definition` for key terms), tables, comparisons…

## 3. Diagrams
```mermaid
---
accTitle: Cryptography goals
accDescr: Flow showing plaintext, encryption, ciphertext and decryption
---
flowchart TD
  ...
```
**Figure 1. <caption explaining what to notice>**

## 4. Formulas & Worked Examples
:::formula{title="…"}
$$ … $$
:::
### Worked Example 4.1 — <name>
**Given:** … **Find:** …
**Step 1.** … (every step shown; final answer boxed/clear; verification note; common mistake `:::warning`)

## 5. Exam Focus
- High-yield definitions, comparison tables, 5-mark answer frames, common mistakes
:::exam-tip{title="Exam tip"}
…
:::

## 6. Quick Revision
- ≤ 15 bullet recap + one formula/summary callout

## 7. Practice Questions
::::exercise{title="Q1 · 2 marks"}
…
:::answer
…
:::
::::
… 3–5 exercises total, mixed short/long/numerical …
````

- Module metadata (code, module n/5, hours, COs, Bloom, credits) is NOT duplicated in Markdown; `ModulePage` renders it from `curriculum.ts` above the content and renders the title as the page's single `<h1>`. The file's leading H1 must exactly equal `Module N: <canonical title>` (used by validation) but is **skipped during rendering** by `MarkdownRenderer` on ModulePage so no duplicate H1 appears.
- `## 0. Syllabus Map` checkboxes are informational study checklists (rendered disabled/read-only via CSS/ARIA or as plain list; do not persist them separately in v1; module completion is separate).

### 5.6 Content Quality Bar
- **Length:** 1,800–3,500 words per theory module; math-heavy modules (Cyber M3, Big Data M1, Cloud M2/M3, ITES M1) 2,200–4,000 words including worked steps. Reading time 8–15 minutes.
- **Coverage:** every keyword from Section 2.3 appears in prose (bold on first definition), not just in the Syllabus Map checklist; depth proportional to contact hours (e.g., Cloud M2 = 20H gets the richest treatment; Cyber M4/M5 = 5H each stay tight but complete).
- **Diagrams:** at least 1 Mermaid diagram (2 preferred: one conceptual, one flow/sequence); for diagram-light topics (ITES M1, Big Data M5) a clear comparison table plus 1 diagram is acceptable, never zero.
- **Worked examples:** mandatory table in Section 2.4; every step shown, numbers verified, interpretation given ("what this means"), common mistakes flagged.
- **Exercises:** 3–5 per module with marking hints (2/5/10-mark style where natural); answers are complete model answers with step marks/keywords, not one-liners. Numerical answers include the worked solution.
- **Language:** clear Indian English, short sentences, jargon defined on first use, consistent terminology; exam-ready phrasing ("Define…", "Differentiate…", "Explain with a diagram…"). No filler, no duplicated textbook paragraphs, no placeholder/TODO text.
- **Accuracy:** legal/statutory content (IT Act 2000, IPR statutes, TRIPS/WIPO) verified against authoritative public sources and written at textbook depth (avoid speculative amendments/numbers without verification); algorithms/math independently recomputed; current tools (Tableau, Hive, etc.) described conceptually per syllabus scope.
- **Enrichment:** India-specific examples and "Beyond the syllabus" notes are welcome inside `:::exam-tip` or clearly titled "Enrichment" sub-bullets, never replacing required coverage.

### 5.7 Automated Content Validation (`scripts/validate-content.ts`, `npm run validate:content`)
Runs in CI and as `prebuild` (must exit non-zero on errors; warnings allowed). Checks per module file:
1. **Existence & H1:** all 25 files exist at canonical paths; H1 equals `Module N: <title>` from `curriculum.ts`.
2. **Structure:** required H2 headings present in order (§0–§7; allow extra H2? No — reject unknown H2s except optional `## 8. Enrichment`); heading levels don't skip; bail on malformed directive fences.
3. **Coverage:** every keyword in `curriculum.ts.modules[].mustCover` matched case-insensitively with word-boundary/normalization, allowing entries in `scripts/syllabus-synonyms.ts` (explicit, reviewed); report missing terms per module. Keyword must appear outside §0 Syllabus Map (so the checklist alone can't satisfy coverage).
4. **Length:** word count (strip code/math/directives) within min/max; reading time estimate.
5. **Diagrams:** ≥ 1 ```` ```mermaid ```` block; each exercise/formula etc. directive well-formed; Mermaid block includes `accTitle`/`accDescr` or a following `**Figure` caption (warning if missing); no `click` lines / external URLs inside Mermaid.
6. **Math:** parse with unified (`remark-parse` → `remark-math` → `remark-rehype` → `rehype-katex` with `throwOnError: true`); report TeX compile errors with line/snippet; flag unescaped `$` immediately before digits outside math/code (currency rule).
7. **Exercises:** 3–5 `exercise` directives, each with exactly one non-empty `answer`; no empty `details`; answers not shorter than question.
8. **Hygiene:** no raw HTML tags outside code/math (except Mermaid `<br/>` inside fences), no `TODO|TBD|lorem|placeholder`, no unbalanced code fences, no trailing-colon module titles, no broken relative links.
9. **Manifest cross-check:** `curriculum.ts` counts = 5 theory subjects × 5 modules + Project-II; credits total 20; all content files referenced; every file mapped.
Output: grouped errors/warnings with file paths; summary table (words, diagrams, exercises per module). CI fails on any error.

---
## 6. Feature Specifications

### 6.1 App Shell & Navigation
- **Tabs (mobile bottom nav, desktop sidebar):**
  1. **Subjects** → `/` (Home) — icon `BookOpen`
  2. **AI Quiz** → `/quiz` — icon `Sparkles` (or `BrainCircuit`)
  3. **Project-II** → `/project` — icon `FolderKanban`
  4. **Settings** → `/settings` — icon `Settings`
- Top header: route title, back button on subroutes, offline badge; quick theme toggle icon button on Home (44×44, `aria-label` reflects action). Desktop sidebar also shows brand "BCA Sem-6 Hub", theme toggle, and version.
- Global overlays: `OfflineBanner` (appears under header when offline), `UpdateToast` (PWA update), toasts, route announcer (visually hidden `aria-live="polite"`), skip link.
- Install prompt card: captured `beforeinstallprompt` (Chromium) shown dismissibly on Home/Settings; on iOS show static "Share → Add to Home Screen" instructions. Never nag on every visit; remember dismissal timestamp in settings.

### 6.2 Home Page (`/`)
- **Hero summary:** greeting-free utility header with overall progress ring ("X of 25 modules", percent) + quick actions: **Continue studying** (next incomplete module or last visited), **Practice quiz** (`/quiz`), **Project-II** (`/project`).
- **Subject cards (in syllabus order: BCA60116, BCA60117, BCA60118, BCA60119, BCA60206):** code badge, exact course name, type badge (`Major`/`Minor`), credits, progress bar `n/5`, next incomplete module title, "Open" affordance. Entire card is one accessible link with clear focus ring.
- **Project-II card** (separate, after theory subjects): BCA68120, "2 credits · workspace", milestone progress (done/total) + link.
- **Install PWA card** (dismissible) on mobile browser only; hidden when already installed (`display-mode: standalone`).
- **Offline copy:** all data local; Home works fully offline.
- Empty state never needed (25 modules static); when 25/25 complete show a subtle "All modules complete 🎉 — revise with Quiz" banner (not confetti loops).

### 6.3 Subject Page (`/subject/:code`)
- Header: code, exact course name, type, credits, contact hours, `CIA 40 + ESE 60` info row (from syllabus; no invented weightage). Back to Subjects.
- **Course Outcomes:** collapsible card listing CO1… with exact text (trimmed slightly only if needed, never change meaning) and Bloom/mapped modules chips.
- **Modules list (M1→M5):** each item shows number, exact title, contact hours, CO/Bloom chips, completion check (emerald icon + "Completed" text, not color-only), tap targets ≥ 56px; completed modules visually secondary but still tappable.
- **Progress summary:** `n/5` bar + "Next up" CTA.
- **CO ↔ Module mapping:** responsive table (desktop) / cards (mobile) derived from curriculum.
- **Books:** collapsible "Text & Reference Books" list from curriculum (title, author, edition/publisher).
- Unknown code → NotFound.

### 6.4 Module Study Page (`/subject/:code/module/:n`)
- **Route validation:** code and `n` (integer 1–5) must exist; else NotFound.
- **Header block:** breadcrumb/back to subject; H2-style module label "Module N of 5"; H1 exact title; meta chips: contact hours, mapped COs, Bloom levels; completion toggle (`Mark complete` / `Completed ✓`, `aria-pressed`, persists immediately + toast; announces). Reading-time estimate and word count optional.
- **Reading progress bar:** thin fixed top bar (below header) based on scroll progress; hidden for `prefers-reduced-motion`? It's not motion-heavy; fine. `aria-hidden` decorative (content is linear).
- **Content:** lazy-load raw markdown via `contentRegistry` (Suspense skeleton with reserved header to avoid layout jump); render `MarkdownRenderer`; top "On this page" button opens `TocSheet` when ≥ 2 headings; bottom prev/next module navigation within the subject ("← Previous: M2 …", "Next: M4 … →", last module → "Back to subject"); inline completion CTA at end.
- **FAB "Quiz me":** opens `/quiz/:code/:n` with mode chooser sheet (MCQ / Math-Numerical / Viva) or navigates to Quiz Launcher prefilled. FAB hidden when API key missing? No — still visible; Quiz Session shows `ApiKeyBanner` with "Add API key in Settings" CTA (never blocks viewing static exercises).
- **TOC sheet:** lists H2/H3 with active-section highlight optional; click → smooth scroll (instant if reduced motion) with heading offset for sticky header; closes sheet; focuses target heading (`tabIndex=-1`).
- **Resume:** on visit, update `lastVisited` (debounced); Home "Continue" goes to first incomplete module else last visited. Scroll-position restore is Could (skip in v1).
- **Print button (Should):** opens all exercise details, hides chrome via print CSS, calls `window.print()`.
- **Deep links:** HashRouter URL shareable; unknown module content load failure shows ErrorState with retry/back.

### 6.5 Global Search (Should)
- Entry points: search icon button in Home header and a compact search field on `/search` (also `Ctrl/Cmd+K` on desktop optional). Route `/search?q=`.
- **Index generation:** `scripts/build-search-index.ts` (run in `predev`/`prebuild` and CI) reads curriculum + Markdown, strips math/code/directives noise, emits `public/search-index.json`: one doc per module `{ id, subjectCode, subjectName, title, headings[], topics[], text }` plus optional per-section entries (e.g., heading anchors) for precise results. Keep JSON ≤ ~400 KB raw.
- **Runtime:** load MiniSearch + index lazily on first search focus; configure fields `title` (boost 3), `topics` (2), `headings` (2), `text` (1), prefix search, fuzzy 0.2; debounce input 150ms; results show subject code + module title + matched heading/snippet + link to module (and optional `#heading-slug` — note HashRouter double-hash anchors need handling; simplest: link to module and scroll to heading via router state `{ headingId }`).
- Empty query → recent/all modules; no results → friendly empty state with suggestions; works offline after precache (file precached).
- Accessibility: `role="search"` form, labelled input, results in list with `aria-live` count, keyboard navigable.

---
### 6.6 BYOK Gemini AI Quizzer (`services/ai/`)

**Security model (state this honestly in Settings):**
- The key lives only in this browser: `localStorage["bca6:geminiKey"]` when "Remember on this device" is on; otherwise `sessionStorage["bca6:geminiKey:session"]` (cleared when the tab closes). Neither is encrypted; anything running on this origin (browser extensions, someone with device access) can read it. **Never call it "secure storage".** Copy: "Stored only in this browser. Anyone with access to this device/browser profile can read it."
- Never place the key in URLs, query strings, logs, error messages, analytics (none exist), or exported backups. Send it only in the `x-goog-api-key` request header to `https://generativelanguage.googleapis.com`.
- Settings guidance: create a dedicated key in Google AI Studio, restrict it to the **Generative Language API**, add an HTTP-referrer restriction for the deployed origin (e.g., `https://<user>.github.io/*`; add localhost origins only while developing), set budget alerts, and revoke/rotate if exposed. Show masked hint (`AIza…` + last 4 chars). Provide **Remove key** and **Test connection**.
- No user-supplied content is rendered as HTML/Mermaid/directives; AI text renders via `MarkdownRenderer variant="ai"` (GFM + KaTeX only) after Zod validation. No `console.log` of requests/responses.

**Models (`src/data/models.ts`):** default `gemini-2.5-flash`; curated options (e.g., `gemini-2.5-flash-lite`, `gemini-2.5-pro`) plus a "Custom model ID" text field. Model IDs change over time — the list is data, not logic. `MODEL_NOT_FOUND` errors point users to Settings. Verify available IDs when implementing Phase 6.

**Client (`geminiClient.ts`):**
- `generateJson<T>({ model, systemInstruction, userPrompt, schema, signal, maxOutputTokens })` → `POST https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, headers `Content-Type: application/json` + `x-goog-api-key`, body:
  ```json
  {
    "systemInstruction": { "parts": [{ "text": "…" }] },
    "contents": [{ "role": "user", "parts": [{ "text": "…" }] }],
    "generationConfig": {
      "temperature": 0.35, "topP": 0.95, "maxOutputTokens": 2048,
      "responseMimeType": "application/json",
      "responseSchema": { "…": "Gemini schema for T (verify current field name/support)" }
    }
  }
  ```
  Use `responseSchema`/`responseJsonSchema` per current API docs at implementation time. Even with JSON mode, parse defensively and validate with Zod.
- **Timeout & abort:** combine caller `AbortSignal` with 45s timeout (`AbortSignal.any` or manual controller). Abort on unmount/quit; aborted requests produce no toast.
- **Retry:** only for network errors, 429, 500, 503, 504 — max 2 retries with exponential backoff + jitter (≈1s, 3s), honoring `Retry-After` (capped 10s). Never retry 400/401/403/404, safety blocks, or Zod validation failures (optionally 1 regeneration if JSON fails validation).
- **Response extraction:** join text from `candidates[0].content.parts[].text`; if `promptFeedback.blockReason` or `candidates` empty or `finishReason` in `SAFETY|RECITATION|BLOCKLIST|PROHIBITED_CONTENT` → `SAFETY_BLOCKED`; if `finishReason === 'MAX_TOKENS'` → `TRUNCATED` (retry once with higher limit or show error). Strip accidental ```json fences, then `JSON.parse` → `schema.safeParse` → typed result; failure → `BAD_RESPONSE`.
- **Error taxonomy (map to user copy + action):**

| Code | Detection | User message (short) | Action |
|---|---|---|---|
| `NO_KEY` | no stored key | "Add your Gemini API key to start practicing." | Button → Settings |
| `INVALID_KEY` | 400/401/403 with API key error (or 400 `API_KEY_INVALID`) | "That API key was rejected." | Edit key in Settings |
| `MODEL_NOT_FOUND` | 404 | "This model isn't available for your key." | Choose another model |
| `RATE_LIMITED` | 429 | "Rate limit reached. Wait a moment and retry." | Retry (disabled while waiting) |
| `OFFLINE` | `!navigator.onLine` or fetch TypeError offline | "You're offline. AI quizzes need internet." | Retry when online |
| `TIMEOUT` | abort timeout | "The request timed out." | Retry |
| `SERVER` | 5xx after retries | "Gemini is busy right now." | Retry |
| `SAFETY_BLOCKED` | blocked prompt/candidate | "The response was blocked. Try a different mode or retry." | Retry / change mode |
| `TRUNCATED` | `MAX_TOKENS` | "The response was cut off." | Retry |
| `BAD_RESPONSE` | JSON/Zod failure | "The AI returned an unexpected format." | Retry |
| `ABORTED` | unmounted/quit | (no message) | — |

- **Test connection:** `GET /v1beta/models/{model}` with `x-goog-api-key` (validates key + chosen model without generating tokens); show success with model display name or mapped error. (If API differs, fall back to a 1-token generate request.)

**Context-grounded prompting (`prompts.ts`):**
- Input: cleaned module Markdown (strip directive wrapper lines but keep their content; keep headings/math/tables/diagrams as text), subject code/name, module number/title, COs, Bloom, syllabus keyword list, mode, marks/count.
- System prompt: "You are an examiner for Brainware University BCA Semester VI (course BCAxxxxx, Module N: Title). Write questions **strictly** from the supplied module content. Do not introduce facts, tools, or examples absent from it. Use clear Indian English at exam level. Use LaTeX `$...$` for math. No HTML. No markdown code fences around JSON. If content is insufficient for the requested item, choose the closest well-supported concept." Include a mini rubric: MCQs single unambiguous answer, 4 options, plausible distractors, explanation references the concept; math problems self-contained with clean numbers and stated rounding; viva questions university-style (5-mark scale).
- User prompt: `<module_content>…</module_content>` + task instructions. Cap content at 30,000 chars (truncate at a section boundary with a note); validator reports max module size so truncation should never occur in practice.
- **Schemas (Zod + Gemini schema; exact JSON shapes in Appendix A):**
  - `McqQuiz`: `{ questions: [{ id, question, options[4], correctIndex, explanation, syllabusTopic, difficulty }] }` — exactly 5; reject "all/none of the above".
  - `MathProblem`: `{ problem, marks, hint, expectedSteps[], finalAnswer, acceptedAnswers[], tolerance, unit, solution }` — hidden until submit; `marks` 5 default.
  - `VivaQuestion`: `{ question, marks, keyPoints[], rubric[], modelAnswer }` — hidden rubric/modelAnswer until submit.
  - `GradeResult`: `{ verdict, score, maxScore, feedback, whatWentWell[], mistakes[], missingKeywords[], stepsReview[], modelAnswer, tips[] }` (fields optional per mode).
- **Generation safeguards:** verify `questions.length === 5`, 4 unique non-empty options, `correctIndex` 0–3, non-empty explanation; clamp `marks` 1–10; clamp `tolerance` 0–5%; cap all string lengths (e.g., 4,000 chars) before rendering; truncate arrays. If MCQ validation fails, one automatic regeneration, then `BAD_RESPONSE`.

**Modes & flows:**
1. **MCQ (local grading, zero extra calls):** 5 questions shown one at a time. Client shuffles options (Fisher–Yates) and remaps `correctIndex`; selection → Submit → feedback (icon + "Correct"/"Incorrect", explanation, syllabus topic) → Next. Results: score /5, percentage, per-topic breakdown, review list, weak topics, "Try again" (fresh generation, new call) and "Back to module". Record attempt.
2. **Math / Numerical:** show problem + marks + optional Hint button. Student enters Working (textarea, optional) and Final answer (required). On submit: normalize answer (trim, NFKC, strip spaces/commas/currency symbols, unify minus); if expected numeric and student numeric: compare with `tolerance` (absolute if tolerance ≥ 1? define: numeric correct if `|s − e| ≤ max(tolerance, |e| × 1e-6)`; exact integer accepted; if `acceptedAnswers` contains normalized string match → correct). If deterministically correct → show "Correct" + full `solution`/`expectedSteps` (no grader call needed). Else call `gradeMathAnswer` with problem, expectedSteps, finalAnswer, acceptedAnswers, solution, student answer/working → `GradeResult`; display score/marks, verdict badge, feedback, step review, mistakes, model solution. A deterministic "incorrect" for numeric answers can still be sent to grader for partial credit on working — send to grader whenever working is non-empty OR answer mismatches. Record attempt.
3. **Viva / Long-answer:** show 5-mark question; textarea (min 20 chars, char counter, max 6,000); Submit → `gradeVivaAnswer` with question, keyPoints, rubric, modelAnswer, student answer → score/max, verdict, whatWentWell, missingKeywords chips, structure feedback, modelAnswer, tips. Show "Compare with model answer". Record attempt. The same grader powers Project-II viva.

**Quiz UX rules:**
- **Launcher (`/quiz`):** API key status banner (`ApiKeyBanner` — no key / session-only / remembered masked hint; CTA to Settings); subject + module selectors (default last visited/first incomplete); mode `SegmentedControl` with one-line descriptions; Start disabled with visible reason if offline/no key; recent attempts (latest 10, module, mode, score, date, relative time via `Intl.RelativeTimeFormat`); "Clear quiz history" (confirm).
- **Session (`/quiz/:code/:n?mode=`):** states = generating (skeleton + rotating status text, Cancel), active, grading (for math/viva submit), results, error. Back/close mid-session asks confirmation; `AbortController` aborts in-flight call; no partial attempt recorded. On completion, persist attempt via `ProgressContext`; results offer Retry / Back to module / New quiz.
- **Disclaimer on results:** small "AI-generated — verify with your notes/textbook" line.
- **Offline:** checking online status happens at Start, Submit, Retry; if connection drops, keep current question/typed answer on screen, show banner, allow Retry; nothing crashes or clears input.

---
### 6.7 Project-II Hub (`/project`, BCA68120)

Purpose: a local workspace for the 2-credit Project-II course, aligned to its COs (no official module list exists in the syllabus). Header shows code, name, `2 credits · CIA 40 + ESE 60`, and a collapsible CO1–CO4 reference. Tabs (or segmented sections, persisted via `?tab=`): **Overview · Milestones · Work Log · Expenses · Viva Prep**. All edits save debounced (~400ms) with a subtle "Saved" indicator; invalid/empty fields tolerated.

- **Overview:** editable project title, problem statement, objectives (list add/remove), tech stack (tag input), guide/supervisor, team members (name, role, contribution — supports CO3 fair-credit evidence), repo URL, demo URL, optional budget (INR). Sensible defaults (empty) with placeholder examples, never fake data.
- **Milestones (CO-tagged template, fully editable):** default checklist generated on first load:
  | Milestone | CO | Suggested focus |
  |---|---|---|
  | Team formation & role charter | CO3 | roles, communication plan |
  | Problem statement & scope freeze | CO1 | problem, objectives, constraints |
  | Synopsis/abstract submission | CO4 | written communication |
  | Requirement analysis (SRS) | CO1 | functional/non-functional requirements |
  | Tech stack selection & feasibility | CO1, CO2 | platform, database, cost |
  | ER diagram & system architecture | CO1, CO4 | design documentation |
  | UI/UX wireframes | CO1 | screens & flows |
  | Implementation sprints | CO1, CO2 | build core modules, schedule |
  | Testing & QA | CO2, CO4 | test cases, bug log |
  | Deployment & demo preparation | CO1, CO2 | hosting, demo script |
  | Final report drafting | CO4 | format, chapters, references |
  | Viva PPT & mock viva | CO4 | slides + rehearsal |
  | Final submission & viva | CO4 | deliverables checklist |
  Each item: title (editable), CO chips (read-only from template), due date (optional), status `todo/doing/done` (cycle via accessible control/select), notes (collapsible textarea), delete, reorder optional (skip). Add custom milestone (title, CO multi-select, due date). Progress bar `done/total` shown on Hub header and Home card; overdue items (due < today and not done) marked with text "Overdue" + rose icon.
- **Work Log (supports CO2 deadlines):** entries `{ date, minutes?, done, blockers, next }`; add/edit/delete; newest first; total logged time summary. Optional, no pressure.
- **Expenses (supports CO2 "documenting expenditures"):** entries `{ date, item, category (Hardware/Software/Hosting/Printing/Travel/Other), amount INR }`; total and remaining vs optional budget; simple table/cards; delete. Uses `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`.
- **Viva Prep:**
  - **Static offline kit (no key needed):** universal BCA viva question checklist (e.g., "Explain your project in 2 minutes", "Why this tech stack?", "What are your limitations/future scope?", "What is your individual contribution?") with tips for answering and a "2-minute pitch" scratchpad (saved in ProjectData? keep as note field or skip).
  - **AI Viva Simulator (requires key/online):** choose round — *Project Overview, Tech Deep-Dive, Design & Methodology, Testing & Validation, Future Scope & Limitations, CO-based (CO2/CO3)* — plus optional difficulty. Sends project title/problem/objectives/tech stack/members' roles (no personal contact data) to Gemini; generates one question + `{ whyAsked, keyPoints[], followUps[] }` hidden until answered. Student types answer; grader returns score/max (5), verdict, whatWentWell, missingPoints, modelAnswer, follow-up tips. "Next question" generates another; session saved to `vivaSessions` (cap 100) with score; history list (date, round, score, question preview) expandable; clear history. Errors via same taxonomy + `ApiKeyBanner`; offline shows static kit only.
  - Do not upload resumes/phone numbers; UI notes "Only project details and your answers are sent to Gemini."
- **Export/Import:** uses global Settings export (project included). Before clearing data, nudge user to export JSON.
- **Empty/edge states:** long text wraps (`overflow-wrap:anywhere`), URLs not auto-linked unless validated (`https?://`); no HTML injection (render as text).

### 6.8 Settings & Data Management (`/settings`)

Sections (cards, mobile-friendly):
1. **AI Quizzer (Gemini API key):**
   - Password-masked key input (`type="password"`, `autocomplete="off"`, `spellCheck=false`) with Show/Hide toggle (`aria-pressed`), "Remember on this device" checkbox (default on? **default ON** convenient; explain session-only alternative), Save button (validates basic format `AIza…`, length ~39; never blocks beyond obvious format, server test decides validity), masked saved-key row with Replace/Remove, **Test connection** button (uses saved/entered key + selected model; per-key request; shows success/error), privacy note + link to Google AI Studio instructions (external link, no key in URL), restricted-key recommendation. Key never pre-filled into the input from storage — show placeholder "Key saved (AIza…abcd)" and require typing to replace (should).
2. **Model:** select from curated `data/models.ts` + "Custom model ID" input; note that availability/free-tier limits depend on the user's Google account; saving doesn't validate (Test connection does).
3. **Appearance:** Theme segmented control — Dark (default) / Light / System; Font scale 100% / 110% / 125% (applies immediately, resets safely).
4. **Data & backups:** Export data (JSON, excludes API key), Import data (file picker, size cap 2MB, Zod validate, summary + Replace confirm), Reset progress (confirm), Clear Project-II data (confirm), Clear quiz history, Clear all app data (double confirm; also removes key + settings; reloads to defaults).
5. **App:** Install instructions/button (hidden when installed), offline status + "what works offline" note, storage-persistence status (if `navigator.storage.persisted()` available, request persistence button optional — note browser may evict data; encourage exports), app version/build date, link to README/source? optional.
6. **About & disclaimers:** unofficial study aid not affiliated with Brainware University; syllabus source `syllabus.md` (2024 scheme); content & AI-generated quizzes may contain errors — verify with official syllabus, textbooks, and instructor; no data leaves the device except direct requests to Google Gemini with the user's key; no analytics/tracking.
- All destructive actions use accessible `Dialog` confirmations with explicit button labels ("Reset progress", not just "OK"); toasts confirm completion.

### 6.9 PWA, Offline & Install/Update

- **Manifest (`vite-plugin-pwa`):** `name: "BCA Sem-6 Hub"`, `short_name: "BCA6 Hub"`, `description`, `lang: "en-IN"`, `start_url: "./"` (HashRouter home), `scope: "./"`, `display: "standalone"`, `orientation: "portrait-primary"`? (prefer `"any"` to allow tablets/landscape reading), `background_color: "#0B0F19"`, `theme_color: "#0B0F19"`, `categories: ["education"]`, icons 192/512 + `purpose: "any"` and maskable 512 + `apple-touch-icon` 180 in `index.html`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style: black-translucent` (handle with safe-area + header background), `apple-mobile-web-app-title`. Add `<meta name="theme-color">` for dark/light with `media` + `color-scheme` meta.
- **Precache:** all HTML/JS/CSS (including lazy chunks: Markdown pipeline, KaTeX JS/CSS/fonts, Mermaid chunk), all 25 content files (bundled into chunks via lazy imports — ensure `globPatterns` covers them; Vite emits them as JS chunks under `assets/`), Fontsource WOFF2, `search-index.json` (if implemented), icons. Set `maximumFileSizeToCacheInBytes` explicitly (e.g., 5–6 MB) if the Mermaid chunk exceeds the 2 MB default; alternatively runtime-cache Mermaid? No — offline diagrams must work after install, so precache it and document total size; revisit pre-rendering if > budget. `navigateFallback: "index.html"`; do **not** cache Gemini API responses (Workbox only precaches same-origin build assets; add `navigateFallbackDenylist` for external paths not needed).
- **Service worker lifecycle:** `registerType: 'prompt'`; `useRegisterSW` from `virtual:pwa-register/react`; on `needRefresh` show persistent `UpdateToast`: "New version available — Update" → `updateServiceWorker(true)` (after confirm if quiz in progress? updating reloads; warn if mid-quiz via beforeunload-like guard or rely on user choice); on `offlineReady` show one-time toast "Ready to study offline". `devOptions.enabled: false`; PWA verified with `npm run build && npm run preview` (service workers require HTTPS or localhost; for phone testing over LAN use an HTTPS tunnel or deploy to a static host — plain `http://192.168.x.x` will not register a SW).
- **Offline verification:** after first load + SW activation: DevTools Network Offline → hard reload → Home loads, subject/module routes load all 25 modules, KaTeX renders, Mermaid diagrams render (chunk precached), fonts render, exercise answers expand, Settings/Project Hub work; AI actions show offline state. Navigating offline to previously unvisited modules MUST work.
- **Icons:** provide simple branded PNG icons (192, 512, maskable 512 with safe zone, apple-touch 180) using the Midnight Scholar palette; commit them in `public/icons/`; verify manifest via Lighthouse/DevTools Application tab.
- **Install UX:** `beforeinstallprompt` captured in Settings/Home install card (Button "Install app"); `appinstalled` hides it; iOS Safari instructions text (Share → Add to Home Screen); standalone detection via `matchMedia('(display-mode: standalone)')` or `navigator.standalone`.

---
## 7. Security, Privacy & Compliance Posture

### 7.1 Threat Model & Mitigations

| Threat | Vector | Mitigation |
|---|---|---|
| API key theft | XSS, malicious dependency, browser extension, shared device, key in URL/logs | Strict CSP (production), no `rehype-raw`/`dangerouslySetInnerHTML`, Zod-validated AI input, no third-party runtime scripts, header-only key, never log/export key, session-only option, masked UI, restricted-key guidance + revoke instructions |
| Malicious/corrupt content or backup | User-edited Markdown, imported JSON file | Markdown is first-party bundled; no raw HTML; import size cap (2 MB) + Zod schema validation + explicit Replace confirm; render imported strings as text |
| AI output injection | Model returns HTML/JS/Mermaid/directives | Render via `variant="ai"` (GFM + KaTeX only, no HTML/directives/Mermaid), string length caps, React escaping |
| Open redirect / tabnabbing | Links in content/AI | External links forced `rel="noopener noreferrer"`, `target="_blank"`; validate URLs where needed |
| Supply chain | npm packages | Minimal dependencies, lockfile, `npm audit` in CI (non-blocking report), no obscure packages, review new deps |
| Data loss | Storage eviction/clear, private mode, quota | Versioned schemas, corrupt-data fallback, export/import, persistence request (optional), warning banner when storage unavailable |
| Shoulder surfing / shared device | Saved key + personal project data | Session-only key option, masked key, clear-all-data, no key prefill, privacy notes |
| Network eavesdropping | Gemini calls | HTTPS only (browser enforced); no app server; warn users not to type sensitive personal data into AI answers |

### 7.2 Content Security Policy (production build)
Inject via `index.html` meta (or hosting headers where supported; `frame-ancestors` requires a header):
```html
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://generativelanguage.googleapis.com; worker-src 'self'; manifest-src 'self'; base-uri 'self'; form-action 'self'; object-src 'none'; frame-src 'none'">
<meta name="referrer" content="no-referrer">
```
- `style-src 'unsafe-inline'` is required for Mermaid/KaTeX inline styles and works with React style props — acceptable because script execution remains `'self'` only. No `'unsafe-eval'`.
- Theme boot script is external (`/theme-init.js`) so no inline script hash is needed. AI/Mermaid/KaTeX must work under this CSP — verify in Phase 8. If dev HMR needs websocket/inline allowances, inject the CSP meta only for production builds (small Vite `transformIndexHtml` plugin) rather than weakening production.
- External links (Google AI Studio, docs) use `rel="noopener noreferrer"`; no user data in URLs. No analytics, no cookies, no third-party requests except `generativelanguage.googleapis.com` when the user runs an AI action.

### 7.3 Privacy Summary (also shown in Settings → About)
- **Stored on device only:** settings/theme/model, progress/quiz attempts, Project-II data, optional API key (localStorage/sessionStorage).
- **Leaves device:** only when the user starts an AI action — selected module Markdown (or project details) + the user's typed answer + prompts are sent directly from the browser to Google's Generative Language API using the user's own key. No intermediary server, no logging by the app.
- **Not collected:** accounts, emails, contacts, analytics, crash telemetry, location, ad IDs.
- **User control:** export JSON (without key), import, clear progress/project/history/key/all data.

---

## 8. Testing & QA Strategy

### 8.1 Test Layers & Tooling

| Layer | Tool | Scope |
|---|---|---|
| Unit | Vitest (+ coverage) | `storageService` (read/write/corrupt JSON/version/migration/export excludes key/import validation), `progressService` selectors, contrast test (`contrast.test.ts`), answer normalization + deterministic math check, MCQ shuffle/remap, AI JSON parse/repair + error mapping with mocked `fetch`, prompt builders include required context, curriculum integrity (counts/credits/mappings), search index builder sanity |
| Component | Vitest + Testing Library + user-event + jsdom | `MarkdownRenderer` (math, GFM table, callout, exercise toggle, mermaid mocked), `ThemeToggle`/theme attributes, `ProgressBar` ARIA, `QuizSession` MCQ flow with mocked service, `MathCard`/`VivaCard` validation, `MilestoneList` persistence, `Settings` key masking/remove, `Dialog` focus/Escape |
| Content | `npm run validate:content` | Section 5.7 — run in CI and prebuild |
| E2E | Playwright (Chromium mobile 375×812, small 320×640, WebKit iPhone 13, Desktop Chrome 1280×800) | Flows + mobile invariants + offline + mocked AI + a11y axe + console-error guard |
| Performance/PWA | Lighthouse CI or manual Lighthouse (mobile, production preview), DevTools Application/Network | Budgets in 1.6; installable manifest; offline reload |
| Manual | Real Android Chrome + iOS Safari | Install prompt/Add to Home Screen, safe areas, keyboard/scroll quirks, VoiceOver/TalkBack pass, 200% zoom, reduced motion |

### 8.2 Required E2E Scenarios
1. **Smoke & overflow:** visit every route and all 25 module pages at 375px and 320px; wait for math + Mermaid SVGs (`svg[aria-roledescription]` / container `data-rendered`); click every `summary` to expand answers; assert `document.documentElement.scrollWidth <= window.innerWidth`, no `.mermaid-error` fallbacks, no uncaught console errors/pageerrors. Desktop sidebar visible, bottom nav hidden.
2. **Navigation:** bottom nav switches tabs with `aria-current`; back button works; unknown subject/module shows NotFound; bottom of module page + FAB not covered by nav (last CTA clickable via Playwright actionability).
3. **Theme & typography:** default dark tokens; toggle → light persists after reload without flash (assert `data-theme` set before first paint via init script); System option resolves; font scale changes root size and persists; exercise answers readable in both themes.
4. **Progress flow:** mark module complete on ModulePage → Subject `1/5`, Home `1/25`, next-module CTA advances; unmark works; persists after reload; `lastVisited` drives Continue.
5. **Quiz (mocked Gemini via `page.route('**/generativelanguage.googleapis.com/**')`):**
   - MCQ happy path with fixture JSON → 5 questions, local grading correct/incorrect states, explanation shown, results saved to history; verify request body contains module title/content snippet, header `x-goog-api-key` present, and URL contains **no** key.
   - Math happy path: problem shown, hint toggles, wrong answer + working triggers grader fixture, score/feedback/solution shown.
   - Viva happy path: question → answer → grader fixture with score, missing keywords, model answer.
   - Error paths: missing key → banner + Settings link; 400 invalid key → INVALID_KEY copy; 429 → RATE_LIMITED + retry; malformed JSON → BAD_RESPONSE; `promptFeedback.blockReason` → SAFETY_BLOCKED; offline at Start disabled; quit mid-quiz confirm dialog.
6. **Settings & data:** save key (stored correctly, masked after reload, input not prefilled), remove key, session-only key cleared after new context/page close simulation, export downloads JSON with **no key**, import valid file replaces data after confirm, import invalid JSON shows error and preserves data, reset flows.
7. **Project-II:** add metadata/member/milestone/expense/work log → reload persists; toggle milestone done updates progress; add custom milestone; delete; AI viva mocked; export includes project.
8. **Search (if built):** query finds module, result navigates and scrolls to heading; offline search works after load.
9. **Offline PWA:** build + preview; load online, wait for SW ready; `context.setOffline(true)`; reload `/` → works; navigate all 25 modules offline → content, KaTeX fonts, Mermaid SVG render; Settings/Project work; AI shows offline message. Update flow: simulate new SW (optional manual) → toast appears.
10. **Accessibility:** `@axe-core/playwright` scan on Home, Subject, Module (answers expanded), Quiz result (mocked), Project, Settings in dark + light; zero serious/critical; keyboard-only pass through module → quiz launch dialog → settings form.

### 8.3 CI Pipeline (e.g., GitHub Actions)
- On push/PR: `npm ci` → `npm run lint` → `npm run typecheck` → `npm run test -- --run` (with coverage threshold for services/lib) → `npm run validate:content` → `npm run build` → `npx playwright install --with-deps chromium` → `npm run test:e2e` (mocked AI, no real key). Cache npm + Playwright browsers. Lighthouse CI optional/nightly. No repository secrets required.
- Pre-commit (optional): lint-staged + typecheck. Do not block commits on slow E2E.

---
## 9. Implementation Phases (with Exit Criteria)

> Indicative effort for one focused agent; content authoring (Phase 5) dominates. Do phases in order; do not start Phase 5 until Phase 3's vertical slice passes. After every phase: `npm run typecheck && npm run lint && npm run test -- --run && npm run build` must pass, plus that phase's exit criteria.

### Phase 0 — Curriculum Freeze & Decisions (≈0.5 day)
- Transcribe Section 2 into `src/data/curriculum.ts` exactly (including `mustCover` keyword arrays, COs, Bloom, credits, hours, books). Add a tiny unit test asserting 5 theory subjects, 25 modules, credit total 20, every module 1–5 COs and Bloom tags.
- Decide/record: app name "BCA Sem-6 Hub", default model, HashRouter, static host target (affects base path + API key referrer restriction), icon art direction.
- **Exit:** `curriculum.ts` type-checks; spot-check against `syllabus.md` line by line.

### Phase 1 — Scaffold, Tooling, Theme Foundations (≈0.5–1 day)
- Initialize Vite React TS (strict), Tailwind v4 (`@tailwindcss/vite` + typography plugin), ESLint/Prettier, Vitest + Testing Library setup, Playwright config with mobile + desktop projects, `tsx` scripts, npm scripts.
- Add token CSS (Section 4.2), `@utility` safe-area/dvh helpers, base typography, focus styles, KaTeX display overflow CSS, prose styles, `public/theme-init.js`, meta tags, icons/manifest placeholder, `vite-plugin-pwa` minimal config, Fontsource fonts.
- Build `contrast.test.ts` with palette pairs (must pass).
- **Exit:** blank themed app builds/previews; dark default & light override work with no FOUC; unit test + lint + typecheck green; fonts self-hosted (no network font requests).

### Phase 2 — App Shell, Navigation, Storage, Design Primitives (≈1 day)
- `App.tsx` with HashRouter, providers, ErrorBoundary, Suspense, route placeholders for all routes, NotFound, ScrollToTop, RouteAnnouncer, SkipLink.
- `AppShell` + `TopHeader` + `MobileBottomNav` + `DesktopSidebar` + `ThemeToggle` + `OfflineBanner`; safe-area + bottom padding rules; FAB placement token.
- `ui/` primitives: Button, IconButton, Card, Badge, ProgressBar, Dialog, Sheet, SegmentedControl, Toast, Skeleton, EmptyState, ErrorState.
- `storageService.ts` + zod schemas (settings, progress, project) + settings/progress contexts/hooks + corrupt-data fallback; Settings page shell (Appearance, Data export/import/reset placeholders where dependencies not ready).
- **Exit:** all routes reachable, active nav states correct, theme persists across reload and cross-tab (if implemented), storage unit tests green, 375px no overflow on shell.

### Phase 3 — Content Pipeline, Renderer, Validator & Vertical Slice (≈1–1.5 days)
- `contentRegistry` lazy glob; `MarkdownRenderer` with directives plugin, GFM, math, links, tables, headings/ids/TOC extraction, code blocks; `Callout`, `Exercise`, `TableScroll`.
- `MermaidBlock` (lazy import, queue, theme sync, fallback, expand `DiagramModal` with zoom/focus trap) + `mermaidTheme.ts`.
- Write `scripts/validate-content.ts` (all checks in 5.7; at this stage allow missing files but validate existing pilot files)
- Author **2 pilot modules completely**: `BCA60117/m3.md` (Cryptography — math/diagrams heavy) and `BCA60116/m1.md` (theory typical). Follow the template/quality bar. Recompute all RSA/DH numbers independently.
- Build ModulePage rendering pipeline (basic) + TOC + exercise toggle; test at 375px and 320px, dark and light, with Playwright diagram smoke on these two.
- **Exit:** both pilots pass validator; diagrams render both themes and expand; display math scrolls inside box; answers collapse; no raw HTML path; measure bundle output (Mermaid separate chunk).

### Phase 4 — Study Experience & Progress (≈1 day)
- Home (progress ring, subject cards, Continue, Project card), SubjectPage (COs, modules, mapping, books), ModulePage complete (header meta from curriculum, reading progress, TOC sheet, completion toggle + toast, prev/next, FAB + mode chooser, lazy skeleton, 404 handling).
- `progressService` selectors + tests; `lastVisited`; completion animations respecting reduced motion.
- Implement print stylesheet/button (Should) if time permits.
- **Exit:** Home→Subject→Module→Complete→Next flow works and persists; all unit tests green; dark/light screenshots reviewed at 375px.

### Phase 5 — Author Remaining 23 Modules, Subject by Subject (≈2–4 days)
- Batch order (one subject per batch, validate after each): **Cyber Security M1,M2,M4,M5 → Big Data M1–M5 → Cloud M1–M5 → E-Commerce M2–M5 → ITES M1–M5**. (Pilot modules already done.)
- Protocol per module: read canonical row (keywords, hours, COs, Bloom, worked examples/diagrams from 2.3–2.4) → draft complete file (never truncate; split generation across calls if needed by section) → run `npm run validate:content -- <file>` → fix → verify numeric examples with a quick script → run Playwright render smoke / overflow check for that module (or batch check) → review against quality bar (coverage, worked steps, answer completeness, exam focus, no fabricated facts).
- Special attention: Cyber M3 (already pilot), Big Data M1 math (mean/median/mode/variance/SD/outliers/skewness/correlation/Bayes), Cloud M2 SLA math + all delivery models, E-Commerce M3 IT Act provisions (verify), ITES M4 IPR statutes (verify), Mermaid width on mobile (expand when needed, prefer vertical).
- Wire `validate:content` to `prebuild`.
- **Exit:** 25/25 files pass validation with zero errors; summary table within length targets; every module has ≥1 diagram and ≥3 exercises; E2E page-render smoke passes for all 25 at 375px/320px; spot manual read for factual accuracy.

### Phase 6 — BYOK AI Quizzer (≈1.5–2 days)
- Start with **CORS/header spike** against real Gemini endpoint (temporary manual test, not committed).
- Settings AI section (key input/persistence modes, masked row, Test connection, privacy copy, model select/custom, remove key) + `data/models.ts`.
- `geminiClient.ts` (header auth, timeout/abort, retry policy, response extraction, error taxonomy, JSON extraction + Zod) with thorough unit tests using mocked fetch.
- `prompts.ts` + Zod schemas + validation/clamping; `quizService.ts` (generate MCQs/math/viva; grade math/viva).
- QuizLauncherPage + QuizSessionPage (generating/active/grading/results/error; MCQ flow with shuffle; MathCard; VivaCard; GradingResult; quit confirm; offline guard; ApiKeyBanner; attempt persistence; recent history).
- AI Markdown rendering via `variant="ai"`.
- **Exit:** mocked E2E scenarios in 8.2(5) pass; unit tests cover every error code; real-key manual smoke test (MCQ/math/viva) successful; no key appears in URL/DOM/logs/export.

### Phase 7 — Project-II Hub (≈1 day)
- ProjectHubPage tabs, `useProject` persistence (debounced), default CO-tagged milestones, CRUD for milestones/work log/expenses, overview fields, progress on Hub + Home card.
- Viva prep: static question kit; AI question generator + answer grading via `vivaService` reusing `geminiClient`; session history; error/offline states.
- **Exit:** E2E scenario 7 passes; clearing/import/export includes project; mobile layout no overflow with long text.

### Phase 8 — Search, PWA Polish, Accessibility & Performance Hardening (≈1 day)
- Search: `build-search-index.ts`, service, `/search` UI, header entry, tests (if Should scope retained); wire script to predev/prebuild.
- PWA: finalize manifest, icons, `useRegisterSW` UpdateToast/offlineReady, install card + iOS instructions, `maximumFileSizeToCacheInBytes` tuning, production CSP injection, `base: './'`.
- A11y audit: landmarks, focus, dialogs, radio groups, announcements, reduced motion, contrast test, keyboard pass; axe E2E.
- Performance: verify budgets, lazy boundaries, font preload, no eager Mermaid, content chunk sizes; run Lighthouse mobile and fix below-target scores.
- Offline E2E suite (all 25 modules offline, diagrams render).
- **Exit:** Lighthouse mobile thresholds in 1.6 met (or documented deviations with fix plan); offline E2E green; CSP works in preview; all images/icons present.

### Phase 9 — Final QA, Docs & Release (≈0.5–1 day)
- Full local CI run; manual real-device checks (Android Chrome + iOS Safari if available); README update (features, quickstart, scripts, deploy steps for GitHub Pages/Netlify/Cloudflare Pages incl. HTTPS requirements, BYOK setup + key restrictions, privacy, disclaimer, screenshots optional).
- Deploy to HTTPS static host; verify installability, PWA update, phone test; confirm no secrets/keys committed (`git grep -i "AIza"`).
- Tag v1.0.0; record known limitations.
- **Exit:** Section 10 checklist fully checked; deployed URL verified on phone.

---

## 10. Release Verification Checklist

**Build & code quality**
- [ ] `npm run lint`, `npm run typecheck`, `npm run test -- --run`, `npm run validate:content`, `npm run build` all pass with zero errors.
- [ ] `npm ci` from clean checkout + lockfile succeeds; no unused deps; no secrets/keys in repo or bundle (`grep` for `AIza`).
- [ ] 25/25 content files present; validator summary shows topic coverage, diagrams ≥1, exercises 3–5, word counts in range.

**Mobile & layout (verify at 375px and 320px)**
- [ ] `document.documentElement.scrollWidth <= window.innerWidth` on every route/module with all answers expanded, diagrams rendered, tables visible.
- [ ] Long LaTeX, code blocks, tables, and Mermaid diagrams scroll inside their own containers; page never scrolls sideways.
- [ ] Bottom nav doesn't cover any content/CTA; last Module CTA + FAB clickable; FAB sits above nav; safe-area padding on notched devices.
- [ ] Dialogs full-screen/scrollable, focus trapped, Escape/close work, body behind doesn't scroll; iOS `100dvh`/keyboard doesn't hide submit.
- [ ] Tap targets ≥ 44px; inputs ≥ 16px font; no text clipped at 110%/125% font scale.
- [ ] Desktop ≥ md shows sidebar layout with comfortable reading width.

**Content & rendering**
- [ ] Every module matches Section 2 title/hours/COs/Bloom; every keyword covered; math examples numerically verified; answers complete.
- [ ] KaTeX renders inline/display in both themes; no currency parsed as math; no render errors.
- [ ] Mermaid renders in dark + light, no error fallbacks across all diagrams; tap-to-expand modal zooms/pans/scrolls and provides source fallback; captions accessible.
- [ ] Callouts (formula/exam-tip/warning/definition) render with verified contrast; exercises expand/collapse via keyboard; TOC navigates.
- [ ] Prev/next navigation, completion toggle, progress bars on Home/Subject update correctly; Continue goes to right module.
- [ ] Search (if implemented) finds topics offline and navigates correctly.

**Theme, accessibility, PWA**
- [ ] Dark default, Light and System work, persist, no FOUC; contrast unit test green; axe zero serious/critical on key pages both themes.
- [ ] Keyboard-only: skip link, nav, module, exercise, quiz, settings dialog all operable; visible focus; screen-reader labels/announcements present.
- [ ] `prefers-reduced-motion` disables motion; pinch zoom allowed; 200% zoom usable.
- [ ] Production build: manifest + icons installable; Lighthouse mobile meets Performance ≥90, A11y ≥95, Best Practices ≥95, PWA installable; budgets met (Mermaid lazy, initial JS).
- [ ] Offline after first load: reload + all 25 modules (text, math, Mermaid, fonts) + Project/Settings work; AI shows offline state.
- [ ] Update toast works when a new version is deployed; `theme-init.js` + CSP verified in production (no console CSP violations).

**BYOK AI & Project-II**
- [ ] Missing/invalid key guidance works; Test connection validates key+model; key stored per remember setting; show/hide + remove + masked hint; input not prefilled.
- [ ] MCQ (5 questions, shuffled options, local grading), Math (hint, deterministic + AI grading, solution), Viva (min length, rubric feedback, model answer) work with a real key; attempts saved to history.
- [ ] Error taxonomy (offline, timeout, 429, 400, 404, 5xx, safety, bad JSON) shows friendly message + recovery action; no key in URL/DOM/logs/errors.
- [ ] Project hub persists all sections; CO-tagged milestones + progress; work log/expenses; AI viva + history; export/import/schemas; export excludes API key.
- [ ] Settings import rejects invalid/corrupt JSON; reset actions confirm and work.
- [ ] Privacy/About disclaimers visible (unofficial, AI may err, what leaves device).

---
## 11. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| AI-authored notes contain factual/legal/math errors | Medium | High | Canonical coverage lists + validator; independent numeric recomputation; authoritative-source checks for IT Act/IPR; "verify with textbook" disclaimer; content QA gate per subject; clearly separate enrichment |
| Truncated/low-quality or inconsistent modules across batches | Medium | High | Fixed template; vertical slice first; one subject per batch; word-count + structure validator; glossary/term consistency; never generate multiple subjects in one pass |
| Gemini API changes (model IDs, schema fields, CORS) | Medium | Medium | Phase-6 spike; model list & custom model ID in data; schema field verified at implementation; graceful error taxonomy; non-AI study/exercise path remains complete offline |
| Mermaid bundle size / render failures / wide diagrams on mobile | High | Medium | Lazy load + queue + cache; explicit precache size limit; error fallback with source; mobile authoring rules; diagram E2E smoke; optional build-time pre-render if budgets fail |
| KaTeX/currency conflicts or broken TeX | Medium | Medium | Authoring rules (`₹`, `\$`), strict validator compile, runtime `throwOnError:false` fallback |
| API key exposure (XSS, extensions, shared device) | Low–Medium | High | Honest storage model; CSP; no raw HTML; header-only key; session-only option; restricted key guidance; never export/log; key not prefilled |
| localStorage loss/corruption/eviction/quota | Medium | Medium | Versioned zod-validated schemas; corrupt fallback; export/import reminders; storage-unavailable banner; bundled content is always recoverable |
| Scope creep / overbuilding | Medium | Medium | MoSCoW; explicit non-goals; phase gates; "Could" items deferred |
| PWA stale cache after deploy | Medium | Medium | `registerType:'prompt'` update toast; versioned bundles; no runtime caching of API; verify update flow |
| iOS PWA quirks (safe areas, install flow, eviction) | Medium | Medium | Meta tags + safe-area utilities; `100dvh`; iOS install instructions; test on real Safari; encourage exports |
| `npm` package version drift (Tailwind v4 / Vite / PWA plugin) | Medium | Low–Medium | Verify at init, commit lockfile, follow v4 CSS-first config, pin compatible versions |
| Real phone cannot test SW over LAN HTTP | High (local) | Low | Deploy to HTTPS static host (or HTTPS tunnel) for install testing; document in README |

---

## 12. Assumptions & Open Decisions

**Defaults chosen (change only with user confirmation):**
- App name/brand: **"BCA Sem-6 Hub"**; theme **"Midnight Scholar"** (dark default).
- Static hosting with `base: './'` + **HashRouter** (zero server config). If the user prefers clean BrowserRouter URLs on a host with SPA rewrites, switch router + add rewrite config + `navigateFallback: 'index.html'`; update PWA `start_url`.
- Default model: `gemini-2.5-flash` (curated list + custom ID in Settings); verify current model availability in Phase 6.
- Single-user, single-device local data; no accounts/sync.
- English (Indian English) content; Indian examples for India-specific syllabus items.
- Node 20+ LTS (or current LTS) toolchain; evergreen browsers (latest 2 versions Chrome/Edge/Firefox/Safari, iOS Safari 16+).

**Open questions for the owner (non-blocking; sensible defaults will be used):**
1. Deployment target/host (GitHub Pages project subpath? custom domain? Cloudflare/Netlify?) — affects `base`, API key referrer restriction docs, README.
2. Preferred default model or whether to show all models available to the user's key dynamically (extra request, more complexity).
3. Diagram strategy if precache exceeds 6 MB: accept larger precache vs build-time pre-rendered SVGs.
4. Should Project-II default milestones/templates be kept as listed in 6.7 or adjusted to the student's actual project guide's requirements?

---

## Appendix A — AI JSON Schemas & Prompt Contract

All schemas validated with Zod after JSON parsing; Gemini `responseSchema` mirrors these (snake/camel fields consistent). String fields trimmed and length-capped. `id` values generated by the model or client (client may re-id).

```jsonc
// McqQuiz — exactly 5 questions, 4 unique options, correctIndex 0..3, no "all/none of the above"
{ "questions": [ { "id": "q1", "question": "...", "options": ["...", "...", "...", "..."],
  "correctIndex": 1, "explanation": "...", "syllabusTopic": "...", "difficulty": "easy|medium|hard" } ] }

// MathProblem — hidden fields must not be shown before submission
{ "problem": "...", "marks": 5, "hint": "...", "expectedSteps": ["..."],
  "finalAnswer": "...", "acceptedAnswers": ["..."], "tolerance": 0.01, "unit": "",
  "solution": "..." }

// VivaQuestion (also used by Project-II viva)
{ "question": "...", "marks": 5, "keyPoints": ["..."], "rubric": ["..."], "modelAnswer": "..." }

// GradeResult — used for Math grading and Viva grading (absent fields allowed by mode)
{ "verdict": "correct|partially_correct|incorrect", "score": 4, "maxScore": 5,
  "feedback": "...", "whatWentWell": ["..."], "mistakes": ["..."],
  "missingKeywords": ["..."], "stepsReview": [{ "step": "...", "status": "ok|partial|missing", "comment": "..." }],
  "modelAnswer": "...", "tips": ["..."] }
```

**Prompt builders (`prompts.ts`):**
- `buildQuizContext(module, content)` → cleaned module content (directive wrapper lines removed, content kept), metadata block: course code/name, module number/title, COs, Bloom, keyword list, marks/count.
- System instruction (shared): role = BCA Sem VI examiner; ground strictly in `<module_content>`; no outside facts; Indian English; LaTeX `$...$`; no HTML; JSON only per schema; quality rules per mode (single correct MCQ with plausible distractors; self-contained numerical with clean values and stated units/tolerance; 5-mark viva question expecting structured answer). Explicitly instruct: "If the content does not support an item, pick the best-supported concept from the content rather than inventing facts."
- Grading instruction: fair university-style marking with rubric; partial credit rules; list missing keywords/points; never reveal hidden fields before grading; concise feedback (≤ 150 words) + model answer.
- User prompt for generation includes `<module_content>…</module_content>` and a short task line; for grading includes problem/question + hidden rubric/model answer + `<student_answer>` (and `<student_working>` for math) + "Return GradeResult JSON".
- Client-side post-checks: MCQ counts/options/indices; marks clamp 1–10; tolerance clamp 0–0.05 (relative) or small absolute; strip fences; Zod; one regeneration on invalid MCQ.

---

## Appendix B — Implementation Sketches

### B.1 Directive → HTML conversion (`remarkDirectivesToComponents`)
Run after `remarkDirective`. Uses `unist-util-visit` on `containerDirective` nodes; attaches `data.hName`/`data.hProperties` so `mdast-util-to-hast` emits semantic HTML while children keep normal Markdown processing:

- Callouts (`formula|exam-tip|warning|definition`): `hName: 'aside'`, `hProperties: { className: ['callout', `callout-${name}`], 'data-callout': name, 'data-title': title ?? defaultTitle }`. `MarkdownRenderer` maps `aside` → `<Callout>` (icon + title from `data-title`, children body). If an unexpected `aside` exists, render as normal `<aside>`.
- Exercises: locate the single child `containerDirective` named `answer`. Set exercise node → `hName: 'section'`, `className: ['exercise']`; prepend an `h4.exercise-title` mdast node from `attributes.title` (default "Practice question"); set answer node → `hName: 'details'`, `className: ['exercise-answer']`; prepend a `summary` node ("Show answer") inside it; keep remaining children (question) before `details`. Validate exactly one answer child; on malformed directives, leave content visible and log a validator-style warning rather than throwing at runtime.
- Content inside remains plain mdast so nested math/tables/code work; no raw HTML is ever enabled.

### B.2 Mermaid theme variables (shape)
```ts
const vars = resolvedTheme === 'dark'
  ? { darkMode: true, background: '#131B2E', primaryColor: '#1A2338', primaryTextColor: '#F1F5F9',
      primaryBorderColor: '#4F46E5', lineColor: '#94A3B8', secondaryColor: '#1A2338', tertiaryColor: '#131B2E', ... }
  : { darkMode: false, background: '#FFFFFF', primaryColor: '#F3F1EB', primaryTextColor: '#0F172A',
      primaryBorderColor: '#4F46E5', lineColor: '#475569', ... };
await mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'base', themeVariables: vars,
  fontFamily: 'Plus Jakarta Sans Variable, sans-serif', flowchart: { useMaxWidth: true, curve: 'basis' } });
const { svg } = await mermaid.render(`mmd-${id}`, code);
```
Use a serialized promise queue for concurrent diagrams; wrap `mermaid.render` in try/catch; clean up any orphaned error element Mermaid may append to `document.body`.

### B.3 Deployment & phone testing notes (README)
- `npm run build && npm run preview -- --host` for LAN preview; note service worker/PWA install requires HTTPS (or localhost), so use a deployed HTTPS URL or HTTPS tunnel for phone install tests.
- Static hosts: GitHub Pages (set `base: './'` works in HashRouter; upload `dist/`), Netlify/Cloudflare Pages/Vercel (build command `npm run build`, output `dist`). No environment variables or secrets.
- Testing the API key from a deployed origin: add the origin under API key HTTP-referrer restrictions; keep a separate dev key for localhost.
- After deploy: phone Chrome "Add to Home Screen"/install prompt; iOS Safari Share → Add to Home Screen; verify offline by enabling airplane mode after first load.

### B.4 Definition of Done for every module file
- Exact H1; sections §0–§7 present; all `mustCover` keywords covered in prose; within word target; ≥1 Mermaid diagram (captioned + accTitle/accDescr) with no mobile-breaking width; required worked examples present and recomputed; 3–5 exercises with complete answers; Quick Revision ≤ 15 bullets; no placeholders/raw HTML; validator passes; renders clean at 375px & 320px in both themes.

---

*End of blueprint (v2). Follow Section 9 in order; update Section 2 only if `syllabus.md` changes.*
