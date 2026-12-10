// Checks every move the gauntlets teach with Stockfish and flags any that lose
// noticeable winning chances. Run with: npx vite-node scripts/check-gauntlets.ts [depth]
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { Chess } from 'chess.js';
import { gauntlets } from '../src/data/gauntlets';
import { whiteWinChance, winLoss } from '../src/lib/grading';
import type { Evaluation } from '../src/lib/engine';

const depth = Number(process.argv[2] ?? 18);
const sf = spawn('node', ['node_modules/stockfish/scripts/cli.js']);
const lines = createInterface({ input: sf.stdout });
let onLine: (l: string) => void = () => {};
lines.on('line', (l) => onLine(l));
const send = (cmd: string) => sf.stdin.write(`${cmd}\n`);

function evaluate(fen: string): Promise<Evaluation> {
  return new Promise((resolve) => {
    const sign = fen.split(' ')[1] === 'b' ? -1 : 1;
    let ev: Evaluation = { depth: 0, pv: [] };
    onLine = (l) => {
      if (l.startsWith('info') && l.includes(' pv ')) {
        const cp = / score cp (-?\d+)/.exec(l);
        const mate = / score mate (-?\d+)/.exec(l);
        const pv = l.split(' pv ')[1].split(' ');
        ev = {
          depth: Number(/ depth (\d+)/.exec(l)![1]),
          pv,
          best: pv[0],
          cp: cp ? sign * Number(cp[1]) : undefined,
          mate: mate ? sign * Number(mate[1]) : undefined,
        };
      } else if (l.startsWith('bestmove')) resolve(ev);
    };
    send(`position fen ${fen}`);
    send(`go depth ${depth}`);
  });
}

let problems = 0;
for (const g of gauntlets.filter((x) => !process.env.ONLY || process.env.ONLY === x.id)) {
  for (const c of g.challenges) {
    for (const step of c.steps.filter((s) => s.yours)) {
      const before = await evaluate(step.fenBefore);
      const wBefore = whiteWinChance(step.fenBefore, before);
      for (const san of step.sans) {
        const m = new Chess(step.fenBefore).move(san);
        const after = await evaluate(m.after);
        const loss = winLoss(wBefore, whiteWinChance(m.after, after), m.color);
        const best = before.best ? new Chess(step.fenBefore).move({ from: before.best.slice(0, 2), to: before.best.slice(2, 4), promotion: before.best[4] }).san : '?';
        const flag = loss >= 5 ? '  <-- CHECK' : '';
        if (flag) problems++;
        console.log(`${g.id}/${c.id}  ${san.padEnd(7)} loss ${loss.toFixed(1).padStart(5)}  engine ${best}${flag}`);
      }
    }
  }
}
console.log(problems ? `${problems} move(s) to check` : 'All taught moves are sound.');
send('quit');
sf.kill();
