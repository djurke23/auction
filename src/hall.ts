import * as T from 'three'
import { shadow } from './materials'
import type { Pose } from './auctionScene'

// World space is measured from the centre of the auction plinth.
export function hall(
  scene: T.Scene,
  turn: T.Group,
  bake: (g: T.Group) => void,
  p: Pose,
  wood: T.Material,
  metal: T.Material,
) {
  const stone = new T.MeshPhongMaterial({ color: 0x15151a, shininess: 12 })
  const iron = new T.MeshPhongMaterial({ color: 0x37333a, specular: 0x92765a })
  const bronze = new T.MeshPhongMaterial({ color: 0xa66a32, specular: 0xffd386 })
  const black = new T.MeshPhongMaterial({ color: 0x080912 })
  const ivory = new T.MeshPhongMaterial({ color: 0xffe9bd })
  const skin = new T.MeshPhongMaterial({ color: 0xc17b51, flatShading: true })
  const red = new T.MeshPhongMaterial({ color: 0x961c30 })
  const neon = new T.MeshBasicMaterial({
    color:
      p.venue === 'Casino'
        ? 0xff3476
        : p.venue === 'Docks'
          ? 0x4ad7ff
          : p.venue === 'Bunker'
            ? 0xa8ff78
            : 0xffb343,
  })
  const group = (parent: T.Object3D, x = 0, y = 0, z = 0) => {
    const obj = new T.Group()
    obj.position.set(x, y, z)
    parent.add(obj)
    return obj
  }
  function mesh(g: T.Object3D, m: T.Material, geo: T.BufferGeometry, x: number, y: number, z: number) {
    const obj = new T.Mesh(geo, m)
    obj.position.set(x, y, z)
    g.add(obj)
    return obj
  }
  const box = (
    g: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => mesh(g, m, new T.BoxGeometry(w, h, d), x, y, z)
  const oval = (
    g: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => {
    const obj = mesh(g, m, new T.SphereGeometry(1, 12, 10), x, y, z)
    obj.scale.set(w, h, d)
    return obj
  }
  const ring = (g: T.Object3D, m: T.Material, r: number, b: number, y: number, z: number) =>
    mesh(g, m, new T.TorusGeometry(r, b, 6, 64), 0, y, z)
  const glow = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { tint: { value: neon.color } },
    vertexShader:
      'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 v; uniform vec3 tint;void main(){float r=length((v-.5)*2.);gl_FragColor=vec4(tint,pow(max(0.,1.-r),3.)*.8);}',
  })
  const room = group(scene)
  scene.fog = new T.FogExp2(0x080911, 0.024)
  for (let i = -9; i <= 9; i++)
    for (let j = -5; j <= 5; j++) box(room, stone, i * 1.3, -0.42, j * 1.3, 1.285, 0.2, 1.285)
  if (!p.venue || p.venue === 'Vault' || p.collection) {
    box(room, black, 0, 2, -5.5, 24, 7, 0.3)
    for (let i = -8; i <= 8; i++)
      for (let j = 0; j < 4; j++) {
        box(room, stone, i * 1.4, j * 1.12 + 0.24, -5.25, 1.38, 1.1, 0.2)
        box(room, bronze, i * 1.4 + 0.57, j * 1.12 + 0.65, -5.12, 0.045, 0.045, 0.04)
      }
    for (const [r, b, m] of [
      [2.65, 0.18, black],
      [2.45, 0.036, bronze],
      [2.24, 0.12, iron],
      [2.04, 0.014, neon],
      [1.72, 0.035, bronze],
      [0.8, 0.08, iron],
    ] as const)
      ring(room, m, r, b, 1, -4.9)
    for (let i = 0; i < 48; i++) {
      const a = (i * Math.PI) / 24
      box(
        room,
        i % 4 ? iron : bronze,
        2.28 * Math.sin(a),
        1 + 2.28 * Math.cos(a),
        -4.75,
        0.09,
        0.22,
        0.12,
      ).rotation.z = -a
    }
  }
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const x = sign * (3.32 + j * 1.65),
        z = -4.5 + j * 0.95
      box(room, black, x, 2, z, 0.44, 6, 0.5)
      box(room, bronze, x - sign * 0.2, 2, z + 0.27, 0.045, 6, 0.04)
      box(room, neon, x, 1.4, z + 0.27, 0.026, 2.2, 0.04)
      for (const y of [0, 2.78, 3.08]) box(room, iron, x, y, z, 0.59, 0.12, 0.62)
      for (let i = 0; i < 5; i++) box(room, stone, x + sign * 0.8, i * 0.51 - 0.06, z + 0.4, 1.12, 0.48, 0.84)
    }
    for (let j = 0; j < 3; j++) {
      const x = (2.62 + j * 1.8) * sign,
        z = -2.6 - j * 0.33
      box(room, iron, x, 3.78, z, 0.027, 1.65, 0.027)
      mesh(room, black, new T.CylinderGeometry(0.08, 0.32, 0.25, 16), x, 2.96, z)
      mesh(room, neon, new T.CylinderGeometry(0.32, 0.29, 0.046, 16), x, 2.817, z)
      oval(room, neon, x, 2.8, z, 0.105, 0.095, 0.105)
      mesh(room, glow, new T.PlaneGeometry(2.65, 2.45), x, 2.78, z + 0.35)
      mesh(room, glow, new T.PlaneGeometry(2, 4.5), x, 1.6, z + 0.14).scale.y = 1.05
    }
  }
  bake(room)
  const host = group(scene, -2.06, 0, -1.38)
  const cast = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: shadow() })
  mesh(host, cast, new T.PlaneGeometry(3.2, 2.3), 0, -0.31, 0.1).rotation.x = -Math.PI / 2
  const torso = group(host)
  oval(torso, black, 0, 0.77, 0, 0.53, 0.81, 0.36)
  box(torso, ivory, 0, 1.08, 0.32, 0.28, 0.5, 0.05)
  for (const s of [-1, 1]) {
    box(torso, iron, s * 0.22, 1.05, 0.32, 0.16, 0.68, 0.09).rotation.z = -s * 0.35
    oval(torso, red, s * 0.084, 1.25, 0.4, 0.098, 0.07, 0.06)
    oval(torso, black, s * 0.48, 0.94, 0, 0.16, 0.39, 0.19).rotation.z = s * 0.3
  }
  for (let i = 0; i < 4; i++) oval(torso, bronze, 0, 0.64 + i * 0.14, 0.38, 0.03, 0.03, 0.03)
  box(torso, black, 0, 0.48, 0.39, 1.38, 1, 0.58)
  box(torso, bronze, 0, 0.99, 0.39, 1.45, 0.05, 0.62)
  box(torso, red, 0, 0.55, 0.69, 0.77, 0.73, 0.035)
  const diamond = box(torso, bronze, 0, 0.56, 0.72, 0.33, 0.33, 0.02)
  diamond.rotation.z = Math.PI / 4
  bake(torso)
  const face = group(host, 0, 1.71, 0.09)
  const fixed = group(face)
  oval(fixed, skin, 0, 0, 0, 0.36, 0.443, 0.34)
  oval(fixed, skin, 0, -0.038, 0.345, 0.084, 0.105, 0.089)
  for (const s of [-1, 1]) {
    oval(fixed, skin, s * 0.34, 0, 0, 0.072, 0.116, 0.084)
    oval(fixed, black, s * 0.12, -0.146, 0.357, 0.162, 0.065, 0.055).rotation.z = -s * 0.25
    oval(fixed, ivory, s * 0.133, 0.06, 0.31, 0.09, 0.068, 0.047)
    oval(fixed, black, s * 0.124, 0.056, 0.355, 0.037, 0.045, 0.025)
    oval(fixed, ivory, s * 0.119, 0.07, 0.38, 0.012, 0.013, 0.007)
  }
  mesh(fixed, black, new T.CylinderGeometry(0.51, 0.51, 0.066, 32), 0, 0.28, 0)
  mesh(fixed, black, new T.CylinderGeometry(0.36, 0.305, 0.48, 24), 0, 0.54, 0)
  mesh(fixed, red, new T.CylinderGeometry(0.34, 0.33, 0.108, 24), 0, 0.387, 0)
  box(fixed, bronze, 0, 0.385, 0.344, 0.115, 0.09, 0.024)
  const monocle = ring(fixed, bronze, 0.111, 0.013, 0.053, 0.379)
  monocle.position.x = 0.136
  bake(fixed)
  const mouth = oval(face, black, 0, -0.24, 0.298, 0.098, 0.043, 0.044)
  const brows = [-1, 1].map((s) => box(face, black, s * 0.142, 0.165, 0.316, 0.176, 0.04, 0.046))
  const arm = group(host, 0.47, 0.95, 0.24)
  oval(arm, ivory, 0, 0.27, 0.21, 0.139, 0.14, 0.15)
  box(arm, bronze, 0, 0.48, 0.23, 0.046, 0.593, 0.046)
  for (let i = -1; i <= 1; i++)
    mesh(
      arm,
      i === 0 ? bronze : black,
      new T.CylinderGeometry(0.119, 0.119, 0.135, 12),
      0,
      0.79 + i * 0.11,
      0.23,
    )
  bake(arm)
  const locker = group(turn),
    door = group(locker),
    frame = group(locker)
  for (const x of [-1.52, 1.52]) {
    box(frame, iron, x, 1, 0, 0.16, 2, 1.86)
    for (let i = 0; i < 9; i++) box(frame, black, x * 1.055, 1, i * 0.2 - 0.8, 0.055, 1.94, 0.08)
    box(frame, neon, x, 1, 0.953, 0.042, 1.87, 0.04)
  }
  for (let i = 0; i < 10; i++) {
    box(frame, bronze, i * 0.31 - 1.38, 2.09, 0, 0.12, 0.04, 1.77)
    box(door, black, i * 0.29 - 1.3, 1.876, 0.995, 0.124, 0.14, 0.018).rotation.z = -0.48
  }
  for (const y of [0.055, 2]) box(frame, iron, 0, y, 0, 3.27, 0.14, 1.92)
  box(frame, black, 0, 1, -0.89, 3, 2, 0.12)
  for (let i = 0; i < 12; i++)
    box(door, i === 11 ? bronze : iron, 0, 0.214 + i * 0.153, 0.91, 2.91, 0.14, 0.096)
  box(door, black, 0, 0.94, 0.99, 1.18, 0.59, 0.04)
  for (const s of [-1, 1]) box(door, neon, s * 0.4, 0.94, 1.02, 0.032, 0.41, 0.025)
  box(door, bronze, 0, 0.91, 1.04, 0.28, 0.23, 0.08)
  ring(door, bronze, 0.09, 0.025, 1.04, 1.04)
  bake(frame)
  bake(door)
  const debris = group(scene)
  const glints = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({
      color: 0xffdc76,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
    64,
  )
  glints.frustumCulled = false
  const stamp = new T.Object3D()
  scene.add(glints)
  const bits = Array.from({ length: 36 }, (_, i) => {
    const nail = i >= 10
    const piece = group(debris)
    if (nail) {
      box(piece, metal, 0, 0, 0, 0.025, 0.17, 0.025)
      box(piece, metal, 0, 0.083, 0, 0.069, 0.022, 0.069)
    } else box(piece, wood, 0, 0, 0, 0.67 + (i % 3) * 0.16, 0.098, 0.32)
    const angle = i * 2.4
    return {
      piece,
      dx: Math.cos(angle),
      dz: Math.sin(angle),
      speed: 2.1 + (i % 5) * 0.55,
      vy: 2.6 + (i % 7) * 0.56,
    }
  })
  return (pose: Pose, time: number, wind: number, flight: number, kick: number, aspect: number) => {
    const motion = pose.reduced ? 0 : 1
    const talk = motion * (Math.abs(kick) * 4 + wind + Math.max(0, 1 - flight) * Number(pose.opened))
    host.visible = !pose.collection
    host.position.x = -Math.min(2.82, 2.55 * aspect - 0.46)
    host.position.y = 0.18
    host.scale.setScalar(aspect < 1.42 ? 0.9 : 1.06)
    host.rotation.y = 0.43
    face.rotation.set(
      0.14 + motion * Math.sin(time * 2.1) * 0.06 - 0.23 * talk,
      0.15 * Math.sin(time * 0.94) * motion,
      0.05 + kick * 0.24,
    )
    mouth.scale.y = 0.018 + Math.abs(Math.sin(time * 17)) * talk * 0.077
    brows.forEach((b, i) => {
      b.rotation.z = (i ? 1 : -1) * (0.19 - 0.4 * talk)
      b.position.y = 0.159 + 0.026 * talk
    })
    arm.rotation.x = 0.49 + wind ** 5 * 0.98 + 0.24 * kick
    arm.rotation.z = -0.27 + wind * 0.4
    locker.visible = !!pose.storage
    door.position.y = Math.min(1, flight * 2.9) * 2.5
    door.visible = flight < 0.35
    locker.visible && (locker.scale.y = 1 - 0.85 * easeOut(flight * 2))
    const tier = pose.tier ?? 0
    // Blue jets, violet spirals, gold rain and a double orbital burst.
    glints.visible = !!motion && pose.opened && !pose.collection && tier > 0 && flight < 2.7
    if (glints.visible) {
      glints.count = tier * 16
      glints.material.color.set(['#fff', '#5bbfff', '#df69ff', '#ffc337', '#ff4987'][tier])
      for (let i = 0; i < glints.count; i++) {
        const t = flight - (i % 8) * 0.042
        const angle = i * 2.4 + (tier === 2 ? t * 3 : tier === 4 ? t * 4 : 0)
        const r =
          tier === 4
            ? 1.85 * Math.min(1, Math.max(0, t) * 2)
            : 1 + Math.sin(i * 39) * 0.5 + Math.max(0, t) * 0.56
        const y =
          tier === 4
            ? 1.45 + Math.sin(angle) * 0.77 * (i % 2 ? -1 : 1)
            : tier === 3
              ? 4.4 - 2.9 * t + (i % 5) * 0.5
              : 0.4 + t * (3.1 + (i % 4)) - t * t * 2.65
        stamp.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r)
        stamp.rotation.set(t, i * 1.23 + t * 5, Math.sin(angle) * 0.32)
        const k = t < 0 || y < 0 ? 0 : (0.016 + 0.013 * (1 + Math.cos(i + t * 7))) * Math.min(1, 2.7 - flight)
        stamp.scale.set(k, k * (tier === 1 ? 5 : 2), k)
        stamp.updateMatrix()
        glints.setMatrixAt(i, stamp.matrix)
      }
      glints.instanceMatrix.needsUpdate = true
    }
    debris.visible = !!motion && pose.opened && !pose.storage && flight < 1.72 && !pose.collection
    if (!debris.visible) return
    bits.forEach(({ piece, dx, dz, speed, vy }, i) => {
      piece.visible = i < 16 + tier * 5
      const t = flight,
        v = vy * (1 + tier * 0.055)
      const hit = (v + Math.sqrt(v * v + 2 * 17 * 1.96)) / 17
      const bounce = Math.max(0, t - hit)
      const y = t < hit ? 1.78 + v * t - 8.5 * t * t : -0.18 + Math.max(0, bounce * (2.65 - 8.5 * bounce))
      const r = 0.73 + speed * (t - bounce * 0.72)
      piece.position.set(dx * r, y, dz * r * 0.74)
      piece.rotation.set(t * speed * 3, dx * t * 9, dz * t * 7)
      piece.scale.setScalar(Math.min(1, (1.72 - t) * 3))
    })
  }
}
const easeOut = (x: number) => 1 - (1 - Math.min(1, x)) ** 3
