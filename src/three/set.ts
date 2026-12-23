import { Color, CylinderGeometry, Group, type Material, Mesh, MeshStandardMaterial, type Object3D, PlaneGeometry, SphereGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { clamp } from '@/lib/spring'
import { mesh } from './make'

/** Everything on the bench stands on this height. */
export const FLOOR = -1.4

/** Matte paint in lighter and darker versions of a project's own colour: 0 is the colour itself, 1 white, -1 black. */
export type Tone = (mix?: number) => MeshStandardMaterial

export function tones(ground: string): Tone {
  const mixed = new Map<number, MeshStandardMaterial>()
  return (mix = 0) => {
    let material = mixed.get(mix)
    if (!material) {
      const color = new Color(ground)
      const { h, s, l } = color.getHSL({ h: 0, s: 0, l: 0 })
      // Shifting lightness alone keeps dark grounds from going grey.
      color.setHSL(h, mix > 0 ? s : s * 0.92, mix > 0 ? l + (1 - l) * mix : l * (1 + mix))
      material = new MeshStandardMaterial({ color, roughness: 0.92 })
      mixed.set(mix, material)
    }
    return material
  }
}

/** Groups parts around a point on the floor, so they can grow up out of it. */
export function stand(x: number, z: number, turn: number, ...parts: Object3D[]) {
  const g = new Group()
  g.position.set(x, FLOOR, z)
  g.rotation.y = turn
  if (parts.length) g.add(...parts)
  return g
}

/** A block whose origin is the middle of its underside. */
export const block = (w: number, h: number, d: number, material: Material, r = 0.03) =>
  mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, h / 2)), material, 0, h / 2, 0)

export const drum = (r: number, h: number, material: Material, y = 0, top = r) => mesh(new CylinderGeometry(top, r, h, 40), material, 0, y + h / 2, 0)

export const ball = (r: number, material: Material, x = 0, y = r, z = 0) => mesh(new SphereGeometry(r, 32, 24), material, x, y, z)

/** Something painted straight onto the floor. */
export function decal(w: number, d: number, material: Material, x = 0, z = 0, lift = 0.003) {
  const m = new Mesh(new PlaneGeometry(w, d), material)
  m.rotation.x = -Math.PI / 2
  m.position.set(x, lift, z)
  m.receiveShadow = true
  return m
}

/** Springy 0 to 1, for things popping up out of the floor. */
const pop = (t: number) => {
  const k = clamp(t, 0, 1) - 1
  return 1 + 2.4 * k * k * k + 1.4 * k * k
}

/** Raises the pieces of a set one after another. `t` runs 0 to 1. */
export function raise(set: Group, t: number) {
  const n = set.children.length
  set.children.forEach((piece, i) => {
    const start = (i / Math.max(1, n)) * 0.55
    const k = Math.max(0.0001, pop((t - start) / 0.45))
    piece.scale.set(k, k, k)
  })
}
