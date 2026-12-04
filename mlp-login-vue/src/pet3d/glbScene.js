/**
 * 真实 GLB 模型渲染器（AI 生成的 7 只宠物）
 *
 * 与 scene.js（程序化 Q 版）接口完全一致：
 *   createGlbScene(canvas, kind, opts) → { setKind, setState, resize,
 *       setAutoRotate, poke, dispose }
 *
 * 用 Three.js GLTFLoader 加载 /models/{kind}.glb，自动按包围盒居中+缩放，
 * 保留呼吸/摇摆/蹦跳/拖拽旋转/自动旋转，让真实模型也"活"起来。
 * 模型自带的 90° X 旋转在 GLB 节点里，gltf.scene 加载即为正确朝向，无需手动摆正。
 */
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { glbUrl } from './glbModels.js'

const loader = new GLTFLoader()
// 同一文件缓存，切来切去不重复下载/解析
const cache = new Map()

function loadGlb(url) {
  if (cache.has(url)) return cache.get(url)
  const p = new Promise((resolve, reject) => {
    loader.load(url, gltf => resolve(gltf.scene), undefined, reject)
  })
  cache.set(url, p)
  p.catch(() => cache.delete(url)) // 加载失败就清掉，下次可重试
  return p
}

export function createGlbScene(canvas, kind, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: false })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.NeutralToneMapping !== undefined
    ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.25

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(33, 1, .1, 100)
  camera.position.set(0, 1.0, 6.2)
  camera.lookAt(0, .78, 0)

  scene.add(new THREE.HemisphereLight(0xfffaf2, 0xe8daf4, 1.6))
  const key = new THREE.DirectionalLight(0xfff8ec, 1.7); key.position.set(3, 5, 5); scene.add(key)
  const fill = new THREE.DirectionalLight(0xffd8e8, .6); fill.position.set(-4, 2, 3); scene.add(fill)
  const rim = new THREE.DirectionalLight(0xcbb8ff, .7); rim.position.set(0, 3, -5); scene.add(rim)

  // 所有变换都作用在 petRoot 上，模型只作为子节点，互不干扰
  const petRoot = new THREE.Group()
  scene.add(petRoot)
  const modelHolder = new THREE.Group()
  petRoot.add(modelHolder)

  let model = null
  let currentUrl = null
  let loadToken = 0            // 防止切换竞态：只认最后一次加载
  let state = opts.state || 'idle'
  let autoRotate = opts.autoRotate !== false
  let interactive = opts.interactive !== false
  let userYaw = 0, userPitch = 0, dragging = false, lastX = 0, lastY = 0
  let pokeUntil = 0
  let raf = 0, disposed = false
  const t0 = performance.now()

  /** 把模型按包围盒居中，并统一缩放到目标视高（与程序化模型观感一致） */
  function fitModel(obj) {
    const box = new THREE.Box3().setFromObject(obj)
    const size = new THREE.Vector3(), center = new THREE.Vector3()
    box.getSize(size); box.getCenter(center)
    const maxDim = Math.max(size.x, size.y, size.z) || 1
    const target = 2.35                       // 目标最大维度
    const s = target / maxDim
    obj.scale.setScalar(s)
    // 缩放后重新取包围盒，把中心挪到原点、底部落在 y=0 附近
    obj.position.set(0, 0, 0)
    const box2 = new THREE.Box3().setFromObject(obj)
    const c2 = new THREE.Vector3(); box2.getCenter(c2)
    obj.position.set(-c2.x, -box2.min.y - 0.18, -c2.z)
  }

  function clearModel() {
    if (!model) return
    // 注意：src.clone(true) 是浅拷贝，克隆体与 cache 里的 src 共享同一批
    // geometry / material。这里只能从场景移除，绝不能 dispose，
    // 否则切走一只再切回来（或下次打开宠物页）模型就变黑块/消失。
    // GPU 资源由 renderer.dispose() 统一释放，缓存对象长期复用。
    modelHolder.remove(model)
    model = null
  }

  async function rebuild(k) {
    const url = glbUrl(k)
    if (!url) return
    if (url === currentUrl && model) return
    currentUrl = url
    const token = ++loadToken
    try {
      const src = await loadGlb(url)
      if (disposed || token !== loadToken) return
      clearModel()
      // 每次加载都克隆一份，避免多个实例共享同一 Object3D 导致变换冲突
      model = src.clone(true)
      fitModel(model)
      modelHolder.add(model)
    } catch (e) {
      // 加载失败由上层 Pet3D 监听不到，这里静默；Pet3D 有 onError 回退
      console.warn('[glbScene] 加载失败', url, e)
    }
  }

  function setState(s) { state = s || 'idle' }

  function resize(w, h) {
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }

  function onDown(e) {
    if (!interactive) return
    dragging = true; lastX = e.clientX; lastY = e.clientY
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor = 'grabbing'
  }
  function onMove(e) {
    if (!dragging) return
    userYaw += (e.clientX - lastX) * .008
    userPitch = Math.max(-.4, Math.min(.35, userPitch + (e.clientY - lastY) * .005))
    lastX = e.clientX; lastY = e.clientY
  }
  function onUp() { dragging = false; canvas.style.cursor = 'grab' }
  function onWheel(e) {
    if (!interactive) return
    e.preventDefault()
    camera.position.z = Math.max(4.6, Math.min(9, camera.position.z + e.deltaY * .004))
  }
  function onLeave() { dragging = false; canvas.style.cursor = 'grab' }

  if (interactive) {
    canvas.style.cursor = 'grab'
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('wheel', onWheel, { passive: false })
  }

  function frame(now) {
    if (disposed) return
    const t = (now - t0) / 1000
    const slow = state === 'hungry' ? .42 : 1
    const ts = t * slow

    // 呼吸：整体轻微起伏（真实模型没有骨骼，用整体变换模拟活物感）
    const breath = Math.sin(ts * 2.35)
    petRoot.scale.y = 1 + breath * .025
    petRoot.scale.x = 1 - breath * .012
    petRoot.position.y = breath * .03

    // 自动缓慢摆动 + 用户拖拽角度
    const idleYaw = autoRotate && !dragging ? Math.sin(ts * .38) * .28 : 0
    petRoot.rotation.y = userYaw + idleYaw
    petRoot.rotation.x = userPitch
    petRoot.rotation.z = Math.sin(ts * .66) * .03

    // 状态动作
    if (state === 'happy' || state === 'play') {
      petRoot.position.y += Math.abs(Math.sin(ts * 5.1)) * .28
      petRoot.rotation.z += Math.sin(ts * 5.1) * .08
    } else if (state === 'eat') {
      petRoot.rotation.x += Math.sin(ts * 9.5) * .07
      petRoot.position.y += Math.abs(Math.sin(ts * 9.5)) * .03
    } else if (state === 'walk') {
      petRoot.position.x = Math.sin(ts * 2.5) * .22
      petRoot.position.y += Math.abs(Math.sin(ts * 5)) * .08
      petRoot.rotation.z += Math.sin(ts * 2.5) * -.07
    }
    if (now < pokeUntil) {
      const k = (pokeUntil - now) / 320
      petRoot.position.y += .18 * Math.sin(k * Math.PI)
      petRoot.rotation.z += .1 * Math.sin(k * Math.PI)
    }

    renderer.render(scene, camera)
    raf = requestAnimationFrame(frame)
  }

  rebuild(kind)
  resize(opts.width || canvas.clientWidth || 300, opts.height || canvas.clientHeight || 300)
  raf = requestAnimationFrame(frame)

  return {
    setKind(k) { userYaw = 0; userPitch = 0; rebuild(k) },
    setState,
    resize,
    setAutoRotate(v) { autoRotate = !!v },
    poke() { pokeUntil = performance.now() + 320 },
    dispose() {
      disposed = true
      loadToken++
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('wheel', onWheel)
      clearModel()
      renderer.dispose()
    }
  }
}
