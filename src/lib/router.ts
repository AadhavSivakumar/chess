import { useEffect, useState } from 'react';

export interface Route {
  path: string[];
  params: URLSearchParams;
}

function parse(): Route {
  const [path, query] = window.location.hash.replace(/^#\/?/, '').split('?');
  return { path: path.split('/').filter(Boolean).map(decodeURIComponent), params: new URLSearchParams(query ?? '') };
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

export const mapLink = (sans: string[]) => `#/map?moves=${encodeURIComponent(sans.join(' '))}`;
