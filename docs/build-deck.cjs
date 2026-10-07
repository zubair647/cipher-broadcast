const pptxgen = require('pptxgenjs')
const path = require('path')

const LOGO = path.join(__dirname, '..', 'resources', 'cipher-mark.png')

// Brand palette (hex, no '#')
const INK = '161513'
const ORANGE = 'FFA103'
const ORANGE_DEEP = 'DB8B02'
const WHITE = 'FFFFFF'
const BG = 'FAFAF8'
const CARD = 'FFFFFF'
const LINE = 'E6E4DF'
const SUB = '5E5C57'
const MUTED = '918F8A'
const GREEN = '20A968'
const AMBER = 'C98A0E'
const SOFT = 'FFF4DD'

const HEAD = 'Calibri'
const BODY = 'Calibri'

const p = new pptxgen()
p.layout = 'LAYOUT_WIDE' // 13.3 x 7.5
p.author = 'CipherSchools'
p.company = 'CipherSchools'

const W = 13.333
const H = 7.5

// ---------- helpers ----------
function title(slide, text, opts = {}) {
  slide.addText(text, {
    x: 0.7, y: 0.5, w: W - 1.4, h: 0.9, isTextBox: true,
    fontFace: HEAD, fontSize: 34, bold: true, color: opts.color || INK,
    align: 'left', charSpacing: -0.3, ...opts
  })
}
function footer(slide, dark) {
  slide.addText('CipherSchools · WhatsApp Broadcast Tool', {
    x: 0.7, y: H - 0.5, w: 8, h: 0.3, isTextBox: true, margin: 0,
    fontFace: BODY, fontSize: 9, color: dark ? MUTED : MUTED, align: 'left'
  })
}
function numberCircle(slide, x, y, n, d) {
  slide.addShape(p.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: ORANGE } })
  slide.addText(String(n), { x, y, w: d, h: d, isTextBox: true, margin: 0, align: 'center', valign: 'middle', fontFace: HEAD, fontSize: 18, bold: true, color: INK })
}
function dot(slide, x, y, color) {
  slide.addShape(p.ShapeType.ellipse, { x, y, w: 0.16, h: 0.16, fill: { color } })
}

// ============================================================ 1 · TITLE (dark)
let s = p.addSlide()
s.background = { color: INK }
s.addShape(p.ShapeType.ellipse, { x: 11.0, y: -1.6, w: 4.6, h: 4.6, fill: { color: '201E19' } })
s.addShape(p.ShapeType.ellipse, { x: -1.4, y: 5.1, w: 4.0, h: 4.0, fill: { color: '201E19' } })
s.addImage({ path: LOGO, x: 0.75, y: 0.7, w: 0.95, h: 0.95 })
s.addText('CipherSchools', { x: 1.85, y: 0.78, w: 6, h: 0.45, isTextBox: true, margin: 0, fontFace: HEAD, fontSize: 18, bold: true, color: WHITE })
s.addText('Broadcast Tool', { x: 1.85, y: 1.18, w: 6, h: 0.4, isTextBox: true, margin: 0, fontFace: BODY, fontSize: 12, color: MUTED })
s.addText('WhatsApp Broadcast Tool', { x: 0.75, y: 2.95, w: 11.5, h: 1.2, isTextBox: true, fontFace: HEAD, fontSize: 52, bold: true, color: WHITE, charSpacing: -0.5 })
s.addText(
  [
    { text: 'One message → ', options: { color: WHITE } },
    { text: 'every WhatsApp group', options: { color: ORANGE, bold: true } },
    { text: ' in a saved list, in one click.', options: { color: WHITE } }
  ],
  { x: 0.75, y: 4.25, w: 11.5, h: 0.6, isTextBox: true, fontFace: BODY, fontSize: 20 }
)
s.addText('Free · fully local · built on open-source tooling', { x: 0.75, y: 4.95, w: 11, h: 0.4, isTextBox: true, fontFace: BODY, fontSize: 13, color: MUTED })
s.addText('Internal review  ·  Product: Zubair  ·  October 2026', { x: 0.75, y: H - 0.7, w: 10, h: 0.35, isTextBox: true, margin: 0, fontFace: BODY, fontSize: 11, color: MUTED })
s.addNotes('CipherSchools WhatsApp Broadcast Tool — a free, local desktop app that sends one message to every group in a saved list, in one click.')

// ============================================================ 2 · PROBLEM
s = p.addSlide(); s.background = { color: BG }
title(s, 'The problem')
s.addText('WhatsApp has no way to post one message into many groups at once.', { x: 0.7, y: 1.35, w: 11.9, h: 0.5, isTextBox: true, fontFace: BODY, fontSize: 16, color: SUB })
// stat callout
s.addShape(p.ShapeType.roundRect, { x: 0.7, y: 2.2, w: 3.5, h: 3.9, rectRadius: 0.14, fill: { color: INK } })
s.addText('20–75+', { x: 0.7, y: 2.7, w: 3.5, h: 1.0, isTextBox: true, margin: 0, align: 'center', fontFace: HEAD, fontSize: 54, bold: true, color: ORANGE })
s.addText('minutes', { x: 0.7, y: 3.75, w: 3.5, h: 0.4, isTextBox: true, margin: 0, align: 'center', fontFace: BODY, fontSize: 18, color: WHITE })
s.addText('spent per broadcast today — copy-pasting into 10–25 groups, one at a time', { x: 0.95, y: 4.25, w: 3.0, h: 1.4, isTextBox: true, margin: 0, align: 'center', fontFace: BODY, fontSize: 12.5, color: 'CFCCC6' })
// pain rows
const pains = [
  ['Unpredictable time cost', 'Varies day to day — ops time is never fixed.'],
  ['Missed or wrong groups', 'A group gets skipped, or sent stale content.'],
  ['Mental overhead', 'Tracking which group got which message.'],
  ['Single point of failure', 'One person, no backup process.']
]
let py = 2.3
pains.forEach(([h, d]) => {
  s.addShape(p.ShapeType.ellipse, { x: 4.9, y: py + 0.03, w: 0.34, h: 0.34, fill: { color: SOFT }, line: { color: ORANGE, width: 1 } })
  s.addShape(p.ShapeType.ellipse, { x: 5.02, y: py + 0.15, w: 0.1, h: 0.1, fill: { color: ORANGE_DEEP } })
  s.addText(h, { x: 5.45, y: py - 0.08, w: 7.2, h: 0.4, isTextBox: true, margin: 0, fontFace: HEAD, fontSize: 16, bold: true, color: INK })
  s.addText(d, { x: 5.45, y: py + 0.32, w: 7.3, h: 0.4, isTextBox: true, margin: 0, fontFace: BODY, fontSize: 13, color: SUB })
  py += 0.98
})
footer(s)
s.addNotes('Manual re-posting is slow, error-prone, hard to track, and depends on one person.')

// ============================================================ 3 · SOLUTION
s = p.addSlide(); s.background = { color: BG }
title(s, 'The solution')
s.addText(
  [{ text: 'Compose once → review → ', options: { color: INK } }, { text: 'deliver to every group in the list', options: { color: ORANGE_DEEP, bold: true } }, { text: '.', options: { color: INK } }],
  { x: 0.7, y: 1.35, w: 12, h: 0.5, isTextBox: true, fontFace: BODY, fontSize: 18 }
)
const vals = [
  ['$0', 'Zero cost', 'Open-source tooling only. No server, no paid API.'],
  ['On‑device', 'Fully local & private', 'Session, lists and history stay on your machine.'],
  ['Native', 'Real WhatsApp groups', 'Automates the normal WhatsApp Web action — same channel.']
]
let vx = 0.7
vals.forEach(([big, h, d]) => {
  s.addShape(p.ShapeType.roundRect, { x: vx, y: 2.3, w: 3.87, h: 3.5, rectRadius: 0.14, fill: { color: CARD }, line: { color: LINE, width: 1 }, shadow: { type: 'outer', color: 'C9C7C1', blur: 6, offset: 2, angle: 90, opacity: 0.4 } })
  s.addText(big, { x: vx + 0.3, y: 2.65, w: 3.3, h: 0.9, isTextBox: true, margin: 0, fontFace: HEAD, fontSize: 34, bold: true, color: ORANGE })
  s.addText(h, { x: vx + 0.3, y: 3.7, w: 3.3, h: 0.5, isTextBox: true, margin: 0, fontFace: HEAD, fontSize: 18, bold: true, color: INK })
  s.addText(d, { x: vx + 0.3, y: 4.25, w: 3.3, h: 1.3, isTextBox: true, margin: 0, fontFace: BODY, fontSize: 13.5, color: SUB })
  vx += 4.1
})
footer(s)
s.addNotes('One click sends to every group in a chosen list. Free, local, and stays inside native WhatsApp groups.')

// ============================================================ 4 · HOW IT WORKS
s = p.addSlide(); s.background = { color: BG }
title(s, 'How it works')
const steps = [
  ['Link', 'Scan a QR code once per account (Business / Personal).'],
  ['Organize', 'Pull in your groups; tidy names; build reusable lists.'],
  ['Compose & preview', 'Pick a list, type, attach one image or PDF, review.'],
  ['Send', 'Posts to every group automatically, with a human-like pause.']
]
let sx = 0.7
const cardW = 2.95
steps.forEach(([h, d], i) => {
  s.addShape(p.ShapeType.roundRect, { x: sx, y: 2.3, w: cardW, h: 3.4, rectRadius: 0.14, fill: { color: CARD }, line: { color: LINE, width: 1 } })
  numberCircle(s, sx + 0.3, 2.6, i + 1, 0.62)
  s.addText(h, { x: sx + 0.3, y: 3.45, w: cardW - 0.6, h: 0.5, isTextBox: true, margin: 0, fontFace: HEAD, fontSize: 17, bold: true, color: INK })
  s.addText(d, { x: sx + 0.3, y: 4.0, w: cardW - 0.6, h: 1.5, isTextBox: true, margin: 0, fontFace: BODY, fontSize: 13, color: SUB })
  if (i < steps.length - 1) {
    s.addText('›', { x: sx + cardW - 0.02, y: 3.5, w: 0.3, h: 0.6, isTextBox: true, margin: 0, align: 'center', valign: 'middle', fontFace: HEAD, fontSize: 28, bold: true, color: ORANGE })
  }
  sx += cardW + 0.18
})
s.addText('A mandatory preview — the exact message + the full group list — appears before anything is sent.', { x: 0.7, y: 6.0, w: 12, h: 0.4, isTextBox: true, margin: 0, fontFace: BODY, fontSize: 13, italic: true, color: ORANGE_DEEP })
footer(s)
s.addNotes('Four steps: link once, organize groups into lists, compose and preview, then one-click send with throttling.')

// ============================================================ 5 · WHAT'S BUILT
s = p.addSlide(); s.background = { color: BG }
title(s, 'What’s built')
const feats = [
  ['Send Broadcast', 'Compose, attach image/PDF, mandatory preview, one-click send.'],
  ['Manage Lists', 'Create / edit / delete lists, searchable group picker, settable default.'],
  ['Manage Groups', 'Synced registry, friendly rename, refresh from WhatsApp.'],
  ['Send History', 'Searchable log with per-group delivered / failed status.'],
  ['Account Setup', 'QR linking, live session status, clear re-link prompts.'],
  ['Two accounts', 'Business & Personal run in parallel, fully isolated.']
]
let fx = 0.7, fy = 1.7
const fw = 3.87, fh = 1.72
feats.forEach(([h, d], i) => {
  const col = i % 3, row = Math.floor(i / 3)
  fx = 0.7 + col * (fw + 0.2)
  fy = 1.75 + row * (fh + 0.25)
  s.addShape(p.ShapeType.roundRect, { x: fx, y: fy, w: fw, h: fh, rectRadius: 0.12, fill: { color: CARD }, line: { color: LINE, width: 1 } })
  s.addShape(p.ShapeType.roundRect, { x: fx + 0.28, y: fy + 0.3, w: 0.26, h: 0.26, rectRadius: 0.06, fill: { color: ORANGE } })
  s.addText(h, { x: fx + 0.72, y: fy + 0.22, w: fw - 0.95, h: 0.45, isTextBox: true, margin: 0, fontFace: HEAD, fontSize: 16, bold: true, color: INK })
  s.addText(d, { x: fx + 0.3, y: fy + 0.72, w: fw - 0.6, h: 0.9, isTextBox: true, margin: 0, fontFace: BODY, fontSize: 12.5, color: SUB })
})
footer(s)
s.addNotes('Five screens plus dual-account isolation — all built and working.')

// ============================================================ 6 · STATUS
s = p.addSlide(); s.background = { color: BG }
title(s, 'Status — built & verified')
const checks = [
  'Linking, group sync, and friendly renaming',
  'List management: create, edit, delete, search, default',
  'Composer with mandatory preview & confirm',
  'Throttled multi-group send — text and image + caption',
  'Searchable send history with per-group status',
  'Business & Personal accounts isolated in parallel'
]
let cy = 1.75
checks.forEach((c) => {
  s.addShape(p.ShapeType.ellipse, { x: 0.75, y: cy, w: 0.32, h: 0.32, fill: { color: GREEN } })
  s.addText('✓', { x: 0.75, y: cy - 0.02, w: 0.32, h: 0.36, isTextBox: true, margin: 0, align: 'center', valign: 'middle', fontFace: HEAD, fontSize: 15, bold: true, color: WHITE })
  s.addText(c, { x: 1.25, y: cy - 0.04, w: 6.4, h: 0.4, isTextBox: true, margin: 0, fontFace: BODY, fontSize: 15, color: INK })
  cy += 0.62
})
// right callout
s.addShape(p.ShapeType.roundRect, { x: 8.1, y: 1.75, w: 4.5, h: 3.9, rectRadius: 0.14, fill: { color: INK } })
s.addText('Verified', { x: 8.4, y: 2.1, w: 3.9, h: 0.4, isTextBox: true, margin: 0, fontFace: BODY, fontSize: 13, color: ORANGE, bold: true })
s.addText('Delivered to live groups', { x: 8.4, y: 2.5, w: 3.9, h: 0.9, isTextBox: true, margin: 0, fontFace: HEAD, fontSize: 24, bold: true, color: WHITE })
s.addText('Real broadcasts — text and the event poster with caption — confirmed received in test groups during development.', { x: 8.4, y: 3.5, w: 3.9, h: 1.3, isTextBox: true, margin: 0, fontFace: BODY, fontSize: 13.5, color: 'CFCCC6' })
s.addText('Built-in resilience: auto-retry on reloads, one-time media upload, self-recovery on startup.', { x: 8.4, y: 4.75, w: 3.9, h: 0.8, isTextBox: true, margin: 0, fontFace: BODY, fontSize: 12, italic: true, color: ORANGE })
footer(s)
s.addNotes('Everything works and was verified against real groups. Resilience measures make daily use dependable.')

// ============================================================ 7 · RISKS & NEXT (dark)
s = p.addSlide(); s.background = { color: INK }
s.addShape(p.ShapeType.ellipse, { x: 10.6, y: 4.6, w: 4.4, h: 4.4, fill: { color: '201E19' } })
title(s, 'Risks & next steps', { color: WHITE })
// risk card
s.addShape(p.ShapeType.roundRect, { x: 0.7, y: 1.7, w: 5.75, h: 3.8, rectRadius: 0.14, fill: { color: '201E19' }, line: { color: AMBER, width: 1 } })
s.addText('Known, accepted risk', { x: 1.0, y: 2.0, w: 5.2, h: 0.4, isTextBox: true, margin: 0, fontFace: HEAD, fontSize: 16, bold: true, color: AMBER })
s.addText('WhatsApp automation is against WhatsApp’s terms.', { x: 1.0, y: 2.45, w: 5.2, h: 0.5, isTextBox: true, margin: 0, fontFace: BODY, fontSize: 13.5, color: WHITE })
;['Keep volume low — a few sends/day', 'Only groups we already belong to', 'Randomized, human-like delays', 'Management-approved tradeoff'].forEach((t, i) => {
  dot(s, 1.0, 3.15 + i * 0.5, AMBER)
  s.addText(t, { x: 1.3, y: 3.02 + i * 0.5, w: 5.0, h: 0.4, isTextBox: true, margin: 0, fontFace: BODY, fontSize: 13, color: 'CFCCC6' })
})
// next steps card
s.addShape(p.ShapeType.roundRect, { x: 6.85, y: 1.7, w: 5.75, h: 3.8, rectRadius: 0.14, fill: { color: '201E19' }, line: { color: ORANGE, width: 1 } })
s.addText('Next steps', { x: 7.15, y: 2.0, w: 5.2, h: 0.4, isTextBox: true, margin: 0, fontFace: HEAD, fontSize: 16, bold: true, color: ORANGE })
;[
  ['Pilot', 'Run one real list end-to-end with an ops member.'],
  ['Roll out', 'Share via GitHub; each member runs their own copy.'],
  ['Maintain', 'Version-pinned library; documented update process.']
].forEach(([h, d], i) => {
  numberCircle(s, 7.15, 2.55 + i * 0.92, i + 1, 0.5)
  s.addText(h, { x: 7.8, y: 2.5 + i * 0.92, w: 4.6, h: 0.4, isTextBox: true, margin: 0, fontFace: HEAD, fontSize: 15, bold: true, color: WHITE })
  s.addText(d, { x: 7.8, y: 2.86 + i * 0.92, w: 4.6, h: 0.5, isTextBox: true, margin: 0, fontFace: BODY, fontSize: 12.5, color: 'CFCCC6' })
})
s.addText('Eliminates manual copy-paste · zero cost · stays in native WhatsApp groups.', { x: 0.7, y: 5.95, w: 12, h: 0.5, isTextBox: true, margin: 0, fontFace: BODY, fontSize: 15, bold: true, color: ORANGE, align: 'center' })
s.addImage({ path: LOGO, x: 6.4, y: 6.5, w: 0.55, h: 0.55 })
s.addNotes('Risk is the known WhatsApp ToS tradeoff, mitigated and management-approved. Next: pilot, then roll out via GitHub.')

p.writeFile({ fileName: path.join(__dirname, 'CipherSchools-WhatsApp-Broadcast-Deck.pptx') }).then((f) => console.log('wrote', f))
