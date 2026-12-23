/**
 * Draws a whole room full of furniture in a handful of draw calls.
 *
 * Every object stays an ordinary Object3D that the game may move, turn, squash
 * and tap. Its plain parts (the ones that share a finish) are not drawn by
 * themselves: they are copied once into big shared buffers, one per finish, and
 * only their place is passed on when the object moves. Parts with a life of
 * their own (a glowing lampshade, a painting, a clock hand) are still drawn
 * separately. The soft shadow under an object joins in as well; the game sets
 * its strength with `object.userData.shade`.
 */
import * as THREE from 'three';
import { FINISHES, casts, contactShadowTexture, finishMaterial, twin } from './builder';

/** corners per shared buffer: the first one is small, later ones grow (always small enough for 16-bit indices) */
const CORNERS = [10000, 20000, 40000];
const PLACES = 320;

interface Page {
  mesh: THREE.BatchedMesh;
  ids: Map<THREE.BufferGeometry, number>;
  corners: number;
  indices: number;
  places: number;
}
interface Entry {
  obj: THREE.Object3D;
  /** everything whose place decides where the parts are, from the outside in */
  links: THREE.Object3D[];
  /** for things that are not always there */
  shown: (() => boolean) | null;
  on: boolean;
  parts: { page: Page; id: number; mesh: THREE.Object3D }[];
  shadow: { id: number; mesh: THREE.Object3D; opacity: number } | null;
  /** is the object itself in the scene (it has parts of its own)? */
  loose: boolean;
  last: Float64Array;
}

const white = new THREE.Vector4(1, 1, 1, 1);

export class Batcher {
  readonly group = new THREE.Group();
  private pages = new Map<string, Page[]>();
  private entries = new Map<THREE.Object3D, Entry>();
  private shadows: THREE.BatchedMesh | null = null;
  private shadowGeo = -1;
  private shadowMat: THREE.MeshBasicMaterial | null = null;

  constructor(private maxObjects = 400) {
    this.group.name = 'batches';
    // one buffer per finish from the start, so that their shaders are ready before the first thing lands
    for (const f of FINISHES) this.page(finishMaterial(f, 'batch'), casts(f), true, 0, 0);
    this.shadowMesh();
    // and one speck, far out of sight, for the shader of the shadows
    const speck = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'color']) speck.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(9), 3));
    speck.setIndex([0, 1, 2]);
    const p = this.page(finishMaterial('matte', 'batch'), true, true, 3, 3);
    p.mesh.setMatrixAt(p.mesh.addInstance(p.mesh.addGeometry(speck)), new THREE.Matrix4().makeTranslation(0, -90, 0));
    p.corners -= 3;
    p.indices -= 3;
    p.places--;
  }

  /** Can this part be drawn together with others? */
  private static shared(m: THREE.Mesh) {
    return m.isMesh && !m.userData.tag && m.name !== 'art' && m.name !== 'contactShadow' && !m.userData.own;
  }

  private page(mat: THREE.Material, cast: boolean, receive: boolean, corners: number, indices: number): Page {
    const key = `${mat.uuid}|${cast}|${receive}`;
    let list = this.pages.get(key);
    if (!list) this.pages.set(key, (list = []));
    let p = list[list.length - 1];
    if (!p || p.corners < corners || p.indices < indices || p.places < 1) {
      const size = CORNERS[Math.min(list.length, CORNERS.length - 1)];
      const c = Math.max(size, corners);
      const i = Math.max(size * 4, indices);
      const mesh = new THREE.BatchedMesh(PLACES, c, i, mat);
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      // the whole room is in view anyway
      mesh.frustumCulled = false;
      mesh.perObjectFrustumCulled = false;
      mesh.sortObjects = false;
      mesh.matrixAutoUpdate = false;
      p = { mesh, ids: new Map(), corners: c, indices: i, places: PLACES };
      list.push(p);
      this.group.add(mesh);
    }
    return p;
  }

  private shadowMesh() {
    if (!this.shadows) {
      this.shadowMat = new THREE.MeshBasicMaterial({ map: contactShadowTexture(), transparent: true, depthWrite: false });
      const s = new THREE.BatchedMesh(this.maxObjects, 4, 6, this.shadowMat);
      s.frustumCulled = false;
      s.perObjectFrustumCulled = false;
      s.sortObjects = false;
      s.renderOrder = 1;
      s.matrixAutoUpdate = false;
      const g = new THREE.PlaneGeometry(1, 1);
      this.shadowGeo = s.addGeometry(g);
      g.dispose();
      // makes room for a strength per shadow
      s.setColorAt(s.addInstance(this.shadowGeo), white);
      s.deleteInstance(0);
      this.shadows = s;
      this.group.add(s);
    }
    return this.shadows;
  }

  /**
   * Takes over the drawing of an object. Returns true when nothing of it is left to draw on its own.
   * `links`: the parents it moves along with (outermost first), when those are not the object itself.
   */
  add(obj: THREE.Object3D, links: THREE.Object3D[] = [obj], shown: (() => boolean) | null = null): boolean {
    const e: Entry = { obj, links, shown, on: true, parts: [], shadow: null, loose: false, last: new Float64Array(links.length * 10 + 1).fill(NaN) };
    obj.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      if (m.name === 'contactShadow') {
        const g = m.geometry as THREE.PlaneGeometry;
        const s = this.shadowMesh();
        m.scale.set(g.parameters.width, g.parameters.height, 1);
        m.raycast = () => {};
        const id = s.addInstance(this.shadowGeo);
        e.shadow = { id, mesh: m, opacity: (m.material as THREE.Material).opacity };
        m.visible = false;
      } else if (Batcher.shared(m)) {
        const g = m.geometry;
        const corners = g.getAttribute('position').count;
        const indices = g.index!.count;
        const mat = twin(m.material as THREE.Material, 'batch');
        // the same model may already be in an earlier buffer
        const known = this.pages.get(`${mat.uuid}|${m.castShadow}|${m.receiveShadow}`)?.find((q) => q.ids.has(g) && q.places > 0);
        const p = known ?? this.page(mat, m.castShadow, m.receiveShadow, corners, indices);
        let gid = p.ids.get(g);
        if (gid === undefined) {
          gid = p.mesh.addGeometry(g);
          p.ids.set(g, gid);
          p.corners -= corners;
          p.indices -= indices;
        }
        p.places--;
        e.parts.push({ page: p, id: p.mesh.addInstance(gid), mesh: m });
        m.visible = false;
      } else e.loose = true;
    });
    this.entries.set(obj, e);
    this.place(e);
    return !e.loose;
  }

  /** The object is drawn by itself again (or is about to leave). */
  remove(obj: THREE.Object3D) {
    const e = this.entries.get(obj);
    if (!e) return;
    this.entries.delete(obj);
    for (const p of e.parts) {
      p.page.mesh.deleteInstance(p.id);
      p.page.places++;
      p.mesh.visible = true;
    }
    if (e.shadow) {
      this.shadows!.deleteInstance(e.shadow.id);
      e.shadow.mesh.visible = true;
    }
  }

  private place(e: Entry) {
    e.links[0].updateMatrixWorld(true);
    for (const p of e.parts) p.page.mesh.setMatrixAt(p.id, p.mesh.matrixWorld);
    if (e.shadow) {
      this.shadows!.setMatrixAt(e.shadow.id, e.shadow.mesh.matrixWorld);
      white.w = e.shadow.opacity * ((e.obj.userData.shade as number | undefined) ?? 1);
      this.shadows!.setColorAt(e.shadow.id, white);
    }
  }

  /** Passes on everything that moved since the last picture. Returns how many objects did. */
  update(): number {
    let n = 0;
    for (const e of this.entries.values()) {
      if (e.shown) {
        const on = e.shown();
        if (on !== e.on) {
          e.on = on;
          for (const part of e.parts) part.page.mesh.setVisibleAt(part.id, on);
        }
        if (!on) continue;
      }
      const l = e.last;
      const shade = (e.obj.userData.shade as number | undefined) ?? 1;
      let same = l[l.length - 1] === shade;
      let k = 0;
      for (const { position: p, quaternion: q, scale: s } of e.links) {
        if (l[k] !== p.x || l[k + 1] !== p.y || l[k + 2] !== p.z || l[k + 3] !== q.x || l[k + 4] !== q.y || l[k + 5] !== q.z || l[k + 6] !== q.w || l[k + 7] !== s.x || l[k + 8] !== s.y || l[k + 9] !== s.z) {
          same = false;
          l[k] = p.x;
          l[k + 1] = p.y;
          l[k + 2] = p.z;
          l[k + 3] = q.x;
          l[k + 4] = q.y;
          l[k + 5] = q.z;
          l[k + 6] = q.w;
          l[k + 7] = s.x;
          l[k + 8] = s.y;
          l[k + 9] = s.z;
        }
        k += 10;
      }
      if (same) continue;
      l[l.length - 1] = shade;
      this.place(e);
      n++;
    }
    return n;
  }

  dispose() {
    for (const list of this.pages.values()) for (const p of list) p.mesh.dispose();
    this.pages.clear();
    this.entries.clear();
    this.shadows?.dispose();
    this.shadowMat?.dispose();
    this.shadows = null;
    this.group.removeFromParent();
  }
}
