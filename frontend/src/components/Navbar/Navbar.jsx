import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PropTypes from "prop-types";
import styles from "./Navbar.module.css";
import cn from "../../utils/cn";
import { Avatar, Button } from "../ui";
import { useAuth } from "../../contexts/AuthContext";
import displayNameOf from "../../utils/displayName";
import MessageService from "../../services/MessageService";
import { notificationAPI } from "../../utils/apiServices";

/* ── Icons ─────────────────────────────────────────────────────────────────
   Inline so the navbar has no icon-library dependency and each glyph
   inherits currentColor. */

const Icon = {
  dashboard: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="20"
      height="20"
    >
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
    </svg>
  ),
  network: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="20"
      height="20"
    >
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  messages: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="20"
      height="20"
    >
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  ),
  collaboration: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="20"
      height="20"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="m17 11 2 2 4-4" />
    </svg>
  ),
  marketplace: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="20"
      height="20"
    >
      <path d="M3 9h18l-1.5 10.5A2 2 0 0 1 17.5 21h-11a2 2 0 0 1-2-1.5z" />
      <path d="M8 9V6a4 4 0 0 1 8 0v3" />
    </svg>
  ),
  create: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="20"
      height="20"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  ),
  search: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="20"
      height="20"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  ),
  home: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="20"
      height="20"
    >
      <path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M9 21v-7h6v7" />
    </svg>
  ),
  settings: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.14.63.68 1.1 1.33 1.1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
  signOut: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  ),
  close: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  ),
  chevron: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  ),
};

const UNREAD_STORAGE_KEY = "messages:lastSeenAt";
// This poll runs on every page for every signed-in user, so it is the app's
// baseline request rate. 5s was far more often than an unread badge needs.
const UNREAD_POLL_MS = 15000;
const INTEREST_NOTIFICATION_TYPES = new Set([
  "new_application",
  "interest",
  "new_interest",
]);

/**
 * Global navigation.
 *
 * `transparentAtTop` is opt-in: most routes still use the pre-redesign light
 * page styling, where a transparent bar would put white text on white content.
 * Only pages with a dark full-bleed hero (the landing page) pass it.
 */
const Navbar = ({ transparentAtTop = false }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    user,
    isAuthenticated,
    logout,
    isEntrepreneur,
    isStudent,
    isInvestor,
  } = useAuth();

  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [profilePicture, setProfilePicture] = useState(null);

  const profileRef = useRef(null);
  const burgerRef = useRef(null);

  // Hoisted so the polling effect below depends on exactly the value it reads,
  // rather than on the whole `user` object (which would restart the interval on
  // every context re-render).
  const userId = user?.id;

  /* ── Scroll state ───────────────────────────────────────────────────── */

  useEffect(() => {
    if (!transparentAtTop) return undefined;

    const onScroll = () => setIsScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [transparentAtTop]);

  /* ── Profile picture ────────────────────────────────────────────────── */

  useEffect(() => {
    if (!isAuthenticated || !userId) {
      setProfilePicture(null);
      return undefined;
    }

    let cancelled = false;

    import("../../utils/apiServices").then(({ userAPI }) => {
      userAPI
        .getProfileData()
        .then((res) => {
          if (cancelled) return;
          setProfilePicture(res?.data?.profile?.profile_picture || null);
        })
        .catch(() => {
          if (!cancelled) setProfilePicture(null);
        });
    });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, userId]);

  /* ── Unread messages and interest notifications ─────────────────────── */

  useEffect(() => {
    if (!isAuthenticated || !userId) {
      setUnreadCount(0);
      return undefined;
    }

    const onMessagesRoute = location.pathname.startsWith("/message");

    // Visiting the inbox clears the badge.
    if (onMessagesRoute) {
      localStorage.setItem(UNREAD_STORAGE_KEY, String(Date.now()));
      setUnreadCount(0);
    }

    let cancelled = false;

    const computeUnread = async () => {
      try {
        const [conversations, notificationsResp] = await Promise.all([
          MessageService.getConversations(),
          notificationAPI.getNotifications(),
        ]);
        if (cancelled) return;

        const rawLastSeen = Number(localStorage.getItem(UNREAD_STORAGE_KEY));
        const lastSeen = Number.isFinite(rawLastSeen) ? rawLastSeen : 0;

        const messageCount = (
          Array.isArray(conversations) ? conversations : []
        ).reduce((total, conversation) => {
          const lastMessage = conversation?.last_message;
          if (!lastMessage) return total;
          const sentAt = new Date(lastMessage.created_at).getTime();
          const fromSomeoneElse =
            lastMessage?.sender?.id && lastMessage.sender.id !== userId;
          return total + (fromSomeoneElse && sentAt > lastSeen ? 1 : 0);
        }, 0);

        const notifications = Array.isArray(notificationsResp?.data)
          ? notificationsResp.data
          : notificationsResp?.data?.results || [];

        const interestCount = notifications.reduce((total, notification) => {
          const createdAt = notification?.created_at
            ? new Date(notification.created_at).getTime()
            : 0;
          const isInterest = INTEREST_NOTIFICATION_TYPES.has(
            notification?.type,
          );
          const isUnread = notification?.is_read === false;
          return (
            total + (isInterest && isUnread && createdAt > lastSeen ? 1 : 0)
          );
        }, 0);

        setUnreadCount(messageCount + interestCount);
      } catch {
        // Non-critical: a failed poll should never surface an error to the user.
      }
    };

    computeUnread();
    const interval = setInterval(() => {
      // A hidden tab doesn't need a fresh badge; it refreshes on return.
      if (!document.hidden) computeUnread();
    }, UNREAD_POLL_MS);

    const onVisible = () => {
      if (!document.hidden) computeUnread();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [isAuthenticated, userId, location.pathname]);

  /* ── Dismissal: outside click, Escape, route change ─────────────────── */

  useEffect(() => {
    if (!isProfileOpen) return undefined;

    const onPointerDown = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [isProfileOpen]);

  useEffect(() => {
    if (!isMenuOpen && !isProfileOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setIsProfileOpen(false);
      setIsMenuOpen(false);
      // Returning focus to the trigger keeps keyboard navigation coherent.
      burgerRef.current?.focus();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isMenuOpen, isProfileOpen]);

  useEffect(() => {
    setIsMenuOpen(false);
    setIsProfileOpen(false);
  }, [location.pathname]);

  // Lock the page behind the drawer.
  useEffect(() => {
    if (!isMenuOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isMenuOpen]);

  /* ── Links ──────────────────────────────────────────────────────────── */

  const buildLinks = useCallback(() => {
    if (!isAuthenticated) {
      return [
        { path: "/", label: "Home", icon: Icon.home },
        {
          path: "/collaboration",
          label: "Opportunities",
          icon: Icon.collaboration,
        },
        { path: "/about", label: "About", icon: Icon.network },
      ];
    }

    const links = [
      { path: "/search", label: "Explore", icon: Icon.search },
      { path: "/dashboard", label: "Dashboard", icon: Icon.dashboard },
      { path: "/people", label: "Network", icon: Icon.network },
      { path: "/message", label: "Messages", icon: Icon.messages },
    ];

    if (isInvestor()) {
      links.splice(1, 0, {
        path: "/marketplace",
        label: "Marketplace",
        icon: Icon.marketplace,
      });
    }

    if (isEntrepreneur()) {
      links.push(
        {
          path: "/collaboration",
          label: "Collaboration",
          icon: Icon.collaboration,
        },
        { path: "/createstartup", label: "Create startup", icon: Icon.create },
      );
    }

    if (isStudent()) {
      links.push({
        path: "/collaboration",
        label: "Collaboration",
        icon: Icon.collaboration,
      });
    }

    return links;
  }, [isAuthenticated, isInvestor, isEntrepreneur, isStudent]);

  const navLinks = buildLinks();
  const homePath = isAuthenticated ? "/dashboard" : "/";
  // Falls back to a humanised handle rather than printing "mark.carter".
  const displayName = displayNameOf(user) || "Account";

  const handleSignOut = async () => {
    setIsMenuOpen(false);
    setIsProfileOpen(false);
    await logout();
    navigate("/");
  };

  const isActive = (path) => location.pathname === path;
  const showTransparent = transparentAtTop && !isScrolled && !isMenuOpen;

  return (
    <>
      <nav
        className={cn(
          styles.navbar,
          showTransparent ? styles.transparent : styles.scrolled,
        )}
        aria-label="Main"
      >
        <div className={styles.inner}>
          <Link
            to={homePath}
            className={styles.brand}
            aria-label="StartLnk home"
          >
            <img src="/logo.png" alt="StartLnk" className={styles.logo} />
          </Link>

          <div className={styles.links}>
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={cn(
                  styles.link,
                  isActive(link.path) && styles.active,
                )}
                aria-current={isActive(link.path) ? "page" : undefined}
              >
                {link.label}
                {link.path === "/message" && unreadCount > 0 && (
                  <span
                    className={styles.count}
                    aria-label={`${unreadCount} unread`}
                  >
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </Link>
            ))}
          </div>

          <div className={styles.actions}>
            {isAuthenticated ? (
              <div className={styles.profileWrap} ref={profileRef}>
                <button
                  type="button"
                  className={styles.profileButton}
                  onClick={() => setIsProfileOpen((open) => !open)}
                  aria-expanded={isProfileOpen}
                  aria-haspopup="menu"
                  aria-label="Account menu"
                >
                  <Avatar
                    src={profilePicture}
                    name={displayName}
                    size="md"
                    ring
                  />
                </button>

                {isProfileOpen && (
                  <div className={styles.dropdown} role="menu">
                    <div className={styles.dropdownHeader}>
                      <span className={styles.dropdownName}>{displayName}</span>
                      {user?.role && (
                        <span className={styles.dropdownRole}>{user.role}</span>
                      )}
                    </div>

                    <Link
                      to="/account"
                      className={styles.dropdownItem}
                      role="menuitem"
                    >
                      {Icon.settings}
                      Profile settings
                    </Link>

                    <button
                      type="button"
                      onClick={handleSignOut}
                      className={cn(styles.dropdownItem, styles.signOut)}
                      role="menuitem"
                    >
                      {Icon.signOut}
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Button to="/login" variant="ghost" size="sm">
                  Log in
                </Button>
                <Button to="/signup" variant="primary" size="sm">
                  Join StartLnk
                </Button>
              </>
            )}
          </div>

          <button
            ref={burgerRef}
            type="button"
            className={cn(styles.burger, isMenuOpen && styles.burgerOpen)}
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-expanded={isMenuOpen}
            aria-controls="sl-mobile-nav"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </nav>

      {isMenuOpen && (
        <>
          <div
            className={styles.scrim}
            onClick={() => setIsMenuOpen(false)}
            aria-hidden="true"
          />

          <div
            id="sl-mobile-nav"
            className={styles.drawer}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
          >
            <div className={styles.drawerTop}>
              <img src="/logo.png" alt="StartLnk" className={styles.logo} />
              <button
                type="button"
                className={styles.drawerClose}
                onClick={() => setIsMenuOpen(false)}
                aria-label="Close menu"
              >
                {Icon.close}
              </button>
            </div>

            <div className={styles.drawerLinks}>
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={cn(
                    styles.drawerLink,
                    isActive(link.path) && styles.active,
                  )}
                  onClick={() => setIsMenuOpen(false)}
                  aria-current={isActive(link.path) ? "page" : undefined}
                >
                  <span className={styles.drawerIcon} aria-hidden="true">
                    {link.icon}
                  </span>
                  <span className={styles.drawerLinkLabel}>{link.label}</span>
                  {link.path === "/message" && unreadCount > 0 && (
                    <span className={styles.count}>
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </Link>
              ))}
            </div>

            <div className={styles.drawerFooter}>
              {isAuthenticated ? (
                <>
                  <Link
                    to="/account"
                    className={styles.drawerProfile}
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <Avatar src={profilePicture} name={displayName} size="md" />
                    <span className={styles.drawerProfileText}>
                      <span className={styles.drawerProfileName}>
                        {displayName}
                      </span>
                      {user?.role && (
                        <span className={styles.drawerProfileRole}>
                          {user.role}
                        </span>
                      )}
                    </span>
                    <span className={styles.drawerChevron} aria-hidden="true">
                      {Icon.chevron}
                    </span>
                  </Link>

                  <Button variant="secondary" fullWidth onClick={handleSignOut}>
                    Sign out
                  </Button>
                </>
              ) : (
                <>
                  <Button to="/signup" variant="primary" fullWidth>
                    Join StartLnk
                  </Button>
                  <Button to="/login" variant="secondary" fullWidth>
                    Log in
                  </Button>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
};

Navbar.propTypes = {
  transparentAtTop: PropTypes.bool,
};

export { Navbar };
export default Navbar;
