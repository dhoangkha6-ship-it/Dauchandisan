import type { CSSProperties } from 'react';

export type HeritageStampShape =
  | 'circle'
  | 'rectangle'
  | 'octagon'
  | 'shield'
  | 'square'
  | 'oval'
  | 'scalloped_circle'
  | 'hexagon';

export interface HeritageTravelStampSpec {
  stationId: string;
  stationNumber: string;
  stampTitle: string;
  subtitle: string;
  shape: HeritageStampShape;
  inkColor: string;
  secondaryColor?: string;
  softFill: string;
  organicRotationDeg: number;
  locationNote: string;
}

/**
 * V10.0 §10 — 8 UNIQUE COLLECTIBLE HERITAGE TRAVEL STAMPS.
 * Every station has its own silhouette, ink color, cultural icon, and travel-journal angle.
 */
export const HERITAGE_TRAVEL_STAMP_SPECS: Record<string, HeritageTravelStampSpec> = {
  'HUE-01': {
    stationId: 'HUE-01',
    stationNumber: '01',
    stampTitle: 'MẬT MÃ ĐẤT CỔ',
    subtitle: 'SA HUỲNH · PHÚ DIÊN',
    shape: 'circle',
    inkColor: '#C15B32',
    softFill: '#FDF0E8',
    organicRotationDeg: -7,
    locationNote: 'Tháp Phú Diên · Khảo cổ',
  },
  'HUE-02': {
    stationId: 'HUE-02',
    stationNumber: '02',
    stampTitle: 'THUẬN HÓA – PHÚ XUÂN',
    subtitle: '1306 · DÒNG CHẢY SỬ',
    shape: 'rectangle',
    inkColor: '#2B4C7E',
    softFill: '#EBF1FA',
    organicRotationDeg: 4,
    locationNote: 'Sử ký Thuận Hóa',
  },
  'HUE-03': {
    stationId: 'HUE-03',
    stationNumber: '03',
    stampTitle: 'KINH THÀNH HUẾ',
    subtitle: 'NGỌ MÔN · HOÀNG THÀNH',
    shape: 'octagon',
    inkColor: '#B3261E',
    secondaryColor: '#D4A024',
    softFill: '#FDF2EC',
    organicRotationDeg: -4,
    locationNote: 'Đại Nội Cố đô Huế',
  },
  'HUE-04': {
    stationId: 'HUE-04',
    stationNumber: '04',
    stampTitle: 'DẤU ẤN DI TÍCH',
    subtitle: 'LĂNG TẨM · ĐỒI THÔNG',
    shape: 'shield',
    inkColor: '#8C3B2B',
    softFill: '#F8ECE9',
    organicRotationDeg: 6,
    locationNote: 'Lăng tẩm & Ký ức Huế',
  },
  'HUE-05': {
    stationId: 'HUE-05',
    stationNumber: '05',
    stampTitle: 'LÀNG SÌNH TRUYỀN THỐNG',
    subtitle: 'MỘC BẢN · HOA SEN',
    shape: 'square',
    inkColor: '#C48B1B',
    softFill: '#FEF6E4',
    organicRotationDeg: -5,
    locationNote: 'Xưởng tranh Làng Sình',
  },
  'HUE-06': {
    stationId: 'HUE-06',
    stationNumber: '06',
    stampTitle: 'NHÃ NHẠC & THI CA',
    subtitle: 'THANH ÂM XỨ HUẾ',
    shape: 'oval',
    inkColor: '#6D3B8E',
    softFill: '#F4ECFA',
    organicRotationDeg: 5,
    locationNote: 'Nhà rường & Nhã nhạc',
  },
  'HUE-07': {
    stationId: 'HUE-07',
    stationNumber: '07',
    stampTitle: 'THIÊN NHIÊN HUẾ',
    subtitle: 'BẠCH MÃ · SÔNG HƯƠNG',
    shape: 'scalloped_circle',
    inkColor: '#247A5E',
    softFill: '#E9F6F0',
    organicRotationDeg: -6,
    locationNote: 'Rừng Bạch Mã · Tam Giang',
  },
  'HUE-08': {
    stationId: 'HUE-08',
    stationNumber: '08',
    stampTitle: 'HUẾ XANH TƯƠNG LAI',
    subtitle: 'ĐÔ THỊ DI SẢN SÁNG',
    shape: 'hexagon',
    inkColor: '#1F7A9E',
    softFill: '#E8F5FA',
    organicRotationDeg: 3,
    locationNote: 'Cầu Di sản · Tương lai',
  },
};

export const HERITAGE_TRAVEL_STAMP_LIST: readonly HeritageTravelStampSpec[] = Object.values(
  HERITAGE_TRAVEL_STAMP_SPECS,
);

function buildScallopedCirclePath(cx: number, cy: number, outerR: number, innerR: number, lobes = 16): string {
  const pts: string[] = [];
  for (let i = 0; i < lobes * 2; i += 1) {
    const angle = (i * Math.PI) / lobes - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return `${pts.join(' ')} Z`;
}

function StampCenterEmblem({ stationId, color, accent }: { stationId: string; color: string; accent: string }) {
  switch (stationId) {
    case 'HUE-01':
      // Tháp Phú Diên + Sa Huỳnh jar
      return (
        <g stroke={color} strokeWidth="2.1" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M53 74 L56 49 L60 40 L65 31 L70 40 L74 49 L77 74 Z" fill={`${color}18`} />
          <path d="M50 74 H80 M58 49 H72 M61 40 H69" />
          <path d="M62 74 V64 Q65 61 68 64 V74" />
          {/* Small Sa Huỳnh jar beside tower */}
          <path d="M84 62 Q92 66 89 74 H79 Q76 66 84 62 Z" fill={`${color}20`} />
          <path d="M81 62 H87" />
        </g>
      );
    case 'HUE-02':
      // Ancient scroll & Thuận Hóa river map line
      return (
        <g stroke={color} strokeWidth="2.1" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="44" y="39" width="44" height="32" rx="4" fill={`${color}14`} />
          <circle cx="44" cy="41" r="4" fill="#FFF8E8" />
          <circle cx="88" cy="69" r="4" fill="#FFF8E8" />
          <path d="M51 54 Q60 46 68 55 T82 51" strokeWidth="2.3" />
          <circle cx="67" cy="54" r="2.2" fill={color} />
          <path d="M52 63 H78" strokeDasharray="3 3" strokeWidth="1.6" />
        </g>
      );
    case 'HUE-03':
      // Ngọ Môn Five-Phoenix Pavilion + imperial cloud
      return (
        <g stroke={color} strokeWidth="2.1" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="38" y="60" width="54" height="14" fill={`${color}16`} />
          <path d="M44 60 L50 51 H80 L86 60 Z" fill={`${accent}30`} />
          <path d="M51 51 L65 38 L79 51 Z" fill={`${color}22`} />
          <path d="M60 74 V65 Q65 61 70 65 V74" fill="#FFF8E8" />
          <path d="M46 74 V67 Q49 64 52 67 V74 M78 74 V67 Q81 64 84 67 V74" />
          {/* Cloud swirl */}
          <path d="M55 34 Q60 29 65 33 Q70 29 75 34" stroke={accent} strokeWidth="1.9" />
        </g>
      );
    case 'HUE-04':
      // Royal tomb pavilion & pine hills
      return (
        <g stroke={color} strokeWidth="2.1" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M36 72 Q52 57 65 64 Q78 55 94 72" fill={`${color}14`} />
          <path d="M51 55 L65 44 L79 55 Z" fill={`${color}22`} />
          <rect x="55" y="55" width="20" height="16" fill="#FFF8E8" />
          <line x1="65" y1="58" x2="65" y2="69" />
          {/* Pine trees */}
          <path d="M44 67 L47 56 L50 67 M80 67 L83 55 L86 67" strokeWidth="1.8" />
        </g>
      );
    case 'HUE-05':
      // Làng Sình carved woodblock & lotus bloom
      return (
        <g stroke={color} strokeWidth="2.1" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="44" y="40" width="42" height="32" rx="4" fill={`${color}16`} />
          {/* Lotus blossom inside woodblock */}
          <path d="M65 65 C57 61 54 54 65 46 C76 54 73 61 65 65 Z" fill={`${color}28`} />
          <path d="M65 65 C55 64 49 58 53 51 C58 54 61 59 65 65 Z" />
          <path d="M65 65 C75 64 81 58 77 51 C72 54 69 59 65 65 Z" />
          <line x1="51" y1="68" x2="79" y2="68" />
        </g>
      );
    case 'HUE-06':
      // Đàn nguyệt (moon lute) + poetic wave lines
      return (
        <g stroke={color} strokeWidth="2.1" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="57" cy="60" r="11" fill={`${color}1A`} />
          <circle cx="57" cy="60" r="3" fill="#FFF8E8" />
          <line x1="65" y1="52" x2="80" y2="37" strokeWidth="2.8" />
          <path d="M77 59 V47 L86 45 V56" />
          <circle cx="75" cy="60" r="2.2" fill={color} />
          <path d="M44 74 Q55 70 65 74 T86 74" strokeWidth="1.7" />
        </g>
      );
    case 'HUE-07':
      // Bạch Mã mountain + Perfume River + Tam Giang lagoon waves
      return (
        <g stroke={color} strokeWidth="2.1" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M40 58 L54 39 L65 53 L74 43 L90 58 Z" fill={`${color}1C`} />
          <path d="M40 65 Q52 60 65 65 T90 65" strokeWidth="2.2" />
          <path d="M46 72 Q56 68 65 72 T84 72" strokeWidth="1.8" />
        </g>
      );
    case 'HUE-08':
    default:
      // Trường Tiền heritage bridge + green future skyline
      return (
        <g stroke={color} strokeWidth="2.1" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M39 62 Q48 50 57 62 Q66 50 75 62 Q84 50 93 62" strokeWidth="2.2" />
          <line x1="37" y1="63" x2="94" y2="63" strokeWidth="2.4" />
          <rect x="52" y="40" width="9" height="14" rx="1.5" fill={`${color}1A`} />
          <rect x="65" y="35" width="10" height="19" rx="1.5" fill={`${color}24`} />
          <path d="M42 71 Q54 67 66 71 T90 71" strokeWidth="1.8" />
        </g>
      );
  }
}

export interface HeritageTravelStampProps {
  stationId: string;
  earned: boolean;
  awardedDateLabel?: string;
  reducedMotion?: boolean;
  sizePx?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * Renders one of the 8 unique V10.0 collectible travel stamps with real ink-grain texture,
 * distinct silhouette per station, and subtle hand-stamped tilt.
 * Unearned slots display a crisp faint dashed silhouette (zero Lock icons).
 */
export function HeritageTravelStamp({
  stationId,
  earned,
  awardedDateLabel,
  reducedMotion = false,
  sizePx = 128,
  className = '',
  style,
}: HeritageTravelStampProps) {
  const spec = HERITAGE_TRAVEL_STAMP_SPECS[stationId] ?? HERITAGE_TRAVEL_STAMP_SPECS['HUE-01'];
  const ink = earned ? spec.inkColor : '#83A399';
  const accent = earned ? (spec.secondaryColor ?? spec.inkColor) : '#9BB5AC';
  const filterId = `ink-grain-${stationId.replace(/[^a-zA-Z0-9]/g, '')}`;

  const renderOuterBorder = () => {
    const dash = earned ? undefined : '5 4';
    const fill = earned ? spec.softFill : 'rgba(244, 250, 246, 0.65)';
    switch (spec.shape) {
      case 'circle':
        return (
          <>
            <circle cx="65" cy="60" r="52" fill={fill} stroke={ink} strokeWidth="3.2" strokeDasharray={dash} />
            <circle cx="65" cy="60" r="45" fill="none" stroke={ink} strokeWidth="1.4" strokeDasharray="3 3" />
          </>
        );
      case 'rectangle':
        return (
          <>
            <rect x="10" y="16" width="110" height="88" rx="8" fill={fill} stroke={ink} strokeWidth="3.2" strokeDasharray={dash} />
            <rect x="16" y="22" width="98" height="76" rx="5" fill="none" stroke={ink} strokeWidth="1.4" />
          </>
        );
      case 'octagon':
        return (
          <>
            <polygon
              points="42,10 88,10 116,36 116,84 88,110 42,110 14,84 14,36"
              fill={fill}
              stroke={ink}
              strokeWidth="3.2"
              strokeDasharray={dash}
            />
            <polygon
              points="45,16 85,16 110,39 110,81 85,104 45,104 20,81 20,39"
              fill="none"
              stroke={accent}
              strokeWidth="1.6"
            />
          </>
        );
      case 'shield':
        return (
          <>
            <path
              d="M22 14 H108 V62 C108 88 86 104 65 112 C44 104 22 88 22 62 Z"
              fill={fill}
              stroke={ink}
              strokeWidth="3.2"
              strokeDasharray={dash}
            />
            <path
              d="M28 20 H102 V60 C102 82 83 96 65 104 C47 96 28 82 28 60 Z"
              fill="none"
              stroke={ink}
              strokeWidth="1.4"
            />
          </>
        );
      case 'square':
        return (
          <>
            <rect x="14" y="10" width="102" height="100" rx="10" fill={fill} stroke={ink} strokeWidth="3.2" strokeDasharray={dash} />
            <rect x="21" y="17" width="88" height="86" rx="6" fill="none" stroke={ink} strokeWidth="1.5" strokeDasharray="4 2" />
          </>
        );
      case 'oval':
        return (
          <>
            <ellipse cx="65" cy="60" rx="56" ry="44" fill={fill} stroke={ink} strokeWidth="3.2" strokeDasharray={dash} />
            <ellipse cx="65" cy="60" rx="49" ry="37" fill="none" stroke={ink} strokeWidth="1.4" strokeDasharray="3 3" />
          </>
        );
      case 'scalloped_circle':
        return (
          <>
            <path
              d={buildScallopedCirclePath(65, 60, 53, 47, 16)}
              fill={fill}
              stroke={ink}
              strokeWidth="2.8"
              strokeDasharray={dash}
            />
            <circle cx="65" cy="60" r="42" fill="none" stroke={ink} strokeWidth="1.4" />
          </>
        );
      case 'hexagon':
        return (
          <>
            <polygon
              points="65,8 113,34 113,86 65,112 17,86 17,34"
              fill={fill}
              stroke={ink}
              strokeWidth="3.2"
              strokeDasharray={dash}
            />
            <polygon
              points="65,15 106,38 106,82 65,105 24,82 24,38"
              fill="none"
              stroke={ink}
              strokeWidth="1.4"
            />
          </>
        );
    }
  };

  return (
    <div
      data-stamp-shape={spec.shape}
      data-stamp-ink={spec.inkColor}
      className={`inline-flex items-center justify-center select-none ${
        earned && !reducedMotion ? 'passport-stamp-press' : ''
      } ${className}`}
      style={{
        width: sizePx,
        height: Math.round(sizePx * 0.92),
        transform: earned && !reducedMotion ? `rotate(${spec.organicRotationDeg}deg)` : undefined,
        ...style,
      }}
    >
      <svg
        viewBox="0 0 130 120"
        className="h-full w-full overflow-visible"
        role="img"
        aria-label={
          earned
            ? `Con dấu Trạm ${spec.stationNumber} — ${spec.stampTitle}`
            : `Ô chờ dấu Trạm ${spec.stationNumber} — ${spec.stampTitle}`
        }
      >
        <defs>
          <filter id={filterId} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale={earned ? '1.2' : '0'} />
          </filter>
        </defs>

        <g filter={earned ? `url(#${filterId})` : undefined} opacity={earned ? 0.96 : 0.72}>
          {renderOuterBorder()}

          {/* Top station header inside stamp */}
          <text
            x="65"
            y="29"
            textAnchor="middle"
            fill={ink}
            fontSize="7.4"
            fontWeight="900"
            letterSpacing="0.8"
          >
            {`HUẾ · TRẠM ${spec.stationNumber}`}
          </text>

          {/* Unique cultural landmark emblem */}
          <StampCenterEmblem stationId={stationId} color={ink} accent={accent} />

          {/* Stamp title banner */}
          <text
            x="65"
            y="88"
            textAnchor="middle"
            fill={ink}
            fontSize="7.3"
            fontWeight="900"
            letterSpacing="0.35"
          >
            {spec.stampTitle}
          </text>

          {/* Subtitle or earned date */}
          <text
            x="65"
            y="98"
            textAnchor="middle"
            fill={accent}
            fontSize="6.1"
            fontWeight="700"
            letterSpacing="0.3"
          >
            {earned && awardedDateLabel ? awardedDateLabel : spec.subtitle}
          </text>
        </g>
      </svg>
    </div>
  );
}
