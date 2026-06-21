import * as THREE from "three";

const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _planeNormal = new THREE.Vector3();
const _plane = new THREE.Plane();

/** Project a canvas pixel onto a plane through the origin facing the camera. */
export function screenPointToGalaxyWorld(
  x: number,
  y: number,
  camera: THREE.Camera,
  width: number,
  height: number,
  target: THREE.Vector3,
): THREE.Vector3 {
  _ndc.set((x / width) * 2 - 1, -(y / height) * 2 + 1);
  _raycaster.setFromCamera(_ndc, camera);
  _planeNormal.copy(camera.position).normalize();
  _plane.setFromNormalAndCoplanarPoint(_planeNormal, new THREE.Vector3(0, 0, 0));
  const hit = _raycaster.ray.intersectPlane(_plane, target);
  if (!hit) {
    target.set(0, 0, 0);
  }
  return target;
}
