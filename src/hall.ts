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
  // Backdrops are built as geometry so camera moves preserve depth.
  const landscape = group(scene)
  const swimmer = group(scene)
  const lightColor: Record<string, number> = {
    Dubai: 0xfeb957,
    'Midnight Express': 0x73bde5,
    Underwater: 0x23d7fd,
    Volcano: 0xff4818,
    Dracula: 0xea183e,
    Mars: 0xe68041,
    Tokyo: 0xff26b9,
    'Wall Street': 0x48f395,
    Yacht: 0x31e8ed,
    Prison: 0xff7035,
    Kyoto: 0xff477a,
    Orbit: 0x57c5ff,
    Manor: 0xd983ff,
  }
  if (p.venue && lightColor[p.venue]) {
    neon.color.setHex(lightColor[p.venue])
    box(room, black, 0, 2, -8, 30, 10, 0.3)
    const venue = p.venue
    if (['Dubai', 'Tokyo', 'Midnight Express', 'Wall Street'].includes(venue)) {
      const city = venue === 'Midnight Express' ? landscape : room
      for (let i = -15; i <= 15; i++) {
        const h = 1.7 + 1.4 * Math.cos(i * 17.4) + Number(venue === 'Dubai' && i === -3) * 1.65
        const x = i * 0.77
        box(city, iron, x, h * 0.5, -6.9, 0.72, h, 0.64)
        for (let j = 0; j < h - 0.15; j += 0.29)
          for (const d of [-1, 1])
            if (Math.cos(j * i * 2 + d) > 0.03) box(city, neon, x + d * 0.15, j, -6.56, 0.19, 0.083, 0.045)
        if (venue === 'Dubai') box(city, bronze, x, h, -6.8, 0.06, 1.8, 0.1)
        if (venue === 'Tokyo' && i % 3 === 0) {
          box(room, red, x, 2.1, -5.3, 0.54, 2, 0.28)
          for (let n = 0; n < 4; n++)
            box(room, neon, x, 1.4 + n * 0.4, -5.14, 0.3, 0.13, 0.05).rotation.z = 0.4 * n
        }
        if (venue === 'Wall Street')
          box(
            room,
            i % 4 ? neon : red,
            x,
            2.86 + Math.sin(i) * 0.25,
            -4.4,
            0.49,
            0.22 + (i % 5) * 0.039,
            0.08,
          )
      }
      for (let i = -3; i <= 3; i++) box(room, bronze, i * 2.6, 2, -4.96, 0.12, 6, 0.14)
      if (venue === 'Midnight Express') for (const y of [0.5, 3]) box(room, wood, 0, y, -4.9, 22, 0.38, 0.32)
    } else if (venue === 'Underwater') {
      const glass = new T.MeshPhongMaterial({ color: 0x0e5176 })
      box(room, glass, 0, 1, -7.81, 26, 9, 0.1)
      for (let j = -3; j <= 3; j++) ring(room, bronze, 1.54, 0.14, 1.5, -5).position.x = j * 3.2
      for (let i = 0; i < 75; i++)
        oval(room, neon, Math.sin(11.2 * i) * 8, (3.8 * (i % 19)) / 19, -6.8, 0.018, 0.026, 0.018)
      oval(swimmer, black, 0, 0, 0, 1.34, 0.32, 0.32)
      mesh(swimmer, black, new T.ConeGeometry(0.25, 0.61, 3), 0, 0.38, 0)
      for (const d of [-1, 1]) oval(swimmer, black, -1.38, d * 0.17, 0, 0.12, 0.38, 0.08).rotation.z = d * 0.5
      oval(swimmer, neon, 0.94, 0.06, 0.23, 0.046, 0.046, 0.046)
    } else if (venue === 'Volcano' || venue === 'Mars') {
      oval(room, neon, -2, 2.75, -7, 1, 1, 0.3)
      for (let i = -8; i < 9; i++) {
        const h = 2.7 + Math.sin(i * 2.4)
        mesh(
          room,
          venue === 'Mars' ? bronze : stone,
          new T.CylinderGeometry(0.28, 1.72, h, 6),
          i * 1.39,
          h * 0.5 - 0.43,
          -5.84,
        )
        if (venue === 'Volcano') {
          box(room, neon, i * 1.39, h - 0.42, -5.84, 0.51, 0.08, 0.45)
          box(room, neon, i * 1.39, h * 0.5 - 0.42, -4.79, 0.084, h, 0.1).rotation.x = -0.43
        }
      }
    } else if (venue === 'Dracula') {
      oval(room, neon, 1.8, 2.9, -7.1, 0.98, 0.98, 0.23)
      for (let j = -5; j <= 5; j++) {
        const h = 2.3 + 0.74 * Math.cos(j * 3)
        box(room, iron, j * 1.18, h * 0.5, -5.8, 0.82, h, 0.87)
        mesh(room, black, new T.ConeGeometry(0.78, 1.28, 4), j * 1.18, h + 0.6, -5.8)
        box(room, neon, j * 1.18, h - 0.53, -5.34, 0.12, 0.56, 0.06)
      }
    } else if (p.venue === 'Orbit' || p.venue === 'Yacht') {
      for (let i = 0; i < 94; i++)
        box(
          room,
          i % 6 ? ivory : neon,
          8 * Math.sin(i * 2.4),
          0.3 + 4 * ((i * 0.618) % 1),
          -7.6,
          0.02,
          0.02,
          0.02,
        )
      oval(room, neon, 1.49, 2.02, -7, 0.86, 0.86, 0.86)
      if (p.venue === 'Orbit') {
        const rim = ring(room, ivory, 1.36, 0.037, 2.02, -7)
        rim.position.x = 1.49
        rim.rotation.set(1.3, 0, -0.32, 'ZXY')
        for (let i = 0; i < 3; i++)
          ring(room, i === 2 ? neon : iron, 3.52 - i * 0.2, i === 2 ? 0.035 : 0.16, 0.24, -5)
      } else {
        box(room, new T.MeshPhongMaterial({ color: 0x064366 }), 0, 0.02, -6.42, 21, 2.26, 0.5)
        for (let i = 0; i < 32; i++)
          box(
            room,
            i % 5 === 0 ? neon : iron,
            Math.sin(i * 3.71) * 5,
            0.11 + 0.97 * ((i * 0.83) % 1),
            -6.13,
            0.85,
            0.026,
            0.02,
          )
        for (let i = -8; i <= 8; i++) box(room, metal, i * 0.72, 0.64, -4, 0.055, 1.9, 0.08)
        for (const y of [0.44, 1.45]) box(room, bronze, 0, y, -4, 14, 0.065, 0.09)
        for (const d of [-1, 1]) {
          const life = ring(room, red, 0.42, 0.11, 0.97, -3.93)
          life.position.x = d * 2.25
        }
      }
    } else if (p.venue === 'Prison') {
      box(room, stone, 0, 1, -5.6, 20, 6, 0.15)
      for (let j = -14; j <= 14; j++) box(room, iron, j * 0.39, 1.7, -4.7, 0.082, 5, 0.08)
      for (const y of [0.8, 2.46]) box(room, metal, 0, y, -4.63, 16, 0.095, 0.08)
      for (const x of [-1.9, 1.9]) box(room, neon, x, 2.32, -4.54, 1.14, 0.12, 0.1)
    } else if (p.venue === 'Kyoto') {
      oval(room, red, 0, 1.9, -5.7, 1.57, 1.57, 0.14)
      for (const d of [-1, 1]) {
        box(room, red, d * 1.92, 1.52, -4.12, 0.24, 4, 0.28)
        for (let j = 0; j < 4; j++) {
          const x = d * (0.95 + j * 0.86)
          oval(room, neon, x, 2.56, -4.24, 0.23, 0.41, 0.22)
          for (const y of [2.19, 2.92]) box(room, black, x, y, -4.24, 0.33, 0.09, 0.36)
        }
      }
      for (const y of [2.96, 3.22]) box(room, red, 0, y, -4.15, 6, 0.16, 0.25)
    } else {
      for (let j = -3; j <= 3; j++) {
        const x = j * 1.46
        box(room, iron, x, 1.37, -5, 1.11, 3.42, 0.13)
        const arch = ring(room, bronze, 0.61, 0.065, 2.44, -4.9)
        arch.position.x = x
        box(room, black, x, 1.4, -4.88, 0.12, 3.19, 0.05)
        for (const y of [0.9, 1.72, 2.35]) box(room, bronze, x, y, -4.82, 1.22, 0.05, 0.07)
        for (const d of [-1, 1]) {
          box(room, ivory, x + 0.36 * d, 1.11, -4.1, 0.085, 0.6, 0.08)
          oval(room, neon, x + 0.36 * d, 1.49, -4.1, 0.054, 0.134, 0.054)
        }
      }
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
  bake(landscape)
  bake(swimmer)
  bake(room)
  const host = group(scene, -2.06, 0, -1.38)
  const cast = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: shadow() })
  mesh(host, cast, new T.PlaneGeometry(3.2, 2.3), 0, -0.31, 0.1).rotation.x = -Math.PI / 2
  const desk = group(scene, -2.45, 0.16, -1.38)
  const torso = group(host)
  oval(torso, black, 0, 0.77, 0, 0.53, 0.81, 0.36)
  box(torso, ivory, 0, 1.08, 0.32, 0.28, 0.5, 0.05)
  for (const s of [-1, 1]) {
    box(torso, iron, s * 0.22, 1.05, 0.32, 0.16, 0.68, 0.09).rotation.z = -s * 0.35
    oval(torso, red, s * 0.084, 1.25, 0.4, 0.098, 0.07, 0.06)
    oval(torso, black, s * 0.48, 0.94, 0, 0.16, 0.39, 0.19).rotation.z = s * 0.3
  }
  for (let i = 0; i < 4; i++) oval(torso, bronze, 0, 0.64 + i * 0.14, 0.38, 0.03, 0.03, 0.03)
  box(desk, black, 0, 0.48, 0.39, 1.38, 1, 0.58)
  box(desk, bronze, 0, 0.99, 0.39, 1.45, 0.05, 0.62)
  box(desk, red, 0, 0.55, 0.69, 0.77, 0.73, 0.035)
  const diamond = box(desk, bronze, 0, 0.56, 0.72, 0.33, 0.33, 0.02)
  diamond.rotation.z = Math.PI / 4
  bake(torso)
  bake(desk)
  const legs = [-1, 1].map((d) => {
    const joint = group(host, d * 0.16, 0.68, 0)
    box(joint, black, 0, -0.32, 0, 0.22, 0.7, 0.25)
    oval(joint, iron, 0, -0.7, 0.07, 0.14, 0.12, 0.21)
    return joint
  })
  const pointer = group(host, 0.4, 1.14, 0.08)
  oval(pointer, black, 0.31, 0, 0, 0.37, 0.13, 0.13)
  oval(pointer, ivory, 0.65, 0, 0, 0.12, 0.105, 0.12)
  box(pointer, ivory, 0.8, 0.04, 0, 0.28, 0.066, 0.073)
  bake(pointer)
  const accents = [0xf9af48, 0xf5454d, 0x9a66ed, 0x30b699, 0x64b8ed, 0xf6df61, 0xff79c6, 0x79de67]
  const bidders = (p.players ?? []).map((look, i) => {
    const gear = p.gear?.[i] ?? []
    const actor = group(scene)
    const outfit = new T.MeshPhongMaterial({ color: accents[((look % 4) + i * 3) % 8] })
    const custom = (slot: number, fallback: T.Material) =>
      gear[slot]
        ? new T.MeshPhongMaterial({ color: [0xffb91c, 0x40ecff, 0xef4e76][(gear[slot] - 1) % 3] })
        : fallback
    const throne = custom(2, iron),
      glove = custom(1, ivory),
      gavel = custom(0, bronze)
    const chair = group(actor)
    box(chair, throne, 0, 0.83, -0.33, 0.91, 1.46, 0.17)
    box(chair, throne, 0, 0.42, 0, 0.95, 0.16, 0.85)
    for (const d of [-1, 1]) {
      box(chair, black, 0.31 * d, 0, -0.18, 0.11, 0.86, 0.11)
      box(chair, black, 0.31 * d, 0.14, 0.38, 0.19, 0.64, 0.25)
    }
    bake(chair)
    const chest = group(actor, 0, 0.52, 0)
    const body = group(chest)
    oval(body, outfit, 0, 0.33, 0, 0.435, 0.54, 0.32)
    box(body, black, 0, 0.45, 0.305, 0.17, 0.64, 0.052)
    for (const d of [-1, 1])
      box(body, bronze, 0.125 * d, 0.57, 0.305, 0.043, 0.4, 0.041).rotation.z = -d * 0.4
    oval(body, outfit, -0.38, 0.44, 0.08, 0.15, 0.32, 0.18)
    oval(body, glove, -0.4, 0.31, 0.28, 0.13, 0.13, 0.13)
    bake(body)
    const head = group(chest, 0, 1.07, 0.04)
    oval(head, black, 0, 0, 0, 0.38, 0.416, 0.366)
    oval(head, outfit, 0, 0.155, -0.067, 0.405, 0.35, 0.34)
    for (const d of [-1, 1]) {
      box(head, neon, d * 0.136, 0.032, 0.359, 0.122, 0.042, 0.036).rotation.z = d * 0.21
      if (look % 4 === 1) mesh(head, outfit, new T.ConeGeometry(0.127, 0.33, 5), d * 0.22, 0.47, 0)
    }
    if (look % 4 === 2) box(head, metal, 0, 0.13, 0.374, 0.65, 0.046, 0.068)
    if (look % 4 === 3) oval(head, ivory, 0, -0.117, 0.35, 0.186, 0.055, 0.037)
    if (look % 4 === 0) ring(head, bronze, 0.21, 0.024, 0, 0.33)
    bake(head)
    const hand = group(chest, 0.38, 0.59, 0.08)
    oval(hand, outfit, 0.05, 0.26, 0, 0.139, 0.34, 0.153)
    oval(hand, glove, 0.05, 0.59, 0, 0.148, 0.15, 0.146)
    box(hand, gavel, 0.05, 0.81, 0, 0.059, 0.51, 0.08)
    box(hand, gavel, 0.05, 1.04, 0, 0.39, 0.148, 0.143)
    bake(hand)
    const pet = group(actor, 0.57, 0.72, 0.33)
    if (gear[3]) {
      const fur = custom(3, bronze)
      oval(pet, fur, 0, 0, 0, 0.2, 0.2, 0.18)
      for (const d of [-1, 1]) {
        mesh(pet, fur, new T.ConeGeometry(0.088, 0.19, 5), d * 0.102, 0.179, 0)
        oval(pet, black, d * 0.071, 0, 0.167, 0.035, 0.045, 0.024)
      }
      bake(pet)
    }
    const lip = oval(head, ivory, 0, -0.121, 0.354, 0.096, 0.025, 0.025)
    const notes = group(chest)
    for (let j = 0; j < 4; j++)
      box(
        notes,
        new T.MeshBasicMaterial({ color: 0x7fe795 }),
        -0.3 - 0.04 * j,
        0.47 + 0.043 * j,
        0.48,
        0.32,
        0.14,
        0.02,
      ).rotation.z = j * 0.23
    return { actor, chest, hand, head, pet, lip, notes }
  })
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
  const shelf = box(locker, metal, 0, 1, 0.03, 2.86, 0.047, 1.7)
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
  let lastLeader: number | null | undefined,
    call = 0
  return (pose: Pose, time: number, wind: number, flight: number, kick: number, aspect: number) => {
    const motion = pose.reduced ? 0 : 1
    const talk = motion * (Math.abs(kick) * 4 + wind + Math.max(0, 1 - flight) * Number(pose.opened))
    landscape.position.x = ((time * 3 * motion) % 6) - 3
    swimmer.position.set(6 * Math.sin(time * 0.26 * motion), 2.3 + 0.24 * Math.sin(time * 2) * motion, -6)
    swimmer.rotation.y = Math.cos(time * 0.26 * motion) < 0 ? Math.PI : 0
    if (pose.boom && pose.opened) {
      room.rotation.z = motion * Math.min(0.032, flight * 0.056)
      room.position.y = -motion * Math.min(0.3, flight * 0.56)
    } else {
      room.rotation.z = 0
      room.position.y = 0
    }
    host.visible = !pose.collection
    if (lastLeader !== pose.leader) {
      call = time
      lastLeader = pose.leader
    }
    const age = time - call
    const point = pose.leader != null && age < 2 && motion ? Math.sin((Math.PI * age) / 2) : 0
    const step = motion * 0.29 * Math.sin(1.48 * time)
    desk.visible = host.visible
    desk.position.x = -Math.min(2.82, 2.55 * aspect - 0.46)
    desk.rotation.y = 0.42
    desk.scale.setScalar(aspect < 1.42 ? 0.9 : 1.06)
    host.position.x = desk.position.x + step
    host.position.z = -1.58 - 0.18 * Math.sin(time * 1.48) * motion
    pointer.rotation.set(-0.24 + point * 0.48, 0, -1.38 + point * 1.72)
    pointer.visible = !!point
    legs.forEach((leg, i) => (leg.rotation.x = motion * 0.41 * Math.sin(time * 5 + i * Math.PI)))
    bidders.forEach(({ actor, chest, hand, head, pet, lip, notes }, i) => {
      const lead = i === pose.leader,
        won = i === pose.winner,
        over = pose.winner !== undefined
      const width = Math.min(3.22, 2.35 * aspect)
      const x = pose.menu
        ? Math.min(2.45, 2.04 * aspect)
        : bidders.length > 1
          ? -0.62 * width + (1.6 * width * i) / (bidders.length - 1)
          : 0
      actor.position.set(x, 0.12 + Math.sin(time * 6) * 0.075 * Number(won) * motion, -3.22 + 0.08 * x * x)
      actor.scale.setScalar(pose.menu ? 1.38 : bidders.length > 5 ? 0.82 : 1.06)
      actor.rotation.y = -x * 0.245
      const lift = lead || won
      hand.rotation.z = T.MathUtils.lerp(
        hand.rotation.z,
        lift ? -0.24 - 0.15 * Math.sin(time * 9) * motion : -2.96,
        0.24,
      )
      chest.rotation.x = over && !won ? 0.67 : lead ? 0.2 : motion * Math.sin(time * 1.7 + i) * 0.045
      const slam = motion * Number(lead) * Math.max(0, 1 - age * 1.4)
      const fall = pose.boom && pose.opened && lead ? Math.min(1, flight * 2.3) * motion : 0
      actor.rotation.x = -fall * 1.62
      actor.position.y += Number(!!pose.allIn && lead) * 0.38 - motion * fall * 0.28
      chest.rotation.x += 0.32 * slam * Math.sin(age * 9)
      lip.scale.y = pose.speaking?.includes(i) ? 0.04 + 0.065 * Math.abs(Math.sin(time * 24)) : 0.015
      notes.visible = lead && age < 0.78 && !pose.reduced
      notes.position.set(0.4 * slam, 1.32 * age * (0.78 - age), age * 1.32)
      notes.rotation.z = age * 3
      pet.rotation.z = won ? 0.3 * Math.sin(time * 9) * motion : lead ? 0.2 : 0
      head.rotation.y =
        pose.leader == null ? motion * Math.cos(time * 0.88 + i) * 0.34 : Math.sign(pose.leader - i) * 0.58
      head.rotation.z = motion * Math.sin(time * 2 + i) * (won ? 0.24 : 0.052)
      pet.position.y = 0.78 + motion * 0.075 * Math.sin(time * 4 + i)
    })
    host.position.y = 0.18
    host.scale.setScalar(pose.menu ? 1.21 : aspect < 1.42 ? 0.9 : 1.06)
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
    shelf.visible = !!pose.garage
    locker.visible = !!pose.storage
    door.position.y = pose.garage ? 2.6 : Math.min(1, flight * 2.9) * 2.5
    door.visible = !pose.garage && flight < 0.35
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
