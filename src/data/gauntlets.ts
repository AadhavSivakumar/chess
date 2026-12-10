import { Chess } from 'chess.js';
import type { Side } from './courses';

/**
 * Gauntlets: runs of short challenges. The opponent plays a scripted opening
 * and you must find the standard defense at each turn. Moves are written in
 * SAN with {comments}; a move of yours can list accepted alternatives as
 * "g6|Qe7" (the first is the main line, which the script continues from).
 */

export interface GauntletStep {
  /** Accepted moves, main line first. */
  sans: string[];
  fenBefore: string;
  comment?: string;
  /** True when this is the trainee's move. */
  yours: boolean;
}

export interface Challenge {
  id: string;
  title: string;
  /** What to watch out for, shown before the first move. */
  brief: string;
  steps: GauntletStep[];
}

export interface Gauntlet {
  id: string;
  name: string;
  side: Side;
  blurb: string;
  challenges: Challenge[];
}

interface RawChallenge {
  id: string;
  title: string;
  brief: string;
  pgn: string;
}

interface RawGauntlet extends Omit<Gauntlet, 'challenges'> {
  challenges: RawChallenge[];
}

const raw: RawGauntlet[] = [
  {
    id: 'early-queen',
    name: 'Early queen attacks',
    side: 'black',
    blurb: 'Scholar’s Mate and its cousins. Stop the mate on f7, then make the queen pay for coming out early.',
    challenges: [
      {
        id: 'scholar-qh5',
        title: 'Scholar’s Mate with Qh5',
        brief: 'White lines up the bishop and queen on f7. Find the move that stops mate and gains time.',
        pgn: `e4 e5 Bc4 {The bishop eyes f7.} Nc6 Qh5 {Threatens Qxf7#. The e5 pawn is attacked too.}
          g6|Qe7 {Blocks the queen and attacks it. (...Qe7 also defends f7.) Never ...Nf6??, which allows Qxf7#.}
          Qf3 {The queen comes back to aim at f7 again.} Nf6 {Develops and blocks the f-file. f7 is safe and Black is ahead in development.}`,
      },
      {
        id: 'scholar-qf3',
        title: 'Scholar’s Mate with Qf3',
        brief: 'The same idea with the queen on f3. One natural move solves everything.',
        pgn: `e4 e5 Bc4 Nc6 Qf3 {Threatens Qxf7#.} Nf6 {Blocks the queen's line to f7 with a developing move.}
          Ne2 Bc5 {Develop the other bishop. White's queen takes the knight's best square.}`,
      },
      {
        id: 'wayward-queen',
        title: 'The Wayward Queen',
        brief: 'White brings the queen out on move two. Defend the pawn, stop the mate, then counter-attack.',
        pgn: `e4 e5 Qh5 {Attacks e5 and eyes f7.} Nc6 {Defends e5 and develops.} Bc4 {Now Qxf7# is threatened.}
          g6 {Blocks the queen and attacks it.} Qf3 {Back to f7 again.} Nf6 {Blocks with a developing move.}
          g4 {White wants g5 to kick the knight away from f6.} Nd4 {Counter-attack: hits the queen and forks c2. White's attack has run out.}`,
      },
      {
        id: 'sicilian-qh5',
        title: 'Early queen against the Sicilian',
        brief: 'Even after 1...c5, the bishop and queen can gang up on f7.',
        pgn: `e4 c5 Bc4 Nc6 Qh5 {Threatens Qxf7#.} e6 {Blocks the bishop's diagonal to f7.} Nf3 Nf6 {Develops and chases the queen.}`,
      },
    ],
  },
  {
    id: 'italian-traps',
    name: 'Tricks in the Italian Game',
    side: 'black',
    blurb: 'The Fried Liver, Légal’s Mate and other ways White attacks f7 after 1.e4 e5 2.Nf3 Nc6 3.Bc4.',
    challenges: [
      {
        id: 'fried-liver',
        title: 'The Fried Liver Attack',
        brief: 'White’s knight and bishop both hit f7. Block, then do not take back on d5 with the knight.',
        pgn: `e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 {Attacks f7 twice.} d5 {Blocks the bishop's line to f7.}
          exd5 Na5 {Not ...Nxd5, which allows Nxf7, the Fried Liver. ...Na5 hits the bishop instead.}
          Bb5+ c6 {Block the check and gain time.} dxc6 bxc6 {Black is a pawn down but develops fast.}
          Be2 h6 {Chase the knight away.}`,
      },
      {
        id: 'legal',
        title: 'Légal’s Mate',
        brief: 'White offers you the queen. Taking it gets you mated.',
        pgn: `e4 e5 Nf3 d6 Bc4 Bg4 {Pins the knight to the queen.} Nc3 Nc6
          Nxe5 {The knight leaves the pin and offers the queen. ...Bxd1?? loses to Bxf7+ Ke7 Nd5#.}
          Nxe5 {Take the knight instead. If Qxg4, ...Nxg4 wins White's queen.}`,
      },
      {
        id: 'jerome',
        title: 'The Jerome Gambit',
        brief: 'White sacrifices two pieces to drag your king out. Take them, then stay calm.',
        pgn: `e4 e5 Nf3 Nc6 Bc4 Bc5 Bxf7+ {A wild sacrifice.} Kxf7 {Take it.}
          Nxe5+ Nxe5 {Take this one too.} d4 {Forks the bishop and knight.} Bxd4 {Give a piece back on your terms.}
          Qxd4 d6 {Defends the knight. Black is a piece up with a safe king.}`,
      },
      {
        id: 'evans',
        title: 'The Evans Gambit',
        brief: 'White gives a pawn to build a big centre with tempo. Take it and keep your bishop safe.',
        pgn: `e4 e5 Nf3 Nc6 Bc4 Bc5 b4 {The Evans Gambit.} Bxb4 c3 {Gains time on the bishop.}
          Ba5 {Keeps the bishop on the long diagonal.} d4 d6 {Lasker's idea: hold e5 and return the pawn later if needed.}`,
      },
    ],
  },
  {
    id: 'gambits-as-white',
    name: 'Tricky gambits against White',
    side: 'white',
    blurb: 'The Stafford, Englund, Damiano, Latvian, Elephant and Blackburne Shilling gambits: punish them without falling for their traps.',
    challenges: [
      {
        id: 'stafford',
        title: 'The Stafford Gambit',
        brief: 'Black gives a pawn for quick piece play and many traps around f2 and e4. Keep it simple.',
        pgn: `e4 e5 Nf3 Nf6 Nxe5 Nc6 {The Stafford Gambit.} Nxc6 dxc6 d3 {Protects e4 calmly. Avoid e5?, which runs into ...Ne4.}
          Bc5 Be2 {Stops ...Ng4 and prepares to castle. Not Bg5??, because ...Nxe4! wins.} h5 c3 {Prepares d4 to chase the bishop.}`,
      },
      {
        id: 'englund',
        title: 'The Englund Gambit',
        brief: 'After 1.d4 e5 Black hopes for Bc3?? Bb4. Know the safe route.',
        pgn: `d4 e5 dxe5 Nc6 Nf3 Qe7 Bf4 {Keep the extra pawn.} Qb4+ Bd2 {Blocks with a gain of time.}
          Qxb2 Nc3 {The key move. Bc3?? loses to ...Bb4 pinning the queen.} Bb4 Rb1 {Chase the queen.} Qa3 Nd5 {Threatens the bishop and Nxc7+.}`,
      },
      {
        id: 'damiano',
        title: 'The Damiano Defense',
        brief: '2...f6 weakens Black’s king. A knight sacrifice exposes it at once.',
        pgn: `e4 e5 Nf3 f6 Nxe5 {Sacrifice the knight!} fxe5 Qh5+ {Check, exploiting the missing f-pawn.} g6 Qxe5+ {Forks the king and the rook.}
          Qe7 Qxh8 {White wins the rook.}`,
      },
      {
        id: 'latvian',
        title: 'The Latvian Gambit',
        brief: 'Black plays a King’s Gambit with a move less. Take in the centre and develop with threats.',
        pgn: `e4 e5 Nf3 f5 Nxe5 {Take the centre pawn.} Qf6 d4 {Hold the knight with a pawn.} d6
          Nc4 {Retreat with an eye on e3 and d6.} fxe4 Nc3 {Develop and attack e4.}`,
      },
      {
        id: 'elephant',
        title: 'The Elephant Gambit',
        brief: 'Black hits back with 2...d5. Take the pawn and pin the e-pawn.',
        pgn: `e4 e5 Nf3 d5 exd5 {Take it.} e4 Qe2 {Pins the e4 pawn to the king.} Nf6 d3 {Breaks up Black's centre.}
          Be7 dxe4 {White is a pawn up.}`,
      },
      {
        id: 'blackburne-shilling',
        title: 'The Blackburne Shilling Gambit',
        brief: 'Black’s 3...Nd4 sets a trap. Nxe5?? walks into ...Qg5 and a quick mate.',
        pgn: `e4 e5 Nf3 Nc6 Bc4 Nd4 {The trap is set.} Nxd4 {Trade it off instead. Nxe5? Qg5! is the trap.} exd4
          O-O {Castle, then play c3 and d3. White is comfortable.}`,
      },
    ],
  },
  {
    id: 'black-vs-popular',
    name: 'Basic defenses as Black',
    side: 'black',
    blurb: 'Sound, simple replies to the openings you will meet most: the London, Italian, Ruy Lopez, Queen’s Gambit, Scotch, King’s Gambit and Vienna.',
    challenges: [
      {
        id: 'vs-london',
        title: 'Against the London System',
        brief: 'White develops the bishop to f4 early. Strike at the centre with ...c5 and pressure b2.',
        pgn: `d4 d5 Bf4 {The London System.} c5 {Challenge d4 at once.} e3 Nc6 c3 Nf6 Nd2 Qb6 {The f4 bishop has left b2 undefended.}
          Qb3 c4 {Gain space with tempo on the queen. Black has an easy game: next come ...Bf5 or ...Nh5 to hunt the London bishop.}`,
      },
      {
        id: 'vs-italian',
        title: 'Against the Italian Game',
        brief: 'Meet White’s c3 and d4 plan by trading in the centre, then hit back with ...d5.',
        pgn: `e4 e5 Nf3 Nc6 Bc4 Bc5 c3 {Preparing d4.} Nf6 {Hit e4 before White gets d4 in.} d4 exd4 cxd4 Bb4+ {Check and trade.}
          Bd2 Bxd2+ Nbxd2 d5 {Strike back in the centre. Black has a free, easy game.}`,
      },
      {
        id: 'vs-ruy',
        title: 'Against the Ruy Lopez',
        brief: 'The Morphy Defense: ask the bishop a question, develop, castle.',
        pgn: `e4 e5 Nf3 Nc6 Bb5 {The Ruy Lopez.} a6 {Ask the bishop to decide.} Ba4 Nf6 O-O Be7 {Develop and get ready to castle.}
          Re1 {Now White threatens Bxc6 and Nxe5.} b5 {Push the bishop away first.} Bb3 d6 {Shore up e5.} c3 O-O`,
      },
      {
        id: 'vs-qg',
        title: 'Against the Queen’s Gambit',
        brief: 'The Queen’s Gambit Declined: keep a pawn on d5 and develop solidly.',
        pgn: `d4 d5 c4 {The Queen's Gambit.} e6 {Decline and support d5.} Nc3 Nf6 Bg5 {Pins the knight.} Be7 {Unpins.}
          e3 O-O Nf3 h6 {Ask the bishop.} Bh4 b6 {The Tartakower setup: the bishop goes to b7.}`,
      },
      {
        id: 'vs-scotch',
        title: 'Against the Scotch Game',
        brief: 'White opens the centre at once. Trade, develop with tempo and find the right square for the knight.',
        pgn: `e4 e5 Nf3 Nc6 d4 {The Scotch.} exd4 Nxd4 Nf6 {Attack e4.} Nxc6 bxc6 e5 {Chases the knight.}
          Qe7 {Pin the e-pawn to the queen.} Qe2 Nd5 c4 Ba6|Nb6 {Pin the c-pawn and develop.}`,
      },
      {
        id: 'vs-kings-gambit',
        title: 'Against the King’s Gambit',
        brief: 'Take the pawn, then hit back in the centre with ...d5 before White builds an attack.',
        pgn: `e4 e5 f4 {The King's Gambit.} exf4 {Accept the pawn.} Nf3 d5 {Strike back in the centre and open lines for your pieces.}
          exd5 Nf6 {Develop and attack d5.} Bc4 Nxd5 {Win the pawn back with a well-placed knight.} O-O Be7 {Get ready to castle.}`,
      },
      {
        id: 'vs-vienna',
        title: 'Against the Vienna Gambit',
        brief: 'White plays f4 after Nc3. Hit the centre with ...d5 and put the knight on e4.',
        pgn: `e4 e5 Nc3 Nf6 f4 {The Vienna Gambit.} d5 {Counter-strike in the centre.} fxe5 Nxe4 {The knight is strong on e4.}
          Nf3 Be7|Nc6|Bg4 {Develop and prepare to castle.}`,
      },
    ],
  },
  {
    id: 'white-vs-defenses',
    name: 'Basic setups as White',
    side: 'white',
    blurb: 'Simple, respected lines against the Sicilian, French, Caro-Kann, Scandinavian, Pirc and Petrov.',
    challenges: [
      {
        id: 'vs-sicilian',
        title: 'Against the Sicilian Defense',
        brief: 'The Alapin: prepare d4 with c3 and build a full centre.',
        pgn: `e4 c5 c3 {The Alapin. d4 is next.} Nf6 e5 {Chase the knight.} Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6 Bc4 {Hit the d5 knight.}`,
      },
      {
        id: 'vs-french',
        title: 'Against the French Defense',
        brief: 'The Advance Variation: grab space with e5 and defend d4.',
        pgn: `e4 e6 d4 d5 e5 {Space.} c5 {Black attacks the base of the chain.} c3 {Support d4.} Nc6 Nf3 Qb6 {Pressure on d4 and b2.}
          a3 {Prepares b4 and keeps the queenside flexible.}`,
      },
      {
        id: 'vs-caro',
        title: 'Against the Caro-Kann Defense',
        brief: 'The Advance Variation, Short System: e5, then quick, quiet development.',
        pgn: `e4 c6 d4 d5 e5 Bf5 Nf3 {Develop and support e5.} e6 Be2 c5 Be3 {Defend d4 with a piece.}`,
      },
      {
        id: 'vs-scandinavian',
        title: 'Against the Scandinavian Defense',
        brief: 'Take on d5 and develop with tempo on the queen.',
        pgn: `e4 d5 exd5 Qxd5 Nc3 {Gains time on the queen.} Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5 Bd2 {Unpins the knight and eyes the queen.}`,
      },
      {
        id: 'vs-pirc',
        title: 'Against the Pirc Defense',
        brief: 'Black lets you take the centre. Take it and set up Be3 and Qd2.',
        pgn: `e4 d6 d4 Nf6 Nc3 {Defend e4.} g6 Be3 Bg7 Qd2 {Plan Bh6 to trade the fianchettoed bishop.} c6 Bh6|f3 {Trade off Black's best defender, the g7 bishop. (f3, securing e4, is also fine.)}`,
      },
      {
        id: 'vs-petrov',
        title: 'Against Petrov’s Defense',
        brief: 'Take on e5, but do not let Black copy you: retreat first, then take back the pawn.',
        pgn: `e4 e5 Nf3 Nf6 Nxe5 d6 {Black's correct order.} Nf3 {Retreat before taking e4 back.} Nxe4 d4 d5 Bd3 {Develop and challenge the e4 knight.}`,
      },
    ],
  },
];

function buildChallenge(g: RawGauntlet, r: RawChallenge): Challenge {
  const chess = new Chess();
  const steps: GauntletStep[] = [];
  const tokens = r.pgn.match(/\{[^}]*\}|\S+/g) ?? [];
  for (const tok of tokens) {
    if (tok.startsWith('{')) {
      const last = steps[steps.length - 1];
      if (last) last.comment = tok.slice(1, -1).replace(/\s+/g, ' ').trim();
      continue;
    }
    const fenBefore = chess.fen();
    const yours = (chess.turn() === 'w') === (g.side === 'white');
    const sans = tok.split('|').map((san) => {
      try {
        return new Chess(fenBefore).move(san).san;
      } catch {
        throw new Error(`Illegal move "${san}" in ${r.id} after ${chess.history().join(' ')}`);
      }
    });
    if (sans.length > 1 && !yours) throw new Error(`Alternatives are only allowed for your moves (${r.id})`);
    chess.move(sans[0]);
    steps.push({ sans, fenBefore, yours });
  }
  return { id: r.id, title: r.title, brief: r.brief, steps };
}

export const gauntlets: Gauntlet[] = raw.map((g) => ({
  ...g,
  challenges: g.challenges.map((c) => buildChallenge(g, c)),
}));

export const findGauntlet = (id: string) => gauntlets.find((g) => g.id === id);
