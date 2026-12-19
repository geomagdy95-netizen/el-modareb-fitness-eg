import React from 'react';

/**
 * Refined single-weight minimal line-art SVG exercise diagrams.
 * Adapts seamlessly to both Alabaster Light and Obsidian Dark themes
 * via currentColor + var(--emerald).
 */
export default function ExerciseIllustration({ type, compact = false }) {
  const body = 'currentColor';
  const accent = 'var(--emerald)';

  const renderPaths = () => {
    switch (type) {
      case 'squat':
        return (
          <>
            <circle cx="48" cy="18" r="5" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M48 25 L43 44 L58 48 L56 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M46 30 L57 34" stroke={accent} strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <rect x="57" y="29" width="7" height="9" rx="2.2" fill={accent} />
            <path d="M31 36 L31 50 M27.5 46.5 L31 50.5 L34.5 46.5" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );

      case 'rdl':
        return (
          <>
            <circle cx="66" cy="24" r="5" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M60 27 L36 37 L41 53 L40 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <line x1="56" y1="30" x2="53" y2="54" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="53" cy="58" r="4.5" fill={accent} />
            <path d="M31 37 L18 37 M22 33.5 L17.5 37 L22 40.5" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );

      case 'glute-bridge':
        return (
          <>
            <circle cx="20" cy="59" r="4.8" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M26 60 L60 40 L64 68" stroke={body} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <rect x="42" y="42" width="10" height="6.5" rx="2" fill={accent} transform="rotate(-30 47 45)" />
            <path d="M46 62 L46 53 M43 56 L46 52.5 L49 56" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );

      case 'split-squat':
        return (
          <>
            <circle cx="48" cy="15" r="4.8" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M48 21 L48 42 L62 46 L62 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M48 42 L36 58 L26 68" stroke={body} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.7" />
            <path d="M34 26 L34 40 M30.5 36.5 L34 40.5 L37.5 36.5" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );

      case 'row':
        return (
          <>
            <path d="M68 68 L68 44 L80 44" stroke={body} strokeWidth="2" strokeLinecap="round" opacity="0.35" fill="none" />
            <circle cx="62" cy="24" r="4.8" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M56 27 L32 34 L28 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <line x1="55" y1="29" x2="70" y2="44" stroke={body} strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
            <path d="M51 29 L43 39 L46 51" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <rect x="41" y="51" width="10" height="5" rx="2" fill={accent} />
          </>
        );

      case 'prone-ytw':
        return (
          <>
            <circle cx="68" cy="54" r="4.8" stroke={body} strokeWidth="2.4" fill="none" />
            <line x1="62" y1="57" x2="18" y2="62" stroke={body} strokeWidth="2.8" strokeLinecap="round" />
            <line x1="58" y1="56" x2="78" y2="42" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M74 52 L74 44 M71 47 L74 43.5 L77 47" stroke={accent} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );

      case 'hammer-curl':
        return (
          <>
            <circle cx="46" cy="14" r="4.8" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M46 20 L46 45 L42 68 M46 45 L51 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <path d="M46 26 L47 41 L61 31" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <rect x="59" y="24" width="6" height="10" rx="2" fill={accent} />
          </>
        );

      case 'ext-rotation':
        return (
          <>
            <circle cx="68" cy="56" r="4.8" stroke={body} strokeWidth="2.4" fill="none" />
            <line x1="62" y1="58" x2="18" y2="61" stroke={body} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M56 56 L49 54 L51 35" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="51" cy="32" r="3.5" fill={accent} />
            <path d="M40 48 Q41 38 47 35" stroke={accent} strokeWidth="1.8" strokeDasharray="3 2" fill="none" />
          </>
        );

      case 'dead-bug':
        return (
          <>
            <circle cx="71" cy="59" r="4.6" stroke={body} strokeWidth="2.4" fill="none" />
            <line x1="65" y1="62" x2="32" y2="62" stroke={body} strokeWidth="2.8" strokeLinecap="round" />
            <line x1="59" y1="60" x2="57" y2="36" stroke={body} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M34 60 L35 43 L23 43" stroke={body} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <line x1="59" y1="60" x2="80" y2="49" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
            <line x1="34" y1="60" x2="14" y2="50" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          </>
        );

      case 'floor-press':
        return (
          <>
            <circle cx="20" cy="58" r="4.6" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M26 60 L54 60 L64 46 L72 64" stroke={body} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <line x1="36" y1="58" x2="36" y2="30" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
            <rect x="30" y="25" width="12" height="5.5" rx="2" fill={accent} />
          </>
        );

      case 'suitcase-carry':
        return (
          <>
            <circle cx="48" cy="14" r="4.8" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M36 25 L60 25 M48 20 L48 45 L44 68 M48 45 L52 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <line x1="36" y1="25" x2="33" y2="44" stroke={body} strokeWidth="2.3" strokeLinecap="round" />
            <line x1="60" y1="25" x2="62" y2="48" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
            <rect x="57" y="49" width="10" height="10" rx="2.5" fill={accent} />
          </>
        );

      case 'incline-pushup':
        return (
          <>
            <rect x="64" y="42" width="18" height="26" rx="3" stroke={body} strokeWidth="2" opacity="0.3" fill="none" />
            <circle cx="62" cy="23" r="4.6" stroke={body} strokeWidth="2.4" fill="none" />
            <line x1="57" y1="28" x2="20" y2="66" stroke={body} strokeWidth="2.8" strokeLinecap="round" />
            <line x1="53" y1="32" x2="68" y2="42" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
          </>
        );

      case 'plank':
        return (
          <>
            <circle cx="72" cy="45" r="4.6" stroke={body} strokeWidth="2.4" fill="none" />
            <line x1="66" y1="48" x2="18" y2="62" stroke={body} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M62 49 L61 64 L72 64" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );

      case 'side-plank':
        return (
          <>
            <circle cx="68" cy="34" r="4.6" stroke={body} strokeWidth="2.4" fill="none" />
            <line x1="63" y1="38" x2="22" y2="63" stroke={body} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M60 40 L60 64 L72 64" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );

      case 'bird-dog':
        return (
          <>
            <circle cx="63" cy="35" r="4.5" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M57 38 L34 38 L34 65 M57 38 L57 65" stroke={body} strokeWidth="2.5" strokeLinecap="round" fill="none" />
            <line x1="57" y1="38" x2="82" y2="35" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
            <line x1="34" y1="38" x2="12" y2="38" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
          </>
        );

      case 'child-pose':
        return (
          <>
            <path d="M20 62 Q28 44 46 48 L56 54" stroke={body} strokeWidth="2.8" strokeLinecap="round" fill="none" />
            <circle cx="60" cy="56" r="4.5" stroke={body} strokeWidth="2.4" fill="none" />
            <line x1="56" y1="57" x2="82" y2="61" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
          </>
        );

      case 'cat-cow':
        return (
          <>
            <circle cx="66" cy="38" r="4.5" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M30 40 Q46 27 60 40" stroke={body} strokeWidth="2.8" strokeLinecap="round" fill="none" />
            <path d="M30 40 Q46 49 60 40" stroke={accent} strokeWidth="2" strokeDasharray="3 3" strokeLinecap="round" fill="none" />
            <line x1="60" y1="40" x2="60" y2="65" stroke={body} strokeWidth="2.4" strokeLinecap="round" />
            <line x1="30" y1="40" x2="30" y2="65" stroke={body} strokeWidth="2.4" strokeLinecap="round" />
          </>
        );

      case 'wall-slide':
        return (
          <>
            <line x1="32" y1="10" x2="32" y2="68" stroke={body} strokeWidth="2" opacity="0.28" strokeLinecap="round" />
            <circle cx="42" cy="18" r="4.6" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M41 24 L41 47 L46 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <path d="M41 30 L37 24 L35 12" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );

      case 'open-book':
      case 'thread-needle':
        return (
          <>
            <circle cx="58" cy="54" r="4.5" stroke={body} strokeWidth="2.4" fill="none" />
            <line x1="52" y1="57" x2="22" y2="60" stroke={body} strokeWidth="2.8" strokeLinecap="round" />
            <line x1="48" y1="55" x2="74" y2="55" stroke={body} strokeWidth="2.2" strokeLinecap="round" opacity="0.6" />
            <line x1="48" y1="55" x2="34" y2="30" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M68 46 Q57 26 40 29" stroke={accent} strokeWidth="1.8" strokeDasharray="3 2" fill="none" />
          </>
        );

      case 'crocodile':
        return (
          <>
            <circle cx="69" cy="56" r="4.5" stroke={body} strokeWidth="2.4" fill="none" />
            <line x1="63" y1="59" x2="16" y2="61" stroke={body} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M36 48 Q45 40 54 48" stroke={accent} strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <path d="M32 39 Q45 29 58 39" stroke={accent} strokeWidth="1.8" opacity="0.55" strokeLinecap="round" fill="none" />
          </>
        );

      case 'wipers':
        return (
          <>
            <circle cx="19" cy="58" r="4.5" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M25 60 L54 60 L64 42 L72 62" stroke={body} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M52 34 Q64 26 76 34" stroke={accent} strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </>
        );

      case 'around-world':
        return (
          <>
            <circle cx="48" cy="14" r="4.8" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M48 20 L48 45 L44 68 M48 45 L52 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <ellipse cx="48" cy="40" rx="22" ry="7.5" stroke={accent} strokeWidth="2" strokeDasharray="4 3" fill="none" />
            <circle cx="69" cy="40" r="4.5" fill={accent} />
          </>
        );

      case 'rear-delt':
      case 'kickback':
        return (
          <>
            <circle cx="64" cy="24" r="4.6" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M58 27 L36 37 L40 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M54 29 L45 37 L29 31" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="26" cy="30" r="3.6" fill={accent} />
          </>
        );

      case 'emom-march':
      default:
        return (
          <>
            <circle cx="48" cy="15" r="4.8" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M48 21 L48 45 L44 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <path d="M48 45 L62 43 L62 58" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M48 28 L36 36 M48 28 L60 35" stroke={body} strokeWidth="2.3" strokeLinecap="round" fill="none" />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 96 76"
      role="img"
      aria-label="رسم توضيحي للتمرين"
      style={{
        display: 'block',
        width: '100%',
        maxWidth: compact ? 42 : 124,
        height: 'auto',
      }}
    >
      <line x1="10" y1="69" x2="86" y2="69" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1.8" strokeLinecap="round" />
      {renderPaths()}
    </svg>
  );
}
