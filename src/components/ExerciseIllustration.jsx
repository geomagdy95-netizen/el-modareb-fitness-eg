import React from 'react';

/**
 * Clean, bespoke athletic posture SVG diagrams for every exercise category.
 * Uses Nile Emerald (#0F6B56) for body posture, Charcoal (#1C1917) for weights/floor,
 * and Terracotta (#C85A32) for motion direction arrows & key joint alignment cues.
 */
export default function ExerciseIllustration({ type, compact = false }) {
  const strokeMain = '#0F6B56';
  const strokeDark = '#1C1917';
  const accent = '#C85A32';
  const floor = '#D4CDC0';

  const renderScene = () => {
    switch (type) {
      case 'squat':
        return (
          <>
            <line x1="20" y1="108" x2="140" y2="108" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            {/* Head & tall torso */}
            <circle cx="80" cy="28" r="9" fill={strokeMain} />
            <line x1="80" y1="38" x2="72" y2="70" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            {/* Arms holding goblet weight at chest */}
            <polyline points="78,44 93,52 98,46" fill="none" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="94" y="39" width="12" height="14" rx="4" fill={strokeDark} />
            {/* Legs in squat */}
            <polyline points="72,70 96,76 92,106" fill="none" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="72,70 84,82 78,106" fill="none" stroke="#15803D" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
            {/* Hip depth arrow */}
            <path d="M52 54 L52 78 M47 73 L52 79 L57 73" fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <text x="80" y="124" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">صدرك مرفوع · كعبك ثابت</text>
          </>
        );

      case 'rdl':
        return (
          <>
            <line x1="20" y1="108" x2="140" y2="108" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            {/* Hip hinge flat back */}
            <circle cx="110" cy="40" r="8.5" fill={strokeMain} />
            <line x1="102" y1="44" x2="62" y2="58" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            {/* Legs soft knees */}
            <polyline points="62,58 70,83 68,106" fill="none" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            {/* Straight arm holding DB/KB close to shins */}
            <line x1="94" y1="48" x2="88" y2="85" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="88" cy="91" r="7" fill={strokeDark} />
            {/* Hip push-back arrow */}
            <path d="M54 58 L32 58 M38 53 L31 58 L38 63" fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <text x="80" y="124" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">الحوض لورا · ضهر مفرود</text>
          </>
        );

      case 'glute-bridge':
        return (
          <>
            <line x1="16" y1="104" x2="144" y2="104" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            {/* Head & shoulders on floor */}
            <circle cx="34" cy="96" r="8" fill={strokeMain} />
            {/* Straight bridge line from shoulders to knees */}
            <line x1="44" y1="98" x2="100" y2="66" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            {/* Lower leg vertical */}
            <line x1="100" y1="66" x2="106" y2="102" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            {/* Weight on hips */}
            <rect x="70" y="68" width="14" height="10" rx="3" fill={strokeDark} transform="rotate(-28 77 73)" />
            {/* Upward hip drive arrow */}
            <path d="M77 95 L77 83 M72 87 L77 82 L82 87" fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <text x="80" y="122" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">اعصر الجلوتس · خط مستقيم</text>
          </>
        );

      case 'split-squat':
        return (
          <>
            <line x1="16" y1="108" x2="144" y2="108" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            {/* Chair support */}
            <polyline points="122,108 122,64 134,64" fill="none" stroke="#A8A29E" strokeWidth="3" strokeLinecap="round" />
            <circle cx="80" cy="24" r="8.5" fill={strokeMain} />
            <line x1="80" y1="34" x2="80" y2="66" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            {/* Front leg */}
            <polyline points="80,66 102,72 102,106" fill="none" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            {/* Back leg */}
            <polyline points="80,66 60,90 46,106" fill="none" stroke={strokeMain} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            {/* Hand touching chair */}
            <line x1="82" y1="44" x2="120" y2="64" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M62 42 L62 64 M57 59 L62 65 L67 59" fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <text x="80" y="124" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">جذع مستقيم · نزول هادي</text>
          </>
        );

      case 'row':
        return (
          <>
            <line x1="16" y1="108" x2="144" y2="108" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            {/* Chair */}
            <rect x="108" y="68" width="28" height="6" rx="2" fill="#A8A29E" />
            <line x1="112" y1="74" x2="112" y2="108" stroke="#A8A29E" strokeWidth="3" />
            <line x1="132" y1="74" x2="132" y2="108" stroke="#A8A29E" strokeWidth="3" />
            {/* Flat torso */}
            <circle cx="102" cy="40" r="8" fill={strokeMain} />
            <line x1="94" y1="45" x2="54" y2="54" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            {/* Support arm */}
            <line x1="92" y1="48" x2="114" y2="68" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" />
            {/* Legs */}
            <line x1="54" y1="54" x2="46" y2="106" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="54" y1="54" x2="72" y2="106" stroke="#15803D" strokeWidth="4.5" strokeLinecap="round" opacity="0.7" />
            {/* Rowing arm pulling toward hip */}
            <polyline points="86,48 72,62 76,80" fill="none" stroke={accent} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="70" y="79" width="14" height="7" rx="3" fill={strokeDark} />
            {/* Pull arrow toward hip */}
            <path d="M88 86 L68 68 M69 75 L67 67 L75 68" fill="none" stroke={accent} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            <text x="80" y="124" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">اسحب ناحية الوسط مش الإبط</text>
          </>
        );

      case 'prone-ytw':
        return (
          <>
            <line x1="16" y1="100" x2="144" y2="100" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            {/* Lying face down */}
            <circle cx="114" cy="86" r="8" fill={strokeMain} />
            <line x1="105" y1="90" x2="26" y2="95" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            {/* Raised arm gently */}
            <line x1="98" y1="88" x2="132" y2="68" stroke={accent} strokeWidth="4.5" strokeLinecap="round" />
            <path d="M126 84 L126 72 M122 76 L126 71 L130 76" fill="none" stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <text x="58" y="44" textAnchor="middle" fontSize="15" fill={strokeMain} fontWeight="900">Y · T · W</text>
            <text x="80" y="120" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">رفع ٥–٨ سم فقط · بدون وزن</text>
          </>
        );

      case 'hammer-curl':
        return (
          <>
            <line x1="26" y1="108" x2="134" y2="108" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="78" cy="22" r="8.5" fill={strokeMain} />
            <line x1="78" y1="32" x2="78" y2="70" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="78" y1="70" x2="72" y2="106" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="78" y1="70" x2="86" y2="106" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            {/* Fixed upper arm + forearm curling up */}
            <polyline points="78,40 80,64 102,48" fill="none" stroke={accent} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="98" y="38" width="9" height="16" rx="3" fill={strokeDark} />
            <path d="M106 72 Q115 62 111 49" fill="none" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
            <text x="80" y="124" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">كفوف في وش بعض · كوع ثابت</text>
          </>
        );

      case 'ext-rotation':
        return (
          <>
            <line x1="16" y1="100" x2="144" y2="100" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            {/* Side lying torso */}
            <circle cx="114" cy="88" r="8" fill={strokeMain} />
            <line x1="104" y1="90" x2="26" y2="94" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            {/* Towel under elbow */}
            <rect x="78" y="81" width="12" height="7" rx="3" fill="#FDE68A" stroke="#D97706" strokeWidth="1.2" />
            {/* Rotating forearm upward */}
            <polyline points="96,86 84,82 86,52" fill="none" stroke={accent} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="86" cy="48" r="5" fill={strokeDark} />
            <path d="M68 74 Q70 58 80 52" fill="none" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
            <text x="80" y="120" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">فوطة تحت الكوع · وزن ١–٢ كجم</text>
          </>
        );

      case 'dead-bug':
        return (
          <>
            <line x1="16" y1="100" x2="144" y2="100" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="118" cy="91" r="8" fill={strokeMain} />
            {/* Flat lower back glued to floor */}
            <line x1="108" y1="95" x2="54" y2="95" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            {/* Fixed arm & knee up */}
            <line x1="100" y1="93" x2="96" y2="54" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" />
            <polyline points="56,93 58,66 38,66" fill="none" stroke={strokeMain} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            {/* Extending opposite arm & leg */}
            <line x1="100" y1="93" x2="136" y2="76" stroke={accent} strokeWidth="4" strokeLinecap="round" />
            <line x1="56" y1="93" x2="22" y2="78" stroke={accent} strokeWidth="4.5" strokeLinecap="round" />
            <text x="80" y="120" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">أسفل ضهرك لازق في الأرض</text>
          </>
        );

      case 'floor-press':
        return (
          <>
            <line x1="16" y1="102" x2="144" y2="102" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="34" cy="94" r="8" fill={strokeMain} />
            <line x1="44" y1="96" x2="90" y2="96" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            <polyline points="90,96 108,74 122,100" fill="none" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            {/* Pressing arm straight up */}
            <line x1="58" y1="94" x2="58" y2="50" stroke={accent} strokeWidth="4.5" strokeLinecap="round" />
            <rect x="50" y="42" width="16" height="8" rx="3" fill={strokeDark} />
            <path d="M74 78 L74 52 M69 57 L74 51 L79 57" fill="none" stroke={accent} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            <text x="80" y="122" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">الأرض بتحمي الكتف · زاوية ٤٥°</text>
          </>
        );

      case 'suitcase-carry':
        return (
          <>
            <line x1="20" y1="108" x2="140" y2="108" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            {/* Tall straight front-view stick figure */}
            <circle cx="80" cy="24" r="8.5" fill={strokeMain} />
            <line x1="62" y1="40" x2="98" y2="40" stroke={strokeMain} strokeWidth="5" strokeLinecap="round" />
            <line x1="80" y1="34" x2="80" y2="70" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="74" y1="70" x2="72" y2="106" stroke={strokeMain} strokeWidth="5" strokeLinecap="round" />
            <line x1="86" y1="70" x2="88" y2="106" stroke={strokeMain} strokeWidth="5" strokeLinecap="round" />
            {/* Free arm vs weighted arm */}
            <line x1="62" y1="40" x2="56" y2="70" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" />
            <line x1="98" y1="40" x2="102" y2="74" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" />
            <rect x="95" y="75" width="14" height="14" rx="4" fill={strokeDark} />
            {/* Level shoulders line */}
            <line x1="48" y1="34" x2="112" y2="34" stroke={accent} strokeWidth="2" strokeDasharray="4 3" />
            <text x="80" y="124" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">كتافك متساوية · متميلش</text>
          </>
        );

      case 'incline-pushup':
        return (
          <>
            <line x1="16" y1="108" x2="144" y2="108" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            {/* Elevated counter / bench */}
            <rect x="104" y="64" width="32" height="44" rx="4" fill="#E5E0D5" stroke="#A8A29E" strokeWidth="2" />
            {/* Straight inclined body */}
            <circle cx="102" cy="36" r="8" fill={strokeMain} />
            <line x1="94" y1="44" x2="34" y2="104" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            {/* Arm pressing on counter */}
            <line x1="88" y1="50" x2="110" y2="64" stroke={accent} strokeWidth="4.5" strokeLinecap="round" />
            <text x="80" y="124" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">سطح عالي · كوع ٤٥° لجوه</text>
          </>
        );

      case 'plank':
        return (
          <>
            <line x1="16" y1="102" x2="144" y2="102" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="122" cy="70" r="8" fill={strokeMain} />
            <line x1="114" y1="74" x2="30" y2="96" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            <polyline points="108,76 106,99 124,99" fill="none" stroke={accent} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <text x="80" y="120" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">جسمك خط مستقيم · شد بطنك</text>
          </>
        );

      case 'side-plank':
        return (
          <>
            <line x1="16" y1="102" x2="144" y2="102" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="116" cy="54" r="8" fill={strokeMain} />
            <line x1="108" y1="60" x2="40" y2="98" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            <polyline points="104,64 104,99 122,99" fill="none" stroke={accent} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M74 96 L74 82 M70 86 L74 81 L78 86" fill="none" stroke={accent} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            <text x="80" y="120" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">ارفع وسطك · يقوي الجنبين</text>
          </>
        );

      case 'bird-dog':
        return (
          <>
            <line x1="16" y1="104" x2="144" y2="104" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="104" cy="54" r="7.5" fill={strokeMain} />
            {/* Flat back */}
            <line x1="96" y1="58" x2="56" y2="58" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            {/* Supporting arm & knee */}
            <line x1="94" y1="58" x2="94" y2="102" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" />
            <polyline points="58,58 58,102 44,102" fill="none" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            {/* Extended opposite arm & leg */}
            <line x1="96" y1="58" x2="136" y2="54" stroke={accent} strokeWidth="4.5" strokeLinecap="round" />
            <line x1="56" y1="58" x2="18" y2="58" stroke={accent} strokeWidth="4.5" strokeLinecap="round" />
            <text x="80" y="122" textAnchor="middle" fontSize="8.8" fill="#57534E" fontWeight="700">مد عكسي · بدون تقويس ضهر</text>
          </>
        );

      case 'child-pose':
        return (
          <>
            <line x1="16" y1="102" x2="144" y2="102" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            {/* Curled hips back on heels, arms stretched forward/left */}
            <path d="M36 98 Q46 70 76 76 L94 86" fill="none" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            <circle cx="98" cy="89" r="7.5" fill={strokeMain} />
            <line x1="92" y1="90" x2="136" y2="96" stroke={accent} strokeWidth="4.5" strokeLinecap="round" />
            <path d="M116 80 Q128 80 134 88" fill="none" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
            <text x="80" y="120" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">امشي بإيديك شمال لفك اليمين</text>
          </>
        );

      case 'cat-cow':
        return (
          <>
            <line x1="16" y1="104" x2="144" y2="104" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="110" cy="60" r="7.5" fill={strokeMain} />
            {/* Arched cat curve + dashed cow curve */}
            <path d="M52 62 Q76 42 100 62" fill="none" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            <path d="M52 62 Q76 74 100 62" fill="none" stroke={accent} strokeWidth="2.5" strokeDasharray="4 3" strokeLinecap="round" />
            <line x1="100" y1="62" x2="100" y2="102" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" />
            <polyline points="52,62 52,102 36,102" fill="none" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <text x="80" y="122" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">حركة هادية مع الشهيق والزفير</text>
          </>
        );

      case 'wall-slide':
        return (
          <>
            <line x1="54" y1="14" x2="54" y2="108" stroke="#A8A29E" strokeWidth="4" strokeLinecap="round" />
            <circle cx="68" cy="28" r="8" fill={strokeMain} />
            <line x1="66" y1="38" x2="66" y2="74" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="66" y1="74" x2="74" y2="106" stroke={strokeMain} strokeWidth="5" strokeLinecap="round" />
            <polyline points="66,46 62,38 58,20" fill="none" stroke={accent} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M88 54 L88 26 M83 31 L88 25 L93 31" fill="none" stroke={accent} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            <text x="80" y="124" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">المدى المريح للكتف الشمال بس</text>
          </>
        );

      case 'open-book':
      case 'thread-needle':
        return (
          <>
            <line x1="16" y1="102" x2="144" y2="102" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="96" cy="84" r="8" fill={strokeMain} />
            <line x1="88" y1="88" x2="36" y2="94" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="82" y1="86" x2="122" y2="86" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" />
            <line x1="82" y1="86" x2="58" y2="48" stroke={accent} strokeWidth="4.5" strokeLinecap="round" />
            <path d="M112 72 Q96 42 68 46" fill="none" stroke={accent} strokeWidth="2.2" strokeDasharray="4 3" />
            <text x="80" y="120" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">فتح الصدر وتحرير نص الضهر</text>
          </>
        );

      case 'crocodile':
        return (
          <>
            <line x1="16" y1="98" x2="144" y2="98" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="114" cy="86" r="8" fill={strokeMain} />
            <line x1="104" y1="91" x2="24" y2="94" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            {/* Breathing wave rings */}
            <path d="M62 76 Q74 66 86 76" fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M56 64 Q74 50 92 64" fill="none" stroke={accent} strokeWidth="2" opacity="0.6" strokeLinecap="round" />
            <text x="80" y="118" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">شهيق ٤ ث للبطن · زفير ٦ ث</text>
          </>
        );

      case 'wipers':
        return (
          <>
            <line x1="16" y1="102" x2="144" y2="102" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="32" cy="94" r="8" fill={strokeMain} />
            <line x1="42" y1="96" x2="92" y2="96" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            <polyline points="92,96 106,68 118,98" fill="none" stroke={strokeMain} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M88 56 Q106 46 124 56" fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
            <text x="80" y="120" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">حركة ناعمة يمين وشمال</text>
          </>
        );

      case 'around-world':
        return (
          <>
            <line x1="24" y1="108" x2="136" y2="108" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="80" cy="22" r="8.5" fill={strokeMain} />
            <line x1="80" y1="32" x2="80" y2="70" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="80" y1="70" x2="72" y2="106" stroke={strokeMain} strokeWidth="5" strokeLinecap="round" />
            <line x1="80" y1="70" x2="88" y2="106" stroke={strokeMain} strokeWidth="5" strokeLinecap="round" />
            {/* Orbiting KB around waist */}
            <ellipse cx="80" cy="64" rx="36" ry="12" fill="none" stroke={accent} strokeWidth="2.2" strokeDasharray="5 3" />
            <circle cx="114" cy="64" r="7" fill={strokeDark} />
            <text x="80" y="124" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">جذعك ثابت زي الصخر</text>
          </>
        );

      case 'rear-delt':
      case 'kickback':
        return (
          <>
            <line x1="20" y1="108" x2="140" y2="108" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="106" cy="40" r="8" fill={strokeMain} />
            <line x1="98" y1="45" x2="60" y2="60" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            <polyline points="60,60 66,84 64,106" fill="none" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="90,48 76,60 52,50" fill="none" stroke={accent} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="48" cy="48" r="5.5" fill={strokeDark} />
            <text x="80" y="124" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">وزن خفيف · تحكم كامل</text>
          </>
        );

      case 'emom-march':
      default:
        return (
          <>
            <line x1="20" y1="108" x2="140" y2="108" stroke={floor} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="80" cy="24" r="8.5" fill={strokeMain} />
            <line x1="80" y1="34" x2="80" y2="70" stroke={strokeMain} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="80" y1="70" x2="74" y2="106" stroke={strokeMain} strokeWidth="5" strokeLinecap="round" />
            {/* High knee march */}
            <polyline points="80,70 104,68 104,92" fill="none" stroke={accent} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="80,44 62,56 54,44" fill="none" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="80,44 98,54 108,42" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <text x="80" y="124" textAnchor="middle" fontSize="9.5" fill="#57534E" fontWeight="700">نشاط عالي · بدون أي نطّ</text>
          </>
        );
    }
  };

  return (
    <svg
      viewBox={compact ? '12 10 136 102' : '0 0 160 132'}
      role="img"
      aria-label="رسم توضيحي لوضع التمرين الصحيح"
      style={{
        display: 'block',
        width: '100%',
        maxWidth: compact ? 64 : 165,
        height: 'auto',
      }}
    >
      {renderScene()}
    </svg>
  );
}
