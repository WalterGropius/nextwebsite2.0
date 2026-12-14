// One small ink drawing per drill, shared by the hub's cards and its stamp
// card. To add one: a few stroke-only shapes in a 48-unit box, keyed by
// the drill's route.

import type { CSSProperties, ReactNode } from "react"

// One small ink drawing per drill. 48-unit box, stroke only, wobbled by
// the same SVG filter the rest of the site's line work uses.
export const GLYPHS: Record<string, ReactNode> = {
  "/games/proportion": (
    <>
      <rect x="7" y="13" width="34" height="22" />
      <path d="M18.5 13v22" />
    </>
  ),
  "/games/divide": (
    <>
      <path d="M7 27h34M7 23v8M41 23v8" />
      <path d="M28 15v20" />
      <circle cx="28" cy="12" r="3" />
    </>
  ),
  "/games/parallel": (
    <>
      <path d="M5 14 30 17.5M10 36 30 32.5" />
      <path d="M33.5 18 43 19.3M33.5 31.9 43 30.2" strokeDasharray="3 3.5" />
    </>
  ),
  "/games/shade": (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <rect
          key={i}
          x={3.5 + i * 8.5}
          y="18"
          width="7"
          height="12"
          fill="currentColor"
          fillOpacity={[0.12, 0.3, 0.5, 0.3, 0.75][i]}
        />
      ))}
    </>
  ),
  "/games/complement": (
    <>
      <circle cx="24" cy="24" r="15" />
      <path d="M13.4 13.4 34.6 34.6" strokeDasharray="2.5 3" />
      <circle cx="13.4" cy="13.4" r="3" fill="currentColor" />
      <circle cx="34.6" cy="34.6" r="3" />
    </>
  ),
  "/games/hueshift": (
    <>
      <rect x="7" y="19" width="17" height="17" fill="currentColor" fillOpacity="0.2" />
      <rect x="24" y="19" width="17" height="17" fill="currentColor" fillOpacity="0.45" />
      <path d="M18 12c4-4 10-4 14 0" />
      <path d="M32 12l-.4-4.2M32 12l-4.2.4" />
    </>
  ),
  "/games/mix": (
    <>
      <path d="M7 14h34M7 24h34M7 34h34" />
      <circle cx="17" cy="14" r="3.2" fill="var(--surface-dark)" />
      <circle cx="31" cy="24" r="3.2" fill="var(--surface-dark)" />
      <circle cx="22" cy="34" r="3.2" fill="var(--surface-dark)" />
    </>
  ),
  "/games/balance": (
    <>
      <path d="M6 28h36" />
      <path d="M24 28l-6 11h12z" />
      <circle cx="13" cy="20" r="7" fill="currentColor" fillOpacity="0.5" />
      <rect x="33" y="20" width="7" height="7" fill="currentColor" fillOpacity="0.5" />
    </>
  ),
  "/games/scale-vr": (
    <>
      <path d="M4 40h40" />
      <rect x="24" y="14" width="13" height="26" />
      <path d="M13 14v26M10 17.5l3-3.5 3 3.5M10 36.5l3 3.5 3-3.5" />
    </>
  ),
  "/games/angles": (
    <>
      <path d="M9 34 15 11l19-3 6 19-13 13z" />
      {[
        [9, 34],
        [15, 11],
        [34, 8],
        [40, 27],
        [27, 40],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" fill="currentColor" />
      ))}
    </>
  ),
  "/games/enso": <path d="M35 11.5a16 16 0 1 0 5.5 9" strokeWidth="3.4" strokeLinecap="round" />,
  "/games/line": (
    <>
      <path d="M10 36 32.5 17.5" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="9.5" cy="36.5" r="2.6" fill="currentColor" />
      <circle cx="38" cy="13" r="3.6" />
    </>
  ),
  "/games/life": (
    <>
      <rect x="19.5" y="8.5" width="8" height="8" fill="currentColor" fillOpacity="0.85" />
      <rect x="30.5" y="19.5" width="8" height="8" fill="currentColor" fillOpacity="0.85" />
      <rect x="8.5" y="30.5" width="8" height="8" fill="currentColor" fillOpacity="0.85" />
      <rect x="19.5" y="30.5" width="8" height="8" fill="currentColor" fillOpacity="0.85" />
      <rect x="30.5" y="30.5" width="8" height="8" fill="currentColor" fillOpacity="0.85" />
      <rect x="8.5" y="8.5" width="8" height="8" strokeOpacity="0.3" />
      <rect x="30.5" y="8.5" width="8" height="8" strokeOpacity="0.3" />
      <rect x="8.5" y="19.5" width="8" height="8" strokeOpacity="0.3" />
      <rect x="19.5" y="19.5" width="8" height="8" strokeOpacity="0.3" />
    </>
  ),
  "/games/rotate": (
    <>
      <path d="M6 17h6v12h6v6H6z" />
      <path d="M42 22v6H30v6h-6V22z" fill="currentColor" fillOpacity="0.2" />
      <path d="M15 12.5c5-5 13-5 18 0" />
      <path d="M33 12.5l-.4-4.4M33 12.5l-4.4.4" />
    </>
  ),
  "/games/knight": (
    <>
      <path
        d="M14.3 39.1h18.4l-1.2-3.6H15.5zM16.7 34.3c0.4-5.6 4.8-8 5.6-12.8c-2 2-4.4 3.6-7.2 3.2l-2.8-3.6c2.8-3.2 4.8-6.8 8.8-9.6l0.4-3.6l3.6 3.2c6.4 1.6 10 8 9.6 16c-0.4 3.2-1.2 5.2-1.2 7.2z"
        fill="currentColor"
        fillOpacity="0.2"
        strokeLinejoin="round"
      />
      <circle cx="39" cy="11" r="3.4" />
    </>
  ),
  "/games/tick": (
    <>
      <rect x="6" y="14" width="27" height="7" />
      <rect x="6" y="27" width="34" height="7" fill="currentColor" fillOpacity="0.55" />
      <path d="M33 9v30" strokeDasharray="2.5 3" />
    </>
  ),
  "/games/pitch": (
    <>
      <path d="M5 32h38M5 24h38M5 16h38" strokeOpacity="0.35" />
      <ellipse cx="15" cy="30" rx="4.2" ry="3.2" fill="currentColor" transform="rotate(-18 15 30)" />
      <path d="M19 29V12" />
      <ellipse cx="31" cy="22" rx="4.2" ry="3.2" fill="currentColor" transform="rotate(-18 31 22)" />
      <path d="M35 21V5" />
    </>
  ),
  "/games/interval": (
    <>
      <path d="M6 21h36v19H6zM15 21v19M24 21v19M33 21v19" />
      <path d="M12.6 21h4.8v10h-4.8zM30.6 21h4.8v10h-4.8z" fill="currentColor" />
      <path d="M10.5 15.5c6.5-9.5 20.5-9.5 27 0" />
      <path d="M37.5 15.5l-.2-4.6M37.5 15.5l-4.5-.9" />
      <circle cx="10.5" cy="35" r="1.9" fill="currentColor" />
      <circle cx="37.5" cy="35" r="1.9" fill="currentColor" />
    </>
  ),
  "/games/tune": (
    <>
      <path d="M17.5 6v15.5a6.5 6.5 0 0 0 13 0V6" />
      <path d="M24 28v14" />
      <path d="M11 8.5v9M37 8.5v9" strokeOpacity="0.45" />
      <path d="M6.5 11v4M41.5 11v4" strokeOpacity="0.25" />
    </>
  ),
  "/games/pulse": (
    <>
      <path d="M8 14v20M16 14v20M24 14v20" strokeWidth="2.4" />
      <path d="M32 14v20M40 14v20" strokeDasharray="2 3.5" strokeOpacity="0.6" />
    </>
  ),
  "/games/glance": (
    <>
      <path d="M5 24c5-8 12-12 19-12s14 4 19 12c-5 8-12 12-19 12S10 32 5 24z" />
      <circle cx="24" cy="24" r="5.5" fill="currentColor" fillOpacity="0.5" />
    </>
  ),
  "/games/kviz": (
    <>
      <path d="M17 17c0-4.5 3-7.5 7.5-7.5S32 12.5 31 17c-1 4.5-6.5 4.5-6.5 11" />
      <circle cx="24.5" cy="36" r="1.7" fill="currentColor" />
    </>
  ),
}

export function Glyph({
  href,
  className = "",
  style,
  strokeWidth = 1.7,
}: {
  href: string
  className?: string
  style?: CSSProperties
  strokeWidth?: number
}) {
  const art = GLYPHS[href]
  if (!art) return null
  return (
    <svg
      aria-hidden
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      strokeLinecap="round"
      style={{ color: "var(--ink)", filter: "url(#ink-wobble)", ...style }}
    >
      {art}
    </svg>
  )
}
