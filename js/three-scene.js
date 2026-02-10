/**
 * Three.js Interactive AirPods Pro 3D View - Extreme Realism
 * Developed for Yuva Ankit
 */

const scene = new THREE.Scene();
const container = document.getElementById('three-container');
const width = container.clientWidth;
const height = container.clientHeight;

const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 1000);
camera.position.z = 8.5;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(width, height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputEncoding = THREE.sRGBEncoding;

// PHOTOGRAPHIC EXPOSURE FIX
renderer.toneMapping = THREE.ReinhardToneMapping; // More natural handling of bright areas
renderer.toneMappingExposure = 0.75; // Lowered to prevent "blown out" whites

// ENABLE SHADOWS
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// REAL-TIME ENVIRONMENT
const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();
const roomEnv = new THREE.RoomEnvironment();
const envTexture = pmremGenerator.fromScene(roomEnv).texture;
scene.environment = envTexture;

// LIGHTING: Balanced Studio Setup (Lower Intensity)
const ambientLight = new THREE.AmbientLight(0xffffff, 0.1);
scene.add(ambientLight);

const keyLight = new THREE.DirectionalLight(0xffffff, 1.2); // Reduced from 2.5
keyLight.position.set(5, 10, 7);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.far = 20;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const rimLight = new THREE.PointLight(0xffffff, 0.5);
rimLight.position.set(-5, 0, -5);
scene.add(rimLight);

const cyanFill = new THREE.PointLight(0x00f2ff, 0.6); // Reduced for realism
cyanFill.position.set(-10, 5, 2);
scene.add(cyanFill);

// CONTACT SHADOW PLANE
const shadowCanvas = document.createElement('canvas');
shadowCanvas.width = 128;
shadowCanvas.height = 128;
const ctx = shadowCanvas.getContext('2d');
const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
gradient.addColorStop(0, 'rgba(0,0,0,0.8)');
gradient.addColorStop(1, 'rgba(0,0,0,0)');
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 128, 128);

const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
const shadowGeo = new THREE.PlaneGeometry(4, 4);
const shadowMat = new THREE.MeshBasicMaterial({
  map: shadowTexture,
  transparent: true,
  opacity: 0.5,
  depthWrite: false,
});
const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.y = -2.8;
scene.add(contactShadow);

// MODEL LOADING
const loader = new THREE.GLTFLoader();
let model;

loader.load(
  'airpods-pro-3/source/AirPods%20Pro%203.glb',
  (gltf) => {
    model = gltf.scene;

    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const scale = 5 / Math.max(size.x, size.y, size.z);

    model.position.x = -center.x * scale;
    model.position.y = -center.y * scale;
    model.position.z = -center.z * scale;
    model.scale.set(scale, scale, scale);

    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;

        if (child.material) {
          // RESTORING TEXTURE DEPTH
          child.material.envMapIntensity = 1.0; // Reduced to let base maps show

          if (child.material.map) {
            child.material.map.encoding = THREE.sRGBEncoding;
            child.material.map.anisotropy = 16;
          }

          // APPLE-SPECIFIC MATERIAL TUNING
          const name = child.name.toLowerCase();
          if (name.includes('body') || name.includes('case') || child.material.color.r > 0.8) {
            child.material.roughness = 0.08;
            child.material.metalness = 0.02; // Plastic, not metal
            child.material.clearcoat = 0.4; // Subtle gloss
            child.material.clearcoatRoughness = 0.1;
          } else {
            // MATTE PARTS (Meshes, sensors)
            child.material.roughness = 0.5;
            child.material.metalness = 0.4;
          }
        }
      }
    });

    scene.add(model);
  },
  undefined,
  (error) => console.error('PBR Restoration Error:', error)
);

// INTERACTION
let mouseX = 0, mouseY = 0, targetX = 0, targetY = 0;
window.addEventListener('mousemove', (e) => {
  mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
  mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
});

// RESIZE
window.addEventListener('resize', () => {
  const w = container.clientWidth, h = container.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});

// ANIMATION LOOP
function animate() {
  requestAnimationFrame(animate);

  if (model) {
    const scroll = window.scrollY / (document.documentElement.scrollHeight - window.innerHeight);
    targetX += (mouseX - targetX) * 0.1;
    targetY += (mouseY - targetY) * 0.1;

    // Smooth interaction
    model.rotation.y += 0.003 + targetX * 0.08;
    model.rotation.x = targetY * 0.3 + (scroll * 0.4);

    const floatY = Math.sin(Date.now() * 0.001) * 0.15;
    model.position.y = floatY;

    // SHADOW SYNC
    const shadowFactor = floatY + 0.15;
    contactShadow.opacity = 0.5 - shadowFactor * 1.5;
    contactShadow.scale.set(1 + shadowFactor * 1.5, 1 + shadowFactor * 1.5, 1);
  }

  renderer.render(scene, camera);
}

animate();
