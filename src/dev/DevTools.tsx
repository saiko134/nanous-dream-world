import { DevBake } from './DevBake';
import { DevCat } from './DevCat';
import { DevItems } from './DevItems';
import { DevRooms } from './DevRooms';
import { DevJewels } from './DevJewels';
import { DevIcon } from './DevIcon';
import { DevFridge } from './DevFridge';
import { DevLook } from './DevLook';
import { DevStickers } from './DevStickers';

export default function DevTools({ route }: { route: string }) {
  if (route.startsWith('#/dev/bake')) return <DevBake />;
  if (route.startsWith('#/dev/rooms')) return <DevRooms />;
  if (route.startsWith('#/dev/items')) return <DevItems />;
  if (route.startsWith('#/dev/jewels')) return <DevJewels />;
  if (route.startsWith('#/dev/icon')) return <DevIcon />;
  if (route.startsWith('#/dev/fridge')) return <DevFridge />;
  if (route.startsWith('#/dev/look?stickers')) return <DevStickers />;
  if (route.startsWith('#/dev/look')) return <DevLook route={route} />;
  return <DevCat />;
}
