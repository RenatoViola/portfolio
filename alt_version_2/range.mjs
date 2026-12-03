import * as THREE from "./vendor/three.module.min.js";

export function makeRange(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-6, 6, 3.5, -3.5, .1, 50);
  camera.position.z = 17;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);

  function flatShape(points, color, depth) {
    const shape = new THREE.Shape();
    points.forEach(([x, y], i) => {
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
    shape.closePath();
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color }));
    mesh.position.z = depth;
    scene.add(mesh);
  }

  const moon = new THREE.Mesh(new THREE.CircleGeometry(.38, 28), new THREE.MeshBasicMaterial({ color: 0xf3dbab }));
  moon.position.set(3.2, 2.45, -8);
  scene.add(moon);

  flatShape([
    [-14, -2.9], [-14, .25], [-7.3, .7], [-5.8, 1.65], [-4.6, .9],
    [-3.5, 1.4], [-1.4, .45], [.35, 1.54], [1.32, .88], [2.4, 1.84],
    [4.1, .66], [5.1, 1.12], [7, .62], [14, .48], [14, -2.9],
  ], 0x7d99ad, -7);
  flatShape([[.35, 1.54], [.01, .83], [.4, .96], [1.32, .88]], 0xa2bac9, -6.9);
  flatShape([[1.32, .88], [2.4, 1.84], [4.1, .66], [2.62, 1], [2.26, 1.26]], 0xc3d1db, -6.9);
  flatShape([
    [-14, -2.9], [-14, -.25], [-7.8, .4], [-6.4, 1.1], [-4.3, -.12],
    [-2.9, .55], [-1.3, -.28], [.05, .49], [1.9, -.23], [3.53, .72],
    [5.58, -.06], [6.8, .46], [14, -.1], [14, -2.9],
  ], 0x4c6c82, -5);
  flatShape([[3.53, .72], [3.31, .12], [3.98, .04], [5.58, -.06]], 0x58788b, -4.9);
  flatShape([
    [-14, -7], [-14, -1.56], [-7.5, -1.36], [-3.9, -1.59],
    [-2.05, -1.47], [.15, -1.67], [2.4, -1.35], [5.01, -1.49],
    [14, -1.27], [14, -7],
  ], 0xaac0cf, 1.5);
  flatShape([
    [-14, -7], [-14, -2.6], [-6.1, -2.29], [-3.6, -2.45],
    [-1.12, -2.15], [2.3, -2.39], [5.8, -2.05], [14, -2.6], [14, -7],
  ], 0xc8d7e1, 1.6);
  flatShape([
    [-14, -7], [-14, -3.03], [-6.9, -2.93], [-3.8, -3.14],
    [1.3, -2.91], [4.8, -3.17], [14, -3.04], [14, -7],
  ], 0xdbe6eb, 1.7);

  const pineShape = new THREE.ConeGeometry(.52, 1.1, 5);
  const pineMaterials = [0x234a55, 0x315c64, 0x618b90].map((color) => (
    new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true })
  ));
  const trunks = new THREE.MeshBasicMaterial({ color: 0x3e4b46 });
  const trunkShape = new THREE.CylinderGeometry(.062, .08, .58, 5);

  function pine(x, y, depth, size) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(trunkShape, trunks);
    trunk.position.y = .3;
    tree.add(trunk);
    pineMaterials.forEach((material, index) => {
      const crown = new THREE.Mesh(pineShape, material);
      const width = 1 - index * .2;
      crown.position.y = .75 + index * .36;
      crown.scale.set(width, width + .05, width);
      crown.rotation.y = index * .38;
      tree.add(crown);
    });
    tree.position.set(x, y, depth);
    tree.scale.setScalar(size);
    scene.add(tree);
  }

  for (const [x, size] of [
    [-7.2, 1.26], [-6.45, .83], [-5.83, 1.12], [-5.2, .58], [-4.7, .78],
    [-3.92, .57], [-3.43, .43], [-2.78, .39], [1.5, .49], [2.12, .57],
    [2.6, .43], [3.18, .66], [4.19, 1], [4.66, .7], [5.23, 1.15], [6.15, 1.34],
  ]) {
    pine(x, -1.72, .12, size);
  }

  scene.add(new THREE.HemisphereLight(0xe4f6ff, 0x7b98ae, 2));
  const sun = new THREE.DirectionalLight(0xffefd7, 2);
  sun.position.set(-4, 7, 6);
  scene.add(sun);

  const ball = new THREE.Mesh(
    new THREE.IcosahedronGeometry(.15, 1),
    new THREE.MeshStandardMaterial({ color: 0xe7f5ff, roughness: .8, flatShading: true }),
  );
  ball.visible = false;
  scene.add(ball);

  function draw() {
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    const halfWidth = 3.5 * (width / height);
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    draw();
  }

  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  canvas.addEventListener("webglcontextlost", () => observer.disconnect(), { once: true });

  function throwBall(from, to) {
    return new Promise((resolve, reject) => {
      const start = performance.now();
      ball.visible = true;

      function frame(now) {
        if (renderer.getContext().isContextLost()) {
          reject(new Error("WebGL context lost"));
          return;
        }
        const progress = Math.min((now - start) / 310, 1);
        const x = THREE.MathUtils.lerp(from.x, to.x, progress);
        const y = THREE.MathUtils.lerp(from.y, to.y, progress) - Math.sin(Math.PI * progress) * .12;
        ball.position.set(THREE.MathUtils.lerp(camera.left, camera.right, x), 3.5 - y * 7, 5);
        ball.scale.setScalar(THREE.MathUtils.lerp(1.35, .58, progress));
        ball.rotation.set(progress * 2.5, progress * 4, 0);
        if (progress === 1) ball.visible = false;
        draw();
        if (progress < 1) requestAnimationFrame(frame);
        else resolve();
      }

      requestAnimationFrame(frame);
    });
  }

  return { throwBall };
}
