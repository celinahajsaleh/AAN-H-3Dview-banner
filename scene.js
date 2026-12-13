// AirAwareNetwork Hackathon entrance arch — shared scene builder.
// Units: metres. 1 SVG unit = 4 mm. World axes: +x = arriving visitor's right,
// +y = up, +z = toward the arriving visitor (front face at z = +D/2).
// Each face is a plane whose size equals its SVG's size, so no artwork is stretched.

export const U = 0.004;                 // metres per SVG unit
export const W = 1400 * U;              // 5.60 overall width
export const H = 1140 * U;              // 4.56 overall height
export const D = 200 * U;               // 0.80 depth
export const PW = 200 * U;              // 0.80 pillar width
export const PH = 940 * U;              // 3.76 pillar / passage height
export const BH = 200 * U;              // 0.80 overhead height

// Approved mapping. rotY / rotX orient the plane's normal; uRot rotates the texture in place.
// Plane default: faces +z, texture u -> +x, v -> +y.
export function faceSpecs() {
  const xL = -W / 2 + PW / 2, xR = W / 2 - PW / 2;
  const yP = PH / 2, yB = PH + BH / 2;
  const hp = Math.PI / 2;
  return [
    // Right pillar (A–D)
    { id: 'a', w: PW, h: PH, pos: [xR, yP, -D / 2], rot: [0, Math.PI, 0] },      // rear
    { id: 'b', w: D,  h: H,  pos: [W / 2, H / 2, 0], rot: [0, hp, 0] },           // outer (+ overhead end)
    { id: 'c', w: PW, h: PH, pos: [xR, yP, D / 2],  rot: [0, 0, 0] },             // front
    { id: 'd', w: D,  h: PH, pos: [W / 2 - PW, yP, 0], rot: [0, -hp, 0] },        // inner
    // Left pillar (E–H)
    { id: 'e', w: D,  h: PH, pos: [-W / 2 + PW, yP, 0], rot: [0, hp, 0] },        // inner
    { id: 'f', w: PW, h: PH, pos: [xL, yP, D / 2],  rot: [0, 0, 0] },             // front
    { id: 'g', w: D,  h: H,  pos: [-W / 2, H / 2, 0], rot: [0, -hp, 0] },         // outer (+ overhead end)
    { id: 'h', w: PW, h: PH, pos: [xL, yP, -D / 2], rot: [0, Math.PI, 0] },       // rear
    // Overhead (I–L)
    { id: 'i', w: W, h: BH, pos: [0, yB, -D / 2], rot: [0, Math.PI, 0], uRot: Math.PI }, // rear, file is stored upside down
    { id: 'j', w: W, h: D,  pos: [0, H, 0],       rot: [-hp, 0, 0] },             // top
    { id: 'k', w: W, h: BH, pos: [0, yB, D / 2],  rot: [0, 0, 0] },               // front
    { id: 'l', w: W - 2 * PW, h: D, pos: [0, PH, 0], rot: [hp, 0, 0] },           // underside / ceiling
  ];
}

export async function buildScene(THREE, texBase, renderer, opts = {}) {
  const scene = new THREE.Scene();
  const bg = new THREE.Color(0xe9e7e3);
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, 11, 34);

  // Floor: understated light concrete tone.
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120),
    new THREE.MeshStandardMaterial({ color: 0xe2dfda, roughness: 0.95, metalness: 0 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Lighting: soft sky fill + key sun (front-right, high) + weak rear fill.
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdcd8d0, opts.hemi ?? 1.75));
  const sun = new THREE.DirectionalLight(0xfffaf2, opts.sun ?? 2.1);
  sun.position.set(6, 11, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(opts.shadowRes ?? 4096, opts.shadowRes ?? 4096);
  const sc = sun.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 40;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
  scene.add(sun);
  const rear = new THREE.DirectionalLight(0xf2f5ff, opts.rear ?? 1.1);
  rear.position.set(-7, 8, -9);
  scene.add(rear);

  const arch = new THREE.Group();
  scene.add(arch);

  // Solid white core slightly inset behind the printed faces (closes any seam gaps).
  const coreMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const e = 0.002;
  const addCore = (w, h, d, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w - e, h - e, d - e), coreMat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; arch.add(m);
  };
  addCore(PW, PH, D, -W / 2 + PW / 2, PH / 2, 0);
  addCore(PW, PH, D, W / 2 - PW / 2, PH / 2, 0);
  addCore(W, BH, D, 0, PH + BH / 2, 0);

  const loader = new THREE.TextureLoader();
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const specs = faceSpecs();
  const textures = await Promise.all(specs.map(s => loader.loadAsync(`${texBase}/${s.id}.png`)));
  specs.forEach((s, i) => {
    const t = textures[i];
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = aniso;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    if (s.uRot) { t.center.set(0.5, 0.5); t.rotation = s.uRot; }
    // Guard: texture aspect must equal face aspect (no stretching).
    const ta = t.image.width / t.image.height, fa = s.w / s.h;
    if (Math.abs(ta - fa) > 1e-3) throw new Error(`aspect mismatch on ${s.id}: ${ta} vs ${fa}`);
    const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.88, metalness: 0 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), mat);
    m.position.set(...s.pos);
    m.rotation.set(...s.rot, 'YXZ');
    m.castShadow = true; m.receiveShadow = true;
    m.name = `face_${s.id}`;
    arch.add(m);
  });
  return { scene, arch, sun };
}

export const VIEWS = {
  front:     { pos: [0, 1.7, 10.2],   target: [0, 2.15, 0],   fov: 38 },
  front34:   { pos: [5.6, 1.55, 6.6], target: [-0.2, 2.25, 0], fov: 44 },
  rear34:    { pos: [-5.6, 1.55, -6.6], target: [0.2, 2.25, 0], fov: 44 },
  underside: { pos: [0, 1.6, 1.05],   target: [0, 3.76, -0.02], fov: 56 },
};
