import React from 'react';

/**
 * Refined single-weight minimal line-art SVG exercise illustrations.
 * - compact={true}: static minimal icon for collapsed exercise rows.
 * - animated={true}: smooth articulated biomechanics loop showing realistic
 *   eccentric / pause / concentric movement rhythm, adapting to Light & Dark modes.
 */
export default function ExerciseIllustration({
  type,
  compact = false,
  animated = false,
  paused = false,
}) {
  const body = 'currentColor';
  const accent = 'var(--emerald)';
  const animClass = animated ? (paused ? 'q-anim q-anim-paused' : 'q-anim') : '';

  const renderScene = () => {
    switch (type) {
      case 'squat':
        return (
          <g className={animClass}>
            {/* Stationary feet/shins anchor */}
            <circle cx="56" cy="68" r="2.2" fill={body} opacity="0.5" />
            {/* Animated upper body + hips dropping into squat and rising */}
            <g className="anim-squat-body">
              <circle cx="48" cy="18" r="5" stroke={body} strokeWidth="2.4" fill="none" />
              {/* Torso */}
              <line x1="48" y1="24" x2="43" y2="43" stroke={body} strokeWidth="2.6" strokeLinecap="round" />
              {/* Thighs */}
              <path d="M43 43 L58 47 L56 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              {/* Goblet arm + emerald weight */}
              <path d="M46 29 L57 33" stroke={accent} strokeWidth="2.6" strokeLinecap="round" fill="none" />
              <rect x="57" y="28" width="7.5" height="9.5" rx="2.2" fill={accent} />
            </g>
            {/* Subtle vertical hip depth guide */}
            <path
              d="M28 32 L28 50 M24.5 46.5 L28 50.5 L31.5 46.5"
              stroke={accent}
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              opacity="0.7"
            />
          </g>
        );

      case 'rdl':
        return (
          <g className={animClass}>
            {/* Stable legs with soft knee */}
            <path d="M38 40 L42 54 L41 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {/* Pivoting flat torso + arm + weight around hip joint (38, 40) */}
            <g className="anim-rdl-hinge" style={{ transformOrigin: '38px 40px' }}>
              <line x1="38" y1="40" x2="40" y2="18" stroke={body} strokeWidth="2.6" strokeLinecap="round" />
              <circle cx="40" cy="11.5" r="4.8" stroke={body} strokeWidth="2.4" fill="none" />
              {/* Straight arm keeping weight close to body */}
              <g className="anim-rdl-arm" style={{ transformOrigin: '39px 22px' }}>
                <line x1="39" y1="22" x2="50" y2="44" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="51" cy="48" r="4.5" fill={accent} />
              </g>
            </g>
            {/* Hip-back arrow */}
            <path d="M31 40 L18 40 M22 36.5 L17.5 40 L22 43.5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.7" />
          </g>
        );

      case 'glute-bridge':
        return (
          <g className={animClass}>
            {/* Head & shoulders grounded */}
            <circle cx="20" cy="60" r="4.6" stroke={body} strokeWidth="2.4" fill="none" />
            {/* Grounded foot */}
            <circle cx="66" cy="68" r="2.2" fill={body} opacity="0.5" />
            {/* Hip bridge lifting around shoulder pivot (26, 62) */}
            <g className="anim-bridge-lift" style={{ transformOrigin: '26px 62px' }}>
              <line x1="26" y1="62" x2="60" y2="44" stroke={body} strokeWidth="2.8" strokeLinecap="round" />
              <line x1="60" y1="44" x2="66" y2="68" stroke={body} strokeWidth="2.6" strokeLinecap="round" />
              <rect x="42" y="45" width="10" height="6.5" rx="2" fill={accent} transform="rotate(-28 47 48)" />
            </g>
            <path d="M46 65 L46 55 M43 58 L46 54.5 L49 58" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.7" />
          </g>
        );

      case 'split-squat':
        return (
          <g className={animClass}>
            <g className="anim-squat-body">
              <circle cx="48" cy="15" r="4.8" stroke={body} strokeWidth="2.4" fill="none" />
              <path d="M48 21 L48 42 L62 46 L62 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <path d="M48 42 L35 58 L25 68" stroke={body} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.7" />
            </g>
            <path d="M33 24 L33 38 M29.5 34.5 L33 38.5 L36.5 34.5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.7" />
          </g>
        );

      case 'row':
        return (
          <g className={animClass}>
            {/* Support chair */}
            <path d="M68 68 L68 44 L80 44" stroke={body} strokeWidth="2" strokeLinecap="round" opacity="0.3" fill="none" />
            {/* Stable flat torso & legs */}
            <circle cx="62" cy="24" r="4.8" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M56 27 L32 34 L28 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <line x1="55" y1="29" x2="70" y2="44" stroke={body} strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
            {/* Rowing arm pulling toward hip */}
            <g className="anim-row-pull" style={{ transformOrigin: '52px 29px' }}>
              <path d="M52 29 L48 44 L48 56" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <rect x="43" y="55" width="10" height="5" rx="2" fill={accent} />
            </g>
          </g>
        );

      case 'prone-ytw':
        return (
          <g className={animClass}>
            <circle cx="68" cy="56" r="4.6" stroke={body} strokeWidth="2.4" fill="none" />
            <line x1="62" y1="59" x2="18" y2="63" stroke={body} strokeWidth="2.8" strokeLinecap="round" />
            <g className="anim-ytw-lift" style={{ transformOrigin: '58px 58px' }}>
              <line x1="58" y1="58" x2="79" y2="54" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
            </g>
            <path d="M77 50 L77 41 M74 44 L77 40.5 L80 44" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.7" />
          </g>
        );

      case 'hammer-curl':
        return (
          <g className={animClass}>
            <circle cx="46" cy="14" r="4.8" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M46 20 L46 45 L42 68 M46 45 L51 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" fill="none" />
            {/* Fixed upper arm */}
            <line x1="46" y1="26" x2="47" y2="41" stroke={body} strokeWidth="2.6" strokeLinecap="round" />
            {/* Pivoting forearm around elbow (47, 41) */}
            <g className="anim-curl-arm" style={{ transformOrigin: '47px 41px' }}>
              <line x1="47" y1="41" x2="62" y2="41" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
              <rect x="60" y="36" width="6" height="10" rx="2" fill={accent} />
            </g>
          </g>
        );

      case 'ext-rotation':
        return (
          <g className={animClass}>
            <circle cx="68" cy="57" r="4.6" stroke={body} strokeWidth="2.4" fill="none" />
            <line x1="62" y1="59" x2="18" y2="62" stroke={body} strokeWidth="2.8" strokeLinecap="round" />
            {/* Towel cushion under elbow */}
            <rect x="46" y="53" width="7" height="4.5" rx="2" fill={accent} opacity="0.35" />
            {/* Rotating forearm around pinned elbow (49, 54) */}
            <g className="anim-ext-rot" style={{ transformOrigin: '49px 54px' }}>
              <line x1="49" y1="54" x2="49" y2="36" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
              <circle cx="49" cy="33" r="3.5" fill={accent} />
            </g>
          </g>
        );

      case 'dead-bug':
        return (
          <g className={animClass}>
            <circle cx="71" cy="59" r="4.5" stroke={body} strokeWidth="2.4" fill="none" />
            {/* Glued flat lower back with subtle emerald core anchor */}
            <line x1="65" y1="62" x2="32" y2="62" stroke={body} strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="46" cy="63" r="3" fill={accent} opacity="0.55" />
            {/* Stationary opposite side */}
            <line x1="59" y1="60" x2="57" y2="38" stroke={body} strokeWidth="2.2" strokeLinecap="round" opacity="0.45" />
            <path d="M34 60 L35 44 L23 44" stroke={body} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.45" />
            {/* Extending opposite arm & leg */}
            <g className="anim-deadbug-arm" style={{ transformOrigin: '59px 60px' }}>
              <line x1="59" y1="60" x2="62" y2="37" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
            </g>
            <g className="anim-deadbug-leg" style={{ transformOrigin: '34px 60px' }}>
              <line x1="34" y1="60" x2="22" y2="41" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
            </g>
          </g>
        );

      case 'floor-press':
        return (
          <g className={animClass}>
            <circle cx="20" cy="59" r="4.5" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M26 61 L54 61 L64 47 L72 65" stroke={body} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {/* Vertical neutral press motion */}
            <g className="anim-press-up">
              <line x1="37" y1="59" x2="37" y2="33" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
              <rect x="31" y="28" width="12" height="5.5" rx="2" fill={accent} />
            </g>
          </g>
        );

      case 'suitcase-carry':
        return (
          <g className={animClass}>
            <circle cx="48" cy="14" r="4.8" stroke={body} strokeWidth="2.4" fill="none" />
            {/* Level shoulders line */}
            <line x1="30" y1="21" x2="66" y2="21" stroke={accent} strokeWidth="1.4" strokeDasharray="3 3" opacity="0.65" />
            <path d="M36 25 L60 25 M48 20 L48 45" stroke={body} strokeWidth="2.6" strokeLinecap="round" fill="none" />
            {/* Alternating walking stride */}
            <g className="anim-stride-l" style={{ transformOrigin: '48px 45px' }}>
              <line x1="48" y1="45" x2="44" y2="68" stroke={body} strokeWidth="2.6" strokeLinecap="round" />
            </g>
            <g className="anim-stride-r" style={{ transformOrigin: '48px 45px' }}>
              <line x1="48" y1="45" x2="52" y2="68" stroke={body} strokeWidth="2.6" strokeLinecap="round" />
            </g>
            <line x1="36" y1="25" x2="33" y2="44" stroke={body} strokeWidth="2.2" strokeLinecap="round" />
            <line x1="60" y1="25" x2="62" y2="48" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
            <rect x="57" y="49" width="10" height="10" rx="2.5" fill={accent} />
          </g>
        );

      case 'incline-pushup':
        return (
          <g className={animClass}>
            <rect x="64" y="42" width="18" height="26" rx="3" stroke={body} strokeWidth="2" opacity="0.28" fill="none" />
            {/* Straight body pivoting smoothly at feet (20, 66) */}
            <g className="anim-pushup-body" style={{ transformOrigin: '20px 66px' }}>
              <circle cx="62" cy="23" r="4.6" stroke={body} strokeWidth="2.4" fill="none" />
              <line x1="57" y1="28" x2="20" y2="66" stroke={body} strokeWidth="2.8" strokeLinecap="round" />
              <line x1="53" y1="32" x2="68" y2="42" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
            </g>
          </g>
        );

      case 'plank':
        return (
          <g className={animClass}>
            <circle cx="72" cy="45" r="4.6" stroke={body} strokeWidth="2.4" fill="none" />
            <line x1="66" y1="48" x2="18" y2="62" stroke={body} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M62 49 L61 64 L72 64" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {/* Core isometric breathing brace pulse */}
            <circle cx="46" cy="54" r="5" fill={accent} className="anim-breath-pulse" />
          </g>
        );

      case 'side-plank':
        return (
          <g className={animClass}>
            <circle cx="68" cy="34" r="4.6" stroke={body} strokeWidth="2.4" fill="none" />
            <line x1="63" y1="38" x2="22" y2="63" stroke={body} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M60 40 L60 64 L72 64" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="45" cy="50" r="5" fill={accent} className="anim-breath-pulse" />
          </g>
        );

      case 'bird-dog':
        return (
          <g className={animClass}>
            <circle cx="63" cy="35" r="4.5" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M57 38 L34 38 L34 65 M57 38 L57 65" stroke={body} strokeWidth="2.5" strokeLinecap="round" fill="none" />
            <g className="anim-birddog-arm" style={{ transformOrigin: '57px 38px' }}>
              <line x1="57" y1="38" x2="82" y2="35" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
            </g>
            <g className="anim-birddog-leg" style={{ transformOrigin: '34px 38px' }}>
              <line x1="34" y1="38" x2="12" y2="38" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
            </g>
          </g>
        );

      case 'child-pose':
        return (
          <g className={animClass}>
            <path d="M20 62 Q28 44 46 48 L56 54" stroke={body} strokeWidth="2.8" strokeLinecap="round" fill="none" />
            <circle cx="60" cy="56" r="4.5" stroke={body} strokeWidth="2.4" fill="none" />
            <g className="anim-reach-glide">
              <line x1="56" y1="57" x2="82" y2="61" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
            </g>
            <circle cx="43" cy="49" r="5" fill={accent} className="anim-breath-pulse" />
          </g>
        );

      case 'cat-cow':
        return (
          <g className={animClass}>
            <circle cx="66" cy="38" r="4.5" stroke={body} strokeWidth="2.4" fill="none" />
            <line x1="60" y1="40" x2="60" y2="65" stroke={body} strokeWidth="2.4" strokeLinecap="round" />
            <line x1="30" y1="40" x2="30" y2="65" stroke={body} strokeWidth="2.4" strokeLinecap="round" />
            <g className="anim-catcow-arch" style={{ transformOrigin: '45px 40px' }}>
              <path d="M30 40 Q45 27 60 40" stroke={accent} strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </g>
          </g>
        );

      case 'wall-slide':
        return (
          <g className={animClass}>
            <line x1="30" y1="10" x2="30" y2="68" stroke={body} strokeWidth="2" opacity="0.28" strokeLinecap="round" />
            <circle cx="42" cy="18" r="4.6" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M41 24 L41 47 L46 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <g className="anim-wall-glide">
              <path d="M41 32 L35 28 L33 14" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </g>
          </g>
        );

      case 'open-book':
      case 'thread-needle':
        return (
          <g className={animClass}>
            <circle cx="58" cy="54" r="4.5" stroke={body} strokeWidth="2.4" fill="none" />
            <line x1="52" y1="57" x2="22" y2="60" stroke={body} strokeWidth="2.8" strokeLinecap="round" />
            <line x1="48" y1="55" x2="74" y2="55" stroke={body} strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
            <g className="anim-openbook-sweep" style={{ transformOrigin: '48px 55px' }}>
              <line x1="48" y1="55" x2="72" y2="53" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
            </g>
          </g>
        );

      case 'crocodile':
        return (
          <g className={animClass}>
            <circle cx="69" cy="56" r="4.5" stroke={body} strokeWidth="2.4" fill="none" />
            <line x1="63" y1="59" x2="16" y2="61" stroke={body} strokeWidth="2.8" strokeLinecap="round" />
            <g className="anim-breath-pulse" style={{ transformOrigin: '45px 52px' }}>
              <path d="M36 48 Q45 40 54 48" stroke={accent} strokeWidth="2.2" strokeLinecap="round" fill="none" />
              <path d="M32 39 Q45 29 58 39" stroke={accent} strokeWidth="1.8" opacity="0.55" strokeLinecap="round" fill="none" />
            </g>
          </g>
        );

      case 'wipers':
        return (
          <g className={animClass}>
            <circle cx="19" cy="58" r="4.5" stroke={body} strokeWidth="2.4" fill="none" />
            <line x1="25" y1="60" x2="54" y2="60" stroke={body} strokeWidth="2.6" strokeLinecap="round" />
            <g className="anim-wiper-sway" style={{ transformOrigin: '54px 60px' }}>
              <path d="M54 60 L64 42 L72 62" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </g>
          </g>
        );

      case 'around-world':
        return (
          <g className={animClass}>
            <circle cx="48" cy="14" r="4.8" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M48 20 L48 45 L44 68 M48 45 L52 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <ellipse cx="48" cy="40" rx="22" ry="7.5" stroke={accent} strokeWidth="1.8" strokeDasharray="4 3" fill="none" opacity="0.6" />
            <circle cx="48" cy="40" r="4.6" fill={accent} className="anim-orbit-kb" />
          </g>
        );

      case 'rear-delt':
      case 'kickback':
        return (
          <g className={animClass}>
            <circle cx="64" cy="24" r="4.6" stroke={body} strokeWidth="2.4" fill="none" />
            <path d="M58 27 L36 37 L40 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <g className="anim-kick-sweep" style={{ transformOrigin: '52px 30px' }}>
              <path d="M52 30 L45 42 L33 42" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <circle cx="30" cy="42" r="3.6" fill={accent} />
            </g>
          </g>
        );

      case 'emom-march':
      default:
        return (
          <g className={animClass}>
            <circle cx="48" cy="15" r="4.8" stroke={body} strokeWidth="2.4" fill="none" />
            <line x1="48" y1="21" x2="48" y2="45" stroke={body} strokeWidth="2.6" strokeLinecap="round" />
            <g className="anim-march-l" style={{ transformOrigin: '48px 45px' }}>
              <path d="M48 45 L44 68" stroke={body} strokeWidth="2.6" strokeLinecap="round" fill="none" />
            </g>
            <g className="anim-march-r" style={{ transformOrigin: '48px 45px' }}>
              <path d="M48 45 L62 44 L62 58" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </g>
            <path d="M48 28 L37 36 M48 28 L59 34" stroke={body} strokeWidth="2.3" strokeLinecap="round" fill="none" />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 96 76"
      role="img"
      aria-label="معاينة حركة التمرين الصحيحة"
      style={{
        display: 'block',
        width: '100%',
        maxWidth: compact ? 42 : animated ? 186 : 124,
        height: 'auto',
      }}
    >
      <line
        x1="10"
        y1="69"
        x2="86"
        y2="69"
        stroke="currentColor"
        strokeOpacity="0.14"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {renderScene()}
    </svg>
  );
}
