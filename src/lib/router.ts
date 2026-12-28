import { useEffect, useState } from 'react';

export interface Route {
  path: string[];
  params: URLSearchParams;
}

function parse(): Route {
  const [hash, query] = window.location.hash.replace(/^#\/?/, '').split('?');
  const path = hash.split('/').filter(Boolean).map(decodeURIComponent);
  const params = new URLSearchParams(query ?? '');
  // The move map used to be its own page: keep old links and bookmarks working.
  if (path[0] === 'map') {
    path[0] = 'explorer';
    params.set('view', 'map');
  }
  return { path, params };
}

export function useRoute(): Route {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const onChange = () => setRoute(parse());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export function navigate(to: string) {
  window.location.hash = to;
}

/** Link to the play page starting from a sequence of SAN moves. */
export const playLink = (sans: string[], side?: 'white' | 'black') =>
  `#/play?moves=${encodeURIComponent(sans.join(' '))}${side ? `&side=${side}` : ''}`;

export const explorerLink = (sans: string[]) => `#/explorer?moves=${encodeURIComponent(sans.join(' '))}`;

export const coachLink = (sans: string[], side?: 'white' | 'black') =>
  `#/coach?moves=${encodeURIComponent(sans.join(' '))}${side ? `&side=${side}` : ''}`;

export const mapLink = (sans: string[]) => `#/explorer?view=map&moves=${encodeURIComponent(sans.join(' '))}`;
