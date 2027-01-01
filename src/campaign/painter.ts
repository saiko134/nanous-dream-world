/**
 * The short animations look like a page from a picture book: the scene is drawn
 * a dozen times a second and then painted over with a brush (every dot takes the
 * calmest of the four corners around it), with a ragged paper edge.
 */
import * as THREE from 'three';

export class Painter {
  scene = new THREE.Scene();
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType });
  private mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: null as THREE.Texture | null }, px: { value: new THREE.Vector2(1, 1) }, seed: { value: 0 }, aspect: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform sampler2D map; uniform vec2 px; uniform float seed, aspect;
      float h(vec2 a){ return fract(sin(dot(a,vec2(12.9898,78.233)))*43758.5453); }
      float n(vec2 a){ vec2 i=floor(a),f=fract(a); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void quad(vec2 uv, vec2 s, inout vec3 best, inout float low){
        vec3 m = vec3(0.0), q = vec3(0.0);
        for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) {
          vec3 c = texture2D(map, uv + vec2(float(i), float(j)) * s * px).rgb;
          m += c; q += c * c;
        }
        m /= 16.0;
        vec3 v3 = abs(q / 16.0 - m * m);
        float v = v3.r + v3.g + v3.b;
        if (v < low) { low = v; best = m; }
      }
      void main(){
        vec2 wob = vec2(n(vUv * 34.0 + seed) - 0.5, n(vUv * 34.0 + 9.0 - seed) - 0.5);
        vec2 uv = vUv + wob * px * 5.0;
        vec3 c = vec3(0.0); float low = 1e9; float k = 1.5;
        quad(uv, vec2(k, k), c, low); quad(uv, vec2(-k, k), c, low); quad(uv, vec2(k, -k), c, low); quad(uv, vec2(-k, -k), c, low);
        float canvas = n(vUv * vec2(260.0 * aspect, 260.0)) * 0.5 + n(vUv * vec2(90.0 * aspect, 520.0)) * 0.5;
        c = mix(c, c * c * 1.15 + 0.03, 0.25) * (0.93 + canvas * 0.14);
        // the paper it is painted on
        vec2 e = min(vUv, 1.0 - vUv) * vec2(aspect, 1.0);
        float edge = min(e.x, e.y) - 0.012 - n(vUv * vec2(26.0 * aspect, 26.0)) * 0.022 - n(vUv * vec2(90.0 * aspect, 90.0)) * 0.006;
        vec3 paper = vec3(0.78, 0.62, 0.4) * (0.92 + canvas * 0.12);
        c = mix(paper, c, smoothstep(0.0, 0.009, edge));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false,
    depthWrite: false,
  });
  private since = 1;
  private frames = 0;
  constructor() {
    this.mat.uniforms.map.value = this.rt.texture;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    q.frustumCulled = false;
    this.scene.add(q);
  }
  resize(w: number, h: number) {
    const k = 900 / Math.max(w, h);
    this.rt.setSize(Math.round(w * k), Math.round(h * k));
    this.mat.uniforms.px.value.set(1 / (w * k), 1 / (h * k));
    this.mat.uniforms.aspect.value = w / h;
    this.since = 1;
  }
  update(r: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, dt: number) {
    this.since += dt;
    if (this.since < 1 / 14) return;
    this.since = 0;
    if (++this.frames % 3 === 0) this.mat.uniforms.seed.value = (this.mat.uniforms.seed.value + 1.7) % 10;
    const before = r.getRenderTarget();
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(scene, camera);
    r.setRenderTarget(before);
  }
  dispose() {
    this.rt.dispose();
    this.mat.dispose();
  }
}
