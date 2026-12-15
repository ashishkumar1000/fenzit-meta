# F - Internet research for Fenzit public website redesign

Date: 2026-12-15. Web research only; no repo files edited. Lenses: John (PM: positioning, pricing, conversion) and Sally (UX/visual). Patterns only, no brand copying.
Caveat: most sources are vendor blogs or homepage fetches read as text (colour/type/motion could not be seen). Numbers are marketing claims, not audited. Pricing differs by source; re-check before quoting any competitor.

## 1. Indian competitors (John)

| Source | What it shows |
|---|---|
| Keka https://www.keka.com/ | Enterprise tone: "Modern people platform for growing enterprises". Order: nav -> hero -> logo strip ("12,500+ companies") -> value pillars -> 6-module grid -> AI -> integrations -> SOC2/ISO badges -> testimonials -> award badges -> closing CTA. NO price on home page. CTAs are "Talk to an expert" / "Request a demo" (sales-led). Not our buyer. |
| greytHR https://www.greythr.com/ | "Hire-to-retire" breadth + AI. Stats band (34,000+ companies). Price teaser only near the bottom: "Starting at Rs 3,495/month up to 50 employees", "no per-module surprises". Primary CTA "Start a free account". Late price = friction for small owners. |
| Razorpay Payroll https://razorpay.com/payroll/ | SEO-style H1 "Best Payroll Software in India", festive offer banner, 3 value props (compliance, direct salary deposit, 1-hour onboarding), logo wall, 3-step onboarding, FAQ, security badges (PCI DSS, ISO 27001, SOC). No price shown. Urgency offers. |
| Staff Hisab https://staffhisab.in/ | Closest to our buyer. H1 "Payroll, attendance & salary - simplified for Indian businesses"; sub-line names jobs: daily hajri, OT, advance, salary slip on WhatsApp. Order: hero+rating+stats -> logos -> features -> use cases (shops, factories, schools) -> reviews with name/role/city -> PRICING ON PAGE (Rs 3.5/employee/month, worked example 50 staff = Rs 175) -> FAQ -> closing CTA -> demo form. Hindi+English UI, "Made in Rajkot" footer. Weakness: inconsistent claims (500+ vs 1,000+ businesses; trial terms differ). Lesson: keep every number consistent. |
| Truein / Pocket HRMS comparison https://truein.com/blogs/attendance-app-for-employees , https://www.hrmantra.com/guide/top_10_geofencing_attendance_apps_for_field_sales_teams_in_India_(2026).html | Truein = face + GPS geofence (radius from 20 m), offline sync, site-based; payroll not core. Pocket HRMS = HRMS with attendance module (about Rs 4,495/month listed). Gap for us: nobody leads with "verification-first + jobs + payroll + ESI" in one small-business story. |
| Pricing roundup https://hrone.cloud/blog/best-smb-hrms-india/ , https://www.waggex.com/blog/keka-vs-zoho-people-honest-comparison/ , https://ezhrm.in/how-much-does-hr-software-cost-india/ | Rough ranges: Zoho People about Rs 48-210/emp/mo (payroll extra, about Rs 33-100); Keka blocks about Rs 6,999-9,999/mo up to 100 staff; greytHR free under 25 (per one source) / Rs 3,495 for 50; combined stacks Rs 85-180/emp/mo. Sources conflict. |
| Small-biz apps https://www.waggex.com/blog/budget-attendance-apps-for-small-companies/ , https://salarybox.in/hr-software-for-small-business-india-2026-features-pricing-top-10-picks/ | Rs 999/year apps, free tiers up to 10-15 staff, Rs 49-129/emp tiers. Price anchor for a small owner is low and shown in rupees. |

Competitor patterns to note (John):
- Big players (Keka, Razorpay, Zoho) hide price and push demo; SMB-native tools (Staff Hisab) show price with a worked example. Showing price is a differentiator for our segment.
- Everyone claims "compliance" generically. Nobody visibly explains ESI/PF steps in plain words; we can own "ESI done for you".
- Proof = logo wall + count + 1 to 6 testimonials. Pre-launch we have none; substitute with product proof (see section 6).

## 2. Global field-service / attendance sites (John)

| Source | Pattern |
|---|---|
| Jobber https://www.getjobber.com/ | Hero "Run a stronger service business"; CTA "Start Free Trial" + "Find Your Plan"; star rating + review count + customer photos in hero. Tabbed value story (Get Noticed / Win Jobs / Work Smarter / Boost Profits), each with ONE stat and ONE testimonial. Stats band, industries list (12 trades), closing CTA "No credit card required". Plain trade-person language. |
| Connecteam https://connecteam.com/ | "Manage your entire team without the chaos". Looping hero video, 5 numbered feature cards, "Built for your size" filter (1-10 / 11-50 / 51-200 / 201+), role tabs (Owner / Manager / Employee), free plan hook "under 10 employees: 100% free", CTA repeated after almost every section. Price only on /pricing. |
| Homebase https://www.joinhomebase.com/ | "Schedule. Manage. Pay. All from one easy app." 4 product tiles (Scheduling, Time Clock, Payroll, Hiring), 4.8 App Store (94k reviews) in proof, mobile-first. Weakness: free plan and trial terms buried/confusing, price only in FAQ. |
| Deputy https://www.deputy.com/ | Outcome headline, segment tabs (single / multi location / franchise), 3 third-party ratings (4.6), animated counters, case studies with metrics + "customer-reported" disclaimer, "Up to 31 days, no credit card" under CTA. |
| Rippling / ServiceTitan | Not fetched (time); not needed for SMB positioning. Both are enterprise-leaning; skip as references. |

Takeaways: (a) one primary CTA ("Start free") repeated every 1-2 sections, plus a softer secondary; (b) no-card-needed line under every CTA; (c) segment by size, role or industry so the visitor sees "this is me" fast; (d) each benefit paired with one number and one person; (e) ratings from app stores are strong proof for mobile apps (we will have these only after launch).

## 3. B2B SaaS landing page patterns 2026 (John + Sally)

Sources: https://www.saasframe.io/blog/10-saas-landing-page-trends-for-2026-with-real-examples , https://www.saashero.net/content/top-landing-page-design-trends/ , https://www.aydesign.ai/blog/modern-saas-landing-page-design-patterns-2026 , https://genesysgrowth.com/blog/designing-b2b-saas-landing-pages

- Story-driven hero: product + audience visible in first fold, outcome-first headline, proof inside the hero (rating, number, one named quote) rather than only below.
- Interactive demo / product preview is the strongest trend (one cited report: about 18% of ~5,000 B2B SaaS sites have an interactive demo CTA; unverified single source). Scroll-triggered product animation instead of static screenshots.
- Bento grids for feature overviews (modular cards). Good for many small features; the "67% of top products" stat is unverified.
- Real product screenshots and real customer context beat abstract 3D art.
- Fewer nav links, persistent primary CTA; split-screen problem/solution or plan comparison; segment tabs.
- Bold/oversized type, expressive palettes, purposeful micro-animation that shows how a feature works.
- Long pages can convert well if each section earns its place (conflicts with older short-page advice; test).
- Caveat: nearly all evidence is agency/vendor blog opinion; we should A/B test after launch.

Suggested section order for Fenzit (derived, not from one source):
1. Hero (outcome headline, one CTA, phone mock showing a geofenced check-in, price hint "from Rs X per employee")
2. "The problem" strip in owner's words (buddy punching, WhatsApp-photo attendance, salary arguments)
3. Verification-first attendance (interactive: tap-to-check-in demo on a sketch map)
4. Jobs/field work, leave, payroll, ESI as a bento grid
5. How it works in 3 steps (add staff -> they check in -> payroll runs)
6. Pricing in INR with worked example
7. Trust: data safety, ESI/PF compliance explained, support on WhatsApp
8. FAQ (price, offline, Hindi, ESI, data location)
9. Closing CTA + WhatsApp button

## 4. Hand-drawn / sketch / line-art illustration (Sally)

Sources: https://getillustrations.com/blog/hand-drawn-illustration-ai-era-2026/ , https://getillustrations.com/blog/emerging-illustration-styles-to-watch-in-2026/ , https://pros.squarespace.com/blog/sketchbook-design-trend , https://elements.envato.com/learn/illustration-styles-and-trends , https://slatedesigner.com/blogs-inner-page/illustration-trends

- Sketch / "human scribble" style is a stated 2026 trend, framed as a reaction to AI-generated sameness; imperfect strokes signal a real maker.
- One vendor guide says for B2B SaaS "go sketch"; another warns purely corporate SaaS may feel off-brand with casual lines. Clean minimal line art is also well established in B2B/fintech. Blend works: rough hand strokes + clean vector shapes.
- Execution tips: one consistent stroke weight per illustration (do not mix heavy and light), round caps/joins, one accent colour per meaning, small wobble not full chaos.
- This matches the repo's standing SVG rule (one fresh agent per SVG, research first, stroke-based, round caps, one accent per meaning).
- Use sketch for spot illustrations, map doodles, arrows and underlines; keep real product UI screenshots clean (trend 7 above: real screens over abstract art). Sketch annotations drawn around a real phone screen is a strong combo.
- Motion idea: stroke-dash draw-on for sketch paths on scroll (CSS only, respect prefers-reduced-motion).

## 5. Font pairings (free, Devanagari-ready)

Licence and script support verified from the google/fonts repo METADATA files (https://github.com/google/fonts, e.g. https://raw.githubusercontent.com/google/fonts/main/ofl/poppins/METADATA.pb). All below are OFL (free for commercial use, self-hostable; Fontsource packages are also OFL-1.1: https://fontsource.org/fonts/kalam , https://fontsource.org/fonts/poppins , https://fontsource.org/fonts/noto-sans-devanagari).

Devanagari status (subsets listed in METADATA):
- YES: Poppins, Mukta, Hind, Kalam, Baloo 2, Noto Sans Devanagari, Noto Serif Devanagari, Tiro Devanagari Hindi, Yatra One.
- NO (Latin only): Inter, Fraunces, Plus Jakarta Sans, Caveat. (Plus Jakarta Sans and Inter would need a Devanagari fallback font.)
Other sources: https://www.hindicheck.in/blogs/best-hindi-fonts-for-websites , https://www.clicknify.com/blog/best-fonts-indian-saas-brands (SEO blogs; agree Noto Sans Devanagari, Mukta, Hind are safe choices).

Pair A - Friendly product (safest)
- Headings: Poppins 600/700 (Devanagari + Latin, one family so Hindi headings match English)
- Body: Mukta 400/500 (designed by Ek Type to mix Devanagari with Latin; good for long reading)
- Rationale: one-voice bilingual, geometric and warm, strong on cheap Android screens. Weak point: Poppins is common, so brand feel relies on colour and illustration.

Pair B - Sketchbook personality (fits hand-drawn direction)
- Headings/body: Hind 400/600 or Noto Sans Devanagari (variable 100-900) for the UI text
- Accent (annotations, handwritten callouts, numbers on sketches): Kalam 400/700 (Devanagari + Latin handwriting, Indian Type Foundry)
- Rationale: calm readable base, one handwritten voice that stays bilingual. Use Kalam sparingly (labels, arrows), never body text.

Pair C - Editorial trust (for CA/owner credibility)
- Headings: Tiro Devanagari Hindi (serif, Latin + Devanagari, bookish) paired for Latin with a serif only if one with Devanagari is wanted; otherwise use it for hero headings only
- Body: Noto Sans Devanagari
- Rationale: serif headline + clean sans body feels like a ledger/authority, differentiates from the usual Poppins-everywhere Indian SaaS look. Risk: serif Latin glyphs of Tiro are plain; test at hero size.

Notes: self-host via Fontsource, load only needed subsets (latin + devanagari) and weights, use font-display: swap, keep total under about 4 font files for speed on mid-range phones. Latin-only display faces (Fraunces, Caveat, Plus Jakarta Sans) are fine for English-only headlines but need a Devanagari fallback in the stack.

## 6. What Indian small-business owners look for (John)

Sources: https://staffhisab.in/ , https://blog.petpooja.com/industry-business-guides/best-attendance-payroll-software-india/ , https://hazri.anikt.com/ , https://salarybox.in/blog/best-attendance-and-payroll-solutions-for-retail-chains-in-india-2026/ , https://kae-capital.com/blog/how-to-sell-to-indian-smbs/ , https://tanvrit.com/blog/75-million-smbs-what-they-need/ , https://www.waggex.com/blog/best-staff-attendance-apps-for-remote-and-field-teams/
Evidence is vendor-written and directional only; no independent buyer survey found.

- Price in INR, per employee per month, with a worked example (50 staff = Rs X). Free tier or free trial for small teams (up to 10-15 staff is common). No card required.
- WhatsApp: salary slips and reports shared on WhatsApp; support by WhatsApp + phone; a visible WhatsApp button on the site.
- Hindi/regional language UI and copy; local words owners use (hajri, advance, OT, salary slip, ESI/PF).
- Works on cheap Android phones and weak network (offline mode / sync later).
- Trust signals: named city/people, phone number and hours in footer, "Made in India", data safety in plain words, CA/accountant friendliness (anecdotal claim that SMBs defer to their CA).
- Consistency of claims (Staff Hisab's mismatched numbers are a trust leak).

Pre-launch proof substitutes for Fenzit (no customers yet): honest "early access" framing, founder note, how verification works (diagram), compliance explained step by step, sample payslip and ESI report, security/data-location statement, a public roadmap, WhatsApp contact. Avoid fake logos/ratings.

## 7. Recommendations summary

John:
1. Lead with the job-to-be-done in owner language: "Know who really reached the site, and pay them right."
2. Show pricing on the home page in INR with a worked example; make this the differentiator versus Keka/Razorpay/greytHR.
3. One primary CTA (Start free / Join early access) + WhatsApp chat as secondary; "no card" line under every CTA.
4. Segment by business type (shops, contractors, service teams, factories) and by size.
5. Own "ESI made simple" as a named section; nobody else explains it.
6. Keep all numbers and trial terms consistent site-wide.

Sally:
1. Sketch-line illustrations (one stroke weight, round caps, one accent per meaning) as annotations around real, clean product screens.
2. One interactive element in the hero or section 3 (geofence check-in demo) rather than a generic video.
3. Bento grid for secondary features; scroll-triggered draw-on for sketches; honour prefers-reduced-motion.
4. Type: pick Pair A (safe) or Pair B (personality); verify Devanagari rendering of every heading.
5. Mobile-first: most owners will visit on a phone; big tap targets, WhatsApp button persistent.

## Source URL list (all visited this session)
- https://www.keka.com/ ; https://www.greythr.com/ ; https://razorpay.com/payroll/ ; https://staffhisab.in/
- https://www.getjobber.com/ ; https://connecteam.com/ ; https://www.joinhomebase.com/ ; https://www.deputy.com/
- https://www.saasframe.io/blog/10-saas-landing-page-trends-for-2026-with-real-examples
- Search-result sources cited above (saashero, aydesign, genesysgrowth, getillustrations, squarespace, envato, hrone, waggex, ezhrm, truein, hrmantra, salarybox, petpooja, kae-capital, tanvrit, hindicheck, clicknify)
- Font metadata: raw.githubusercontent.com/google/fonts/main/ofl/{poppins,mukta,hind,kalam,tirodevanagarihindi,notosansdevanagari,plusjakartasans,baloo2,yatraone,inter,fraunces,caveat,notoserifdevanagari}/METADATA.pb ; fontsource.org pages for kalam, poppins, noto-sans-devanagari, plus-jakarta-sans
Not done: connecteam.com first attempt (wrong host, retried OK); Rippling, ServiceTitan, Zoho and Pocket HRMS home pages not fetched directly; fonts.google.com specimen pages are JS-rendered and returned nothing.
