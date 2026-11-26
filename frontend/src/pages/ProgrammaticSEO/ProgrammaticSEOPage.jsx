/**
 * StartLnk Programmatic SEO Page
 * Generates landing pages for high-volume search terms:
 * /jobs/:role, /internships/:role, /startups/:category,
 * /collaborate/:type, /remote/:role, /opportunities/:role
 *
 * ISOLATED SEO LAYER — zero impact on existing UI/routes.
 *
 * Production safeguards:
 * - Indexability gating: only whitelisted slugs are indexable
 * - Unrecognized slugs get noindex + excluded from sitemap
 * - Zero keywords meta tag
 * - Canonical validation (no query params, no trailing slashes)
 * - Identical rendering for users and bots (zero cloaking)
 */

import React from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import SEOHead from '../../components/SEOHead/SEOHead';
import { Navbar } from '../../components/Navbar/Navbar';
import { Footer } from '../../components/Footer/Footer';
import { Button, Container } from '../../components/ui';
import useDarkSurface from '../../hooks/useDarkSurface';
import styles from './ProgrammaticSEOPage.module.css';

const SITE_URL = 'https://startlnk.xyz';

// ─── WHITELISTED SLUGS ────────────────────────────────────────
// Only these slugs produce indexable pages.
// Any slug NOT in this set gets noindex automatically.
const ALLOWED_SLUGS = {
  jobs: new Set([
    'react-developer', 'frontend-developer', 'backend-developer',
    'ui-ux-designer', 'software-engineer', 'full-stack-developer',
    'product-manager', 'data-scientist', 'ai-engineer',
    'mobile-developer', 'devops-engineer', 'marketing-specialist',
  ]),
  internships: new Set([
    'react-developer', 'frontend-developer', 'backend-developer',
    'ui-ux-designer', 'software-engineer', 'full-stack-developer',
  ]),
  startups: new Set([
    'saas', 'marketplace', 'ecommerce', 'agency',
    'subscription', 'social-platform', 'fintech',
    'edtech', 'healthtech', 'ai-startup',
  ]),
  collaborate: new Set([
    'cofounder-ai', 'cofounder-saas', 'cofounder-ecommerce',
    'technical-cofounder', 'business-cofounder',
  ]),
  remote: new Set([
    'react-developer', 'frontend-developer', 'backend-developer',
    'ui-ux-designer', 'software-engineer',
  ]),
  opportunities: new Set([
    'react-developer', 'frontend-developer', 'backend-developer',
    'ui-ux-designer', 'software-engineer',
  ]),
};

function slugToLabel(slug = '') {
  return slug
    .split('-')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function isSlugIndexable(pageType, slug) {
  const allowed = ALLOWED_SLUGS[pageType];
  return allowed ? allowed.has(slug) : false;
}

function buildSEO(pageType, param) {
  const label = slugToLabel(param);
  const indexable = isSlugIndexable(pageType, param);
  const url = `${SITE_URL}/${pageType}/${param}`;

  const configs = {
    jobs: {
      title: `${label} Startup Jobs — Find Your Startup Career | StartLnk`,
      description: `Find ${label} jobs at startups on StartLnk. Join innovative startup teams, work with founders, and grow your career in Pakistan's startup ecosystem.`,
    },
    internships: {
      title: `${label} Startup Internships | StartLnk`,
      description: `Discover ${label} internships at startups on StartLnk. Gain real startup experience, build your portfolio, and kickstart your career in Pakistan.`,
    },
    startups: {
      title: `${label} Startups | StartLnk`,
      description: `Browse ${label} startups on StartLnk. Discover innovative companies, investment opportunities, and collaboration projects in Pakistan's startup ecosystem.`,
    },
    collaborate: {
      title: `Collaborate on ${label} Startups | StartLnk`,
      description: `Find ${label} collaboration opportunities on StartLnk. Join startup teams, find co-founders, and build innovative products together.`,
    },
    remote: {
      title: `Remote ${label} Startup Jobs & Opportunities | StartLnk`,
      description: `Work remotely with startups as a ${label} on StartLnk. Find remote startup jobs, freelance opportunities, and flexible arrangements.`,
    },
    opportunities: {
      title: `${label} Startup Opportunities | StartLnk`,
      description: `Explore ${label} opportunities at startups on StartLnk. Jobs, internships, collaborations, and freelance work with innovative startups.`,
    },
  };

  const cfg = configs[pageType] || configs.opportunities;

  return {
    ...cfg,
    canonical: url,
    robots: indexable ? 'index, follow' : 'noindex, follow',
    og: { title: cfg.title, description: cfg.description, url },
    twitter: { title: cfg.title, description: cfg.description },
    // Only emit schema for indexable pages
    schema: indexable ? [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: cfg.title,
        description: cfg.description,
        url,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: slugToLabel(pageType), item: `${SITE_URL}/${pageType}` },
          { '@type': 'ListItem', position: 3, name: label, item: url },
        ],
      },
    ] : null,
  };
}

// ─── Type badges ───────────────────────────────────────────────
const TYPE_LABELS = {
  jobs: { label: 'Startup Jobs', color: '#2563eb' },
  internships: { label: 'Startup Internships', color: '#059669' },
  startups: { label: 'Startups', color: '#7c3aed' },
  collaborate: { label: 'Collaboration', color: '#d97706' },
  remote: { label: 'Remote Work', color: '#0891b2' },
  opportunities: { label: 'Opportunities', color: '#dc2626' },
};


export default function ProgrammaticSEOPage() {
  useDarkSurface();

  const { param } = useParams();
  const location = useLocation();

  // Infer page type from URL path
  const pathSegments = location.pathname.split('/').filter(Boolean);
  const pageType = pathSegments[0] || 'opportunities';
  const seoParam = param || pathSegments[1] || '';

  const seo = buildSEO(pageType, seoParam);
  const typeInfo = TYPE_LABELS[pageType] || TYPE_LABELS.opportunities;
  const paramLabel = slugToLabel(seoParam);

  // Only link to whitelisted related roles
  const allAllowed = ALLOWED_SLUGS[pageType] || new Set();
  const relatedRoles = [...allAllowed]
    .filter(r => r !== seoParam)
    .slice(0, 8);

  const faqs = [
    {
      q: `How do I find ${paramLabel} opportunities on StartLnk?`,
      a: `Sign up for free on StartLnk, browse the Collaboration and Marketplace sections, and filter by your skills. Founders post ${paramLabel.toLowerCase()} roles directly on the platform.`,
    },
    {
      q: `Are these ${paramLabel} positions paid?`,
      a: `StartLnk features a mix of paid and equity-based opportunities. Each listing clearly states the compensation model — revenue share, equity, salary, or hybrid arrangements.`,
    },
    {
      q: `Can I apply remotely for ${paramLabel} positions?`,
      a: `Yes. Many startups on StartLnk are open to remote collaboration. Filter by "remote" when browsing to find fully remote ${paramLabel.toLowerCase()} positions.`,
    },
    {
      q: `What types of startups are hiring ${paramLabel} professionals?`,
      a: `StartLnk features startups across SaaS, FinTech, EdTech, HealthTech, AI/ML, E-commerce, and more. All are actively seeking ${paramLabel.toLowerCase()} collaborators.`,
    },
  ];

  return (
    <div className={styles.page}>
      <SEOHead
        title={seo.title}
        description={seo.description}
        canonical={seo.canonical}
        robots={seo.robots}
        og={seo.og}
        twitter={seo.twitter}
        schema={seo.schema}
      />
      <Navbar />

      <main className={styles.main}>
        <header className={styles.hero}>
          <Container>
            <span className={styles.badge}>{typeInfo.label}</span>
            <h1 className={styles.title}>
              {paramLabel} {typeInfo.label}
            </h1>
            <p className={styles.lede}>{seo.description}</p>
            <div className={styles.ctaRow}>
              <Button to="/signup" size="lg">
                Get started free
              </Button>
              <Button
                to={pageType === 'startups' ? '/marketplace' : '/collaboration'}
                variant="secondary"
                size="lg"
              >
                Browse {typeInfo.label.toLowerCase()}
              </Button>
            </div>
          </Container>
        </header>

        <Container>
          <div className={styles.content}>
            {relatedRoles.length > 0 && (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}>More {typeInfo.label.toLowerCase()}</h2>
                <div className={styles.relatedGrid}>
                  {relatedRoles.map((role) => (
                    <Link key={role} to={`/${pageType}/${role}`} className={styles.related}>
                      <span>{slugToLabel(role)}</span>
                      <span className={styles.relatedArrow} aria-hidden="true">→</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Common questions</h2>
              <div className={styles.faqList}>
                {faqs.map((faq, i) => (
                  <div key={i}>
                    <p className={styles.faqQ}>{faq.q}</p>
                    <p className={styles.faqA}>{faq.a}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className={styles.section}>
              <div className={styles.closing}>
                <h2 className={styles.closingTitle}>Ready to start building?</h2>
                <p className={styles.closingText}>
                  Founders, engineers and students across Pakistan are already
                  finding each other on StartLnk.
                </p>
                <Button to="/signup" size="lg">
                  Create your free account
                </Button>
              </div>
            </section>
          </div>
        </Container>
      </main>

      <Footer />
    </div>
  );
}
