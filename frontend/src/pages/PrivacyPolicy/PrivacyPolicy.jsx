import React from "react";
import LegalPage from "../../components/layout/LegalPage";

/* Clause text is unchanged from the previous version of this page. The only
   edit is that the support address in the final clause is now a mailto link
   rather than plain text. */
const SECTIONS = [
  {
    title: "Data collection",
    content:
      "We collect information that you provide directly to us, including your name, email address, professional experience, and any other information you choose to provide in your profile or applications.",
  },
  {
    title: "Professional visibility",
    content:
      "By using StartLnk, you acknowledge that your profile information (excluding private contact details) is visible to other users on the platform to facilitate professional networking and collaboration.",
  },
  {
    title: "Security",
    content:
      "We implement industry-standard security measures to protect your personal information. However, no method of transmission over the internet is 100% secure.",
  },
  {
    title: "Data usage",
    content:
      "Your data is used solely to operate and improve the StartLnk platform. We do not sell your personal information to third parties. Aggregated, anonymised data may be used for analytics purposes.",
  },
  {
    title: "Cookies",
    content:
      "StartLnk uses cookies to maintain your session and improve your experience. You may disable cookies in your browser settings, but some features of the platform may not function correctly as a result.",
  },
  {
    title: "Your rights",
    content: (
      <>
        You have the right to access, correct, or delete the personal data we
        hold about you at any time. To exercise these rights, please contact us
        at <a href="mailto:startlnk3915@gmail.com">startlnk3915@gmail.com</a>.
      </>
    ),
  },
];

const PrivacyPolicy = () => (
  <LegalPage
    title="Privacy policy"
    lede="What StartLnk collects, what other people can see, and how to get your data removed."
    sections={SECTIONS}
    footNote={
      <>
        Questions about anything on this page? Email{" "}
        <a href="mailto:startlnk3915@gmail.com">startlnk3915@gmail.com</a> and
        we&apos;ll answer directly.
      </>
    }
    seo={{
      title: "Privacy Policy — StartLnk",
      description:
        "How StartLnk collects, uses and protects your personal data, what is visible to other users, and how to access or delete your information.",
      canonical: "https://startlnk.xyz/privacy",
      og: {
        title: "Privacy Policy | StartLnk",
        description: "How StartLnk handles your personal data.",
        url: "https://startlnk.xyz/privacy",
      },
      twitter: {
        title: "Privacy Policy | StartLnk",
        description: "How StartLnk handles your personal data.",
      },
    }}
  />
);

export default PrivacyPolicy;
