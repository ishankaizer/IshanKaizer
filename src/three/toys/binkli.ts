import { CatmullRomCurve3, CylinderGeometry, TubeGeometry, Vector2, Vector3, Group, type Material, PlaneGeometry, DoubleSide, MeshPhysicalMaterial } from 'three'
import { box, cutout, fuse, mesh, paperGrain, plastic } from '../make'
import { FLOOR, block, drum, stand } from '../set'
import { Spring } from '@/lib/spring'
import type { BuildToy } from './types'

/** The four effects the app is known for, run on the object's own colours. */
const FILTERS = /* glsl */ `
uniform float uFilter;
uniform vec2 uCells;
float inkLuma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
float inkDots(vec2 p, float angle, float tone) {
  float s = sin(angle), c = cos(angle);
  vec2 cell = fract(mat2(c, -s, s, c) * (p * uCells)) - 0.5;
  float r = sqrt(clamp(1.0 - tone, 0.0, 1.0)) * 0.72;
  return smoothstep(r, r - 0.12, length(cell));
}
vec3 inkFilter(vec3 c, vec2 uv) {
  vec3 g = sqrt(max(c, 0.0));
  float l = inkLuma(g);
  vec3 o = g;
  if (uFilter > 3.5) {
    float band = floor(uv.y * 26.0);
    float jump = step(0.62, fract(sin(band * 91.7) * 4375.5));
    o = mix(vec3(g.r * 1.2, g.g * 0.55, g.b * 1.35), vec3(1.0 - g.b, g.r, 1.0 - g.g), jump);
  } else if (uFilter > 2.5) {
    float pink = inkDots(uv, 0.26, g.g);
    float blue = inkDots(uv + 0.006, 1.31, g.r);
    o = vec3(0.98, 0.96, 0.9) * mix(vec3(1.0), vec3(1.0, 0.31, 0.47), pink) * mix(vec3(1.0), vec3(0.2, 0.36, 0.78), blue);
  } else if (uFilter > 1.5) {
    o = mix(vec3(0.17, 0.09, 0.42), vec3(1.0, 0.74, 0.36), smoothstep(0.08, 0.95, l));
  } else if (uFilter > 0.5) {
    o = mix(vec3(0.97, 0.95, 0.9), vec3(0.09, 0.09, 0.12), inkDots(uv, 0.78, l));
  }
  return o * o;
}
`

const DOTS = 25

/** Tap to run the next effect: halftone, duotone, riso, glitch. */
export const binkli: BuildToy = async (stage, tone) => {
  const object = new Group()
  const filter = { value: 0 }
  // `cells` is dots across one whole texture, so they stay round and one size.
  const filtered = <T extends Material>(material: T, cells: Vector2): T => {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uFilter = filter
      shader.uniforms.uCells = { value: cells }
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${FILTERS}`)
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = inkFilter(diffuseColor.rgb, vMapUv);')
    }
    return material
  }

  // A curled sheet from the app's landing page, with real stickers on top.
  const W = 2.75
  const H = 1.9
  const sheet = new PlaneGeometry(W, H, 48, 32)
  const pos = sheet.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / (W / 2)
    const y = pos.getY(i) / (H / 2)
    const curl = Math.max(0, x * 0.62 - y * 0.62 - 0.42)
    const lift = Math.max(0, -x * 0.6 + y * 0.5 - 0.5)
    pos.setZ(i, curl * curl * 1.5 + lift * lift * 1.3 + Math.sin(x * 2.6 + y) * 0.018)
  }
  sheet.computeVertexNormals()
  const art = stage.texture('/projects/binkli/cover.webp')
  art.repeat.set(0.735, 1)
  art.offset.set(0.13, 0)
  const paper = filtered(
    new MeshPhysicalMaterial({ map: art, roughness: 0.85, normalMap: paperGrain(3), side: DoubleSide }),
    new Vector2((W * DOTS) / 0.735, H * DOTS),
  )
  object.add(mesh(sheet, paper))

  const pieces = await Promise.all(
    [
      { id: 'pink-cat', size: 0.86, x: -0.98, y: -0.42, r: 0.16 },
      { id: 'dino', size: 0.84, x: 0.96, y: 0.62, r: -0.14 },
      { id: 'tomato', size: 0.62, x: -1.02, y: 0.6, r: -0.2 },
      { id: 'splat', size: 0.62, x: 0.88, y: -0.5, r: 0.22 },
    ].map(async ({ id, size, x, y, r }, i) => {
      const m = await cutout(stage, `/likes/stickers/${id}.webp`, size, {
        depth: 0.085,
        material: (map) => filtered(new MeshPhysicalMaterial({ map, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.2 }), new Vector2(size * DOTS * 1.06, size * DOTS * 1.06)),
      })
      m.position.set(x, y, 0.05)
      m.rotation.z = r
      object.add(m)
      return { m, z: new Spring(0, 130 - i * 12, 8), r }
    }),
  )

  // Pegged up to dry, with the inks it was printed from underneath.
  object.scale.setScalar(0.88)
  object.position.set(0, FLOOR + 1.72, 0)
  object.rotation.x = -0.05
  for (const x of [-0.98, 0.98]) object.add(box(0.09, 0.3, 0.1, 0.02, plastic(0xe9d3a3, { roughness: 0.8, clearcoat: 0 }), x, H / 2 + 0.02, 0.01))
  const set = new Group()
  const line = [[-2.35, 2.5, -0.05], [-0.86, 2.6, 0], [0.86, 2.6, 0], [2.35, 2.5, -0.05]].map(([x, y, z]) => new Vector3(x, y, z))
  const rope = stand(0, 0, 0, mesh(new TubeGeometry(new CatmullRomCurve3(line), 40, 0.014, 8), tone(-0.6)))
  for (const x of [-2.35, 2.35]) rope.add(drum(0.2, 0.08, tone(-0.14)).translateX(x), drum(0.045, 2.62, tone(-0.14)).translateX(x))
  set.add(fuse(rope))
  const inks = [0xff4f78, 0x335cc7, 0x17181d, 0xf6f1e4]
  inks.forEach((color, i) => {
    const wet = plastic(color, { roughness: 0.12, clearcoat: 1 })
    const tin = stand(
      [-1.55, -0.92, 1.62, 1.05][i],
      [0.7, 1.12, 0.62, 1.16][i],
      i,
      drum(0.27, 0.32, plastic(0xd9dbe0, { metalness: 0.75, roughness: 0.3 })),
      drum(0.235, 0.012, wet, 0.316),
      drum(0.275, 0.13, tone(0.55), 0.09),
    )
    set.add(fuse(tin))
  })
  // A brayer, left lying where it was used, and a stack of clean stock.
  const roller = new CylinderGeometry(0.13, 0.13, 0.62, 36)
  roller.rotateZ(Math.PI / 2)
  const trail = block(0.6, 0.006, 0.95, plastic(inks[0], { roughness: 0.2 }), 0.001)
  trail.position.z = -0.4
  set.add(
    stand(
      0.16,
      1.05,
      0.5,
      trail,
      mesh(roller, plastic(inks[0], { roughness: 0.15, clearcoat: 1 }), 0, 0.13, 0),
      box(0.76, 0.03, 0.03, 0.01, plastic(0xb9bec6, { metalness: 0.8, roughness: 0.3 }), 0, 0.13, 0),
      box(0.08, 0.08, 0.62, 0.035, tone(-0.75), 0, 0.17, 0.46),
    ),
  )
  const pile = stand(-1.55, -0.9, 0.2)
  for (let i = 0; i < 7; i++) {
    const sheetOf = box(1.15, 0.055, 0.85, 0.008, tone(i % 3 === 1 ? 0.35 : 0.72), 0, 0.03 + i * 0.058, 0)
    sheetOf.rotation.y = Math.sin(i * 2.4) * 0.09
    pile.add(sheetOf)
  }
  set.add(fuse(pile))
  let sway = 0
  const swing = new Spring(0, 30, 1.6)

  return {
    object,
    set,
    sound: 'paper',
    rest: [0.24, -0.34],
    tap() {
      filter.value = (filter.value + 1) % 5
      if (!stage.still) swing.velocity = 0.9
      if (!stage.still) pieces.forEach((p, i) => (p.z.velocity = 2 + i * 0.5))
    },
    tick(dt, life) {
      let moving = swing.step(dt)
      sway += dt * life
      object.rotation.x = -0.05 + swing.value * 0.5 + Math.sin(sway * 1.3) * 0.025
      for (const p of pieces) {
        if (p.z.step(dt)) moving = true
        p.m.position.z = 0.05 + Math.abs(p.z.value)
        p.m.rotation.z = p.r + p.z.value * 0.8
      }
      return moving
    },
  }
}
