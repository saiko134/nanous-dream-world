/** "What's new": the update log for players, newest version first. */
import { useEffect } from 'react';
import { useNav } from '../app/nav';
import { useGame } from '../core/store';
import { SEEN_FLAG, UPDATES, type UpdateTag } from '../config/updates';
import { Btn, Modal } from '../ui/components';

const TAGS: Record<UpdateTag, string> = { new: 'NEW', better: 'BETTER', fixed: 'FIXED' };

export function UpdatesScreen() {
  const pop = useNav((s) => s.pop);
  const setFlag = useGame((s) => s.setFlag);
  useEffect(() => setFlag(SEEN_FLAG), [setFlag]);

  return (
    <Modal
      title="What's new"
      onClose={pop}
      className="updates-modal"
      footer={
        <Btn variant="gold" block shine sound="select" onClick={pop}>
          Let&apos;s play!
        </Btn>
      }
    >
      {UPDATES.map((u, i) => (
        <section key={u.version} className={`upd ${i === 0 ? 'is-latest' : ''}`}>
          <header>
            <span className="upd-version">{u.version}</span>
            <span className="upd-title">
              <b>{u.title}</b>
              <small>{u.date}</small>
            </span>
          </header>
          <ul>
            {u.items.map((it) => (
              <li key={it.text}>
                <span className={`upd-tag t-${it.tag}`}>{TAGS[it.tag]}</span>
                <span>{it.text}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Modal>
  );
}
