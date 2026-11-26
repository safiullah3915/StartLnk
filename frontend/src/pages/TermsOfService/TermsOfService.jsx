import React from "react";
import LegalPage from "../../components/layout/LegalPage";

/* Clause text is unchanged from the previous version of this page. */
const SECTIONS = [
  {
    title: "Acceptance of terms",
    content:
      "By accessing StartLnk, you agree to be bound by these terms. If you do not agree to all terms, you may not use the service.",
  },
  {
    title: "Professional conduct",
    content:
      "Users must provide accurate information and maintain professional conduct when interacting with other members of the community.",
  },
  {
    title: "Startup agreements",
    content:
      "StartLnk provides a platform for connection. Any legal or financial agreements made between users are independent of the platform.",
  },
  {
    title: "Intellectual property",
    content:
      "All content you post on StartLnk remains your intellectual property. By posting, you grant StartLnk a non-exclusive licence to display that content within the platform.",
  },
  {
    title: "Account termination",
    content:
      "StartLnk reserves the right to suspend or terminate accounts that violate these terms, engage in fraudulent activity, or harm other members of the community.",
  },
  {
    title: "Changes to terms",
    content:
      "We may update these terms from time to time. Continued use of StartLnk after changes are posted constitutes your acceptance of the revised terms.",
  },
];

const TermsOfService = () => (
  <LegalPage
    title="Terms of service"
    lede="The rules for using StartLnk, and where the platform's responsibility ends and yours begins."
    sections={SECTIONS}
    footNote={
      <>
        StartLnk connects people; it is not a party to the agreements they make.
        For anything unclear here, email{" "}
        <a href="mailto:startlnk3915@gmail.com">startlnk3915@gmail.com</a>.
      </>
    }
    seo={{
      title: "Terms of Service — StartLnk",
      description:
        "The terms governing your use of StartLnk, including professional conduct, intellectual property, startup agreements and account termination.",
      canonical: "https://startlnk.xyz/terms",
      og: {
        title: "Terms of Service | StartLnk",
        description: "The terms governing your use of StartLnk.",
        url: "https://startlnk.xyz/terms",
      },
      twitter: {
        title: "Terms of Service | StartLnk",
        description: "The terms governing your use of StartLnk.",
      },
    }}
  />
);

export default TermsOfService;
