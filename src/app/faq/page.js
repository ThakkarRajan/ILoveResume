"use client";

import Link from "next/link";
import MarketingShell from "../../components/ui/MarketingShell";
import FaqAccordion from "../../components/ui/FaqAccordion";
import { faqPageGroups } from "../../data/faq-page";

export default function FAQPage() {
  return (
    <MarketingShell narrow>
      <div className="resource-page">
        <header className="resource-page-header">
          <p className="eyebrow">Support</p>
          <h1 className="display-heading">Frequently asked questions</h1>
          <p className="prose-lead mt-3">
            Accounts, exports, ATS-friendly tailoring, and how we handle your data—scannable answers first.
          </p>
        </header>

        <div className="faq-groups">
          {faqPageGroups.map((group, groupIndex) => (
            <section key={group.title} className="faq-group" aria-labelledby={`faq-group-${groupIndex}`}>
              <h2 id={`faq-group-${groupIndex}`} className="faq-group-title">
                {group.title}
              </h2>
              <FaqAccordion items={group.items} idPrefix={`faq-${groupIndex}`} />
            </section>
          ))}
        </div>

        <div className="faq-footer-actions">
          <Link href="/dashboard" className="btn btn-primary">
            Start tailoring a resume
          </Link>
          <Link href="/contact" className="btn btn-secondary">
            Contact support
          </Link>
        </div>
      </div>
    </MarketingShell>
  );
}