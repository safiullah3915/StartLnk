import React from "react";
import PropTypes from "prop-types";
import cn from "../../utils/cn";
import styles from "./TeamConstellation.module.css";

/* Five people around one startup. Positions are hand-placed rather than
   generated on a circle — an even ring reads as a loading spinner, while an
   irregular scatter reads as a group. */
const PEOPLE = [
  { x: 26, y: 24 },
  { x: 104, y: 14 },
  { x: 150, y: 70 },
  { x: 92, y: 118 },
  { x: 20, y: 92 },
];

const CORE = { x: 74, y: 66 };

/**
 * The visual anchor of the auth screens.
 *
 * Decorative: the surrounding copy already states the idea, so the whole SVG
 * is hidden from assistive technology rather than given a label that would
 * just repeat the headline.
 */
export default function TeamConstellation({ caption }) {
  return (
    <div className={styles.wrap}>
      <svg
        className={styles.svg}
        viewBox="0 0 176 136"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id="slLinkGradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#5e61ff" stopOpacity="0.5" />
          </linearGradient>

          <radialGradient id="slCoreGradient" cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#7c7fff" />
            <stop offset="100%" stopColor="#3e41f7" />
          </radialGradient>
        </defs>

        {/* Links first so the nodes sit on top of the line ends. */}
        {PEOPLE.map((person, i) => (
          <line
            key={`link-${i}`}
            className={cn(styles.link, styles[`l${i + 1}`])}
            x1={CORE.x}
            y1={CORE.y}
            x2={person.x}
            y2={person.y}
            pathLength="1"
          />
        ))}

        {PEOPLE.map((person, i) => (
          <g key={`person-${i}`} className={cn(styles.person, styles[`p${i + 1}`])}>
            <circle
              className={styles.personDot}
              cx={person.x}
              cy={person.y}
              r="9"
            />
            {/* A head and shoulders, small enough to read as "someone". */}
            <circle
              className={styles.personGlyph}
              cx={person.x}
              cy={person.y - 2.2}
              r="2.5"
            />
            <path
              className={styles.personGlyph}
              d={`M${person.x - 4} ${person.y + 4.6}
                  a4 4 0 0 1 8 0 Z`}
            />
          </g>
        ))}

        <g className={styles.core}>
          <circle
            className={styles.coreRing}
            cx={CORE.x}
            cy={CORE.y}
            r="21"
          />
          <circle
            className={styles.coreDisc}
            cx={CORE.x}
            cy={CORE.y}
            r="15"
          />
          {/* Three rising bars: the company the others are building toward.
              A single stepped path was too fine to read at this size. */}
          {[
            { dx: -5.6, h: 4 },
            { dx: -1.3, h: 7 },
            { dx: 3.0, h: 10 },
          ].map((bar) => (
            <rect
              key={bar.dx}
              className={styles.coreGlyph}
              x={CORE.x + bar.dx}
              y={CORE.y + 5 - bar.h}
              width="2.6"
              height={bar.h}
              rx="1.1"
            />
          ))}
        </g>
      </svg>

      {caption && <p className={styles.caption}>{caption}</p>}
    </div>
  );
}

TeamConstellation.propTypes = {
  caption: PropTypes.string,
};
