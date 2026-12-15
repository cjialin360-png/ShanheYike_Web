import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import boundScroll from './assets/bound-scroll-3d.glb';
import boundScrollImage from './assets/bound-double-scroll.png';
import journeyMap from './assets/journey-map.png';
import { writeOpeningTitle } from './opening-title.js';
import { guide } from './action-guide.js';

const DROP_DURATION = 1300;
const ALIGN_DURATION = 720;
const UNTIE_DURATION = 650;
const TITLE_HOLD = 1000;
const UNROLL_DURATION = 3600;
const MAP_REVEAL_EDGE = 0.38;

function wait(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function easeOutCubic(value) {
  return 1 - Math.pow(1 - value, 3);
}

function makeStage() {
  const stage = document.createElement('section');
  stage.className = 'opening-intro';
  stage.setAttribute('aria-label', '西游记地图卷轴开场');

  const mapReveal = document.createElement('div');
  mapReveal.className = 'opening-map-reveal';
  const mapImage = document.createElement('img');
  mapImage.src = journeyMap;
  mapImage.alt = '';
  mapImage.draggable = false;
  mapReveal.append(mapImage);

  const shafts = document.createElement('div');
  shafts.className = 'opening-shafts';
  shafts.style.opacity = '0';
  for (const side of ['left', 'right']) {
    const shaft = document.createElement('div');
    shaft.className = `opening-shaft opening-shaft-${side}`;
    const image = document.createElement('img');
    image.src = boundScrollImage;
    image.alt = '';
    image.draggable = false;
    shaft.append(image);
    shafts.append(shaft);
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'opening-3d-canvas';
  canvas.setAttribute('aria-label', '可拖动旋转的3D合并卷轴');
  stage.append(mapReveal, shafts, canvas);
  return { stage, mapReveal, shafts, canvas };
}

function setMapProgress(stage, mapReveal, progress) {
  const edge = 50 - MAP_REVEAL_EDGE * progress * 100;
  mapReveal.style.clipPath = `inset(0 ${edge}% 0 ${edge}%)`;
  const travel = stage.getBoundingClientRect().width * 0.3475 * progress;
  stage.querySelector('.opening-shaft-left').style.transform = `translate3d(${-travel}px, 0, 0)`;
  stage.querySelector('.opening-shaft-right').style.transform = `translate3d(${travel}px, 0, 0)`;
}

export function mountOpening(game, { onComplete }) {
  const { stage, mapReveal, shafts, canvas } = makeStage();
  game.append(stage);
  setMapProgress(stage, mapReveal, 0);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0xffffff, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.01, 100);
  const hemi = new THREE.HemisphereLight(0xfff5e2, 0x48301c, 1.55);
  const keyLight = new THREE.DirectionalLight(0xfff4dc, 2.1);
  const fillLight = new THREE.DirectionalLight(0xffffff, 0.75);
  keyLight.position.set(-1.8, 2.8, 3.5);
  fillLight.position.set(2.4, 0.6, 1.5);
  scene.add(hemi, keyLight, fillLight);

  const modelRoot = new THREE.Group();
  scene.add(modelRoot);

  let phase = 'loading';
  let modelMesh = null;
  let modelHeight = 1;
  let cameraDistance = 3;
  let pointerId = null;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let dragDistance = 0;
  let velocityX = 0;
  let velocityY = 0;
  let lastFrame = performance.now();
  let fallStartedAt = 0;
  let openStarted = false;

  const resize = () => {
    const bounds = stage.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    renderer.setSize(bounds.width, bounds.height, false);
    camera.aspect = bounds.width / bounds.height;
    camera.updateProjectionMatrix();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  resize();

  const loading = Promise.all([
    new Promise((resolve, reject) => {
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      loader.load(boundScroll, resolve, undefined, reject);
    }),
    new Promise((resolve) => {
      const image = new Image();
      image.onload = resolve;
      image.onerror = resolve;
      image.src = journeyMap;
    }),
  ]);

  loading.then(([gltf]) => {
    const sourceRoot = gltf.scene;
    sourceRoot.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(sourceRoot);
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    modelHeight = Math.max(size.y, 0.01);
    cameraDistance = modelHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.67);
    camera.position.set(0, 0, cameraDistance);
    camera.lookAt(0, 0, 0);

    sourceRoot.traverse((node) => {
      if (!node.isMesh) return;
      let geometry = node.geometry.clone();
      geometry.applyMatrix4(node.matrixWorld);
      geometry.translate(-center.x, -center.y, -center.z);
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      const material = materials[0];
      modelMesh = new THREE.Mesh(geometry, material);
      modelMesh.frustumCulled = false;
      modelRoot.add(modelMesh);

    });

    if (!modelMesh) throw new Error('3D卷轴模型没有可显示的网格');
    shafts.style.opacity = '0';
    modelRoot.position.y = modelHeight * 1.7;
    modelRoot.rotation.set(0.08, -0.08, THREE.MathUtils.degToRad(15));
    phase = 'falling';
    fallStartedAt = performance.now();
    stage.classList.add('is-dropping');
  }).catch((error) => {
    console.error('3D卷轴加载失败：', error);
    phase = 'error';
    stage.classList.add('has-load-error');
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  function objectUnderPointer(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    return modelMesh && raycaster.intersectObject(modelMesh, false).length > 0;
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (phase !== 'idle' || !objectUnderPointer(event)) return;
    pointerId = event.pointerId;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    dragDistance = 0;
    velocityX = 0;
    velocityY = 0;
    canvas.setPointerCapture(pointerId);
    canvas.classList.add('is-grabbing');
    event.preventDefault();
  });

  canvas.addEventListener('pointermove', (event) => {
    if (phase === 'idle') {
      canvas.classList.toggle('can-grab', objectUnderPointer(event));
    }
    if (phase !== 'idle' || pointerId !== event.pointerId) return;
    const dx = event.clientX - lastPointerX;
    const dy = event.clientY - lastPointerY;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    dragDistance += Math.abs(dx) + Math.abs(dy);
    velocityY = dx * 0.008;
    velocityX = dy * 0.008;
    modelRoot.rotation.y += velocityY;
    modelRoot.rotation.x = THREE.MathUtils.clamp(modelRoot.rotation.x - velocityX, -1.05, 1.05);
    modelRoot.rotation.z = THREE.MathUtils.clamp(modelRoot.rotation.z + dx * 0.0015, -0.55, 0.95);
  });

  const finishPointer = (event) => {
    if (pointerId !== event.pointerId) return;
    pointerId = null;
    canvas.classList.remove('is-grabbing');
    if (dragDistance < 6) startOpening();
  };
  canvas.addEventListener('pointerup', finishPointer);
  canvas.addEventListener('pointercancel', finishPointer);

  function tween(duration, update) {
    return new Promise((resolve) => {
      const startedAt = performance.now();
      const frame = (now) => {
        const progress = Math.min(1, (now - startedAt) / duration);
        update(easeOutCubic(progress));
        if (progress < 1) requestAnimationFrame(frame);
        else resolve();
      };
      requestAnimationFrame(frame);
    });
  }

  async function startOpening() {
    if (phase !== 'idle' || openStarted) return;
    guide();
    openStarted = true;
    phase = 'aligning';
    stage.classList.remove('is-dropping');
    const startRotationX = modelRoot.rotation.x;
    const startRotationY = modelRoot.rotation.y;
    const startRotationZ = modelRoot.rotation.z;
    await tween(ALIGN_DURATION, (progress) => {
      modelRoot.rotation.x = startRotationX * (1 - progress);
      modelRoot.rotation.y = startRotationY * (1 - progress);
      modelRoot.rotation.z = startRotationZ * (1 - progress);
    });
    modelRoot.rotation.set(0, 0, 0);

    phase = 'untying';
    stage.classList.add('is-untying');
    await tween(UNTIE_DURATION, (progress) => {
      modelRoot.rotation.y = Math.sin(progress * Math.PI) * 0.08;
      modelRoot.rotation.z = Math.sin(progress * Math.PI) * 0.035;
    });
    phase = 'writing';
    await writeOpeningTitle(stage);
    await wait(TITLE_HOLD);

    modelRoot.visible = false;
    shafts.style.opacity = '1';
    phase = 'unrolling';
    stage.classList.add('is-unrolling');

    await new Promise((resolve) => {
      const startedAt = performance.now();
      const frame = (now) => {
        const raw = Math.min(1, (now - startedAt) / UNROLL_DURATION);
        const progress = raw < 0.5
          ? 4 * raw * raw * raw
          : 1 - Math.pow(-2 * raw + 2, 3) / 2;
        setMapProgress(stage, mapReveal, progress);
        if (raw < 1) requestAnimationFrame(frame);
        else resolve();
      };
      requestAnimationFrame(frame);
    });

    onComplete();
    await wait(280);
    resizeObserver.disconnect();
    renderer.dispose();
    stage.remove();
  }

  function animate(now) {
    const delta = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;

    if (phase === 'falling') {
      const elapsed = Math.min(1, (now - fallStartedAt) / DROP_DURATION);
      const fallProgress = easeOutCubic(elapsed);
      const bounce = elapsed > 0.78 ? Math.sin(((elapsed - 0.78) / 0.22) * Math.PI) * 0.045 * modelHeight : 0;
      modelRoot.position.y = modelHeight * 1.7 * (1 - fallProgress) + bounce;
      if (elapsed >= 1) {
        modelRoot.position.y = 0;
        phase = 'idle';
        stage.classList.remove('is-dropping');
        stage.classList.add('is-landed');
        guide(canvas, { size: 76 });
      }
    } else if (phase === 'idle' && pointerId === null) {
      modelRoot.rotation.y += velocityY * delta * 8;
      modelRoot.rotation.x = THREE.MathUtils.clamp(modelRoot.rotation.x + velocityX * delta * 8, -1.05, 1.05);
      velocityX *= Math.pow(0.035, delta);
      velocityY *= Math.pow(0.035, delta);
    }

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);

  return { root: stage };
}
