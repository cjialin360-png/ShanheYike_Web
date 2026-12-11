import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import boundScroll from './assets/bound-scroll-3d.glb';
import journeyMap from './assets/journey-map.png';

const DROP_DURATION = 1300;
const ALIGN_DURATION = 720;
const UNTIE_DURATION = 650;
const UNROLL_DURATION = 3600;
const MAP_REVEAL_EDGE = 0.38;

function wait(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function easeOutCubic(value) {
  return 1 - Math.pow(1 - value, 3);
}

function splitGeometryAtCenterX(sourceGeometry) {
  const flat = sourceGeometry.index ? sourceGeometry.toNonIndexed() : sourceGeometry.clone();
  const attributes = Object.entries(flat.attributes);
  const sides = [new Map(), new Map()];
  const position = flat.getAttribute('position');
  const vertexCount = position.count;

  for (let first = 0; first < vertexCount; first += 3) {
    const centerX = (position.getX(first) + position.getX(first + 1) + position.getX(first + 2)) / 3;
    const side = centerX < 0 ? 0 : 1;
    for (const [name, attribute] of attributes) {
      let output = sides[side].get(name);
      if (!output) {
        output = [];
        sides[side].set(name, output);
      }
      for (let vertex = first; vertex < first + 3; vertex += 1) {
        for (let component = 0; component < attribute.itemSize; component += 1) {
          output.push(attribute.array[vertex * attribute.itemSize + component]);
        }
      }
    }
  }

  const geometries = sides.map((sideAttributes) => {
    const geometry = new THREE.BufferGeometry();
    for (const [name, values] of sideAttributes) {
      const source = flat.attributes[name];
      geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(values), source.itemSize));
    }
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
  });
  flat.dispose();
  return geometries;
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

  const canvas = document.createElement('canvas');
  canvas.className = 'opening-3d-canvas';
  canvas.setAttribute('aria-label', '可拖动旋转的3D合并卷轴');
  stage.append(mapReveal, canvas);
  return { stage, mapReveal, canvas };
}

function setMapProgress(mapReveal, progress) {
  const edge = 50 - MAP_REVEAL_EDGE * progress * 100;
  mapReveal.style.clipPath = `inset(0 ${edge}% 0 ${edge}%)`;
}

export function mountOpening(game, { onComplete }) {
  const { stage, mapReveal, canvas } = makeStage();
  game.append(stage);
  setMapProgress(mapReveal, 0);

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
  const openingRolls = new THREE.Group();
  scene.add(modelRoot, openingRolls);

  let phase = 'loading';
  let modelMesh = null;
  let leftRoll = null;
  let rightRoll = null;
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

      const [leftGeometry, rightGeometry] = splitGeometryAtCenterX(geometry);
      const createRoll = (rollGeometry) => {
        const roll = new THREE.Mesh(rollGeometry, material);
        roll.frustumCulled = false;
        openingRolls.add(roll);
        return roll;
      };
      leftRoll = createRoll(leftGeometry);
      rightRoll = createRoll(rightGeometry);
    });

    if (!modelMesh) throw new Error('3D卷轴模型没有可显示的网格');
    openingRolls.visible = false;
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

    // The Hunyuan GLB is one joined mesh. Split its two scroll bodies into
    // moving 3D halves at release so the map reveal remains a single scene.
    phase = 'untying';
    stage.classList.add('is-untying');
    await tween(UNTIE_DURATION, (progress) => {
      modelRoot.rotation.y = Math.sin(progress * Math.PI) * 0.08;
      modelRoot.rotation.z = Math.sin(progress * Math.PI) * 0.035;
    });
    modelRoot.visible = false;
    openingRolls.visible = true;
    phase = 'unrolling';
    stage.classList.add('is-unrolling');

    const leftBounds = new THREE.Box3().setFromObject(leftRoll);
    const rightBounds = new THREE.Box3().setFromObject(rightRoll);
    const viewHeight = 2 * cameraDistance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const viewWidth = viewHeight * camera.aspect;
    const leftStart = leftRoll.position.x;
    const rightStart = rightRoll.position.x;
    const leftTarget = -viewWidth * 0.364 - leftBounds.getCenter(new THREE.Vector3()).x;
    const rightTarget = viewWidth * 0.364 - rightBounds.getCenter(new THREE.Vector3()).x;

    await new Promise((resolve) => {
      const startedAt = performance.now();
      const frame = (now) => {
        const raw = Math.min(1, (now - startedAt) / UNROLL_DURATION);
        const progress = raw < 0.5
          ? 4 * raw * raw * raw
          : 1 - Math.pow(-2 * raw + 2, 3) / 2;
        setMapProgress(mapReveal, progress);
        leftRoll.position.x = THREE.MathUtils.lerp(leftStart, leftTarget, progress);
        rightRoll.position.x = THREE.MathUtils.lerp(rightStart, rightTarget, progress);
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
