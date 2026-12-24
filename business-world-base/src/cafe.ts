import * as THREE from 'three';

/** A simple, non-blocking café owner placeholder built from separate human-proportioned parts. */
export function createCafeOwner(scene: THREE.Scene) {
  const root = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: '#c99570', roughness: .88 });
  const shirt = new THREE.MeshStandardMaterial({ color: '#35495e', roughness: .92 });
  const apron = new THREE.MeshStandardMaterial({ color: '#b88b55', roughness: .95 });
  const trousers = new THREE.MeshStandardMaterial({ color: '#252d38', roughness: .95 });
  const hair = new THREE.MeshStandardMaterial({ color: '#3a2922', roughness: 1 });
  const shoes = new THREE.MeshStandardMaterial({ color: '#17191d', roughness: .9 });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geo, mat); mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; root.add(mesh); return mesh;
  };
  add(new THREE.CylinderGeometry(.22, .27, .62, 12), trousers, -.12, .48, 0);
  add(new THREE.CylinderGeometry(.22, .27, .62, 12), trousers, .12, .48, 0);
  add(new THREE.BoxGeometry(.18, .12, .34), shoes, -.12, .12, .04);
  add(new THREE.BoxGeometry(.18, .12, .34), shoes, .12, .12, .04);
  add(new THREE.CapsuleGeometry(.34, .48, 5, 10), shirt, 0, 1.18, 0);
  add(new THREE.BoxGeometry(.43, .48, .035), apron, 0, 1.12, .19);
  add(new THREE.CapsuleGeometry(.095, .48, 4, 8), shirt, -.39, 1.17, 0);
  add(new THREE.CapsuleGeometry(.095, .48, 4, 8), shirt, .39, 1.17, 0);
  add(new THREE.SphereGeometry(.22, 16, 12), skin, 0, 1.82, 0);
  add(new THREE.SphereGeometry(.225, 16, 10, 0, Math.PI * 2, 0, Math.PI * .48), hair, 0, 1.91, -.015);
  root.position.set(-14, 0, -7.35);
  root.rotation.y = Math.PI;
  scene.add(root);
  return { root, position: root.position };
}
