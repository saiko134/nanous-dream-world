/** The chest show on the shared 3D stage. The screen directs it through `api`. */
import { useEffect, useRef, type RefObject } from 'react';
import type { ChestKind } from '../config/road';
import { ChestShow, type ShowEvents } from '../scenes/chestShow';
import { stage } from '../three/stage';

export function ChestStage({ kind, api, className, events }: { kind: ChestKind; api: RefObject<ChestShow | null>; className?: string; events?: ShowEvents }) {
  const ref = useRef<HTMLDivElement>(null);
  const on = useRef(events);
  on.current = events;
  useEffect(() => {
    const show = new ChestShow(kind, { onFall: () => on.current?.onFall?.(), onLand: () => on.current?.onLand?.(), onCat: () => on.current?.onCat?.(), onFrame: (ms) => on.current?.onFrame?.(ms) });
    api.current = show;
    const handle = stage.attach(ref.current!, { scene: show.scene, camera: show.camera, maxPixelRatio: 2, warmUp: true, heavy: true, resize: show.resize, update: show.update });
    return () => {
      stage.detach(handle);
      show.dispose();
      api.current = null;
    };
  }, [kind, api]);
  return <div ref={ref} className={`chest-stage ${className ?? ''}`} />;
}
