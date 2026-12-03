import * as THREE from "./vendor/three.module.min.js";

const skyColors = { sketch: 0xcda6b6, winter: 0x9eb7c9, kratos: 0xe7b392, bond: 0x272238 };

export function makeScenery(theme, polygon) {
  const scene = new THREE.Group();

  function flatShape(points, color, depth = 0) {
    scene.add(polygon(points, color, depth));
  }

  function box(x, y, width, height, color, depth) {
    flatShape([[x, y], [x + width, y], [x + width, y + height], [x, y + height]], color, depth);
  }

  function disk(x, y, radius, color, depth) {
    const circle = new THREE.Mesh(new THREE.CircleGeometry(radius, 36), new THREE.MeshBasicMaterial({ color }));
    circle.position.set(x, y, depth);
    scene.add(circle);
  }

  function sketch() {
    disk(2.35, 2.03, .76, 0xfbe0a4, -7);
    flatShape([[-16, -5], [-16, -.25], [-6.6, .9], [-4.3, .68], [-1.6, 1.65], [.7, 1.05], [3.8, .23], [7, 1.35], [16, .6], [16, -5]], 0xa17392, -6);
    flatShape([[-16, -5], [-16, -.7], [-6.8, .1], [-3.6, 1.04], [-1.15, .41], [1.4, -.05], [4.8, .68], [8, -.12], [16, .4], [16, -5]], 0x644d70, -5);
    flatShape([[-16, -5], [-16, -.9], [-6.9, -.68], [-3.7, -.94], [-.65, -.59], [2.4, -1.02], [6.8, -.52], [16, -.9], [16, -5]], 0x46656e, -4);
    flatShape([[-3.4, -5], [-.38, -1.39], [.14, -.85], [.8, -.74], [1.25, -.86], [.58, -.98], [.42, -1.2], [1.03, -1.59], [3.68, -5]], 0xc4a89e, -3);
    const strokes = [
      [-5, -2.04, .81], [-4.47, -2.31, .48], [-3.2, -1.69, .65],
      [3.44, -1.59, .87], [4.26, -1.82, .58], [5.1, -2.2, .54]
    ];
    for (const [x, y, width] of strokes) {
      flatShape([[x, y], [x + width, y + .09], [x + width * .62, y + .16]], 0x6d8790, -2);
    }
    box(-16, -3.32, 32, .036, 0x927c86, -1);
    box(-16, 3.27, 32, .036, 0xf0ced0, -1);
  }

  function winter() {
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
  }

  function kratos() {
    disk(3.29, 2.09, .66, 0xffde9d, -7);
    box(-16, -5, 32, 5.3, 0x657c95, -6);
    flatShape([[-16, -5], [-16, -.13], [-5.62, .62], [-4.06, .48], [-2.26, .08], [.87, -.37], [3.86, .35], [5.58, .69], [8.14, -.15], [16, -.32], [16, -5]], 0x8e7187, -5);
    flatShape([[-16, -5], [-16, -1.35], [-5.9, -1.27], [-3.2, -.8], [-1.5, -.18], [1.87, -.18], [3.6, -.8], [5.9, -1.54], [16, -1.17], [16, -5]], 0x9c666b, -4);
    flatShape([[-16, -5], [-16, -2.25], [-4.7, -2.18], [-.7, -1.51], [3.9, -1.96], [16, -2.24], [16, -5]], 0x503b51, -3);
    box(-1.78, -.21, 3.9, .14, 0x6f485d, -2);
    box(-1.67, -.07, 3.68, .19, 0xd5a688, -2);
    box(-1.46, .12, 3.26, 1.17, 0x725267, -2);
    for (const x of [-1.37, -.73, -.09, .55, 1.19, 1.69]) {
      box(x, .12, .17, 1.31, 0xf1cbaa, -1);
      box(x - .04, 1.32, .25, .11, 0xe2ac90, -.9);
    }
    box(-1.69, 1.43, 3.72, .14, 0xe4b198, -.8);
    flatShape([[-1.79, 1.57], [.175, 2.22], [2.13, 1.57]], 0xf2c7a6, -.8);
    flatShape([[-1.43, 1.62], [.175, 2.13], [1.76, 1.62]], 0xbe8a84, -.7);
    for (const [x, y, height] of [[-3.5, -.94, 1.17], [-2.95, -.78, .9], [3.11, -.8, 1.21], [4.05, -1.12, .7]]) {
      flatShape([[x - .15, y], [x - .12, y + height * .64], [x, y + height], [x + .12, y + height * .64], [x + .15, y]], 0x4d4b52, -1);
    }
  }

  function bond() {
    disk(-3.65, 2.22, .58, 0xdfc2ac, -7);
    for (const [x, y] of [[-5.3, 2.63], [-2.35, 2.6], [.15, 2.98], [1.84, 2.65], [4.1, 2.88], [5.49, 1.93]]) {
      disk(x, y, .026, 0xdfc2ac, -7);
    }
    flatShape([[-16, -5], [-16, -.73], [-6.87, 1.24], [-3.86, .42], [1.54, .62], [5.05, 1.08], [16, -.48], [16, -5]], 0x37334a, -6);
    flatShape([[-16, -5], [-16, -.44], [-6.4, -.29], [-4.6, -.51], [-1.4, -.39], [2.9, -.55], [5.8, -.28], [16, -.71], [16, -5]], 0x242739, -5);
    flatShape([[-9, -5], [-1.2, -.72], [1.2, -.72], [9, -5]], 0x4f4658, -4);
    const wings = [-3.8, 1.6];
    for (const x of wings) {
      box(x, -.66, 2.2, 1.48, 0x796274, -3);
      flatShape([[x - .18, .81], [x + .22, 1.21], [x + 1.95, 1.21], [x + 2.34, .81]], 0x4b4055, -2.9);
      for (let column = 0; column < 3; column++) {
        box(x + .24 + column * .64, .02, .38, .48, 0xb38b76, -2.8);
      }
    }
    box(-1.56, -.68, 3.12, 2.26, 0x947981, -2.6);
    box(-1.74, -.72, 3.48, .13, 0x57475c, -2.5);
    flatShape([[-1.77, 1.58], [-1.18, 2.02], [1.18, 2.02], [1.77, 1.58]], 0x57485e, -2.5);
    box(-.44, -.62, .88, 1.1, 0x5d4656, -2.48);
    disk(0, .48, .44, 0x5d4656, -2.48);
    box(-.3, -.62, .6, 1.07, 0xc69576, -2.4);
    disk(0, .45, .3, 0xc69576, -2.4);
    for (const x of [-1.26, .88]) {
      box(x, -.4, .39, .53, 0xffc984, -2.4);
      box(x, .8, .39, .5, 0xe1b07e, -2.4);
    }
    box(-.27, .99, .54, .27, 0xffcb81, -2.4);

    function car(x, y, scale, color, glass) {
      const body = [[-1.11, .13], [-.96, .31], [-.55, .4], [-.25, .65], [.48, .63], [.74, .41], [1.04, .31], [1.1, .14], [.98, .04], [-1.0, .04]];
      const windows = [[-.44, .41], [-.21, .58], [.44, .56], [.62, .41]];
      flatShape(body.map(([a, b]) => [x + a * scale, y + b * scale]), color, .1);
      flatShape(windows.map(([a, b]) => [x + a * scale, y + b * scale]), glass, .15);
      disk(x - .65 * scale, y + .06 * scale, .17 * scale, 0x181724, .18);
      disk(x + .68 * scale, y + .06 * scale, .17 * scale, 0x181724, .18);
      box(x + .83 * scale, y + .23 * scale, .18 * scale, .055 * scale, 0xffdfae, .2);
    }
    car(-2.87, -2.52, 1.16, 0x638d9a, 0x293d54);
    car(2.9, -2.24, 1.0, 0xad7c78, 0x373149);
  }

  const scenes = { sketch, winter, kratos, bond };
  scenes[theme]();
  return { group: scene, sky: new THREE.Color(skyColors[theme]) };
}
