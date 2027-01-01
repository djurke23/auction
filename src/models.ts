import { studio } from './artifacts'
import { variants } from './catalog'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const pi = Math.PI,
  gold = 0xf5a521,
  brass = 0xa15915,
  white = 0xfff4cf,
  black = 0x10131f,
  red = 0xcd1538,
  steel = 0xb3c6d7,
  blue = 0x2789ff,
  cyan = 0x56edff,
  green = 0x159967,
  purple = 0x642a91
type XYZ = [number, number, number]

// Local axes: +Y up, +Z toward the viewer. Bake each solid into colored triangles
// so even intricate pieces (watch links, chandelier crystals) take only a few draws.
export function createModel(name: string) {
  const solids: { mesh: T.Mesh; paint: T.Color }[] = []
  const add = (shape: T.BufferGeometry, color: number, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(shape, finish(color))
    mesh.position.set(x, y, z)
    solids.push({ mesh, paint: new T.Color(color) })
    return mesh
  }
  const metal = new T.MeshPhongMaterial({ vertexColors: true, shininess: 34, specular: 0xffeed6 })
  const matte = new T.MeshPhongMaterial({ vertexColors: true, shininess: 14, specular: 0x30303b })
  const glow = new T.MeshBasicMaterial({ vertexColors: true })
  const finish = (c: number) =>
    [gold, steel, brass, blue, 0xffd067].includes(c)
      ? metal
      : [cyan, 0xff4721, 0xf7ff85].includes(c)
        ? glow
        : matte
  const box = (c: number, x: number, y: number, z: number, w: number, h: number, d: number, r = 0.03) =>
    add(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z)
  const ball = (c: number, x: number, y: number, z: number, rx: number, ry = rx, rz = rx) => {
    const part = add(new T.SphereGeometry(1, 18, 12), c, x, y, z)
    part.scale.set(rx, ry, rz)
    return part
  }
  const drum = (c: number, x: number, y: number, z: number, r: number, h: number, base = r, sides = 28) =>
    add(new T.CylinderGeometry(r, base, h, sides), c, x, y, z)
  const ring = (c: number, x: number, y: number, z: number, r: number, t: number, horizontal = true) => {
    const mesh = add(new T.TorusGeometry(r, t, 8, 36), c, x, y, z)
    if (horizontal) mesh.rotation.x = pi / 2
    return mesh
  }
  const gem = (c: number, x: number, y: number, z: number, r: number, h = r) => {
    const o = add(new T.OctahedronGeometry(r), c, x, y, z)
    o.scale.y = h / r
    return o
  }
  const rod = (c: number, a: XYZ, b: XYZ, r: number, r2 = r) => {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b),
      center = start.clone().lerp(end, 0.5)
    const o = drum(c, center.x, center.y, center.z, r2, start.distanceTo(end), r, 12)
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), end.sub(start).normalize())
    return o
  }
  const tube = (c: number, r: number, ...points: XYZ[]) =>
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        points.length * 5,
        r,
        8,
      ),
      c,
    )
  const lathe = (c: number, ...profile: [number, number][]) =>
    add(
      new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        36,
      ),
      c,
    )
  const around = (n: number, r: number, fn: (x: number, z: number, a: number, i: number) => void) => {
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * pi) / n
      fn(Math.sin(a) * r, Math.cos(a) * r, a, i)
    }
  }
  const sides = [-1, 1]
  switch (name) {
    case 'Diamond Crown':
      lathe(gold, [0.7, -0.45], [0.81, -0.45], [0.88, -0.04], [0.77, 0], [0.7, -0.45])
      drum(0x791338, 0, -0.2, 0, 0.769, 0.36, 0.73)
      for (const y of [-0.44, -0.32, -0.04])
        ring(y === -0.32 ? brass : gold, 0, y, 0, 0.816 + (y + 0.44) * 0.15, 0.046)
      around(10, 0.856, (x, z, a, i) => {
        const tall = i % 2 === 0
        const tip: XYZ = [x * 1.18, tall ? 0.62 : 0.36, z * 1.18]
        const peak = drum(gold, x * 1.07, tall ? 0.23 : 0.125, z * 1.07, 0.008, tall ? 0.74 : 0.57, 0.307, 4)
        peak.rotation.y = a
        ball(gold, ...tip, 0.082)
        gem(tall ? blue : red, x * 1.32, 0.078, z * 1.32, 0.151, 0.218).rotation.y = a
        ball(white, x, -0.21, z, 0.061)
      })
      break
    case 'Pocket Watch':
    case 'Vintage Rolex': {
      const pocket = name === 'Pocket Watch',
        caseColor = pocket ? gold : steel
      if (pocket) {
        ring(gold, 0, 1.02, 0, 0.22, 0.048, false)
        drum(brass, 0, 0.85, 0, 0.107, 0.24)
        drum(gold, 0, 0.922, 0, 0.14, 0.09)
        tube(
          brass,
          0.039,
          [-0.15, 1.18, 0],
          [-0.76, 1, 0],
          [-1.02, 0.32, 0],
          [-0.97, -0.58, 0.05],
          [-0.64, -0.87, 0],
        )
      } else {
        for (let i = 0; i < 26; i++) {
          const a = (i * pi) / 13,
            y = Math.sin(a) * 1.23,
            z = Math.cos(a) * 0.73 - 0.68
          if (z > -0.2 && Math.abs(y) < 0.7) continue
          for (const j of [-1, 0, 1])
            box(j === 0 ? gold : steel, j * 0.255, y, z, 0.246, 0.258, 0.16).rotation.x = -Math.atan2(
              0.73 * Math.sin(a),
              1.23 * Math.cos(a),
            )
        }
        rod(gold, [0.69, 0, 0], [0.89, 0, 0], 0.095)
      }
      drum(caseColor, 0, 0, 0, 0.777, 0.29).rotation.x = pi / 2
      drum(pocket ? white : 0x07564d, 0, 0, 0.153, 0.677, 0.038).rotation.x = pi / 2
      ring(gold, 0, 0, 0.15, 0.703, 0.065, false)
      ring(brass, 0, 0, -0.145, 0.593, 0.036, false)
      around(12, 0.553, (x, y, a) => {
        box(pocket ? black : gold, x, y, 0.185, 0.045, 0.136, 0.033, 0.008).rotation.z = -a
      })
      rod(black, [0, 0, 0.22], [-0.313, 0.224, 0.22], 0.046)
      rod(pocket ? black : gold, [0, 0, 0.217], [0.365, 0.276, 0.217], 0.031)
      rod(red, [0, 0, 0.239], [0.19, -0.459, 0.239], 0.013)
      ball(gold, 0, 0, 0.25, 0.07)
      break
    }
    case 'Stack of Bricks':
      for (let j = 0; j < 3; j++)
        for (const dir of sides) {
          const x = j % 2 ? dir * 0.39 : 0,
            z = j % 2 ? 0 : dir * 0.39
          box([0x9d3521, 0xc3441c, 0xdd5c32][j], x, j * 0.37, z, 1.53, 0.355, 0.748, 0.047).rotation.y =
            (j * pi) / 2
          if (j === 2)
            for (let k = -2; k <= 2; k++) drum(0x651e0b, k * 0.254, 0.919, z, 0.092, 0.013, 0.096, 8)
          for (let i = 0; i < 9; i++) {
            const p = Math.sin(i * 14 + j * 3) * 0.661
            ball(
              0x79240e,
              j % 2 ? x + dir * 0.374 : p,
              j * 0.37 + 0.126 * Math.cos(i * 7),
              j % 2 ? p : z + dir * 0.374,
              0.011 + i * 0.002,
            )
          }
        }
      break
    case 'Live Bomb':
      ball(0x242335, 0, -0.15, 0, 0.807)
      drum(black, 0, 0.619, 0, 0.26, 0.24, 0.301)
      ring(brass, 0, 0.728, 0, 0.24, 0.046)
      tube(0xd28944, 0.055, [0, 0.73, 0], [0.06, 1, 0.02], [0.29, 1.13, 0.02], [0.55, 1.06, 0.05])
      gem(0xff4721, 0.56, 1.06, 0.05, 0.196, 0.27)
      ball(0xf7ff85, 0.56, 1.1, 0.11, 0.116)
      around(9, 0.16, (x, y) =>
        rod(gold, [0.56 + x, 1.1 + y, 0.09], [0.56 + 2 * x, 1.1 + 2 * y, 0.09], 0.035, 0.001),
      )
      ring(0x4d4755, 0, 0.098, 0, 0.775, 0.026)
      for (const d of sides) {
        ball(white, 0, -0.15, d * 0.763, 0.312, 0.266, 0.065)
        box(white, 0, -0.38, d * 0.769, 0.324, 0.163, 0.05)
        for (const e of sides) ball(black, e * 0.117, -0.157, d * 0.828, 0.079, 0.092, 0.023)
      }
      break
    case 'Angry Raccoon':
      ball(0x69616b, 0, 0, 0, 0.81, 0.638, 0.62)
      for (const d of sides) {
        drum(0x5b535d, d * 0.57, 0.541, 0, 0.048, 0.617, 0.344, 6).rotation.z = -d * 0.38
        drum(0xe69c90, d * 0.615, 0.584, 0.15, 0.02, 0.39, 0.186, 6).rotation.z = -d * 0.38
        for (let i = 0; i < 4; i++)
          rod(
            i === 0 ? 0x554953 : 0xc0b3ac,
            [0.56 * d, 0.18 - i * 0.157, 0.08],
            [d * (0.93 - i * 0.041), 0.19 - i * 0.212, 0.01],
            0.215,
            0,
          )
        ball(0xffeed8, d * 0.37, -0.142, 0.338, 0.44, 0.323, 0.248)
        ball(black, d * 0.344, 0.03, 0.491, 0.391, 0.232, 0.145).rotation.z = d * 0.32
        ball(0xffae20, d * 0.31, 0.024, 0.619, 0.125, 0.099, 0.052)
        ball(black, d * 0.303, 0.026, 0.66, 0.069, 0.079, 0.026)
        ball(white, d * 0.288, 0.05, 0.681, 0.025)
        rod(white, [d * 0.075, 0.105, 0.648], [d * 0.61, 0.384, 0.418], 0.066, 0.089)
        ball(white, d * 0.106, -0.218, 0.597, 0.174, 0.119, 0.126)
        rod(white, [d * 0.144, -0.281, 0.647], [d * 0.127, -0.409, 0.653], 0.046, 0.001)
      }
      ball(black, 0, -0.342, 0.515, 0.218, 0.146, 0.09)
      ball(red, 0, -0.396, 0.587, 0.093, 0.053, 0.029)
      ball(black, 0, -0.147, 0.713, 0.144, 0.09, 0.093)
      break
    case 'Empty Air':
      for (let j = 0; j < 3; j++) {
        const path: XYZ[] = []
        for (let i = 0; i < 16; i++) {
          const a = i * 0.43 + j * 2.5,
            r = (0.85 - 0.035 * i) * (j === 1 ? 1.26 : 1)
          path.push([Math.sin(a) * r, j * 0.38 + i * 0.032, Math.cos(a) * r])
        }
        tube(j === 1 ? cyan : 0x72beea, 0.052, ...path)
        ball(white, ...path[15], 0.081)
        const [x, y, z] = path[3]
        ball(0x83cc35, x, y, z, 0.182, 0.037, 0.096).rotation.z = j - 0.4
      }
      break
    case 'Gold Bar': {
      const geo = new RoundedBoxGeometry(1.96, 0.589, 1.08, 2, 0.048)
      const pos = geo.getAttribute('position')
      for (let i = 0; i < pos.count; i++) {
        const taper = 1 - pos.getY(i) * 0.34
        pos.setXYZ(i, pos.getX(i) * taper, pos.getY(i), pos.getZ(i) * taper)
      }
      geo.computeVertexNormals()
      add(geo, gold)
      for (const d of sides) {
        box(0xffd067, 0, 0.298, d * 0.37, 1.47, 0.014, 0.027, 0.005)
        box(0xffd067, d * 0.73, 0.298, 0, 0.027, 0.014, 0.75, 0.005)
      }
      for (const x of [-0.3, 0, 0.3]) {
        ring(brass, x, 0.297, 0, 0.095, 0.022)
        box(brass, x + 0.09, 0.299, -0.083, 0.034, 0.016, 0.17, 0.007)
      }
      box(0xffd067, 0, -0.036, 0.551, 1.49, 0.032, 0.015)
      break
    }
    case 'Cursed Doll':
      ball(0xe9b981, 0, 0.415, 0, 0.54, 0.47, 0.47)
      ball(0x68211e, 0, 0.561, -0.086, 0.58, 0.476, 0.469)
      drum(0x9e0b26, 0, -0.284, 0, 0.182, 0.66, 0.451)
      ring(white, 0, -0.592, 0, 0.441, 0.039)
      for (const d of sides) {
        ball(0x76291c, d * 0.586, 0.43, 0, 0.203, 0.36, 0.234).rotation.z = d * 0.4
        ball(red, d * 0.458, 0.683, 0.108, 0.15, 0.094, 0.17)
        ball(0x792416, d * 0.209, 0.768, 0.212, 0.325, 0.145, 0.205).rotation.z = d * 0.38
        ball(black, d * 0.204, 0.46, 0.445, 0.116, 0.116, 0.049)
        for (const s of sides)
          rod(
            0xff4721,
            [d * 0.204 - 0.048, 0.46 + s * 0.05, 0.49],
            [d * 0.204 + 0.048, 0.46 - s * 0.05, 0.49],
            0.012,
          )
        rod(0xf5c290, [d * 0.18, -0.116, 0], [d * 0.514, -0.45, 0], 0.105)
        ball(0xffd29a, d * 0.514, -0.45, 0, 0.123)
        rod(white, [d * 0.18, -0.59, 0], [d * 0.2, -0.84, 0], 0.109)
        ball(black, d * 0.2, -0.875, 0.053, 0.139, 0.105, 0.184)
      }
      tube(black, 0.016, [-0.161, 0.254, 0.412], [0, 0.21, 0.43], [0.161, 0.254, 0.412])
      for (const x of [-0.093, 0, 0.093]) rod(black, [x, 0.182, 0.431], [x, 0.264, 0.439], 0.01)
      break
    case 'Toxic Barrel':
      drum(0x40833d, 0, 0, 0, 0.634, 1.58)
      for (const y of [-0.76, -0.36, 0.36, 0.76]) ring(0x324d32, 0, y, 0, 0.638, 0.046)
      drum(0xa2e71d, 0, 0.795, 0, 0.581, 0.016)
      for (const d of sides) {
        drum(0xffcf1c, 0, 0, d * 0.644, 0.339, 0.045).rotation.x = pi / 2
        for (let i = 0; i < 3; i++) {
          const a = (i * 2 * pi) / 3
          const hazard = new T.RingGeometry(0.089, 0.279, 14, 1, a + 0.014, 1.024)
          const piece = add(hazard, black, 0, 0, d * 0.672)
          if (d < 0) piece.rotation.y = pi
        }
        ball(black, 0, 0, d * 0.675, 0.055)
        for (let j = 0; j < 3; j++)
          ball(0xacef22, d * (0.22 - j * 0.135), 0.776 - j * 0.051, d * 0.637, 0.088, 0.182 + j * 0.05, 0.066)
      }
      break
    case 'Moldy Cheese': {
      const shape = new T.Shape()
      shape.moveTo(-0.94, -0.01)
      shape.lineTo(0.658, -0.69)
      shape.quadraticCurveTo(1.15, 0, 0.658, 0.69)
      shape.closePath()
      const slice = new T.ExtrudeGeometry(shape, {
        depth: 0.759,
        bevelThickness: 0.034,
        bevelSize: 0.032,
        bevelSegments: 2,
      })
      add(slice, 0xffba16, 0, 0.38, 0).rotation.x = pi / 2
      for (const d of sides) {
        for (const [x, y, r] of [
          [-0.51, 0.11, 0.104],
          [0.05, -0.145, 0.147],
          [0.39, 0.154, 0.077],
        ]) {
          ball(0xb35a06, x, y, d * (x + 0.94) * 0.423, r, r, r * 0.74)
          ball(0x72952c, x + 0.106, y + 0.026, d * (x + 1.18) * 0.424, 0.068)
        }
      }
      for (const [x, z] of [
        [-0.4, 0],
        [0.13, 0.184],
        [0.54, -0.25],
        [0.6, 0.24],
      ]) {
        drum(0xca7008, x, 0.421, z, 0.122, 0.012)
        ring(0xffce38, x, 0.426, z, 0.121, 0.021)
      }
      for (let i = 0; i < 10; i++)
        ball(0x719c35, 0.37 + Math.sin(i) * 0.1, 0.418, Math.cos(i * 4) * 0.139, 0.054)
      break
    }
    case 'Mystery Cash Bag':
      lathe(
        0xad7134,
        [0, -0.83],
        [0.52, -0.82],
        [0.716, -0.61],
        [0.715, -0.22],
        [0.601, 0.113],
        [0.29, 0.535],
        [0.434, 0.826],
        [0.35, 0.89],
        [0.2, 0.59],
        [0, 0.53],
      )
      for (const y of [0.46, 0.521, 0.58]) ring(gold, 0, y, 0, 0.325, 0.045)
      for (const d of sides) {
        const cash = box(0x52bb77, d * 0.17, 0.87, 0, 0.319, 0.49, 0.066)
        cash.rotation.z = -d * 0.48
        ball(0x0e7740, d * 0.196, 0.921, 0.046, 0.068, 0.068, 0.01)
        const sign: XYZ[] = [
          [0.15, 0.12, d * 0.643],
          [-0.12, 0.103, d * 0.66],
          [-0.16, -0.037, d * 0.666],
          [0.141, -0.25, d * 0.701],
          [0.134, -0.383, d * 0.709],
          [-0.134, -0.42, d * 0.709],
        ]
        tube(white, 0.048, ...sign)
        rod(white, [0, 0.216, d * 0.604], [0, -0.525, d * 0.721], 0.029)
      }
      break
    case 'Broken TV':
    case 'Arcade Machine': {
      const arcade = name === 'Arcade Machine'
      if (arcade) {
        box(purple, 0, -0.672, 0, 1.2, 1, 0.915)
        box(black, 0, 0.285, 0, 1.127, 1.06, 0.861)
        box(0xa54bee, 0, 0.921, 0, 1.24, 0.255, 1.13)
        box(black, 0, -0.197, 0.34, 1.243, 0.162, 0.83)
        box(black, 0, -0.741, 0.458, 0.49, 0.46, 0.054)
        box(red, 0, -0.632, 0.497, 0.272, 0.073, 0.03)
        box(black, 0, -1.16, 0, 1.26, 0.138, 0.973)
        for (const d of sides) {
          box(purple, d * 0.56, 0.29, 0, 0.108, 1, 0.98)
          box(cyan, d * 0.607, 0.223, 0.232, 0.039, 1.41, 0.043).rotation.x = -0.33
          box(0xff42b4, d * 0.604, -0.579, -0.062, 0.039, 0.89, 0.12).rotation.x = 0.4
          drum(d < 0 ? red : cyan, 0.271 + d * 0.118, -0.112, 0.548, 0.076, 0.06)
        }
        for (let j = 0; j < 6; j++)
          box(j % 2 ? cyan : 0xffea74, (j - 2.5) * 0.144, 0.932, 0.57, 0.099, 0.142, 0.03, 0.003).rotation.z =
            -0.4
        rod(steel, [-0.268, -0.113, 0.591], [-0.293, 0.073, 0.591], 0.022)
        ball(red, -0.293, 0.11, 0.591, 0.084)
        box(0x091a35, 0, 0.326, 0.428, 0.96, 0.691, 0.071, 0.034)
        for (let i = 0; i < 12; i++)
          box(
            i < 6 ? cyan : red,
            ((i % 6) - 2.5) * 0.128,
            i < 6 ? 0.53 : 0.407,
            0.469,
            0.09,
            0.058,
            0.012,
            0.001,
          )
        gem(0xffe781, 0, 0.146, 0.471, 0.075)
      } else {
        box(0x794029, 0, 0, 0, 1.84, 1.24, 0.94, 0.132)
        box(black, -0.138, 0, 0.481, 1.39, 1.091, 0.113, 0.05)
        box(0x34435c, -0.138, 0, 0.505, 1.236, 0.925, 0.141, 0.07)
        box(black, 0, 0, -0.47, 1.16, 0.88, 0.359, 0.122)
        for (let j = -3; j <= 3; j++) box(0x3e3943, 0, j * 0.082, -0.653, 0.857, 0.026, 0.013)
        tube(
          white,
          0.018,
          [0.18, 0.46, 0.584],
          [-0.159, 0.124, 0.584],
          [0.064, 0.064, 0.584],
          [-0.33, -0.431, 0.584],
        )
        rod(steel, [-0.159, 0.124, 0.584], [-0.583, 0.254, 0.584], 0.016, 0.001)
        for (const d of sides) {
          rod(steel, [0, 0.52, 0], [d * 0.563, 1.073, 0], 0.024)
          ball(black, d * 0.563, 1.073, 0, 0.051)
          drum(steel, 0.71, 0.21 + d * 0.142, 0.518, 0.102, 0.117).rotation.x = pi / 2
          box(black, 0.58 * d, -0.663, 0, 0.14, 0.163, 0.64)
        }
        for (let i = 0; i < 5; i++) box(black, 0.71, -0.167 - i * 0.063, 0.478, 0.196, 0.028, 0.039)
      }
      break
    }
    case 'Silver Chalice':
      lathe(
        steel,
        [0, -0.924],
        [0.56, -0.924],
        [0.555, -0.842],
        [0.178, -0.733],
        [0.088, -0.644],
        [0.095, -0.226],
        [0.38, -0.13],
        [0.55, 0.05],
        [0.592, 0.545],
        [0.725, 0.803],
        [0.66, 0.803],
        [0.557, 0.56],
        [0.48, 0.067],
        [0.309, -0.066],
        [0, -0.12],
      )
      ring(gold, 0, 0.8, 0, 0.702, 0.046)
      ring(gold, 0, 0.291, 0, 0.583, 0.029)
      ring(gold, 0, -0.877, 0, 0.553, 0.032)
      ball(gold, 0, -0.502, 0, 0.146)
      around(8, 0.589, (x, z) => gem(blue, x, 0.29, z, 0.098, 0.158))
      break
    case 'Tin of Nails':
      drum(0x496476, 0, -0.216, 0, 0.594, 1.084)
      for (const y of [-0.73, -0.61, -0.496, 0.191, 0.317]) ring(steel, 0, y, 0, 0.594, 0.031)
      drum(black, 0, 0.337, 0, 0.562, 0.013)
      for (let i = 0; i < 14; i++) {
        const x = Math.sin(i * 2.4),
          z = Math.cos(i * 2.4),
          r = 0.329 + (i % 3) * 0.19
        const tip: XYZ = [x * r, 0.65 + (i % 4) * 0.131, z * r]
        rod(steel, [x * 0.18, -0.15, z * 0.18], tip, 0.033)
        drum(steel, ...tip, 0.096, 0.056).rotation.z = -x * r * 0.51
      }
      box(0xe6b14c, 0, -0.143, 0.59, 0.49, 0.464, 0.057)
      for (const d of sides) box(black, 0, -0.143, 0.623, 0.043, 0.379, 0.017).rotation.z = d * 0.66
      break
    case 'Rare Cognac':
      lathe(
        0x98340c,
        [0, -0.977],
        [0.486, -0.977],
        [0.684, -0.694],
        [0.714, -0.329],
        [0.612, 0.02],
        [0.27, 0.303],
        [0.156, 0.436],
        [0.15, 0.854],
        [0, 0.854],
      )
      for (const y of [0.42, 0.712, 0.817]) ring(gold, 0, y, 0, 0.175, 0.04)
      ring(brass, 0, -0.944, 0, 0.504, 0.035)
      gem(steel, 0, 1, 0, 0.313, 0.205)
      for (const d of sides) {
        ball(gold, 0, -0.33, d * 0.67, 0.362, 0.368, 0.089)
        ball(0x702009, 0, -0.33, d * 0.693, 0.314, 0.309, 0.079)
        gem(gold, 0, -0.33, d * 0.774, 0.143, 0.238)
        for (let i = -2; i <= 2; i++)
          rod(gold, [0.47 * d, -0.736, i * 0.104], [0.602 * d, -0.236, i * 0.104], 0.011)
      }
      break
    case 'Velvet Fur Coat':
      drum(0x49214e, 0, -0.13, 0, 0.461, 1.618, 0.686, 18).scale.z = 0.68
      for (const d of sides) {
        rod(purple, [d * 0.373, 0.556, 0], [d * 0.783, -0.489, 0.088], 0.227, 0.187)
        for (let i = 0; i <= 7; i++) {
          const a = (i * pi) / 7
          ball(
            0xedd4a5,
            d * (0.061 + 0.385 * Math.sin(a)),
            0.34 + 0.487 * Math.cos(a),
            -0.246 * Math.cos(a) + 0.137,
            0.165,
            0.181,
            0.159,
          )
        }
        ball(0xf4dfb0, d * 0.774, -0.47, 0.073, 0.224, 0.15, 0.205)
        for (let i = 0; i < 6; i++) ball(gold, d * 0.085, 0.08 - 0.167 * i, 0.356 + i * 0.018, 0.035)
      }
      around(18, 0.594, (x, z) => ball(0xe1c292, x, -0.906, z * 0.66, 0.14, 0.098, 0.106))
      break
    case 'Crystal Chandelier':
      drum(gold, 0, 0.48, 0, 0.036, 1.05)
      ring(gold, 0, 1, 0, 0.116, 0.032, false)
      drum(brass, 0, 0.31, 0, 0.186, 0.49, 0.101)
      ball(gold, 0, -0.13, 0, 0.301, 0.211, 0.301)
      ring(gold, 0, -0.312, 0, 0.47, 0.039)
      gem(cyan, 0, -0.616, 0, 0.186, 0.401)
      around(8, 0.828, (x, z) => {
        tube(gold, 0.039, [0, 0.016, 0], [0.59 * x, -0.144, 0.59 * z], [x, 0.029, z], [x, 0.215, z])
        drum(gold, x, 0.231, z, 0.123, 0.137, 0.065)
        drum(white, x, 0.389, z, 0.053, 0.21)
        gem(0xf7ff85, x, 0.559, z, 0.078, 0.162)
        for (let i = 0; i < 6; i++) {
          const a = 0.185 + 0.146 * i
          ball(steel, x * a, 0.65 - a + 0.38 * a * a, z * a, 0.045)
        }
        rod(gold, [x, 0.2, z], [x, -0.182, z], 0.014)
        gem(0xbbedff, x, -0.318, z, 0.089, 0.176)
        gem(0xc5e6ff, x * 0.562, -0.5, z * 0.562, 0.108, 0.214)
      })
      break
    case 'Lucky Cat':
      drum(red, 0, -0.98, 0, 0.81, 0.12, 0.85)
      ring(gold, 0, -0.93, 0, 0.81, 0.035)
      ball(gold, 0, -0.39, 0, 0.62, 0.71, 0.5)
      ball(white, 0, -0.44, 0.19, 0.48, 0.56, 0.39)
      ball(gold, 0, 0.41, 0, 0.79, 0.61, 0.59)
      for (const d of sides) {
        drum(gold, d * 0.51, 0.88, 0, 0.025, 0.68, 0.34, 4).rotation.z = -d * 0.33
        drum(red, d * 0.53, 0.9, 0.135, 0.01, 0.42, 0.198, 4).rotation.z = -d * 0.33
        ball(white, d * 0.135, 0.29, 0.538, 0.21, 0.141, 0.068)
        tube(black, 0.032, [d * 0.14, 0.47, 0.554], [d * 0.258, 0.538, 0.552], [d * 0.38, 0.45, 0.522])
        ball(0xee5154, d * 0.47, 0.333, 0.472, 0.104, 0.045, 0.028)
        for (let i = 0; i < 3; i++)
          rod(brass, [d * 0.48, 0.284 - 0.048 * i, 0.442], [d * 0.62, 0.31 - 0.079 * i, 0.345], 0.015)
        ball(gold, d * 0.394, -0.813, 0.26, 0.26, 0.16, 0.26)
      }
      ball(red, 0, 0.339, 0.614, 0.071, 0.042, 0.04)
      ring(red, 0, 0.002, 0, 0.518, 0.072)
      ball(gold, 0, -0.088, 0.594, 0.114)
      ball(black, 0, -0.119, 0.703, 0.027)
      tube(gold, 0.17, [-0.4, -0.55, 0], [-0.712, -0.343, 0.12], [-0.845, 0.165, 0.206])
      ball(gold, -0.845, 0.2, 0.21, 0.212, 0.25, 0.209)
      ball(0xf39079, -0.845, 0.165, 0.403, 0.093, 0.086, 0.03)
      for (let i = -1; i <= 1; i++)
        ball(0xf39079, -0.845 + 0.098 * i, 0.29 - 0.025 * Math.abs(i), 0.379, 0.04)
      ball(gold, 0.54, -0.32, 0.261, 0.205, 0.37, 0.19).rotation.z = -0.49
      rod(gold, [0.175, -0.5, 0.5], [0.175, -0.5, 0.705], 0.321)
      ring(brass, 0.175, -0.5, 0.712, 0.266, 0.02, false)
      gem(red, 0.175, -0.5, 0.72, 0.136, 0.2)
      tube(gold, 0.093, [0, -0.66, -0.32], [0.48, -0.429, -0.62], [0.205, -0.18, -0.579])
      break
    case 'Glitch Bot':
      box(0x1a929f, 0, 0.44, 0, 1.44, 0.75, 0.772, 0.14)
      box(steel, 0, 0.44, 0.388, 1.253, 0.56, 0.095, 0.074)
      box(black, 0, 0.44, 0.442, 1.18, 0.491, 0.113, 0.06)
      rod(steel, [0, 0.8, 0], [0, 1.1, 0], 0.037)
      ball(0xff4721, 0, 1.13, 0, 0.109)
      drum(black, 0, 0.01, 0, 0.243, 0.23)
      box(0x277c8c, 0, -0.382, 0, 1.04, 0.69, 0.658, 0.115)
      box(steel, 0, -0.38, 0.333, 0.782, 0.44, 0.071)
      for (const d of sides) {
        box(0xff4721, -0.273, 0.445, 0.514, 0.252, 0.061, 0.045).rotation.z = d * 0.76
        rod(brass, [d * 0.7, 0.46, 0], [d * 0.815, 0.46, 0], 0.194)
        ball(red, d * 0.825, 0.46, 0, 0.068, 0.139, 0.139)
        ball(brass, d * 0.56, -0.231, 0, 0.16)
        for (let i = 0; i < 5; i++)
          drum(i % 2 ? black : steel, d * (0.65 + 0.03 * i), -0.207 - i * 0.078, 0.011, 0.134, 0.093)
        ring(brass, d * 0.787, -0.66, 0.01, 0.133, 0.06, false)
        box(steel, d * 0.294, -0.787, 0, 0.219, 0.31, 0.302)
        box(red, d * 0.294, -0.977, 0.057, 0.435, 0.237, 0.519, 0.079)
        box(black, d * 0.294, -1.111, 0.057, 0.449, 0.083, 0.536)
      }
      ring(cyan, 0.266, 0.442, 0.513, 0.113, 0.034, false)
      for (let i = 0; i < 4; i++) box(black, -0.174, -0.244 - i * 0.084, 0.376, 0.302, 0.041, 0.03)
      ball(0xff4721, 0.173, -0.359, 0.379, 0.087)
      ball(0xf7ff85, 0.305, -0.359, 0.379, 0.034)
      for (let i = 0; i < 6; i++) box(black, -0.39 + 0.157 * i, 0.433, -0.389, 0.063, 0.267, 0.036)
      tube(
        red,
        0.038,
        [-0.236, -0.323, -0.312],
        [-0.21, -0.16, -0.521],
        [0.117, -0.19, -0.513],
        [0.225, -0.383, -0.323],
      )
      break
    default: {
      const artifact = studio.get(name)
      if (artifact !== undefined) {
        const c = [brass, gold, red, white, purple][Math.floor(artifact / 10)]
        const disk = (color: number, x: number, y: number, z: number, r: number) =>
          (drum(color, x, y, z, r, 0.12).rotation.x = pi / 2)
        const loop = (x: number, y: number, r: number) => ring(c, x, y, 0, r, 0.082, false)
        const block = (w: number, h: number, d: number, y = 0) => box(c, 0, y, 0, w, h, d)
        const column = () => {
          drum(c, 0, -0.63, 0, 0.51, 0.15)
          drum(c, 0, -0.19, 0, 0.11, 0.84)
        }
        const panel = () => {
          block(1.16, 1.58, 0.79)
          box(black, 0, 0.28, 0.4, 0.96, 0.74, 0.06)
          box(cyan, 0, 0.28, 0.44, 0.79, 0.53, 0.03)
        }
        const wheels = () => {
          for (const x of sides)
            for (const d of sides) drum(black, 0.48 * x, -0.36, 0.46 * d, 0.31, 0.22).rotation.x = pi / 2
        }
        const antenna = () => {
          rod(steel, [0, 0.26, 0], [0.24, 0.9, 0], 0.035)
          ball(red, 0.24, 0.9, 0, 0.095)
        }
        const eyes = () => {
          for (const d of sides) ball(black, d * 0.2, 0.15, 0.43, 0.09, 0.07, 0.052)
        }
        switch (artifact) {
          case 0:
            block(0.15, 1.45, 0.14)
            box(steel, 0, 0.56, 0, 1.26, 0.4, 0.42)
            for (const d of sides) box(black, d * 0.6, 0.56, 0, 0.12, 0.48, 0.48)
            break
          case 1:
            block(0.26, 1.4, 0.23)
            box(steel, 0.12, 0.72, 0, 0.64, 0.21, 0.28)
            box(steel, 0.12, 0.37, 0, 0.64, 0.14, 0.27)
            box(black, -0.1, 0.55, 0, 0.24, 0.26, 0.28)
            break
          case 2:
            box(steel, 0.1, 0, 0, 1.6, 0.44, 0.09)
            box(brass, -0.89, 0, 0, 0.22, 0.56, 0.28)
            loop(-0.85, 0, 0.29)
            for (let k = 0; k < 10; k++)
              add(new T.ConeGeometry(0.09, 0.2, 4), steel, -0.56 + k * 0.15, -0.31, 0).rotation.z = pi
            break
          case 3:
            box(red, 0, 0.26, 0, 1.05, 0.55, 0.55)
            box(black, -0.2, -0.27, 0, 0.3, 0.81, 0.38).rotation.z = -0.21
            rod(steel, [0.51, 0.26, 0], [1.04, 0.26, 0], 0.13, 0.015)
            break
          case 4:
            ball(gold, 0, 0, 0, 0.68, 0.57, 0.68)
            box(gold, 0, -0.16, 0.28, 1.42, 0.1, 1.24)
            box(brass, 0, 0.46, 0, 0.14, 0.34, 0.64)
            break
          case 5:
            for (const d of sides) drum(black, 0, 0.52 * d, 0, 0.68, 0.11)
            for (let k = 0; k < 11; k++) ring(brass, 0, k * 0.087 - 0.44, 0, 0.46, 0.056)
            break
          case 6:
            block(1.6, 0.87, 0.87)
            for (let k = 0; k < 3; k++) box(steel, 0, 0.24 * k - 0.27, 0.45, 1.36, 0.09, 0.04)
            loop(0, 0.48, 0.22)
            break
          case 7:
            disk(steel, 0, 0, 0, 0.72)
            disk(white, 0, 0, 0.09, 0.63)
            rod(red, [0, 0, 0.18], [0.28, 0.44, 0.18], 0.043)
            drum(brass, 0, -0.75, 0, 0.17, 0.22)
            break
          case 8:
            box(steel, 0, 0.35, 0, 1.3, 0.29, 0.64)
            block(0.47, 0.81, 0.53, -0.17)
            block(1, 0.2, 0.74, -0.6)
            rod(steel, [0.6, 0.35, 0], [1.14, 0.35, 0], 0.19, 0.01)
            break
          case 9:
            drum(red, 0, 0, 0, 0.62, 0.76)
            rod(brass, [0, 0.38, 0], [0.76, 0.94, 0], 0.14, 0.04)
            loop(-0.55, 0.16, 0.38)
            break
          case 10:
            disk(c, 0, 0.26, 0, 0.53)
            around(12, 0.74, (x, z) => gem(gold, x, z + 0.26, 0, 0.115))
            column()
            eyes()
            break
          case 11:
            ball(green, 0, 0, 0, 0.58, 0.74, 0.58)
            drum(green, 0, 0.73, 0, 0.32, 0.36, 0.2)
            for (const d of sides) loop(0.54 * d, 0.28, 0.27)
            drum(c, 0, -0.68, 0, 0.32, 0.14)
            break
          case 12:
            drum(gold, 0, 0, 0, 0.3, 1, 0.69)
            ring(brass, 0, -0.47, 0, 0.67, 0.07)
            ball(black, 0, -0.58, 0, 0.18)
            loop(0, 0.56, 0.14)
            break
          case 13:
            ball(red, 0, 0, 0, 0.54, 0.8, 0.44)
            eyes()
            gem(gold, 0, -0.06, 0.43, 0.15, 0.23)
            for (const d of sides) rod(c, [d * 0.33, 0.45, 0], [d * 0.63, 1, 0], 0.2, 0.015)
            break
          case 14:
            box(steel, 0, 0, 0, 1.08, 1.56, 0.32, 0.14)
            for (let i = 0; i < 6; i++) box(black, 0, i * 0.21 - 0.5, 0.169, i % 2 ? 0.65 : 0.84, 0.06, 0.04)
            break
          case 15:
            ball(c, 0, 0.12, 0, 0.48, 0.61, 0.47)
            eyes()
            for (const d of sides) box(blue, d * 0.46, 0.12, 0, 0.3, 1.12, 0.61).rotation.z = d * 0.23
            drum(c, 0, -0.55, 0, 0.71, 0.21)
            gem(blue, 0, 0.59, 0.36, 0.17)
            break
          case 16:
            ball(green, 0, 0, 0, 0.56, 0.78, 0.41)
            for (const d of sides)
              for (let i = -1; i <= 1; i++)
                rod(c, [0.2 * d, 0.27 * i, 0], [0.85 * d, 0.51 * i, 0], 0.087, 0.032)
            ball(c, 0, 0.71, 0, 0.28)
            break
          case 17:
            column()
            drum(gold, 0, 0.4, 0, 0.55, 0.65, 0.14)
            ring(red, 0, 0.71, 0, 0.5, 0.04)
            break
          case 18:
            disk(c, 0, 0, 0, 0.76)
            ring(brass, 0, 0, 0.09, 0.61, 0.06, false)
            gem(gold, 0, 0, 0.14, 0.32, 0.45)
            break
          case 19:
            add(new T.ConeGeometry(0.98, 1.32, 4), cyan)
            box(gold, 0, -0.62, 0, 1.44, 0.12, 1.44)
            add(new T.ConeGeometry(0.22, 0.3, 4), gold, 0, 0.55, 0)
            break
          case 20:
            box(black, 0, -0.45, 0, 1.52, 0.32, 1.08)
            drum(steel, 0, 0, 0, 0.07, 0.83)
            ball(red, 0, 0.45, 0, 0.28)
            drum(red, 0.45, -0.29, 0.14, 0.13, 0.13)
            break
          case 21:
            panel()
            box(gold, 0, -0.18, 0.54, 1.1, 0.1, 0.39)
            ball(black, -0.26, -0.07, 0.58, 0.12)
            break
          case 22:
            box(blue, 0, 0, 0, 1.1, 0.32, 1.75).rotation.x = 0.14
            box(red, 0, 0.55, -0.76, 1.12, 0.8, 0.19)
            for (const d of sides) {
              ball(gold, d * 0.23, 0.24, 0, 0.14)
              for (const z of sides) drum(steel, 0.44 * d, -0.37, 0.69 * z, 0.04, 0.82)
            }
            break
          case 23:
            box(black, 0, 0, 0, 1.31, 1.4, 0.32)
            box(red, 0, 0.16, 0.16, 1.05, 0.71, 0.045)
            for (let j = 0; j < 9; j++) box(gold, (j - 4) * 0.12, -0.6, 0.17, 0.065, 0.2, 0.018)
            break
          case 24:
            box(steel, 0, 0, 0, 1.73, 0.58, 1.06)
            box(black, 0, 0.15, 0.51, 1.35, 0.11, 0.06)
            for (const d of sides) disk(red, d * 0.46, -0.1, 0.54, 0.1)
            break
          case 25:
            loop(0, 0.15, 0.66)
            for (const d of sides) {
              ball(black, 0.57 * d, -0.27, 0, 0.26, 0.43, 0.36)
              disk(red, 0.62 * d, -0.27, 0.3, 0.21)
            }
            break
          case 26:
            box(black, 0, 0, 0, 1.7, 1.08, 0.27)
            box(white, 0, 0.12, 0.15, 1.52, 0.61, 0.05)
            for (const d of sides) disk(black, d * 0.38, 0.12, 0.2, 0.21)
            break
          case 27:
            ring(black, 0, 0, 0, 0.78, 0.13, false)
            disk(red, 0, 0, 0, 0.26)
            for (let j = 0; j < 3; j++)
              rod(steel, [0, 0, 0], [0.78 * Math.sin(j * 2.094), -0.78 * Math.cos(j * 2.094), 0], 0.08)
            break
          case 28:
            block(1, 1, 1)
            for (const d of sides) for (const j of sides) ball(cyan, d * 0.28, j * 0.28, 0.52, 0.085)
            ball(white, 0, 0.5, 0, 0.1)
            break
          case 29:
            panel()
            for (const d of sides) rod(gold, [0, 0.52, 0.51], [d * 0.18, 0.24, 0.51], 0.038)
            ball(white, 0, 0.06, 0.5, 0.14)
            break
          case 30:
            block(1.42, 0.47, 0.83)
            wheels()
            antenna()
            box(blue, -0.33, 0.36, 0, 0.57, 0.27, 0.62)
            break
          case 31:
            add(new T.DodecahedronGeometry(0.72), brass).scale.set(1.14, 0.95, 0.84)
            for (let j = 0; j < 5; j++)
              gem(red, 0.52 * Math.sin(j * 1.25), 0.52 * Math.cos(j * 1.25), 0.4, 0.13)
            break
          case 32:
            ball(c, 0, 0, 0, 0.78, 0.77, 0.68)
            ball(blue, 0, 0, 0.41, 0.7, 0.51, 0.41)
            drum(steel, 0, -0.66, 0, 0.5, 0.25)
            break
          case 33:
            drum(c, 0, 0, 0, 0.37, 1.13)
            for (const d of sides) {
              box(blue, 0.97 * d, 0, 0, 1.08, 0.84, 0.1)
              for (let j = 0; j < 5; j++) box(steel, d * (0.49 + 0.23 * j), 0, 0.07, 0.02, 0.84, 0.04)
            }
            antenna()
            break
          case 34:
            column()
            drum(steel, 0, 0.28, 0, 0.8, 0.45, 0.12).rotation.z = 0.42
            rod(white, [0, 0.28, 0], [-0.32, 0.99, 0], 0.034)
            ball(red, -0.32, 0.99, 0, 0.092)
            break
          case 35:
            ball(green, 0, 0, 0, 0.62, 0.88, 0.62)
            around(7, 0.57, (x, z) => ball(cyan, x, 0.29, z, 0.075))
            break
          case 36:
            drum(gold, 0, 0.25, 0, 0.31, 0.79, 0.58, 8)
            around(4, 0.88, (x, z) => {
              rod(steel, [0, 0.15, 0], [x, -0.54, z], 0.049)
              drum(black, x, -0.56, z, 0.17, 0.12)
            })
            break
          case 37:
            drum(cyan, 0, 0, 0, 0.43, 1.24)
            for (const d of sides) drum(steel, 0, d * 0.61, 0, 0.57, 0.28)
            for (let j = 0; j < 4; j++) ring(white, 0, j * 0.22 - 0.31, 0, 0.44, 0.035)
            break
          case 38:
            rod(steel, [-0.5, -0.96, 0], [-0.5, 0.98, 0], 0.112)
            box(red, 0.08, 0.55, 0, 1.09, 0.69, 0.07)
            disk(white, 0.12, 0.55, 0.06, 0.2)
            break
          case 39:
            disk(blue, 0, 0, 0, 0.66)
            loop(0, 0, 0.7)
            gem(red, 0, 0.23, 0.15, 0.08, 0.31)
            gem(white, 0, -0.23, 0.15, 0.08, 0.31)
            loop(0, 0.88, 0.13)
            break
          case 40:
            ball(white, 0, 0, 0, 0.62, 0.5, 0.57)
            loop(-0.62, 0.08, 0.3)
            rod(gold, [0.42, 0, 0], [1, 0.58, 0], 0.19, 0.094)
            drum(purple, 0, 0.46, 0, 0.39, 0.1)
            ball(gold, 0, 0.58, 0, 0.14)
            break
          case 41:
            add(new T.TorusGeometry(0.49, 0.105, 8, 30, pi * 1.44), steel, 0, -0.19, 0).rotation.z = pi * 0.6
            drum(brass, -0.22, 0.58, 0, 0.24, 0.53)
            break
          case 42:
            box(brass, 0, -0.25, 0, 1.42, 0.6, 0.9)
            box(purple, 0, 0.48, -0.38, 1.4, 0.87, 0.11)
            drum(gold, 0, 0.13, 0, 0.19, 0.42)
            ring(white, 0, 0.28, 0, 0.29, 0.04)
            break
          case 43:
            drum(brass, 0.13, 0, 0, 0.63, 1.38, 0.12).rotation.z = -pi / 2
            ball(red, -0.67, 0, 0, 0.27)
            break
          case 44:
            for (const d of sides) ball(red, 0.214 * d, 0, 0, 0.5, 0.62, 0.6)
            rod(brass, [0, 0.46, 0], [0.13, 0.85, 0], 0.05)
            ball(green, 0.32, 0.8, 0, 0.26, 0.11, 0.14)
            break
          case 45:
            ball(purple, 0, 0.2, 0, 0.69)
            ball(white, -0.21, 0.56, 0.53, 0.11)
            drum(gold, 0, -0.59, 0, 0.49, 0.32, 0.66)
            break
          case 46:
            rod(steel, [0, -0.81, 0], [0, 0.6, 0], 0.084)
            loop(0, 0.78, 0.2)
            box(steel, 0, 0.25, 0, 1, 0.12, 0.18)
            for (const d of sides) rod(steel, [0, -0.8, 0], [0.67 * d, -0.42, 0], 0.12, 0.04)
            break
          case 47:
            ball(brass, 0, 0.15, 0, 0.65)
            drum(brass, 0, -0.31, 0, 0.64, 0.82, 0.74)
            disk(blue, 0, 0.1, 0.6, 0.36)
            ring(gold, 0, 0.1, 0.68, 0.36, 0.067, false)
            break
          case 48:
            ring(gold, 0, 0.56, 0, 0.36, 0.12, false)
            box(gold, 0, -0.34, 0, 0.15, 1.25, 0.15)
            for (const d of [0, 1]) box(gold, 0.12, -0.89 + d * 0.29, 0, 0.41, 0.15, 0.16)
            break
          case 49:
            add(new T.TorusGeometry(0.62, 0.156, 8, 28, pi), brass).rotation.z = pi
            for (const d of sides) box(brass, 0.62 * d, 0.29, 0, 0.31, 0.64, 0.27)
        }
        break
      }
      const variant = variants.get(name)
      if (!variant) throw new Error('No 3D model for ' + name)
      const { family, paint: c, edition: e } = variant
      const trim = e >= 4 ? gold : e === 0 ? brass : steel
      const bevel = 0.04 + e * 0.008
      const lens = (x: number, y: number, z: number, r: number) => {
        drum(black, x, y, z, r, 0.24).rotation.x = pi / 2
        ring(trim, x, y, z + 0.13, r, 0.027, false)
        ball(blue, x, y, z + 0.135, r * 0.77, r * 0.77, 0.074)
        ball(cyan, x - 0.04, y + 0.055, z + 0.203, r * 0.21)
      }
      switch (family) {
        case 0:
          box(c, 0, 0, 0, 1.72, 1.1, 0.6, bevel)
          for (let j = 0; j < 9; j++) box(black, -0.39, 0.36 - j * 0.09, 0.31, 0.7, 0.051, 0.07)
          for (let j = 0; j < 2; j++) lens(0.25 + j * 0.32, -0.21, 0.31, 0.115)
          box(black, 0.42, 0.23, 0.31, 0.61, 0.27, 0.04)
          box(cyan, 0.42, 0.23, 0.34, 0.5, 0.039, 0.03)
          rod(trim, [-0.64, 0.54, 0], [-0.94, 1.33, 0.03], 0.025)
          break
        case 1:
          box(c, 0, 0, 0, 1.8, 1.02, 0.62, bevel)
          box(trim, 0, 0.54, 0, 0.65, 0.32, 0.46)
          box(black, 0, 0.6, 0.245, 0.4, 0.14, 0.05)
          drum(black, -0.6, 0.55, 0, 0.13, 0.11)
          box(white, 0.62, 0.24, 0.322, 0.32, 0.19, 0.08)
          drum(trim, 0, -0.04, 0.43, 0.47, 0.29).rotation.x = pi / 2
          lens(0, -0.04, 0.66, 0.39)
          break
        case 2:
          box(c, 0, 0, 0, 1.86, 1.22, 0.54, 0.095)
          box(black, 0, 0.1, 0, 1.87, 0.055, 0.55)
          for (const d of [-1, 1]) {
            box(trim, d * 0.52, 0, 0, 0.135, 1.25, 0.56)
            box(brass, d * 0.52, 0.1, 0.29, 0.23, 0.23, 0.08)
            box(black, d * 0.28, 0.74, 0, 0.09, 0.33, 0.14)
          }
          box(trim, 0, 0.88, 0, 0.64, 0.09, 0.14)
          break
        case 3:
          drum(c, 0, -0.62, 0, 0.42, 0.3, 0.57)
          drum(c, 0, 0.52, 0, 0.24, 0.35, 0.56)
          ball(0xffab31, 0, -0.06, 0, 0.29, 0.5, 0.29)
          for (const d of [-1, 1]) rod(trim, [d * 0.4, -0.5, 0], [d * 0.4, 0.39, 0], 0.05)
          ring(trim, 0, 0.75, 0, 0.27, 0.04, false)
          break
        case 4:
          drum(black, 0, 0, 0, 1, 0.25).rotation.x = pi / 2
          for (let j = 0; j < 6; j++) ring(0x353245, 0, 0, 0.127, 0.54 + j * 0.08, 0.01, false)
          drum(c, 0, 0, 0.14, 0.45, 0.05).rotation.x = pi / 2
          ring(trim, 0, 0, 0.18, 0.13, 0.04, false)
          box(white, 0, 0.25, 0.173, 0.43, 0.046, 0.018)
          break
        case 5:
          ball(c, 0, -0.24, 0, 0.7)
          drum(c, 0, 0.43, 0, 0.2, 0.8, 0.28)
          drum(trim, 0, 0.76, 0, 0.29, 0.16)
          drum(brass, 0, 0.95, 0, 0.17, 0.24)
          ring(trim, 0, -0.3, 0, 0.7, 0.024)
          gem(white, 0, -0.22, 0.7, 0.15, 0.22)
          break
        case 6:
          drum(c, 0, 0.02, 0, 0.34, 1.25)
          drum(trim, 0, 0.9, 0, 0.01, 0.56, 0.34)
          lens(0, 0.25, 0.32, 0.16)
          for (const d of [-1, 1]) box(trim, d * 0.44, -0.48, 0, 0.24, 0.66, 0.18).rotation.z = d * 0.46
          drum(black, 0, -0.72, 0, 0.2, 0.25, 0.28)
          break
        case 7:
          ball(c, 0, 0, 0, 0.77, 0.95, 0.21)
          ring(trim, 0, 0, 0.1, 0.69, 0.061, false).scale.y = 1.23
          box(trim, 0, 0, 0.2, 0.11, 1.62, 0.07)
          box(trim, 0, 0.24, 0.2, 1.27, 0.11, 0.07)
          gem(red, 0, 0.22, 0.27, 0.18)
          break
        case 8:
          rod(c, [-0.75, 0.18, 0], [0.84, 0.73, 0], 0.15, 0.35)
          rod(trim, [0.7, 0.68, 0], [0.83, 0.73, 0], 0.37)
          rod(black, [0.83, 0.73, 0], [0.88, 0.75, 0], 0.31)
          for (const x of [-0.6, 0, 0.6]) rod(trim, [0, 0.4, 0], [x, -0.91, x === 0 ? -0.45 : 0.3], 0.044)
          break
        case 9:
          box(c, 0, 0, 0, 1.44, 1.42, 1.13, bevel)
          box(trim, 0, 0, 0.58, 1.2, 1.2, 0.06)
          box(black, 0, 0, 0.64, 1.08, 1.08, 0.07)
          ring(trim, 0, 0, 0.85, 0.34, 0.045, false)
          for (let j = 0; j < 3; j++) box(trim, 0, 0, 0.82, 0.71, 0.04, 0.07).rotation.z = (j * pi) / 3
          ball(c, 0, 0, 0.86, 0.12)
          break
        case 10:
          drum(c, 0, 0, 0, 0.33, 1.42, 0.51)
          drum(trim, 0, -0.73, 0, 0.6, 0.21)
          drum(c, 0, 0.62, 0, 0.55, 0.25)
          for (let j = 0; j < 6; j++)
            box(c, 0.4 * Math.cos((j * pi) / 3), 0.84, 0.4 * Math.sin((j * pi) / 3), 0.24, 0.28, 0.24)
          ring(trim, 0, 0.39, 0, 0.4, 0.052)
          break
        case 11:
          drum(c, 0, -0.56, 0, 0.52, 0.62, 0.33)
          ring(trim, 0, -0.25, 0, 0.49, 0.064)
          ball(green, 0, 0.31, 0, 0.23, 0.77, 0.22)
          for (const d of [-1, 1]) {
            const y = d * 0.12 + 0.21
            tube(green, 0.1, [0, y, 0], [d * 0.44, y + 0.04, 0], [d * 0.48, y + 0.43, 0])
            ball(red, d * 0.48, y + 0.45, 0, 0.1)
          }
          break
        case 12:
          for (const d of [-1, 1]) {
            drum(c, 0, d * 0.8, 0, 0.57, 0.14)
            drum(0xf5b241, 0, d * 0.35, 0, d > 0 ? 0.34 : 0.024, 0.65, d > 0 ? 0.024 : 0.34)
            rod(trim, [d * 0.45, -0.79, 0], [d * 0.45, 0.79, 0], 0.04)
          }
          break
        case 13:
          ball(c, 0, -0.54, 0, 0.57, 0.53, 0.17)
          ball(c, 0, -0.064, 0, 0.43, 0.39, 0.18)
          drum(black, 0, -0.28, 0.175, 0.17, 0.04).rotation.x = pi / 2
          box(brass, 0, 0.59, 0, 0.19, 1.38, 0.15)
          box(c, 0, 1.31, 0, 0.26, 0.29, 0.19)
          for (const d of [-1, 0, 1]) box(steel, 0.041 * d, 0.22, 0.21, 0.013, 1.94, 0.012)
      }
      if (e >= 4)
        for (let j = 0; j < e - 1; j++)
          gem(e === 5 ? gold : red, (j - (e - 2) / 2) * 0.08, 0.08, family === 9 ? 0.76 : 0.3, 0.035)
    }
  }
  const group = new T.Group()
  group.name = name
  for (const material of [metal, matte, glow]) {
    const parts = solids
      .filter((m) => m.mesh.material === material)
      .map(({ mesh, paint }) => {
        mesh.updateMatrix()
        const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
        g.applyMatrix4(mesh.matrix)

        const count = g.getAttribute('position').count
        const rgb = new Float32Array(count * 3)
        for (let i = 0; i < count; i++) paint.toArray(rgb, i * 3)
        g.setAttribute('color', new T.BufferAttribute(rgb, 3))
        if (g !== mesh.geometry) mesh.geometry.dispose()
        return g
      })
    if (!parts.length) {
      material.dispose()
      continue
    }
    group.add(new T.Mesh(mergeGeometries(parts), material))
    parts.forEach((g) => g.dispose())
  }
  const bounds = new T.Box3().setFromObject(group)
  const center = bounds.getCenter(new T.Vector3()),
    size = bounds.getSize(new T.Vector3())
  const scale = 1 / Math.max(size.x, size.y, size.z)
  for (const child of group.children) {
    const geo = (child as T.Mesh).geometry
    geo.translate(-center.x, -center.y, -center.z)
    geo.scale(scale, scale, scale)
  }
  return group
}
export function disposeModel(model: T.Group) {
  for (const mesh of model.children)
    if (mesh instanceof T.Mesh) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  model.removeFromParent()
}
