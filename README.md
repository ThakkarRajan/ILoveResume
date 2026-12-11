<p align="center">
  <a href="https://iloveresumes.ca">
    <img src="public/logo-text.png" alt="I Love Resumes" width="280" />
  </a>
</p>

<h1 align="center">I Love Resumes</h1>

<p align="center">
  <strong>Free AI resume tailoring for job seekers</strong><br />
  Align your resume to each job description. Keep an ATS-friendly structure. Export Word or PDF.
</p>

<p align="center">
  <a href="https://iloveresumes.ca"><img src="https://img.shields.io/badge/Live_site-iloveresumes.ca-111111?style=for-the-badge" alt="Live site" /></a>
  <a href="https://iloveresumes.ca/faq"><img src="https://img.shields.io/badge/FAQ-Get_answers-2563eb?style=for-the-badge" alt="FAQ" /></a>
  <a href="https://iloveresumes.ca/blog"><img src="https://img.shields.io/badge/Blog-Guides_%26_tips-0f766e?style=for-the-badge" alt="Blog" /></a>
</p>

<p align="center">
  <a href="https://iloveresumes.ca">Open the app →</a>
  ·
  <a href="https://iloveresumes.ca/resume-builder">Resume builder hub</a>
  ·
  <a href="https://iloveresumes.ca/ats-friendly-resume">ATS-friendly guide</a>
</p>

---

## Why I Love Resumes

Most people send the same resume to every job. Recruiters and applicant tracking systems (ATS) look for role-specific keywords and clear structure.

**I Love Resumes** helps you tailor one resume per posting — with suggestions you review and edit — then download a clean Word or PDF file. Core drafting and export stay free. No paywall for the main workflow.

> You stay in control. Suggestions are starting points, not claims about interviews, rankings, or employer decisions.

---

## How it works

1. **Sign in** with Google.
2. **Upload or paste** your resume and the job description.
3. **Review AI suggestions** for wording and keyword alignment.
4. **Edit** any section on the result page until it sounds like you.
5. **Export** as Word (`.docx`) or PDF and apply.

---

## Product features

| | |
|---|---|
| **AI tailoring** | Match your experience to the job description with user-reviewed suggestions |
| **Full editor** | Change name, contact, skills, experience, and more before you export |
| **Word + PDF** | Formats most application portals accept |
| **ATS-minded layout** | Clear headings and structure that parsers can read |
| **Guides & blog** | Practical articles on formats, keywords, Canada norms, and more |
| **Privacy-aware** | Account auth via Google; see the [privacy policy](https://iloveresumes.ca/privacy) for details |

---

## Explore the site

| Link | What you’ll find |
|------|------------------|
| [iloveresumes.ca](https://iloveresumes.ca) | Product home — start tailoring |
| [Resume builder](https://iloveresumes.ca/resume-builder) | Hub for guides and templates |
| [How to tailor a resume](https://iloveresumes.ca/how-to-tailor-a-resume-to-a-job-description) | Step-by-step workflow |
| [ATS-friendly resume](https://iloveresumes.ca/ats-friendly-resume) | Headings, keywords, honest optimization |
| [About](https://iloveresumes.ca/about) | Pricing, limits, and who operates the product |
| [FAQ](https://iloveresumes.ca/faq) | Common product questions |
| [Blog](https://iloveresumes.ca/blog) | Guides on ATS, formats, and job search |
| [Contact](https://iloveresumes.ca/contact) | Questions and feedback |

**Policies:** [Terms](https://iloveresumes.ca/terms) · [Privacy](https://iloveresumes.ca/privacy) · [Cookies](https://iloveresumes.ca/cookies) · [Disclaimer](https://iloveresumes.ca/disclaimer)

---

## Tech stack (developers)

| Layer | Stack |
|-------|--------|
| App | [Next.js](https://nextjs.org) (App Router), React, Tailwind CSS |
| Auth & data | Firebase Authentication, Firestore, Storage |
| Export | `docx`, `pdf-lib`, browser download helpers |
| Hosting | Vercel |

Node **24.x** required (`package.json` engines).

### Local development

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Copy environment variables from your team’s secrets store. Never commit `.env` files.

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for metadata, sitemap, and JSON-LD (production: `https://iloveresumes.ca`) |
| `NEXT_PUBLIC_GA_ID` | Google Analytics 4 measurement ID (optional; GTM is always loaded from layout) |
| `NEXT_PUBLIC_CLARITY_PROJECT_ID` | Microsoft Clarity project ID (optional) |
| `NEXT_PUBLIC_LINKEDIN_URL` | Organization `sameAs` in JSON-LD (optional) |
| `NEXT_PUBLIC_TWITTER_URL` or `NEXT_PUBLIC_X_URL` | Organization social `sameAs` (optional) |
| `NEXT_PUBLIC_FACEBOOK_URL`, `NEXT_PUBLIC_INSTAGRAM_URL`, `NEXT_PUBLIC_YOUTUBE_URL` | Additional `sameAs` links (optional) |
| Firebase / AI / EmailJS keys | Auth, storage, tailoring backend, contact form — see existing `.env.local` template from your team |

**SEO / ops (not env):** verify [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters), submit `https://iloveresumes.ca/sitemap.xml`.

**GTM dataLayer events** (container `GTM-TCR8JMD4` — create GA4 event tags in the GTM UI):

| `event` | When | Useful params |
|---------|------|----------------|
| `sign_up` | First Google sign-in | `method`: `Google` |
| `login` | Returning Google sign-in | `method`: `Google` |
| `resume_tailor_complete` | Tailoring succeeds → editor | — |
| `resume_export` | Word/PDF `saveAs` succeeds | `export_format`: `word` \| `pdf` |

Mark `sign_up` and `resume_export` as GA4 conversions in GTM or GA4 admin.

```bash
npm run build   # production build
npm run start   # serve production build
npm run lint    # ESLint
```

---

## Who it’s for

Job seekers who want a faster, cleaner way to customize a resume for each application — especially when applying through ATS portals — while keeping every line accurate and editable.

---

## Links

- **Website:** [https://iloveresumes.ca](https://iloveresumes.ca)
- **X:** [@iloveresumes_ca](https://x.com/iloveresumes_ca)
- **GitHub:** [iloveresumes](https://github.com/iloveresumes)

---

<p align="center">
  <sub>Built for people who want better applications — not generic AI filler.</sub><br />
  <a href="https://iloveresumes.ca"><strong>Start on iloveresumes.ca</strong></a>
</p>
