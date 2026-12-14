import { useEffect, useRef } from 'react';
import { Catalogue } from './pages/Catalogue';
import { Coach } from './pages/Coach';
import { Drills } from './pages/Drills';
import { Explorer } from './pages/Explorer';
import { Gauntlets } from './pages/Gauntlets';
import { Home } from './pages/Home';
import { Learn, dueLines } from './pages/Learn';
import { MoveMap } from './pages/MoveMap';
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
  ['map', 'Move Map'],
  ['coach', 'Coach'],
  ['gauntlets', 'Gauntlets'],
  ['play', 'Play'],
  ['puzzles', 'Puzzles'],
  ['drills', 'Endgames'],
];

export function App() {
  const route = useRoute();
  const navRef = useRef<HTMLElement>(null);
  const { cards } = useStore();
  const section = route.path[0] ?? '';
  const active = section === 'review' ? 'learn' : section;
  const due = dueLines(cards).length;

  // On narrow screens the links scroll sideways: keep the current one in view.
  useEffect(() => {
    const nav = navRef.current;
    const link = nav?.querySelector<HTMLElement>('a.active');
    if (nav && link) nav.scrollLeft = link.offsetLeft - nav.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
  }, [active]);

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
    case 'map':
      page = <MoveMap params={route.params} />;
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
      <header className="nav">
        <a className="brand" href="#/">
          ♞ Chess Trainer
        </a>
        <nav ref={navRef}>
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
