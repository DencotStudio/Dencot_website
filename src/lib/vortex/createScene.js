import * as THREE from 'three'
import { catalogue, CATALOGUE_COUNT as N } from '../../data/catalogue'
import { createCardTexture, loadImage } from './cardArt'

const CARD_W = 2.5
const CARD_H = 1.5625
const SEG_W = 40

const RIGS = {
  wide: {
    axis: new THREE.Vector3(1.6, -0.45, 0),
    r: 2.8,
    step: 0.8,
    dz: 1.35,
    z0: -5.4,
    tilt: 0.86,
    theta0: 2.75,
    dir: -1,
    fov: 50,
  },
  tall: {
    axis: new THREE.Vector3(0.65, -0.75, 0),
    r: 2.45,
    step: 0.82,
    dz: 1.4,
    z0: -6.4,
    tilt: 0.95,
    theta0: 1.95,
    dir: -1,
    fov: 64,
  },
}

function hexToVec3(hex) {
  const c = new THREE.Color(hex)
  return new THREE.Vector3(c.r, c.g, c.b)
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
}

function easeOutQuart(t) {
  return 1 - (1 - t) ** 4
}

function bendGeometry(geo, k) {
  const prev = geo.userData.bendK
  if (prev != null && Math.abs(prev - k) < 0.0025) return
  geo.userData.bendK = k

  const pos = geo.attributes.position
  const nor = geo.attributes.normal
  const base = geo.userData.base
  if (!base) {
    geo.userData.base = new Float32Array(pos.array)
  }
  const src = geo.userData.base
  if (Math.abs(k) < 1e-4) {
    pos.array.set(src)
    for (let i = 0; i < nor.count; i++) {
      nor.setXYZ(i, 0, 0, 1)
    }
  } else {
    for (let i = 0; i < pos.count; i++) {
      const x = src[i * 3]
      const y = src[i * 3 + 1]
      const xp = Math.sin(x * k) / k
      const zp = (1 - Math.cos(x * k)) / k
      pos.setXYZ(i, xp, y, zp)
      nor.setXYZ(i, -Math.sin(x * k), 0, Math.cos(x * k))
    }
  }
  pos.needsUpdate = true
  nor.needsUpdate = true
}

const cardVert = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vNormal;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

const cardFrag = /* glsl */ `
uniform sampler2D map;
uniform vec3 uColor;
uniform vec3 uStage;
uniform vec3 uLit;
uniform vec3 uCore;
uniform float uAlpha;
uniform float uFog;
uniform float uHover;
uniform float uGlint;
uniform float uBack;
varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vNormal;

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 uv = vUv;
  vec2 p = (uv - 0.5) * vec2(2.5, 1.5625);
  float d = sdRoundBox(p, vec2(1.25, 0.78125), 0.085);
  float aa = fwidth(d) * 1.2;
  float cover = 1.0 - smoothstep(-aa, aa, d);
  if (cover < 0.002) discard;

  vec3 col = uColor;
  if (!gl_FrontFacing) {
    col *= 0.58;
  } else {
    col = texture2D(map, uv).rgb;
  }

  vec3 N = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float facing = clamp(dot(N, V), 0.0, 1.0);
  col *= 0.84 + 0.16 * facing;

  float edgeGlow = smoothstep(-0.05, 0.0, -d);
  float fresnel = pow(1.0 - facing, 3.0);
  vec3 toCore = normalize(uCore - vWorldPos);
  float lambert = clamp(dot(N, toCore), 0.0, 1.0);
  col += uLit * (edgeGlow * 0.3 + fresnel * 0.22) * (0.35 + lambert);

  if (uGlint > -0.4 && uGlint < 1.6) {
    float g = uv.x * 0.85 + uv.y * 0.4 - uGlint;
    col += uLit * 0.2 * exp(-60.0 * g * g);
  }
  col += uHover * 0.035;
  col = mix(col, uStage, uFog);
  gl_FragColor = vec4(col, cover * uAlpha);
}
`

const bgVert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

const bgFrag = /* glsl */ `
uniform vec2 uRes;
uniform vec2 uCorePx;
uniform vec3 uStage;
uniform vec3 uAccent;
uniform float uSpin;
uniform float uDisp;
uniform float uTravel;
uniform float uOpen;
uniform float uTime;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;
  vec2 p = (gl_FragCoord.xy - uCorePx) / uRes.y;
  float r = length(p);
  float a = atan(p.y, p.x);
  float S = uSpin * 2.0 + uDisp * 0.15;
  float vignette = smoothstep(1.3, 0.15, length((uv - 0.5) * vec2(aspect, 1.0)));
  float rays = pow((0.5 + 0.5 * sin(9.0 * a + 2.0 * S)) * (0.5 + 0.5 * sin(23.0 * a - 3.0 * S + 1.7)), 3.0)
    * exp(-2.4 * r) * smoothstep(0.0, 0.14, r);
  float rings = pow(1.0 - abs(fract(log(r + 0.001) * 2.4 - uTravel) - 0.5) * 2.0, 22.0)
    * smoothstep(0.06, 0.35, r) * exp(-1.1 * r);
  float halo = exp(-5.2 * r);
  float core = exp(-260.0 * r * r);
  vec3 tint = mix(vec3(1.0, 0.96, 0.95), uAccent, 0.5);
  vec3 colour = uStage * mix(0.5, 1.0, vignette)
    + tint * (halo * 0.26 + rays * 0.15)
    + vec3(1.0) * rings * 0.04
    + vec3(1.0, 0.97, 0.96) * core * 0.72;
  colour *= 1.0 - uOpen * 0.6;
  float grain = (hash(gl_FragCoord.xy + uTime) - 0.5) * 0.04;
  colour += grain;
  gl_FragColor = vec4(colour, 1.0);
}
`

const portraitRig = { ...RIGS.wide, fov: RIGS.tall.fov, z0: -5.9, r: 2.55 }

function getRig(aspect) {
  // Same spiral axis/dir always — only FOV/depth tweak for portrait so orientation never flips.
  if (aspect < 0.85) return portraitRig
  return RIGS.wide
}

export function createVortexScene({ stageEl, slotEl, onFrame, reducedMotion }) {
  const stageColor = new THREE.Color('#1a1714')
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  if ('outputColorSpace' in renderer) {
    renderer.outputColorSpace = THREE.SRGBColorSpace
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
  renderer.setClearColor(stageColor, 1)
  stageEl.appendChild(renderer.domElement)
  Object.assign(renderer.domElement.style, {
    display: 'block',
    width: '100%',
    height: '100%',
  })

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 120)
  camera.position.set(0, 0, 0)

  const bgMat = new THREE.ShaderMaterial({
    uniforms: {
      uRes: { value: new THREE.Vector2(1, 1) },
      uCorePx: { value: new THREE.Vector2(0.5, 0.5) },
      uStage: { value: stageColor.clone() },
      uAccent: { value: new THREE.Vector3(0.6, 0.5, 0.35) },
      uSpin: { value: 0 },
      uDisp: { value: 0 },
      uTravel: { value: 0 },
      uOpen: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: bgVert,
    fragmentShader: bgFrag,
    depthTest: false,
    depthWrite: false,
  })
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat)
  bg.frustumCulled = false
  bg.renderOrder = -10
  scene.add(bg)

  const cards = []
  const raycaster = new THREE.Raycaster()
  const pointerNDC = new THREE.Vector2()
  const worldUp = new THREE.Vector3(0, 1, 0)
  const tmpN = new THREE.Vector3()
  const tmpUp = new THREE.Vector3()
  const tmpRight = new THREE.Vector3()
  const tmpMat = new THREE.Matrix4()
  const tmpQuat = new THREE.Quaternion()
  const camQuat = new THREE.Quaternion()
  const coreWorld = new THREE.Vector3()
  const coreNDC = new THREE.Vector3()
  const slotPos = new THREE.Vector3()
  const spiralPos = new THREE.Vector3()
  const flightPos = new THREE.Vector3()
  const ndcVec = new THREE.Vector3()
  const spiralQuat = new THREE.Quaternion()
  const openQuat = new THREE.Quaternion()
  const tiltQuat = new THREE.Quaternion()
  const rollQuat = new THREE.Quaternion()
  const tiltEuler = new THREE.Euler()
  const rollAxis = new THREE.Vector3(0, 0, 1)
  const palette = catalogue.map((item) => hexToVec3(item.colour))
  const frameState = {
    disp: 0,
    index: 0,
    hovered: -1,
    openIndex: -1,
    openAmount: 0,
  }

  // Start at rest — a large negative intro disp caused a fast warp/spin on every refresh.
  let disp = 0
  let target = 0
  let warp = 0
  let spin = 0
  let travel = 0
  let openAmount = 0
  let look = { x: 0, y: 0 }
  let lookT = { x: 0, y: 0 }
  let accent = hexToVec3(catalogue[0]?.colour || '#a89268')
  let accentT = accent.clone()
  let hovered = -1
  let openIndex = -1
  let time = 0
  let last = performance.now()
  let running = true
  let visible = true
  let drag = null
  let pointer = { x: 0, y: 0 }
  let curvatureCache = -1
  let synced = false
  let warmUp = 0.9
  let cardsIdle = false
  let raf = 0

  const placeholder = document.createElement('canvas')
  placeholder.width = 4
  placeholder.height = 4
  const pctx = placeholder.getContext('2d')

  for (let i = 0; i < N; i++) {
    const item = catalogue[i]
    pctx.fillStyle = item.colour
    pctx.fillRect(0, 0, 4, 4)
    const tex = new THREE.CanvasTexture(placeholder)
    tex.colorSpace = THREE.NoColorSpace
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
    tex.generateMipmaps = true
    tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.magFilter = THREE.LinearFilter

    const geo = new THREE.PlaneGeometry(CARD_W, CARD_H, SEG_W, 1)
    geo.computeBoundingSphere()
    if (geo.boundingSphere) geo.boundingSphere.radius *= 1.5
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        map: { value: tex },
        uColor: { value: hexToVec3(item.colour) },
        uStage: { value: stageColor.clone() },
        uLit: { value: new THREE.Vector3(1, 0.96, 0.95) },
        uCore: { value: coreWorld },
        uAlpha: { value: 1 },
        uFog: { value: 0 },
        uHover: { value: 0 },
        uGlint: { value: -1 },
        uBack: { value: 0 },
      },
      vertexShader: cardVert,
      fragmentShader: cardFrag,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      depthTest: true,
      toneMapped: false,
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.frustumCulled = false
    mesh.userData = {
      index: i,
      hover: 0,
      openProgress: 0,
      openTarget: 0,
      openSign: 1,
      glint: -1,
      k: 0.42,
    }
    scene.add(mesh)
    cards.push({ mesh, item, tex })
  }
  const pickMeshes = cards.map((c) => c.mesh)

  async function paintCards() {
    await Promise.all([
      document.fonts.load('800 64px Anybody'),
      document.fonts.load('900 100px Anybody'),
    ]).catch(() => {})
    await Promise.all(
      catalogue.map(async (item, i) => {
        const img = await loadImage(item.image)
        const canvas = createCardTexture(item, img)
        const tex = new THREE.CanvasTexture(canvas)
        tex.colorSpace = THREE.NoColorSpace
        tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
        tex.generateMipmaps = true
        tex.minFilter = THREE.LinearMipmapLinearFilter
        tex.magFilter = THREE.LinearFilter
        cards[i].mesh.material.uniforms.map.value.dispose?.()
        cards[i].mesh.material.uniforms.map.value = tex
        cards[i].tex = tex
      }),
    )
  }
  paintCards()

  function spiralSlot(j, d, rig, warpAmt, spinAmt) {
    // Keep X continuous across scroll. Threshold used to be hardcoded 11.5 (for N=14);
    // with fewer catalogues that made the front card jump to the back on first scroll.
    let X = ((j - d) % N + N) % N
    const wrapAt = Math.max(N * 0.5, N - 2.5)
    if (X > wrapAt) X -= N
    const U =
      rig.theta0 +
      rig.dir * X * rig.step * (1 - warpAmt * 0.06) +
      spinAmt
    const z = rig.z0 - X * rig.dz * (1 + warpAmt * 0.2)
    slotPos.set(
      rig.axis.x + rig.r * Math.cos(U),
      rig.axis.y + rig.r * Math.sin(U),
      z,
    )
    return { X, U }
  }

  function orientation(U, tilt, hover) {
    tmpN.set(-Math.cos(U), -Math.sin(U), tilt * (1 + hover * 0.35)).normalize()
    tmpUp.copy(worldUp).addScaledVector(tmpN, -tmpN.y).normalize()
    tmpRight.crossVectors(tmpUp, tmpN).normalize()
    tmpUp.crossVectors(tmpN, tmpRight).normalize()
    tmpMat.makeBasis(tmpRight, tmpUp, tmpN)
    tmpQuat.setFromRotationMatrix(tmpMat)
  }

  function resize() {
    const w = stageEl.clientWidth || 1
    const h = stageEl.clientHeight || 1
    const aspect = w / h
    const rig = getRig(aspect)
    camera.aspect = aspect
    camera.fov = rig.fov
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    bgMat.uniforms.uRes.value.set(w, h)
  }

  const ro = new ResizeObserver(resize)
  ro.observe(stageEl)
  resize()

  const io = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting
      if (visible) wake()
    },
    { rootMargin: '20% 0px', threshold: 0 },
  )
  io.observe(stageEl)

  const onVis = () => {
    running = document.visibilityState !== 'hidden'
    if (running) wake()
  }
  document.addEventListener('visibilitychange', onVis)

  function wake() {
    if (raf !== 0 || !running) return
    last = performance.now()
    raf = requestAnimationFrame(tick)
  }

  function emitFrame(index) {
    frameState.disp = disp
    frameState.index = index
    frameState.hovered = hovered
    frameState.openIndex = openIndex
    frameState.openAmount = openAmount
    onFrame?.(frameState)
  }

  function setTarget(t) {
    const next = THREE.MathUtils.clamp(t, 0, Math.max(0, N - 1))
    if (next !== target) cardsIdle = false
    target = next
    // First scroll sync: snap so refresh doesn't animate across the whole spiral.
    if (!synced) {
      disp = next
      warp = 0
      synced = true
    }
    wake()
  }

  function openCase(index) {
    if (openIndex >= 0 && openIndex !== index) {
      cards[openIndex].mesh.userData.openTarget = 0
    }
    openIndex = index
    cardsIdle = false
    const card = cards[index]
    card.mesh.userData.openTarget = 1
    card.mesh.userData.openSign = Math.random() < 0.5 ? -1 : 1
    setTarget(index)
  }

  function closeCase() {
    if (openIndex < 0) return
    cards[openIndex].mesh.userData.openTarget = 0
    openIndex = -1
    cardsIdle = false
    wake()
  }

  function pickCard(clientX, clientY) {
    const rect = stageEl.getBoundingClientRect()
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1
    pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1
    raycaster.setFromCamera(pointerNDC, camera)
    const hits = raycaster.intersectObjects(pickMeshes, false)
    for (const hit of hits) {
      const idx = hit.object.userData.index
      if (hit.object.material.uniforms.uAlpha.value > 0.35) return idx
    }
    return -1
  }

  function flightTarget(rig) {
    if (!slotEl) return flightPos.set(0, 0, -4)
    const rect = slotEl.getBoundingClientRect()
    const stage = stageEl.getBoundingClientRect()
    const slotW = rect.width
    const slotH = rect.height
    const F = Math.max(40, Math.min(slotW, slotH * 1.6))
    const D = (CARD_W * stage.height) / (2 * F * Math.tan((camera.fov * Math.PI) / 360))
    const cx = rect.left + rect.width / 2 - stage.left
    const cy = rect.top + rect.height / 2 - stage.top
    const ndcX = (cx / stage.width) * 2 - 1
    const ndcY = -((cy / stage.height) * 2) + 1
    ndcVec.set(ndcX, ndcY, 0.5).unproject(camera)
    ndcVec.sub(camera.position).normalize()
    return flightPos.copy(camera.position).addScaledVector(ndcVec, D)
  }

  function tick(now) {
    raf = 0
    if (!running) return
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
    last = now
    time += dt

    const rate = reducedMotion ? 40 : 6
    const prev = disp
    disp += (target - disp) * (1 - Math.exp(-rate * dt))
    const openGoal = openIndex >= 0 ? 1 : 0
    openAmount += (openGoal - openAmount) * (1 - Math.exp(-5 * dt))

    // Offscreen + closed: catch the scroll target, then stop until needed.
    if (!visible && openIndex < 0 && openAmount < 0.01 && !drag) {
      if (Math.abs(target - disp) < 0.0008) return
      raf = requestAnimationFrame(tick)
      return
    }

    const w = stageEl.clientWidth || 1
    const h = stageEl.clientHeight || 1
    const rig = getRig(w / h)
    const v = dt > 0 ? (disp - prev) / dt : 0
    warmUp = Math.max(0, warmUp - dt)
    const warpGate = reducedMotion ? 0 : 1 - THREE.MathUtils.smoothstep(warmUp, 0, 0.55)
    const warpT = THREE.MathUtils.clamp(Math.abs(v) * 0.22, 0, 0.85) * warpGate
    warp += (warpT - warp) * (1 - Math.exp(-5 * dt))
    // Background rays only — cards stay scroll-driven so direction never fights idle spin.
    if (!reducedMotion) spin = disp * 0.12 + time * 0.02 * (1 - openAmount * 0.7)
    travel = disp * 0.5 + (reducedMotion ? 0 : time * 0.04)

    look.x += (lookT.x - look.x) * (1 - Math.exp(-3 * dt))
    look.y += (lookT.y - look.y) * (1 - Math.exp(-3 * dt))
    camera.rotation.x = reducedMotion ? 0 : look.y * 0.035
    camera.rotation.y = reducedMotion ? 0 : -look.x * 0.05

    const idx = Math.round(THREE.MathUtils.clamp(disp, 0, Math.max(0, N - 1)))
    const accentSrc = palette[openIndex >= 0 ? openIndex : idx] || palette[0]
    if (accentSrc) accentT.copy(accentSrc)
    accent.lerp(accentT, 1 - Math.exp(-3 * dt))
    bgMat.uniforms.uAccent.value.copy(accent)
    bgMat.uniforms.uSpin.value = spin
    bgMat.uniforms.uDisp.value = disp
    bgMat.uniforms.uTravel.value = travel
    bgMat.uniforms.uOpen.value = openAmount
    bgMat.uniforms.uTime.value = time

    coreWorld.set(rig.axis.x, rig.axis.y, rig.z0 - rig.dz * 12)
    coreNDC.copy(coreWorld).project(camera)
    bgMat.uniforms.uCorePx.value.set(
      (coreNDC.x * 0.5 + 0.5) * w,
      (coreNDC.y * 0.5 + 0.5) * h,
    )

    const settled =
      cardsIdle &&
      hovered < 0 &&
      openIndex < 0 &&
      openAmount < 0.001 &&
      Math.abs(target - disp) < 0.0004 &&
      warp < 0.002
    if (settled) {
      if (visible) renderer.render(scene, camera)
      emitFrame(idx)
      raf = requestAnimationFrame(tick)
      return
    }

    const kBase = 0.42 * (1 + warp * 0.9)
    if (Math.abs(kBase - curvatureCache) > 0.01) {
      curvatureCache = kBase
    }

    let anyOpen = openIndex >= 0 || openAmount > 0.001
    if (!anyOpen) {
      for (let j = 0; j < N; j++) {
        const ud = cards[j].mesh.userData
        if (ud.openProgress > 0.001 || ud.openTarget > 0) {
          anyOpen = true
          break
        }
      }
    }
    if (anyOpen) flightTarget(rig)
    camQuat.copy(camera.quaternion)

    let nextIdle = openAmount < 0.001 && openIndex < 0 && warp < 0.002 && Math.abs(target - disp) < 0.0004 && hovered < 0

    for (let j = 0; j < N; j++) {
      const { mesh } = cards[j]
      const ud = mesh.userData
      const hoverGoal = hovered === j && openIndex < 0 ? 1 : 0
      ud.hover += (hoverGoal - ud.hover) * (1 - Math.exp(-9 * dt))
      if (ud.hover > 0.02 && ud.glint < -0.3) ud.glint = -0.4
      if (ud.glint >= -0.4) ud.glint += dt * 2.2
      if (ud.glint > 1.6) ud.glint = -1
      if (ud.hover > 0.01 || ud.glint >= -0.35) nextIdle = false

      if (reducedMotion) {
        ud.openProgress += (ud.openTarget - ud.openProgress) * (1 - Math.exp(-12 * dt))
      } else {
        const dur = ud.openTarget > ud.openProgress ? 0.95 : 0.85
        const dir = Math.sign(ud.openTarget - ud.openProgress)
        if (dir !== 0) {
          ud.openProgress = THREE.MathUtils.clamp(ud.openProgress + (dir * dt) / dur, 0, 1)
        }
      }
      const openProgress = reducedMotion
        ? ud.openProgress
        : ud.openTarget >= 1 || ud.openProgress >= ud.openTarget
          ? easeInOutCubic(ud.openProgress)
          : easeOutQuart(ud.openProgress)
      if (openProgress > 0.001) nextIdle = false

      const slot = spiralSlot(j, disp, rig, warp, 0)
      const hover = ud.hover
      const k =
        kBase * (1 - hover * 0.25) * (1 - THREE.MathUtils.smoothstep(openProgress, 0.12, 0.85))
      bendGeometry(mesh.geometry, k)

      spiralPos.copy(slotPos)
      spiralPos.addScaledVector(tmpN.set(-Math.cos(slot.U), -Math.sin(slot.U), 0).normalize(), hover * 0.32)
      spiralPos.z += hover * 0.3

      orientation(slot.U, rig.tilt * (1 + hover * 0.35), hover)
      spiralQuat.copy(tmpQuat)

      if (openProgress > 0.001) {
        spiralPos.lerp(flightPos, openProgress)
        spiralPos.z += Math.sin(Math.PI * openProgress) * 0.7
        tiltEuler.set(pointer.y * 0.1, -pointer.x * 0.14, 0)
        tiltQuat.setFromEuler(tiltEuler)
        openQuat.copy(camQuat).multiply(tiltQuat)
        spiralQuat.slerp(openQuat, openProgress)
        rollQuat.setFromAxisAngle(
          rollAxis,
          Math.sin(Math.PI * openProgress) * 0.22 * ud.openSign,
        )
        spiralQuat.multiply(rollQuat)
        mesh.renderOrder = openProgress > 0.02 ? 20 : j
        mesh.material.depthTest = openProgress <= 0.02
      } else {
        mesh.renderOrder = j
        mesh.material.depthTest = true
      }

      mesh.position.copy(spiralPos)
      mesh.quaternion.copy(spiralQuat)
      mesh.scale.setScalar(1 + hover * 0.035)

      const X = slot.X
      // Fade ranges scale with catalogue count (were tuned for N=14).
      const backEnd = Math.max(2.5, N - 3)
      const back = THREE.MathUtils.smoothstep(X, 1.2, backEnd)
      const frontFade =
        THREE.MathUtils.smoothstep(X, -0.95, -0.25) *
        (1 - back * 0.9) *
        (1 - THREE.MathUtils.smoothstep(X, Math.max(1.8, N - 4.5), Math.max(2.4, N - 2.7)))
      const dim = 1 - openAmount * (1 - openProgress) * 0.6
      const alpha = (frontFade + (1 - frontFade) * openProgress) * dim
      const fog = Math.min(
        1,
        back * 0.35 * (1 - openProgress) + openAmount * (1 - openProgress) * 0.6,
      )
      mesh.visible = alpha > 0.002
      mesh.material.uniforms.uAlpha.value = alpha
      mesh.material.uniforms.uFog.value = fog
      mesh.material.uniforms.uHover.value = hover
      mesh.material.uniforms.uGlint.value = reducedMotion ? -1 : ud.glint
      mesh.material.uniforms.uCore.value.copy(coreWorld)
    }

    cardsIdle = nextIdle

    if (visible) renderer.render(scene, camera)
    emitFrame(idx)
    raf = requestAnimationFrame(tick)
  }
  wake()

  const finePointer = typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches
  let pointerRaf = 0
  let pendingX = 0
  let pendingY = 0

  function onPointerMove(e) {
    pendingX = e.clientX
    pendingY = e.clientY
    if (pointerRaf === 0) {
      pointerRaf = requestAnimationFrame(() => {
        pointerRaf = 0
        const rect = stageEl.getBoundingClientRect()
        const w = rect.width || 1
        const h = rect.height || 1
        pointer.x = ((pendingX - rect.left) / w) * 2 - 1
        pointer.y = -(((pendingY - rect.top) / h) * 2 - 1)
        lookT.x = pointer.x
        lookT.y = pointer.y
        pointerNDC.x = pointer.x
        pointerNDC.y = pointer.y
        let next = -1
        if (openIndex < 0 && finePointer) {
          raycaster.setFromCamera(pointerNDC, camera)
          const hits = raycaster.intersectObjects(pickMeshes, false)
          for (const hit of hits) {
            const idx = hit.object.userData.index
            if (hit.object.material.uniforms.uAlpha.value > 0.35) {
              next = idx
              break
            }
          }
        }
        if (next !== hovered) cardsIdle = false
        hovered = next
        wake()
      })
    }
    if (drag) {
      const dy = e.clientY - drag.y
      if (Math.abs(dy) > 5) drag.moved = true
      if (drag.moved) {
        const lenis = window.__lenis
        // Vertical-only so drag matches wheel/scroll direction.
        const delta = -(dy * 2.2)
        if (lenis) lenis.scrollTo(lenis.scroll + delta, { immediate: true })
        else window.scrollBy(0, delta)
        drag.x = e.clientX
        drag.y = e.clientY
      }
    }
  }

  function onPointerDown(e) {
    if (e.button !== 0) return
    drag = { x: e.clientX, y: e.clientY, moved: false }
  }

  function onPointerUp(e) {
    if (!drag) return
    const moved = drag.moved
    drag = null
    if (moved || openIndex >= 0) return
    const idx = pickCard(e.clientX, e.clientY)
    if (idx >= 0) openCase(idx)
  }

  function onPointerLeave() {
    lookT.x = 0
    lookT.y = 0
    hovered = -1
    drag = null
  }

  stageEl.addEventListener('pointermove', onPointerMove)
  stageEl.addEventListener('pointerdown', onPointerDown)
  stageEl.addEventListener('pointerup', onPointerUp)
  stageEl.addEventListener('pointerleave', onPointerLeave)

  if (typeof window !== 'undefined') {
    window.__vxScene = {
      getDisp: () => disp,
      card0: () => {
        const m = cards[0]?.mesh
        return m
          ? {
              pos: m.position.toArray(),
              alpha: m.material.uniforms.uAlpha.value,
              visible: m.visible,
              scale: m.scale.x,
            }
          : null
      },
    }
  }

  return {
    setTarget,
    openCase,
    closeCase,
    getDisp: () => disp,
    getOpenIndex: () => openIndex,
    dispose() {
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      stageEl.removeEventListener('pointermove', onPointerMove)
      stageEl.removeEventListener('pointerdown', onPointerDown)
      stageEl.removeEventListener('pointerup', onPointerUp)
      stageEl.removeEventListener('pointerleave', onPointerLeave)
      running = false
      if (raf) cancelAnimationFrame(raf)
      if (pointerRaf) cancelAnimationFrame(pointerRaf)
      raf = 0
      pointerRaf = 0
      cards.forEach(({ mesh, tex }) => {
        mesh.geometry.dispose()
        mesh.material.dispose()
        tex?.dispose?.()
      })
      bg.geometry.dispose()
      bgMat.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
