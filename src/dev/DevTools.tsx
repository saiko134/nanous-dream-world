import { DevBake } from './DevBake';
import { DevCat } from './DevCat';
import { DevItems } from './DevItems';
import { DevRooms } from './DevRooms';
import { DevIcon } from './DevIcon';
import { DevFridge } from './DevFridge';
import { DevMoon } from './DevMoon';
import { DevLook } from './DevLook';
import { DevStickers } from './DevStickers';
import GolfScreen from '../games/pawgolf/GolfScreen';

export default function DevTools({ route }: { route: string }) {
  if (route.startsWith('#/dev/golf')) return <GolfScreen level={(Number(route.split('?')[1]) || 1) - 1} />;
  if (route.startsWith('#/dev/bake')) return <DevBake />;
  if (route.startsWith('#/dev/moon')) return <DevMoon />;
  if (route.startsWith('#/dev/rooms')) return <DevRooms />;
  if (route.startsWith('#/dev/items')) return <DevItems />;
  if (route.startsWith('#/dev/icon')) return <DevIcon />;
  if (route.startsWith('#/dev/fridge')) return <DevFridge />;
  if (route.startsWith('#/dev/look?stickers')) return <DevStickers />;
  if (route.startsWith('#/dev/look')) return <DevLook route={route} />;
  return <DevCat />;
}
