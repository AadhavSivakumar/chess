"""Collects chess.com's opening names from its public opening pages
(https://www.chess.com/openings/<name>, allowed by its robots.txt).

Each page embeds the opening's name, ECO code, moves and child variations. The
walk starts from the first moves, follows every named variation, and steps
through unnamed move nodes up to MAX_GAP plies past the last named one, since
named variations often sit a few moves below an unnamed node.

Writes data/chesscom-openings.tsv (eco, name, moves). Progress is cached in a
JSON-lines file so an interrupted run can resume. It is deliberately slow
(two requests in flight, a pause after each), so a full run takes a while.

Usage: python3 scripts/fetch-chesscom-openings.py [cache.jsonl] [max_gap]
"""
import collections, json, os, re, sys, threading, time, unicodedata, urllib.request

CACHE = sys.argv[1] if len(sys.argv) > 1 else 'chesscom-cache.jsonl'
MAX_GAP = int(sys.argv[2]) if len(sys.argv) > 2 else 4
OUT = os.path.join(os.path.dirname(__file__), '..', 'data', 'chesscom-openings.tsv')
UA = 'Mozilla/5.0 (personal opening-name study; low rate)'
ROOTS = ["King's Pawn Opening", "Queen's Pawn Opening", 'English Opening', 'Reti Opening', "Bird's Opening",
         'Polish Opening', 'Nimzowitsch-Larsen Attack', 'Grob Opening', "Van't Kruijs Opening", 'Mieses Opening',
         "King's Fianchetto Opening", 'Saragossa Opening', 'Clemenz Opening', 'Amar Opening', 'Anderssen Opening',
         'Barnes Opening', 'Durkin Opening', 'Sodium Attack', 'Ware Opening', 'Kadas Opening']


def slugs(name):
    s = unicodedata.normalize('NFKD', name).encode('ascii', 'ignore').decode()
    s = s.replace("'", '').replace('’', '')
    s = re.sub(r'\.(?=\s)', '', s)
    s = re.sub(r'[:,]', '', s)
    s = re.sub(r'\s+', '-', s.strip())
    return [s, s.replace('.', '-')]  # "with 1.e4" is spelled "with-1-e4"


def fetch(name, _want_id):
    for slug in slugs(name):
        try:
            req = urllib.request.Request('https://www.chess.com/openings/' + slug, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=30) as r:
                html = r.read().decode('utf8', 'replace')
            m = re.search(r'explorerEco: (\{.*?\}),\s*\n', html)
            if m:
                # A transposed child resolves to its main entry, which has a different id. That is fine.
                return json.loads(m.group(1))
        except Exception:
            pass
        time.sleep(0.4)
    return None


done = {}
if os.path.exists(CACHE):
    for line in open(CACHE):
        d = json.loads(line)
        done[d['id']] = d
cache = open(CACHE, 'a')
lock = threading.Lock()
queue = collections.deque()
seen = set(done)


def enqueue(d):
    for c in json.loads(d.get('children') or '[]'):
        gap = 0 if c['a'] else d.get('dist', 0) + 1
        if gap <= MAX_GAP and c['i'] not in seen:
            seen.add(c['i'])
            queue.append((c['i'], c['n'], gap))


for d in list(done.values()):
    enqueue(d)
if not done:
    for name in ROOTS:
        queue.append((None, name, 0))


def worker():
    while True:
        with lock:
            if not queue:
                return
            want, name, gap = queue.popleft()
        d = fetch(name, want)
        with lock:
            if d and d['id'] not in done:
                keep = {k: d.get(k) for k in ('id', 'code', 'name', 'move_list', 'fen', 'is_archetype', 'parent', 'children')}
                keep['dist'] = gap
                done[d['id']] = keep
                cache.write(json.dumps(keep) + '\n')
                cache.flush()
                enqueue(keep)
                if len(done) % 200 == 0:
                    print(len(done), 'openings,', len(queue), 'queued', flush=True)
        time.sleep(0.4)


while queue:
    threads = [threading.Thread(target=worker) for _ in range(2)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()

rows = sorted({(d['code'], d['name'], re.sub(r'\d+\.(\.\.)?\s*', '', d['move_list']).strip())
               for d in done.values() if d.get('is_archetype') and d.get('move_list')})
with open(OUT, 'w') as f:
    f.write('eco\tname\tmoves\n')
    for row in rows:
        f.write('\t'.join(row) + '\n')
print(f'{len(rows)} named openings written to {OUT}')
