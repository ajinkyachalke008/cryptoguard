// src/hub/features/F6_OSINTBoard/components/EnergyPulseEdge.ts
import * as THREE from 'three';

export class EnergyPulseEdge {
  public line: THREE.Line;
  public particles: THREE.Points;
  public sourceId: string;
  public targetId: string;
  private curve: THREE.QuadraticBezierCurve3;
  private pulseOffset: number;

  constructor(
    sourceId: string,
    targetId: string,
    source: THREE.Vector3,
    target: THREE.Vector3,
    color: string
  ) {
    this.sourceId = sourceId;
    this.targetId = targetId;
    this.pulseOffset = Math.random();

    const mid = this.computeMidpoint(source, target);
    this.curve = new THREE.QuadraticBezierCurve3(source.clone(), mid, target.clone());

    const geometry = new THREE.BufferGeometry().setFromPoints(this.curve.getPoints(24));
    const material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.35,
    });
    this.line = new THREE.Line(geometry, material);

    const pGeo = new THREE.BufferGeometry().setFromPoints([source.clone()]);
    const pMat = new THREE.PointsMaterial({
      color,
      size: 1.4,
      transparent: true,
      blending: THREE.AdditiveBlending,
    });
    this.particles = new THREE.Points(pGeo, pMat);
  }

  private computeMidpoint(source: THREE.Vector3, target: THREE.Vector3) {
    const mid = new THREE.Vector3().addVectors(source, target).multiplyScalar(0.5);
    mid.y += Math.max(4, source.distanceTo(target) * 0.25);
    return mid;
  }

  public update(source: THREE.Vector3, target: THREE.Vector3, timeSec: number) {
    this.curve.v0.copy(source);
    this.curve.v1.copy(this.computeMidpoint(source, target));
    this.curve.v2.copy(target);

    const points = this.curve.getPoints(24);
    this.line.geometry.setFromPoints(points);

    const t = (timeSec * 0.45 + this.pulseOffset) % 1;
    const pulsePos = this.curve.getPointAt(t);
    this.particles.geometry.setFromPoints([pulsePos]);
  }

  public dispose() {
    this.line.geometry.dispose();
    (this.line.material as THREE.Material).dispose();
    this.particles.geometry.dispose();
    (this.particles.material as THREE.Material).dispose();
  }
}
