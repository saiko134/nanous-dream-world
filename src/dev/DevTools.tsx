import { DevCat } from './DevCat';
import { DevRooms } from './DevRooms';
import { DevJewels } from './DevJewels';
import { DevIcon } from './DevIcon';
import { DevFridge } from './DevFridge';

export default function DevTools({ route }: { route: string }) {
  if (route.startsWith('#/dev/rooms')) return <DevRooms />;
  if (route.startsWith('#/dev/jewels')) return <DevJewels />;
  if (route.startsWith('#/dev/icon')) return <DevIcon />;
  if (route.startsWith('#/dev/fridge')) return <DevFridge />;
  return <DevCat />;
}
