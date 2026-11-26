import React from "react";
import { Link, useLocation } from "react-router-dom";
import styles from "./Footer.module.css";
import cn from "../../utils/cn";
import { useAuth } from "../../contexts/AuthContext";

const LINK_GROUPS = [
  {
    title: "Product",
    links: [
      { to: "/search", label: "Explore startups" },
      { to: "/collaboration", label: "Find opportunities" },
      { to: "/people", label: "Discover talent" },
    ],
  },
  {
    title: "Company",
    links: [
      { to: "/about", label: "About" },
      { to: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Support",
    links: [{ to: "/faq", label: "FAQ" }],
  },
  {
    title: "Legal",
    links: [
      { to: "/privacy", label: "Privacy policy" },
      { to: "/terms", label: "Terms of service" },
    ],
  },
];

const SOCIAL = [
  {
    href: "https://www.facebook.com/share/1Hc38AfWBX/",
    label: "StartLnk on Facebook",
    icon: "/facebook_icon.png",
  },
  {
    href: "https://www.instagram.com/startlnk",
    label: "StartLnk on Instagram",
    icon: "/Instagram.png",
  },
];

/* The public, signed-out side of the site. These pages get the full sitemap;
   everywhere else gets the single-line bar so app chrome stays out of the way. */
const PUBLIC_PATHS = new Set([
  "/",
  "/about",
  "/contact",
  "/faq",
  "/privacy",
  "/terms",
]);

/**
 * Site footer.
 *
 * Signed-in users always get the compact bar, matching the original
 * behaviour. Signed-out visitors get the full sitemap across the public
 * pages, which is where navigation actually helps.
 */
const Footer = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  const showSitemap = !isAuthenticated && PUBLIC_PATHS.has(location.pathname);

  return (
    <footer className={styles.footer}>
      {showSitemap && (
        <div className={styles.inner}>
          <div className={styles.top}>
            <div className={styles.brandCol}>
              <img src="/logo.png" alt="StartLnk" className={styles.logo} />
              <p className={styles.blurb}>
                Where Pakistan&apos;s founders meet the people who build with
                them. Join a startup, hire a team, or back what&apos;s next.
              </p>

              <div className={styles.social}>
                {SOCIAL.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.socialLink}
                    aria-label={item.label}
                  >
                    <img
                      src={item.icon}
                      alt=""
                      className={styles.socialIcon}
                      loading="lazy"
                    />
                  </a>
                ))}
              </div>
            </div>

            <nav className={styles.linkCols} aria-label="Footer">
              {LINK_GROUPS.map((group) => (
                <div key={group.title} className={styles.group}>
                  <h2 className={styles.groupTitle}>{group.title}</h2>
                  <div className={styles.groupLinks}>
                    {group.links.map((link) => (
                      <Link key={link.to} to={link.to} className={styles.link}>
                        {link.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </nav>
          </div>
        </div>
      )}

      <div className={cn(styles.bottom, !showSitemap && styles.bottomOnly)}>
        <p>&copy; {new Date().getFullYear()} StartLnk. All rights reserved.</p>
        <p>
          Product by{" "}
          <a
            href="https://www.linkedin.com/company/spectramind-ai/"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.credit}
          >
            SpectraMind AI
          </a>
        </p>
      </div>
    </footer>
  );
};

export { Footer };
export default Footer;
