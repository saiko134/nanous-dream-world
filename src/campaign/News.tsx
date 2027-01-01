/** The picture with the story in the update log: five kittens in the light of the lamp. */
import { Face } from './faces';
import { Logo } from './menu';

const FIVE = ['marigold', 'otis', 'klein', 'teal', 'wren'] as const;
export default function StoryNews() {
  return (
    <>
      <i className="ust-beam" />
      <Logo />
      <span className="ust-five">
        {FIVE.map((who) => (
          <Face key={who} who={who} size={80} />
        ))}
      </span>
      <i className="ust-quilt" />
    </>
  );
}
