import * as THREE from "./vendor/three.module.min.js";
import { makeScenery } from "./range-scenes.mjs";

const viewHeight = 7;

export function polygon(points, color, depth = 0) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide
  }));
  mesh.position.z = depth;
  return mesh;
}

function makeProjectiles() {
  const snowball = new THREE.Mesh(
    new THREE.IcosahedronGeometry(.2, 1),
    new THREE.MeshStandardMaterial({ color: 0xe7f5ff, roughness: .8, flatShading: true })
  );
  const paper = new THREE.Group();
  paper.add(
    polygon([[-.3, .15], [.36, .35], [-.07, -.15], [-.11, .04]], 0xfff3d9),
    polygon([[-.11, .04], [.36, .35], [-.17, -.22], [-.07, -.15]], 0xdab6bc, .015)
  );

  const axe = new THREE.Group();
  axe.add(
    polygon([[-.1, -.36], [0, -.38], [.16, .24], [.06, .26]], 0x7d4830),
    polygon([[-.03, .15], [.1, .32], [.29, .34], [.4, .44], [.48, .24], [.46, .06], [.25, .08], [.1, .17]], 0xced4dc, .02),
    polygon([[.29, .34], [.4, .44], [.48, .24], [.46, .06], [.38, .14], [.39, .29]], 0xf0f6ff, .03)
  );

  const pulse = new THREE.Group();
  pulse.add(
    polygon([[-.42, 0], [.05, .09], [.35, 0], [.05, -.09]], 0xf3b568),
    polygon([[-.23, 0], [.02, .04], [.22, 0], [.02, -.04]], 0xfff1bc, .02)
  );

  return { sketch: paper, winter: snowball, kratos: axe, bond: pulse };
}

export function makeRange(canvas, initialTheme) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-6, 6, viewHeight / 2, -viewHeight / 2, .1, 50);
  camera.position.z = 17;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  scene.add(new THREE.HemisphereLight(0xfff5e0, 0x7b98ae, 2.2));

  const projectiles = makeProjectiles();
  for (const mesh of Object.values(projectiles)) {
    mesh.visible = false;
    scene.add(mesh);
  }

  const scenery = new Map();
  let theme = initialTheme;
  let backdrop;

  function draw() {
    renderer.render(scene, camera);
  }

  function setTheme(key) {
    if (!scenery.has(key)) scenery.set(key, makeScenery(key, polygon));
    if (backdrop) scene.remove(backdrop.group);
    backdrop = scenery.get(key);
    scene.background = backdrop.sky;
    scene.add(backdrop.group);
    theme = key;
    draw();
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    const halfWidth = (viewHeight / 2) * (width / height);
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    draw();
  }

  resize();
  setTheme(initialTheme);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  canvas.addEventListener("webglcontextlost", () => observer.disconnect(), { once: true });

  function launch(from, to, { duration, arc, signal }) {
    const projectile = projectiles[theme];
    const shotTheme = theme;
    const start = performance.now();
    const direction = Math.atan2(from.y - to.y, (to.x - from.x) * (camera.right / camera.top));
    projectile.visible = true;

    return new Promise(resolve => {
      function frame(now) {
        const lost = renderer.getContext().isContextLost();
        const stopped = signal.aborted || lost || shotTheme !== theme;
        const progress = Math.min((now - start) / duration, 1);
        if (stopped || progress === 1) {
          projectile.visible = false;
          if (!lost) draw();
          resolve(!lost);
          return;
        }

        const x = THREE.MathUtils.lerp(from.x, to.x, progress);
        const y = THREE.MathUtils.lerp(from.y, to.y, progress) - Math.sin(Math.PI * progress) * arc;
        projectile.position.set(THREE.MathUtils.lerp(camera.left, camera.right, x), viewHeight * (.5 - y), 5);
        projectile.scale.setScalar(THREE.MathUtils.lerp(1.45, .68, progress));
        projectile.rotation.set(0, shotTheme === "winter" ? progress * 5 : 0,
          shotTheme === "kratos" ? -progress * Math.PI * 3 : direction);
        draw();
        requestAnimationFrame(frame);
      }

      requestAnimationFrame(frame);
    });
  }

  return { setTheme, launch };
}
