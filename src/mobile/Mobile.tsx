// Games on Deck's phone app (the `Mobile` export): the same games, played on the phone, with touch standing in for
// the keys they read. A swipe is an arrow key (Snake, Sokoban, Tetris, whose tap rotates and swipe up drops; 2048 reads
// a drag itself); Sudoku and Words have keys of their own on screen, and Minesweeper (a long press flags) and Solitaire
// are played by tapping, as they are on
// the PC. The saves are the PC's (store.ts), so a game carries on where it was left on either.
import { useEffect, useRef, useSyncExternalStore } from "react";
import { Gamepad2 } from "lucide-react";
import { Group, Row, Stack, useNav } from "deck-plugin-sdk/mobile";
import { flush, getVersion, isLoaded, load, subscribe } from "../store";
import { GAMES, type GameDef } from "../games";

// 2048 reads a drag on its board itself: it is only kept from scrolling the screen.
const SWIPE = new Set(["snake", "sokoban", "tetris"]);
const NO_SCROLL = new Set(["2048", ...SWIPE]);

/** A key, as the game's own keyboard handler reads it: sent to the element it listens on. */
function press(root: HTMLElement | null, key: string, code = "") {
  const el = root?.querySelector<HTMLElement>('[tabindex="0"]');
  if (!el) return;
  el.focus({ preventScroll: true });
  el.dispatchEvent(new KeyboardEvent("keydown", { key, code, bubbles: true, cancelable: true }));
}

function GameScreen({ game }: { game: GameDef }) {
  const box = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  // The last moves are written at once when the game is left, as the PC pane does.
  useEffect(() => () => { void flush(); }, []);
  const swipe = SWIPE.has(game.id);
  const onStart = (e: React.TouchEvent) => { const t = e.touches[0]; start.current = { x: t.clientX, y: t.clientY }; };
  const onEnd = (e: React.TouchEvent) => {
    const s = start.current, t = e.changedTouches[0];
    start.current = null;
    if (!s || !t) return;
    const dx = t.clientX - s.x, dy = t.clientY - s.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) { if (game.id === "tetris") press(box.current, "ArrowUp"); return; }
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "ArrowRight" : "ArrowLeft") : dy > 0 ? "ArrowDown" : "ArrowUp";
    press(box.current, game.id === "tetris" && dir === "ArrowUp" ? " " : dir);
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={box} className="min-h-0 flex-1" style={NO_SCROLL.has(game.id) ? { touchAction: "none" } : undefined}
        onTouchStart={swipe ? onStart : undefined} onTouchEnd={swipe ? onEnd : undefined}>
        <game.Component />
      </div>
      {swipe && <p className="shrink-0 pb-2 text-center text-[12.5px] text-text-muted">{game.id === "tetris" ? "Swipe to move, tap to rotate, swipe up to drop" : "Swipe to move"}</p>}
    </div>
  );
}

function Home() {
  const nav = useNav();
  useSyncExternalStore(subscribe, getVersion);
  useEffect(() => { void load(); }, []);
  if (!isLoaded()) return <p className="mx-5 mt-6 text-[14px] text-text-muted">Loading…</p>;
  return (
    <div className="min-h-0 flex-1 overflow-y-auto pb-8">
      <Group title="Games">
        {GAMES.map((g) => <Row key={g.id} icon={<Gamepad2 size={19} />} label={g.name} note={g.blurb} onClick={() => nav.push(<GameScreen game={g} />, g.name)} />)}
      </Group>
    </div>
  );
}

export function Mobile() {
  return <div className="flex h-full min-h-0 flex-col bg-app text-text-primary"><Stack root={<Home />} /></div>;
}
