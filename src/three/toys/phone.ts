import { type Material, Group, type Texture } from 'three'
import { box, display, mesh, panel, plastic, slab } from '../make'
import { CylinderGeometry } from 'three'

export const PHONE = { w: 1, h: 2.1, d: 0.11, screenW: 0.92, screenH: 2.0 }

/** A generic handset with a live screen. Origin is the middle of the body. */
export function phone(screen: Texture, back: string | number) {
  const g = new Group()
  const metal = plastic(0x2a2a2d, { metalness: 0.85, roughness: 0.3 })
  g.add(slab(PHONE.w, PHONE.h, PHONE.d, 0.17, metal, 0.022))
  const glass = plastic(0x070708, { roughness: 0.1, clearcoat: 1 })
  g.add(panel(PHONE.w - 0.03, PHONE.h - 0.03, 0.155, glass, 0, 0, PHONE.d / 2 + 0.001))
  const lit: Material = display(screen)
  const face = panel(PHONE.screenW, PHONE.screenH, 0.125, lit, 0, 0, PHONE.d / 2 + 0.003)
  g.add(face)

  const rear = panel(PHONE.w - 0.05, PHONE.h - 0.05, 0.15, plastic(back, { roughness: 0.5 }), 0, 0, -PHONE.d / 2 - 0.001)
  rear.rotation.y = Math.PI
  g.add(rear)
  g.add(box(0.44, 0.44, 0.05, 0.1, plastic(back, { roughness: 0.25, clearcoat: 1 }), 0.2, 0.76, -PHONE.d / 2 - 0.015))
  const lens = new CylinderGeometry(0.085, 0.085, 0.05, 28)
  lens.rotateX(Math.PI / 2)
  for (const [x, y] of [[0.3, 0.86], [0.3, 0.66], [0.1, 0.76]]) g.add(mesh(lens, glass, x, y, -PHONE.d / 2 - 0.045))
  g.add(box(0.02, 0.24, 0.05, 0.01, metal, -PHONE.w / 2 - 0.004, 0.42, 0), box(0.02, 0.3, 0.05, 0.01, metal, PHONE.w / 2 + 0.004, 0.4, 0))
  return { group: g, face }
}
