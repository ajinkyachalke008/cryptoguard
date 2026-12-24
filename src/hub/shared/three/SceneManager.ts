// src/hub/shared/three/SceneManager.ts
import * as THREE from 'three';
import { OrbitControls } from 'three-stdlib';

export class SceneManager {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  public controls: OrbitControls;
  private frameId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private boundResize: () => void;

  constructor(container: HTMLElement, options: any = {}) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(options.background || '#050510');

    const w = Math.max(container.clientWidth, 300);
    const h = Math.max(container.clientHeight, 300);

    this.camera = new THREE.PerspectiveCamera(options.fov || 60, w / h, 0.1, 2000);
    this.camera.position.set(0, 0, options.distance || 150);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;

    this.boundResize = this.onWindowResize.bind(this);
    window.addEventListener('resize', this.boundResize);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.onWindowResize());
      this.resizeObserver.observe(container);
    }
  }

  private onWindowResize() {
    const container = this.renderer.domElement.parentElement;
    if (!container || container.clientWidth === 0 || container.clientHeight === 0) return;
    this.camera.aspect = container.clientWidth / container.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(container.clientWidth, container.clientHeight);
  }

  public animate(callback?: (time: number) => void) {
    const run = (time: number) => {
      this.frameId = requestAnimationFrame(run);
      this.controls.update();
      if (callback) callback(time);
      this.renderer.render(this.scene, this.camera);
    };
    this.frameId = requestAnimationFrame(run);
  }

  public stop() {
    if (this.frameId) cancelAnimationFrame(this.frameId);
    window.removeEventListener('resize', this.boundResize);
    if (this.resizeObserver) this.resizeObserver.disconnect();
    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
