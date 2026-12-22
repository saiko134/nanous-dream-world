/** Finished-room snapshots for the gallery, level map and profile background. */
import { snapshot } from '../../three/stage';
import { roomLevel } from './levels';
import { buildRoomScene, defaultArt, IsoView } from './roomScene';

export function roomThumb(index: number, w = 360, h = 300): string {
  const room = roomLevel(index);
  const rs = buildRoomScene(room, defaultArt(null), { all: true });
  rs.setLit(1);
  rs.update(1, 1);
  rs.update(1, 2);
  const view = new IsoView(room);
  view.fit(w, h, { top: 6, bottom: 6, left: 6, right: 6 });
  const url = snapshot(rs.scene, view.camera, w, h, 'image/webp');
  rs.dispose();
  return url;
}
