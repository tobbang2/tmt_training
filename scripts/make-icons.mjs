// 앱 아이콘 PNG를 만든다 (외부 도구 없이). 실행: node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const BG = [0x12, 0x13, 0x16]
const CARD = [0x1b, 0x1d, 0x22]
const GREEN = [0x4a, 0xde, 0x80]
const GRAY = [0x8e, 0x92, 0x9f]

function crc32(buf) {
  let c, crc = 0xffffffff
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    crc = (crc >>> 8) ^ c
  }
  return (crc ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
function png(size, draw) {
  const raw = Buffer.alloc((size * 3 + 1) * size)
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0
    for (let x = 0; x < size; x++) {
      const [r, g, b] = draw(x / size, y / size)
      const o = y * (size * 3 + 1) + 1 + x * 3
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ])
}
// 둥근 막대: 카드 위에 세 줄 (초록 한 줄 = 다음 목표)
const bar = (x, y, x0, x1, yc, h) => {
  const r = h / 2
  if (y < yc - r || y > yc + r) return false
  const cx = Math.min(Math.max(x, x0 + r), x1 - r)
  return (x - cx) ** 2 + (y - yc) ** 2 <= r * r
}
const draw = (x, y) => {
  const inCard = x > 0.18 && x < 0.82 && y > 0.2 && y < 0.8
  if (bar(x, y, 0.28, 0.72, 0.36, 0.07)) return GRAY
  if (bar(x, y, 0.28, 0.6, 0.5, 0.07)) return GRAY
  if (bar(x, y, 0.28, 0.66, 0.64, 0.07)) return GREEN
  return inCard ? CARD : BG
}
for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  writeFileSync(new URL(`../public/${name}`, import.meta.url), png(size, draw))
}
console.log('icons written')
