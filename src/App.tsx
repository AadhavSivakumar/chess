import { useEffect, useRef, useState } from 'react';
import { Catalogue } from './pages/Catalogue';
import { Coach } from './pages/Coach';
import { Drills } from './pages/Drills';
import { Explorer } from './pages/Explorer';
import { Gauntlets } from './pages/Gauntlets';
import { Home } from './pages/Home';
import { Learn, dueLines } from './pages/Learn';
import { Path } from './pages/Path';
import { Play } from './pages/Play';
import { Puzzles } from './pages/Puzzles';
import { useRoute } from './lib/router';
import { useStore } from './lib/store';

const NAV: [string, string][] = [
  ['', 'Home'],
  ['path', 'Path'],
  ['learn', 'Openings'],
  ['catalogue', 'Catalogue'],
  ['explorer', 'Explorer'],
  ['coach', 'Coach'],
  ['gauntlets', 'Gauntlets'],
  ['play', 'Play'],
  ['puzzles', 'Puzzles'],
  ['drills', 'Endgames'],
];

export function App() {
  const route = useRoute();
  const header = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const { cards } = useStore();
  const section = route.path[0] ?? '';
  const active = section === 'review' ? 'learn' : section;
  const due = dueLines(cards).length;

  // On narrow screens the links are behind a menu button. Close it on a tap outside, or Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (!header.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMenuOpen(false);
      // The focused link is about to disappear: hand the focus back to the button.
      if (header.current?.contains(document.activeElement)) {
        header.current.querySelector<HTMLElement>('.menu-button')?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);
  useEffect(() => setMenuOpen(false), [route]);

  let page;
  switch (section) {
    case 'learn':
    case 'review':
      page = <Learn path={route.path} />;
      break;
    case 'catalogue':
      page = <Catalogue />;
      break;
    case 'explorer':
      page = <Explorer params={route.params} />;
      break;
    case 'coach':
      page = <Coach params={route.params} />;
      break;
    case 'gauntlets':
      page = <Gauntlets path={route.path} />;
      break;
    case 'play':
      page = <Play params={route.params} />;
      break;
    case 'puzzles':
      page = <Puzzles params={route.params} />;
      break;
    case 'path':
      page = <Path />;
      break;
    case 'drills':
      page = <Drills path={route.path} />;
      break;
    default:
      page = <Home />;
  }

  return (
    <>
      <header className="nav" ref={header}>
        <a className="brand" href="#/" onClick={() => setMenuOpen(false)}>
          ♞ Chess Trainer
        </a>
        <button className="menu-button" aria-expanded={menuOpen} aria-controls="menu" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? '✕ Close' : '☰ Menu'}
        </button>
        <nav id="menu" className={menuOpen ? 'open' : ''} onClick={() => setMenuOpen(false)}>
          {NAV.map(([path, label]) => (
            <a key={path} href={`#/${path}`} className={active === path ? 'active' : ''}>
              {label}
              {path === 'learn' && due > 0 && <span className="badge due">{due}</span>}
            </a>
          ))}
        </nav>
      </header>
      <main>{page}</main>
    </>
  );
}
