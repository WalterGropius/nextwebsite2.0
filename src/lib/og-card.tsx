// The share card: what a link to this site looks like when it is pasted
// into a chat or a feed. One layout for every page, drawn at build time
// with next/og: cream graph paper, the title in Zenhand, an ensō in the
// corner. Used by the opengraph-image.tsx files next to each route.

import { ImageResponse } from "next/og"
import { readFile } from "node:fs/promises"
import { join } from "node:path"

export const OG_SIZE = { width: 1200, height: 630 }
export const OG_TYPE = "image/png"

const INK = "#1d1f2c"
const PAPER = "#f6f6f4"
const MUTED = "#6b6e7c"
const VERMILION = "#ee4a44"

// Two tables in Zenhand's files trip the font parser inside next/og: the
// Apple `ltag` table makes it throw ("ltagTable is not defined"), and its
// reading of the GPOS kerning swallows the space after some letters
// ("partner that" came out as "partnerthat"). Neither is needed to draw a
// card, so the font is handed over without them: the table directory is
// rewritten with the rest, the data copied as is.
const DROP = new Set(["ltag", "GPOS"])
function forCard(src: Buffer): Buffer {
  const count = src.readUInt16BE(4)
  const kept: Array<{ tag: string; sum: number; data: Buffer }> = []
  for (let i = 0; i < count; i++) {
    const at = 12 + i * 16
    const tag = src.toString("latin1", at, at + 4)
    if (DROP.has(tag)) continue
    const offset = src.readUInt32BE(at + 8)
    kept.push({ tag, sum: src.readUInt32BE(at + 4), data: src.subarray(offset, offset + src.readUInt32BE(at + 12)) })
  }
  if (kept.length === count) return src
  const pad = (n: number) => (n + 3) & ~3
  const head = 12 + kept.length * 16
  const out = Buffer.alloc(head + kept.reduce((n, t) => n + pad(t.data.length), 0))
  const pow = 2 ** Math.floor(Math.log2(kept.length))
  src.copy(out, 0, 0, 4)
  out.writeUInt16BE(kept.length, 4)
  out.writeUInt16BE(pow * 16, 6)
  out.writeUInt16BE(Math.log2(pow), 8)
  out.writeUInt16BE(kept.length * 16 - pow * 16, 10)
  let offset = head
  kept.forEach((t, i) => {
    const at = 12 + i * 16
    out.write(t.tag, at, "latin1")
    out.writeUInt32BE(t.sum, at + 4)
    out.writeUInt32BE(offset, at + 8)
    out.writeUInt32BE(t.data.length, at + 12)
    t.data.copy(out, offset)
    offset += pad(t.data.length)
  })
  return out
}

const font = async (file: string) => forCard(await readFile(join(process.cwd(), "public", "fonts", file)))

// Zenhand is drawn in lower case; anything it can't draw (a stray emoji,
// a script it doesn't cover) is dropped rather than shown as a box.
const tidy = (s: string) => s.replace(/\s+/g, " ").trim()
// Cut at a word, not mid-word.
const clip = (s: string, max: number) =>
  s.length <= max ? s : `${s.slice(0, max).replace(/\s+\S*$/, "").replace(/[,;:.]$/, "")}…`

export async function ogCard({
  kicker,
  title,
  note,
  image,
}: {
  /** small line above the title, e.g. "notebook · 14 dec 2026" */
  kicker: string
  title: string
  /** one muted line under the title */
  note?: string
  /** optional picture for the right-hand side, as a data: URL (PNG or JPEG) */
  image?: string | null
}) {
  const [bold, regular] = await Promise.all([font("zenhand-bold.otf"), font("zenhand-regular.otf")])
  const t = tidy(title)
  // Long titles step down so they stay inside four lines.
  const size = t.length > 70 ? 58 : t.length > 44 ? 70 : t.length > 24 ? 86 : 104
  const GRID = 42

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          backgroundColor: PAPER,
          backgroundImage: `linear-gradient(rgba(60,110,95,0.16) 1.5px, transparent 1.5px), linear-gradient(90deg, rgba(60,110,95,0.16) 1.5px, transparent 1.5px)`,
          backgroundSize: `${GRID}px ${GRID}px`,
          color: INK,
          fontFamily: "Zenhand",
        }}
      >
        {/* ensō, top right */}
        <svg
          width="250"
          height="250"
          viewBox="0 0 200 200"
          style={{ position: "absolute", top: image ? 26 : 44, right: image ? 392 : 58, opacity: image ? 0.14 : 0.9 }}
        >
          <path d="M146 42a78 78 0 1 0 30 44" fill="none" stroke={INK} strokeWidth="13" strokeLinecap="round" />
        </svg>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "62px 70px 56px",
            width: image ? 800 : 1200,
            height: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", fontSize: 30, letterSpacing: 5, color: MUTED }}>
            <div style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: VERMILION, marginRight: 18 }} />
            {tidy(kicker)}
          </div>

          <div style={{ display: "flex", flexDirection: "column", maxWidth: image ? 690 : 900 }}>
            <div style={{ display: "flex", fontSize: size, fontWeight: 700, lineHeight: 1.02 }}>{t}</div>
            {note ? (
              <div style={{ display: "flex", marginTop: 22, fontSize: 34, lineHeight: 1.25, color: MUTED }}>
                {clip(tidy(note), 104)}
              </div>
            ) : null}
          </div>

          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", fontSize: 40 }}>
            <div style={{ display: "flex", fontWeight: 700 }}>zenbauhaus</div>
            <div style={{ display: "flex", fontSize: 28, letterSpacing: 4, color: MUTED }}>zenbau.haus</div>
          </div>
        </div>

        {image ? (
          <div
            style={{
              display: "flex",
              position: "absolute",
              top: 46,
              right: 58,
              width: 330,
              height: 538,
              border: `4px solid ${INK}`,
              backgroundColor: PAPER,
              transform: "rotate(2.2deg)",
              boxShadow: "10px 12px 0 rgba(29,31,44,0.14)",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img src={image} width={322} height={530} style={{ objectFit: "cover", objectPosition: "top" }} />
          </div>
        ) : null}
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: "Zenhand", data: bold, weight: 700, style: "normal" },
        { name: "Zenhand", data: regular, weight: 400, style: "normal" },
      ],
    },
  )
}
