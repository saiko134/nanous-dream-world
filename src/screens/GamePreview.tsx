/** Small looping, animated previews for the game cards. */
import type { GameId } from '../config/games';
import { JumpPreview } from '../games/dudleyjump/JumpPreview';
import { GolfPreview } from '../games/pawgolf/GolfPreview';
import { WarsPreview } from '../games/dreamwars/WarsPreview';
import { BlocksPreview } from '../games/dreamblocks/BlocksPreview';
import { SortPreview } from '../games/colorsort/SortPreview';
import { FridgePreview } from '../games/fridgedreams/FridgePreview';

const PREVIEWS: Record<GameId, () => React.JSX.Element> = { pawgolf: GolfPreview, dudleyjump: JumpPreview, dreamwars: WarsPreview, colorsort: SortPreview, dreamblocks: BlocksPreview, fridgedreams: FridgePreview };

export function GamePreview({ game }: { game: GameId }) {
  const P = PREVIEWS[game];
  return (
    <div className={`game-preview gp-${game}`}>
      <P />
    </div>
  );
}
