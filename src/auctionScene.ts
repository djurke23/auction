import { hall } from './hall'
import * as T from 'three'
import { createModel, disposeModel } from './models'
import { items } from './items'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { mark, shadow, ticket, wood } from './materials'

export interface Pose {
  index: number
  speaking?: number[]
  menu?: boolean
  gallery?: boolean
  garage?: number[]
  players?: number[]
  gear?: number[][]
  leader?: number | null
  allIn?: boolean
  boom?: boolean
  winner?: number
  storage?: boolean
  cargo?: number[]
  venue?: string
  collection?: boolean
  tier?: number
  golden?: boolean
  round: number
  opening: boolean
  opened: boolean
  urgent: boolean
  paused: boolean
  reduced: boolean
  color: string
  price: number
  scanning: boolean
}
const pi = Math.PI
const ease = (x: number) => 1 - (1 - Math.min(1, x)) ** 3
// Bake static hardware together by material. The lid, hanging tag and base move independently.
function batch(group: T.Group) {
  const groups = new Map<T.Material, T.BufferGeometry[]>()
  for (const mesh of [...group.children]) {
    if (!(mesh instanceof T.Mesh) || mesh.material.transparent) continue
    const list = groups.get(mesh.material) ?? []
    mesh.updateMatrix()
    const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
    list.push(geo.applyMatrix4(mesh.matrix))
    groups.set(mesh.material, list)
    group.remove(mesh)
    if (geo !== mesh.geometry) mesh.geometry.dispose()
  }
  for (const [material, list] of groups) {
    group.add(new T.Mesh(mergeGeometries(list), material))
    list.forEach((g) => g.dispose())
  }
}
export function buildScene(canvas: HTMLCanvasElement, current: () => Pose) {
  const menu = !!current().menu
  const quality = () => {
    try {
      return Number(localStorage.getItem('auction.quality') ?? 1)
    } catch {
      return 1
    }
  }
  let level = quality()
  const context = canvas.getContext('webgl2', {
    alpha: true,
    preserveDrawingBuffer: !current().gallery && !menu,
    antialias: level !== 0,
    powerPreference: 'low-power',
  })
  if (!context) return null
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(24, 1, 0.1, 50)
  camera.position.set(0, 4.45, 12.2)
  camera.lookAt(0, 0.89, 0)
  const base = new T.Group(),
    body = new T.Group(),
    lid = new T.Group(),
    turn = new T.Group()
  const gallery = !!current().gallery
  scene.add(base, turn)
  if (current().collection) turn.visible = false
  if (gallery) {
    base.visible = false
    turn.visible = false
  }
  const flareMaterial = new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color() }, power: { value: 0 } },
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader:
      'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v; uniform vec3 tint; uniform float power;
      void main(){
       float spokes = pow(abs(sin(v.x*62.832)),12.);
       float light = pow(1.-v.y,2.)*(0.32+spokes*0.65);
       gl_FragColor=vec4(tint+vec3(.36,.22,.09),light*power);
      }`,
  })
  const flare = new T.Mesh(new T.CylinderGeometry(1.83, 0.54, 2.38, 64, 1, true), flareMaterial)
  flare.position.y = 2.16
  const waveMaterial = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const wave = new T.Mesh(new T.TorusGeometry(1, 0.022, 6, 80), waveMaterial)
  wave.rotation.x = pi / 2
  wave.position.y = 1.37
  scene.add(flare, wave)
  let model: T.Group | undefined,
    spin = 0,
    tilt = 0,
    tiltGoal = 0,
    previousY = 0
  let lastOpened = false

  turn.add(body, lid)
  const material = (color: string, shine = 15, specular = '#453527', map: T.Texture | null = null) =>
    new T.MeshPhongMaterial({ color, specular, shininess: shine, map })
  const plank = material('#fff5eb', 16, '#352617', wood(5, 510))
  const top = material('#ffe5c0', 22, '#42311f', wood(6, 823))
  const rail = material('#fff4e3', 18, '#4a321e', wood(1, 73))
  const surface = material('#302b29', 12, '#342d26')
  const iron = material('#373439', 38, '#948881'),
    steel = material('#726358', 44, '#d1bd9d')
  const brass = material('#ba7433', 32, '#ffdea1'),
    gold = material('#f6ad47', 48, '#fff1b8')
  const dark = material('#181719', 25, '#514c4b'),
    inside = material('#1a0d08', 8, '#180f0a')
  const light = new T.MeshBasicMaterial({ color: 0xffb335 })
  const core = new T.MeshBasicMaterial({ color: 0xffdf8a })
  const map = shadow()
  const shade = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  const stencil = new T.MeshBasicMaterial({ map: mark(false), transparent: true, depthWrite: false })
  const arrows = new T.MeshBasicMaterial({
    map: mark(true),
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  })
  const label = new T.MeshBasicMaterial({
    map: ticket(current().round),
    transparent: true,
    side: T.DoubleSide,
  })
  function place(g: T.Group, geometry: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) {
    const o = new T.Mesh(geometry, m)
    o.position.set(x, y, z)
    g.add(o)
    return o
  }
  function box(
    g: T.Group,
    m: T.Material,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    r = 0.012,
  ) {
    return place(g, r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), m, x, y, z)
  }
  function plane(g: T.Group, m: T.Material, w: number, h: number, x: number, y: number, z: number) {
    return place(g, new T.PlaneGeometry(w, h), m, x, y, z)
  }
  function drum(m: T.Material, r: number, h: number, y: number) {
    return place(base, new T.CylinderGeometry(r, r, h, 96), m, 0, y, 0)
  }
  drum(dark, 2.4, 0.085, -0.268)
  drum(brass, 2.38, 0.014, -0.224)
  drum(iron, 2.32, 0.174, -0.132)
  drum(light, 2.342, 0.032, -0.136)
  drum(core, 2.35, 0.014, -0.132)
  drum(dark, 2.36, 0.06, -0.059)
  drum(steel, 2.34, 0.023, -0.021)
  drum(surface, 2.31, 0.014, -0.007)
  for (const r of [1.86, 2.06, 2.26]) {
    place(base, new T.TorusGeometry(r, 0.009, 5, 96), r === 2.06 ? light : brass, 0, 0.002, 0).rotation.x =
      pi / 2
  }
  for (let i = 0; i < 64; i++) {
    const a = (i * pi) / 32
    box(
      base,
      i % 4 === 0 ? gold : steel,
      0.032,
      0.008,
      i % 4 === 0 ? 0.135 : 0.062,
      Math.sin(a) * 2.16,
      0.005,
      Math.cos(a) * 2.16,
      0,
    ).rotation.y = a
    if (i % 4 === 0)
      box(base, iron, 0.19, 0.172, 0.035, Math.sin(a) * 2.33, -0.13, Math.cos(a) * 2.33).rotation.y = a
  }
  plane(base, shade, 6.4, 6, 0, -0.308, 0).rotation.x = -pi / 2
  const contact = plane(turn, shade, 4.5, 3.2, 0, 0.014, 0)
  contact.rotation.x = -pi / 2
  box(body, inside, 2.68, 0.17, 1.86, 0, 0.11, 0)
  box(body, inside, 2.64, 0.02, 1.88, 0, 1.27, 0)
  box(lid, top, 2.85, 0.211, 2.02, 0, 0.11, 0, 0.027)
  const gap = box(body, light, 2.818, 0.029, 1.997, 0, 1.673, 0)
  for (let n = 0; n < 4; n++) {
    const front = n % 2 === 0,
      w = front ? 2.8 : 1.96,
      z = front ? 0.957 : 1.377
    const side = new T.Group(),
      cap = new T.Group()
    body.add(side)
    lid.add(cap)
    side.rotation.y = cap.rotation.y = (n * pi) / 2
    box(side, plank, w, 1.56, 0.097, 0, 0.85, z)
    box(side, rail, w + 0.036, 0.19, 0.111, 0, 0.125, z + 0.015, 0.022)
    box(side, iron, w + 0.056, 0.052, 0.137, 0, 0.038, z + 0.022)
    box(side, rail, w + 0.018, 0.123, 0.116, 0, 1.591, z + 0.011)
    box(side, brass, w + 0.018, 0.022, 0.123, 0, 1.65, z + 0.01, 0.006)
    box(cap, rail, w + 0.049, 0.216, 0.135, 0, 0.125, z + 0.012, 0.018)
    box(cap, iron, w + 0.068, 0.05, 0.148, 0, 0.031, z + 0.019)
    if (front) {
      plane(side, stencil, 1.075, 1.135, 0, 0.895, z + 0.057)
      plane(side, arrows, 0.33, 0.33, -0.794, 0.44, z + 0.056)
    } else {
      plane(side, arrows, 1, 1, 0, 0.805, z + 0.056)
      box(side, dark, 0.73, 0.154, 0.057, 0, 1.356, z + 0.065)
      box(side, steel, 0.56, 0.055, 0.12, 0, 1.364, z + 0.126)
    }
    for (const sign of [-1, 1]) {
      const x = sign * (w * 0.5 - 0.23)
      box(side, iron, 0.22, 1.637, 0.09, x, 0.843, z + 0.095, 0.019)
      box(cap, iron, 0.227, 0.255, 0.092, x, 0.129, z + 0.099, 0.018)
      for (const dir of [-1, 1]) {
        box(side, steel, 0.013, 1.604, 0.012, x + dir * 0.089, 0.85, z + 0.14, 0.004)
        box(cap, steel, 0.015, 0.22, 0.014, x + dir * 0.088, 0.132, z + 0.144, 0.004)
      }
      // Brass rivets and heavy cast corner guards.
      for (const h of [0.14, 0.4, 1.36, 1.56, 0.12]) {
        const p = h === 0.12 ? cap : side
        place(p, new T.CylinderGeometry(0.049, 0.049, 0.016, 12), dark, x, h, z + 0.15).rotation.x = pi / 2
        place(p, new T.CylinderGeometry(0.033, 0.038, 0.024, 6), gold, x, h, z + 0.17).rotation.x = pi / 2
      }
      box(side, iron, 0.19, 0.22, 0.079, sign * (w * 0.5 - 0.012), 0.13, z + 0.1)
      box(cap, iron, 0.175, 0.235, 0.101, sign * (w * 0.5 - 0.012), 0.122, z + 0.1)
      for (const p of [side, cap])
        place(p, new T.SphereGeometry(0.033, 8, 6), brass, sign * (w * 0.5 - 0.04), 0.13, z + 0.151)
    }
    batch(side)
    batch(cap)
  }
  for (const x of [-1.17, 1.17]) {
    box(lid, iron, 0.232, 0.053, 2.13, x, 0.23, 0)
    for (const z of [-0.83, 0.83])
      place(lid, new T.CylinderGeometry(0.045, 0.05, 0.024, 6), gold, x, 0.269, z)
  }
  for (const z of [-0.75, 0.75]) box(lid, iron, 2.86, 0.046, 0.22, 0, 0.242, z)
  for (const x of [-1.39, 1.39])
    for (const z of [-0.966, 0.966]) {
      box(body, iron, 0.143, 1.63, 0.143, x, 0.84, z)
      box(lid, iron, 0.16, 0.25, 0.165, x, 0.126, z)
    }
  // Numbered paper seal pivots around the pin on the right strap.
  const string = place(lid, new T.TorusGeometry(0.115, 0.011, 6, 28), brass, 1.095, 0.012, 1.15)
  string.scale.set(0.57, 1.3, 1)
  string.rotation.z = -0.55
  const tag = new T.Group()
  lid.add(tag)
  tag.position.set(1.04, -0.101, 1.166)
  plane(tag, label, 0.385, 0.6, 0, -0.228, 0)
  body.remove(gap)
  batch(body)
  body.add(gap)
  batch(lid)
  batch(base)
  const lock = new T.Group()
  body.add(lock)
  place(lock, new T.TorusGeometry(0.15, 0.045, 9, 25), gold, 0, 1.16, 1.13)
  box(lock, gold, 0.48, 0.39, 0.14, 0, 0.91, 1.14, 0.045)
  box(lock, dark, 0.048, 0.14, 0.02, 0, 0.89, 1.22)
  place(lock, new T.SphereGeometry(0.055), dark, 0, 0.95, 1.225)
  const animateHall =
    gallery && !current().collection ? undefined : hall(scene, turn, batch, current(), rail, steel)
  const extras: T.Group[] = []
  const preview: T.Group[] = []
  // Small fixed steps keep collisions stable even when mobile render frames are dropped.
  const bodies: { v: T.Vector3; pos: T.Vector3 }[] = []
  let simulated = 0
  function collide(nodes: T.Group[], t: number) {
    if (!bodies.length) {
      simulated = 0
      nodes.forEach((_, i) =>
        bodies.push({
          pos: new T.Vector3(((i % 3) - 1) * 0.25, 1.45, 0.2),
          v: new T.Vector3(((i % 3) - 1) * 2.9, 5.4 - i * 0.37, Math.sin(i * 2) * 1.1),
        }),
      )
    }
    const step = 1 / 90,
      radius = nodes.length === 6 ? 0.45 : 0.58
    while (simulated < t) {
      simulated += step
      bodies.forEach(({ pos, v }, i) => {
        if (simulated < 0.095 + 0.055 * i) return
        v.y -= 14 * step
        pos.addScaledVector(v, step)
        if (pos.y < 0.8 && v.y < 0) {
          pos.y = 0.8
          v.y *= -0.54
        }
        if (Math.abs(pos.x) > 1.68 && pos.x * v.x > 0) v.x *= -0.72
        for (let j = 0; j < i; j++) {
          const b = bodies[j],
            axis = pos.clone().sub(b.pos)
          const distance = axis.length()
          if (distance >= 2 * radius) continue
          axis.normalize()
          const impact = Math.min(0, v.clone().sub(b.v).dot(axis)) * 0.79
          v.addScaledVector(axis, -impact)
          b.v.addScaledVector(axis, impact)
          pos.addScaledVector(axis, radius - distance / 2)
          b.pos.addScaledVector(axis, distance / 2 - radius)
        }
      })
    }
    nodes.forEach((o, i) =>
      o.position.lerpVectors(bodies[i].pos, o.position, ease(Math.max(0, t - 0.8) / 0.65)),
    )
  }
  let pan = 0,
    focus = 0
  const key = new T.DirectionalLight(0xffecd2, 2.38)
  key.position.set(-3, 6, 4)
  const configureShadows = () => {
    key.castShadow = renderer.shadowMap.enabled = level >= 2
    renderer.shadowMap.type = T.PCFShadowMap
  }
  configureShadows()
  Object.assign(key.shadow.camera, { left: -3.5, right: 3.5, top: 4, bottom: -3, near: 0.35, far: 17 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.normalBias = 0.018
  key.shadow.bias = -0.0003
  function shadowMesh(node: T.Object3D) {
    if (node instanceof T.Mesh && !node.material.transparent) {
      node.castShadow = true
      node.receiveShadow = true
    }
  }
  turn.traverse(shadowMesh)
  base.traverse((o) => {
    if (o instanceof T.Mesh) o.receiveShadow = true
  })
  const rim = new T.DirectionalLight(0xffc670, 3.7)
  rim.position.set(1, 4, -4)
  const cool = new T.DirectionalLight(0xb7dfff, 0.83)
  cool.position.set(5, 1, -2)
  const pulse = new T.PointLight(0xffac35, 1.6, 5, 2)
  pulse.position.set(-0.4, 3, 1.65)
  scene.add(key, rim, cool, pulse, new T.HemisphereLight(0xfff0da, 0xc89d91, 1.16))
  // Prefer a crisp still image. If frames start missing their budget, spend fewer
  // pixels on movement and restore native detail when the crate settles.
  let slow = false,
    fastMode = false,
    dirty = true,
    idle = false
  let measured = 0,
    total = 0
  const resize = () => {
    dirty = true
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(
      Math.min(
        [1, 1.45, 1.85, 2.4][level] ?? 1.45,
        Math.sqrt(([480000, 980000, 1700000, 2600000][level] ?? 980000) / (w * h)),
        fastMode
          ? Math.min(1.35, 540 / h)
          : Math.min(
              (current().players?.length ?? 0) > 4 ? 1.45 : 2,
              Math.max(1.35, devicePixelRatio),
              (level === 3 ? 1650 : 1050) / h,
            ),
      ),
    )
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.zoom = Math.min(1, (1.045 * w) / h)
    camera.updateProjectionMatrix()
  }
  const baseZoom = () => Math.min(1, 1.045 * camera.aspect)
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  let desired = -0.45,
    yaw = desired,
    dragging = false,
    x = 0,
    hover = 0
  const down = (e: PointerEvent) => {
    if (current().opening || current().paused || current().scanning) return
    canvas.setPointerCapture(e.pointerId)
    dragging = true
    x = e.clientX
    previousY = e.clientY
  }
  const move = (e: PointerEvent) => {
    if (dragging) {
      desired += ((e.clientX - x) * 6) / canvas.clientHeight
      if (current().opened)
        tiltGoal = T.MathUtils.clamp(
          tiltGoal + ((e.clientY - previousY) * 4) / canvas.clientHeight,
          -1.27,
          1.27,
        )
      previousY = e.clientY
      x = e.clientX
    } else hover = (e.offsetX / canvas.clientWidth - 0.5) * 0.23
  }
  function leave() {
    hover = 0
  }
  function release() {
    dragging = false
    hover = 0
  }
  function keydown(e: KeyboardEvent) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      desired += e.key === 'ArrowRight' ? 0.35 : -0.35
    }
  }
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('lostpointercapture', release)
  canvas.addEventListener('pointerleave', leave)
  canvas.addEventListener('keydown', keydown)
  let last = performance.now(),
    time = 0,
    entry = 0,
    round = current().round,
    price = current().price,
    bidAge = 2
  let wind = 0,
    flight = 0,
    frame = 0
  let lastColor = ''
  const warm = new T.Color(0xffffcf)
  const adjust = () => {
    level = quality()
    configureShadows()
    resize()
  }
  window.addEventListener('quality', adjust)
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw)
    const state = current()
    if (state.paused && !dirty) return
    if (!dirty && now - last < (menu ? 40 : [32, 22, 15, 10][level])) return
    if (
      document.hidden ||
      (!dirty &&
        !dragging &&
        !state.opening &&
        !state.urgent &&
        entry === 1 &&
        bidAge > 1 &&
        (!state.opened || flight > 1.8) &&
        now - last < (state.reduced ? 120 : state.opened ? 30 : 48))
    )
      return
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
    last = now
    const p = current()
    if (p.paused) {
      if (dirty) {
        renderer.render(scene, camera)
        dirty = false
      }
      return
    }
    time += dt
    if (p.garage && !preview.length) {
      p.garage.forEach((id, i) => {
        const obj = createModel(items[id].name)
        obj.scale.setScalar(0.72)
        obj.position.set(((i % 3) - 1) * 0.91, i < 3 ? 0.56 : 1.49, 0.12)
        obj.rotation.y = (i - 2) * 0.15
        turn.add(obj)
        preview.push(obj)
      })
      desired = yaw = 0
    } else if (!p.garage && preview.length) {
      preview.splice(0).forEach(disposeModel)
      desired = -0.4
    }
    if (p.garage) desired = T.MathUtils.clamp(desired, -0.85, 0.85)
    const focusTarget =
      p.allIn && p.leader != null ? (p.leader / Math.max(1, (p.players?.length ?? 4) - 1) - 0.5) * 2 : 0
    focus = T.MathUtils.damp(focus, focusTarget, 4, dt)
    pan = T.MathUtils.damp(pan, p.garage ? 1 : 0, 7, dt)
    const loadModel = p.index >= 0 && (p.opening || p.opened)
    if (model && (!loadModel || model.name !== items[p.index].name)) {
      bodies.length = 0
      extras.splice(0).forEach(disposeModel)
      disposeModel(model)
      model = undefined
    }
    if (loadModel && !model) {
      model = createModel(items[p.index].name)
      model.traverse(shadowMesh)
      model.visible = false
      scene.add(model)
      for (const i of p.cargo?.slice(1) ?? []) {
        const extra = createModel(items[i].name)
        extra.traverse(shadowMesh)
        extra.visible = false
        extras.push(extra)
        scene.add(extra)
      }
      flight = 0
      spin = tilt = tiltGoal = 0
      dirty = true
      if (gallery) desired = yaw = -0.26
    }
    if (round !== p.round || (!p.opened && lastOpened)) {
      round = p.round
      entry = 0
      flight = 0
      wind = 0
      desired = yaw = -0.45
      label.map!.dispose()
      label.map = ticket(round)
    }
    lastOpened = p.opened
    if (p.price !== price) {
      price = p.price
      bidAge = 0
    }
    bidAge += dt
    entry = p.reduced ? 1 : Math.min(1, entry + dt * 1.55)
    if (p.opening) wind += dt
    if (p.opened) flight = p.reduced ? 3 : flight + dt * (p.boom && flight < 0.72 ? 0.43 : 1)
    if (p.opening || p.scanning) {
      desired = -0.31 + Math.round((desired + 0.31) / (2 * pi)) * 2 * pi
      hover = 0
    }
    const rarity = ['#ffab29', '#43abff', '#c05efa', '#ffbc22', '#ff3585'][p.tier ?? 0]
    const color = p.opened ? p.color : p.urgent ? '#ff3921' : rarity
    lock.visible = !!p.golden && !p.opened
    for (const m of [plank, top, rail]) {
      m.color.set(p.golden ? '#ffc429' : '#fff5eb')
      m.emissive.set(p.golden ? '#955307' : '#000000')
    }
    iron.color.set(p.golden ? '#ffc84c' : (p.tier ?? 0) > 0 ? rarity : '#373439')
    iron.emissive.set((p.tier ?? 0) > 0 ? rarity : '#000000').multiplyScalar(0.14)
    rim.color.set(rarity)
    const moving =
      dragging ||
      !!p.garage ||
      pan > 0.01 ||
      Math.abs(focusTarget - focus) > 0.01 ||
      Math.abs(tilt - tiltGoal) > 0.002 ||
      Math.abs(desired + hover - yaw) > 0.002 ||
      entry < 1 ||
      bidAge < 0.68 ||
      p.opening ||
      (p.opened && !p.reduced)
    if (!menu && moving && !slow && dt > 0 && dt < 0.1) {
      total += dt
      measured++
      if (measured >= 18) {
        slow = total / measured > (level === 0 ? 0.045 : 0.032)
        measured = 0
        total = 0
      }
    }
    if (fastMode !== (moving && slow)) {
      fastMode = moving && slow
      resize()
    }
    if ((slow || p.reduced) && !moving && !dirty && idle && lastColor === color) return
    idle = !moving
    dirty = false
    lastColor = color
    yaw = T.MathUtils.damp(yaw, desired + hover, dragging ? 28 : 11, dt)
    tilt = T.MathUtils.damp(tilt, tiltGoal, 14, dt)
    const tension = p.opening && !p.reduced ? Math.min(1, wind / 1.45) : 0
    const motion = p.reduced ? 0 : 1
    const kick = motion * Math.sin(bidAge * 19) * Math.exp(-bidAge * 6)
    turn.rotation.y =
      (p.opened ? -0.31 : yaw) -
      (1 - ease(entry)) * 0.9 +
      motion * (slow ? 0 : Math.sin(time * 0.65) * 0.063) +
      kick * 0.1
    turn.rotation.z = tension * Math.sin(time * 95) * (0.015 + Math.min(0.045, p.price / 20000))
    turn.position.x = tension * 0.032 * Math.sin(time * 83)
    const amount = ease(flight * 1.7)
    const zoom =
      baseZoom() *
      (1 +
        0.26 * pan +
        0.075 * Math.abs(focus) * motion +
        0.205 * tension * tension +
        0.055 * motion * Number(!gallery && p.opened) * Math.exp(-flight * 7))
    if (Math.abs(zoom - camera.zoom) > 0.0001) {
      camera.zoom = zoom
      camera.updateProjectionMatrix()
    }
    if (animateHall) {
      const orbit =
        motion *
        (0.36 * Math.sin(time * 0.48) + 0.92 * tension + 0.92 * Math.exp(-flight * 6) * Number(p.opened))
      camera.position.set(
        orbit +
          (p.opened && (p.tier ?? 0) >= 3 ? Math.sin(flight * 2) * 1.45 * motion : 0) +
          focus * motion * 2.2,
        4.45 - tension * 0.92 - pan * 2.85,
        12.2,
      )
      camera.lookAt(focus * motion * 0.75, 0.89 + 0.12 * tension + 0.2 * pan, 0)
      if (menu) {
        camera.position.set(orbit * 1.6, 3.25, 12.5)
        camera.lookAt(0, 1.12, 0)
      }
      animateHall(p, time, tension, flight, kick, camera.aspect)
    }
    body.visible = !p.storage
    turn.scale.setScalar(p.storage ? 1 - 0.16 * amount : 1 - 0.41 * amount)
    // The lid clears the mouth first. The item follows a gravity arc, then
    // settles into a slower hover while pointer input controls its yaw and pitch.
    if (model && p.opened) {
      const t = Math.max(0, flight - 0.095) * (p.venue === 'Mars' ? 0.68 : 1)
      const rise = Math.min(1, t / 0.46)
      const lift = 1 - (1 - rise) ** 2
      const settle = Math.max(0, t - 0.46)
      const bob = motion * Math.sin(settle * 2.7) * 0.046
      const altitude = 1.11 + 1.22 * lift - 0.235 * (1 - Math.cos(settle * 9) * Math.exp(-settle * 6)) + bob
      const spinIn = ease(t / 0.94)
      const launch = gallery ? ease(flight * 3.2) : ease(t / 0.64)
      const modelScale = extras.length === 5 ? 0.91 : p.storage || p.collection ? 1.41 : gallery ? 3.32 : 1.69
      const jump = gallery ? 0 : Math.sin(pi * rise)
      if (!dragging && flight > (gallery ? 0.35 : 1.15)) spin += dt * motion * (gallery ? 0.55 : 0.79)
      model.visible = launch > 0
      model.scale.setScalar(modelScale * launch)
      model.position.set(0, gallery ? 0.92 + bob : altitude, gallery ? 0 : jump * 0.49)
      if (extras.length === 5) model.position.set(-1.28 * launch, altitude, 0.04)
      if (p.collection) model.position.y = 1.63 + bob
      extras.forEach((other, i) => {
        const reveal = ease(Math.max(0, flight - 0.12 * (i + 1)) * 1.9)
        other.visible = reveal > 0
        other.position.set((i % 2 ? 1 : -1) * 1.54 * reveal, 1.34 + bob + 0.46 * Math.sin(reveal * pi), 0.24)
        if (extras.length === 5) {
          const j = i + 1
          other.position.set(((j % 3) - 1) * 1.28 * reveal, j < 3 ? altitude : 0.95 + bob, 0.12)
        }
        other.scale.setScalar(reveal * (extras.length === 5 ? 0.91 : 1.12))
        other.rotation.set(tilt, yaw + spin + reveal * pi * 2, 0, 'YXZ')
      })
      if (!gallery && extras.length && flight < 1.45 && !p.reduced) collide([model, ...extras], flight)
      const rotation = gallery ? -0.64 * (1 - launch) : -2 * pi * (1 - spinIn)
      model.rotation.set(tilt - 0.1 + 0.36 * jump, yaw + rotation + spin, 0.29 * jump, 'YXZ')
    }
    if (model && p.tier === 4 && p.opened && !p.gallery && !p.reduced) {
      model.rotation.z += Math.sin(flight * 4 + p.index) * 0.18
      model.position.y += 0.12 * Math.sin(flight * (2 + (p.index % 4)))
    }
    flare.visible = !p.collection && !gallery && p.opened && !p.reduced
    wave.visible = flare.visible && flight < 0.65
    if (flare.visible) {
      flare.rotation.y = time * 0.39
      flareMaterial.uniforms.tint.value.set(p.color)
      flareMaterial.uniforms.power.value = 0.49 + Math.exp(-flight * 4) * 2.1
      waveMaterial.color.set(p.color)
      waveMaterial.opacity = Math.max(0, 1 - flight / 0.65)
      wave.scale.setScalar(0.26 + flight * (4 + (p.tier ?? 0) * 1.5))
    }

    const bounce =
      entry < 0.55
        ? 1.25 * (1 - (entry / 0.55) ** 2)
        : (0.105 * Math.abs(Math.sin((entry - 0.55) * 14)) * (1 - entry)) / 0.45
    body.position.y = bounce
    lid.visible = !p.storage && !p.opened
    lid.position.set(
      flight * 3,
      1.691 + bounce + flight * (10 - 5 * flight) + tension * Math.abs(Math.sin(time * 36)) * 0.044,
      -flight * 2,
    )
    lid.rotation.set(-flight * 4, flight * 3, -flight * 4)
    tag.rotation.z =
      -0.235 +
      motion *
        ((slow ? 0 : Math.sin(3 * time) * 0.046) + 0.45 * kick + Math.sin(entry * 14) * (1 - entry) * 0.6) +
      tension * 0.2 * Math.sin(time * 23)
    contact.scale.setScalar(1 + bounce * 0.16)
    gap.visible = !p.opened
    gap.scale.y = 1 + tension * (2.2 + Math.sin(time * 36))
    gap.position.y = 1.673 + tension * 0.029
    stencil.opacity = 1 - amount
    light.color.set(color)
    core.color.set(color).lerp(warm, 0.67)
    pulse.color.set(color)
    pulse.intensity =
      1.55 + motion * 0.26 * Math.sin(time * 2) + 4 * Math.abs(kick) + tension * 4 + amount * 2
    key.intensity = 2.38 + tension * Math.sin(time * 24) * Math.min(1.7, 0.4 + p.price / 620)
    pulse.position.set(-0.4, p.opened ? 1.18 : 3, 1.65)
    if (p.opened) pulse.intensity = gallery ? 0.45 : 1.2 + 4.8 * Math.exp(-3 * flight)
    renderer.render(scene, camera)
  }
  draw(last)
  return () => {
    window.removeEventListener('quality', adjust)
    cancelAnimationFrame(frame)
    observer.disconnect()
    canvas.removeEventListener('pointerdown', down)
    canvas.removeEventListener('pointermove', move)
    canvas.removeEventListener('lostpointercapture', release)
    canvas.removeEventListener('pointerleave', leave)
    canvas.removeEventListener('keydown', keydown)
    const materials = new Set<T.Material>()
    scene.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose()
      if (o instanceof T.Mesh) {
        o.geometry.dispose()
        materials.add(o.material)
      }
    })
    materials.forEach((m) => {
      if ('map' in m && m.map instanceof T.Texture) m.map.dispose()
      m.dispose()
    })
    key.shadow.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
}
