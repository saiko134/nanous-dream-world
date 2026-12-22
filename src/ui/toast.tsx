import { useEffect, useState } from 'react';

type T = { id: number; text: string };
let listeners: ((t: T[]) => void)[] = [];
let items: T[] = [];
let nextId = 1;

export function toast(text: string) {
  const t = { id: nextId++, text };
  items = [...items, t].slice(-3);
  listeners.forEach((l) => l(items));
  setTimeout(() => {
    items = items.filter((x) => x.id !== t.id);
    listeners.forEach((l) => l(items));
  }, 2700);
}

export function ToastLayer() {
  const [list, setList] = useState<T[]>(items);
  useEffect(() => {
    listeners.push(setList);
    return () => {
      listeners = listeners.filter((l) => l !== setList);
    };
  }, []);
  return (
    <div className="toast-layer" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className="toast">
          {t.text}
        </div>
      ))}
    </div>
  );
}
