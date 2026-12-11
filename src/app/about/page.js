import Link from "next/link";
import JsonLd from "../../components/seo/JsonLd";
import MarketingShell from "../../components/ui/MarketingShell";
import BreadcrumbNav from "../../components/ui/BreadcrumbNav";
import { pageMeta, SITE_NAME, SITE_URL } from "../../config/site";
import { LEGAL_BUSINESS_ADDRESS } from "../../components/legal/legal-constants";

export const metadata = pageMeta({
  title: "About I Love Resumes",
  description:
    "Who we are, what I Love Resumes does, pricing (free core tailoring and exports), limitations, and how to verify our policies before you apply.",
  path: "/about",
});

const aboutSchema = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  name: `About ${SITE_NAME}`,
  url: `${SITE_URL}/about`,
  isPartOf: { "@id": `${SITE_URL}/#website` },
  about: { "@id": `${SITE_URL}/#organization` },
  mainEntity: { "@id": `${SITE_URL}/#organization` },
  description:
    "Free web app for job seekers to tailor a resume to a job description with user-reviewed AI suggestions, then export Word or PDF.",
};

export default function AboutPage() {
  return (
    <MarketingShell narrow>
      <JsonLd data={aboutSchema} />
      <article className="resource-page">
        <BreadcrumbNav items={[{ href: "/", label: "Home" }, { label: "About" }]} />
        <header className="resource-page-header">
          <p className="eyebrow">Company</p>
          <h1 className="display-heading">About {SITE_NAME}</h1>
          <p className="prose-lead mt-3">
            We build a free resume tailoring workflow you control—accurate facts, clear exports, no paywall on core use.
          </p>
        </header>

        <div className="prose-guide space-y-8">
          <section>
            <h2>What we do</h2>
            <p>
              {SITE_NAME} is a web application at{" "}
              <Link href="/" className="text-[var(--accent)] underline-offset-2 hover:underline">
                iloveresumes.ca
              </Link>
              . You sign in with Google, upload or paste a resume, add a job description, review AI-assisted wording and
              keyword ideas, edit in the browser, and export Word or PDF for applications.
            </p>
          </section>

          <section>
            <h2>Pricing</h2>
            <p>
              Core resume tailoring, in-browser editing, and Word/PDF export are <strong>free</strong>. We do not require a
              credit card for that workflow. If pricing ever changes, we will update this page and our{" "}
              <Link href="/terms" className="text-[var(--accent)] underline-offset-2 hover:underline">
                Terms
              </Link>
              .
            </p>
          </section>

          <section>
            <h2>What we do not promise</h2>
            <ul>
              <li>Guaranteed interviews, offers, or ATS pass rates</li>
              <li>Employer-specific ATS scores or recruiter review</li>
              <li>Cover letter generation or a separate “ATS checker” product (not offered today)</li>
            </ul>
            <p>
              Suggestions are starting points—you are responsible for accuracy before you apply. See our{" "}
              <Link href="/disclaimer" className="text-[var(--accent)] underline-offset-2 hover:underline">
                Disclaimer
              </Link>
              .
            </p>
          </section>

          <section>
            <h2>Privacy and data</h2>
            <p>
              We use Google Sign-In for accounts. We do not sell resume content. Processing may use hosting, storage, and AI
              providers described in our{" "}
              <Link href="/privacy" className="text-[var(--accent)] underline-offset-2 hover:underline">
                Privacy Policy
              </Link>{" "}
              and{" "}
              <Link href="/cookies" className="text-[var(--accent)] underline-offset-2 hover:underline">
                Cookie Policy
              </Link>
              .
            </p>
          </section>

          <section>
            <h2>Where we operate</h2>
            <p>
              {SITE_NAME} is operated from Canada. Our guides include Canada-specific resume notes; the product works for
              applicants elsewhere when you follow local employer expectations.
            </p>
            <p className="text-sm text-zinc-600">Business address: {LEGAL_BUSINESS_ADDRESS}</p>
          </section>

          <section>
            <h2>Learn more</h2>
            <ul>
              <li>
                <Link href="/faq" className="text-[var(--accent)] underline-offset-2 hover:underline">
                  FAQ
                </Link>{" "}
                — product and account questions
              </li>
              <li>
                <Link href="/resume-builder" className="text-[var(--accent)] underline-offset-2 hover:underline">
                  Resume builder guides
                </Link>{" "}
                — tailoring, ATS, templates
              </li>
              <li>
                <Link href="/blog" className="text-[var(--accent)] underline-offset-2 hover:underline">
                  Blog
                </Link>{" "}
                — articles on formats and job search
              </li>
              <li>
                <Link href="/contact" className="text-[var(--accent)] underline-offset-2 hover:underline">
                  Contact
                </Link>{" "}
                — feedback and support
              </li>
            </ul>
          </section>

          <div className="faq-footer-actions">
            <Link href="/dashboard" className="btn btn-primary">
              Start tailoring a resume
            </Link>
            <Link href="/contact" className="btn btn-secondary">
              Contact us
            </Link>
          </div>
        </div>
      </article>
    </MarketingShell>
  );
}