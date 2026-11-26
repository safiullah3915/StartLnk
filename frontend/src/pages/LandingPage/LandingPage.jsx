import React from "react";
import SEOHead from "../../components/SEOHead/SEOHead";
import { Navbar } from "../../components/Navbar/Navbar";
import { Footer } from "../../components/Footer/Footer";
import useDarkSurface from "../../hooks/useDarkSurface";
import styles from "./LandingPage.module.css";

import Hero from "./sections/Hero";
import Stages from "./sections/Stages";
import Roles from "./sections/Roles";
import Preview from "./sections/Preview";
import ClosingCta from "./sections/ClosingCta";

function LandingPage() {
  // Paints the document canvas dark while this page is mounted. See the hook
  // for why the dark theme is scoped per page rather than applied globally.
  useDarkSurface();

  return (
    <>
      <SEOHead
        title="StartLnk — Startup Collaboration & Opportunities"
        description="Join StartLnk, Pakistan's #1 startup ecosystem. Find co-founders, join startup teams, discover internships, remote jobs, and startup opportunities. Connect with founders and investors."
        canonical="https://startlnk.xyz"
        og={{
          title: "StartLnk — Connect, Collaborate, Build Startups",
          description:
            "Pakistan's leading startup collaboration platform. Find startup jobs, internships, co-founders, and investors.",
          image: "https://startlnk.xyz/og-default.png",
          type: "website",
          url: "https://startlnk.xyz",
        }}
        twitter={{
          card: "summary_large_image",
          title: "StartLnk — Startup Collaboration & Opportunities",
          description: "Find co-founders, startup internships, and remote jobs.",
        }}
        schema={[
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "StartLnk",
            url: "https://startlnk.xyz",
            logo: "https://startlnk.xyz/logo.png",
            description: "Pakistan's leading startup collaboration ecosystem.",
            potentialAction: {
              "@type": "SearchAction",
              target: {
                "@type": "EntryPoint",
                urlTemplate:
                  "https://startlnk.xyz/search?q={search_term_string}",
              },
              "query-input": "required name=search_term_string",
            },
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: "https://startlnk.xyz",
              },
            ],
          },
        ]}
      />

      <a className="sl-skip-link" href="#main">
        Skip to content
      </a>

      {/* The hero is full-bleed and dark, so the bar can start transparent
          here. Every other route keeps the solid bar. */}
      <Navbar transparentAtTop />

      <main id="main" className={styles.page}>
        <Hero />
        <Stages />
        <Roles />
        <Preview />
        <ClosingCta />
      </main>

      <Footer />
    </>
  );
}

export { LandingPage };
export default LandingPage;
