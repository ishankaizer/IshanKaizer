// Generates public/og.png (1200x630), the social share card, and the app icons.
// Run: node scripts/gen-og.mjs
//
// scripts/assets holds two static cuts of Anek Latin (resvg cannot read a
// variable font) and a render of the hero's photo card on a clear background.
import { Resvg } from '@resvg/resvg-js'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const asset = (name) => resolve(root, 'scripts/assets', name)

const paper = '#e5e6e5'
const ink = '#1a171e'
const brand = '#6b3a52'

function renderPng(svg, width, out) {
  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { fontFiles: [asset('AnekWide.ttf'), asset('AnekText.ttf')], loadSystemFonts: false, defaultFontFamily: 'AnekText' },
  })
    .render()
    .asPng()
  writeFileSync(resolve(root, out), png)
  console.log('Wrote', out, png.length, 'bytes')
}

const card = readFileSync(asset('og-card.png')).toString('base64')

renderPng(
  `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  <rect width="1200" height="630" fill="${paper}"/>
  <g font-family="AnekWide" font-size="186" letter-spacing="-8" fill="${ink}">
    <text x="56" y="224">Ishan</text>
    <text x="56" y="384">Kaizer</text>
  </g>
  <g font-family="AnekText" font-size="33" fill="${ink}">
    <text x="64" y="524">I design things you touch</text>
    <text x="64" y="566">and things you tap.</text>
  </g>
  <image x="668" y="22" width="516" height="600" preserveAspectRatio="xMidYMid meet" xlink:href="data:image/png;base64,${card}"/>
</svg>`,
  1200,
  'public/og.png',
)

// Monogram icons (Apple touch and the web manifest).
const icon = `<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <rect width="512" height="512" fill="${brand}"/>
  <text x="250" y="350" text-anchor="middle" font-family="AnekWide" font-size="270" letter-spacing="-10" fill="#ffffff">IK</text>
</svg>`

renderPng(icon, 180, 'public/apple-touch-icon.png')
renderPng(icon, 192, 'public/icon-192.png')
renderPng(icon, 512, 'public/icon-512.png')
