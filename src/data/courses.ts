import { Chess } from 'chess.js';

export type Side = 'white' | 'black';

export interface LineMove {
  san: string;
  from: string;
  to: string;
  promotion?: string;
  fenBefore: string;
  fenAfter: string;
  comment?: string;
}

export interface Line {
  id: string;
  /** The standard name of the opening and variation. */
  name: string;
  /** Encyclopaedia of Chess Openings code of the final position. */
  eco: string;
  /** Other names the line is studied under. */
  aka?: string;
  summary: string;
  side: Side;
  moves: LineMove[];
}

export interface Course {
  id: string;
  name: string;
  side: Side | 'both';
  blurb: string;
  ideas: string[];
  lines: Line[];
}

interface RawLine {
  id: string;
  name: string;
  eco: string;
  aka?: string;
  summary: string;
  side?: Side;
  /** SAN moves with optional {comments} after a move. */
  pgn: string;
}

interface RawCourse extends Omit<Course, 'lines'> {
  lines: RawLine[];
}

const raw: RawCourse[] = [
  {
    id: 'italian',
    name: 'Italian Game (Giuoco Piano)',
    side: 'white',
    blurb: 'The classic beginner opening with 1.e4: fast development, a bishop aimed at f7, and early castling.',
    ideas: [
      'Develop the knight to f3 and the bishop to c4, then castle quickly.',
      'The c4 bishop eyes f7, the weakest square in Black\'s camp.',
      'Play c3 to support a later d4 and build a big pawn centre.',
      'In the quiet lines, reroute the b1 knight via d2 to f1 and g3.',
    ],
    lines: [
      {
        id: 'italian-slow',
        name: 'Giuoco Piano: Giuoco Pianissimo',
        eco: 'C54',
        aka: 'Italian Game, Classical Variation',
        summary: 'A calm setup you can play against almost anything: c3, d3, castle, Re1, then slowly improve your pieces.',
        pgn: `e4 {Take the centre and open lines for the queen and bishop.} e5 Nf3 {Develop with a threat: the knight attacks e5.} Nc6
          Bc4 {The Italian bishop. It points straight at f7.} Bc5 c3 {Prepares d4 and gives the bishop a retreat on c2 later.} Nf6
          d3 {The quiet approach: protect e4 first, play d4 later when you are ready.} d6 O-O {King safety before any attack.} O-O
          Re1 {The rook supports e4 and frees f1 for the knight.} a6 Bb3 {Step back before Black can chase the bishop with ...b5 or ...Na5.} Ba7
          h3 {Stops ...Bg4 pinning your knight and ...Ng4 ideas.} h6 Nbd2 {Heading for f1 and then g3 or e3.}`,
      },
      {
        id: 'italian-centre',
        name: 'Giuoco Piano: Center Attack, 7.Bd2',
        eco: 'C54',
        aka: 'Italian Game, Classical Variation',
        summary: 'Strike in the centre at once. You get open lines and active pieces in return for an isolated d-pawn.',
        pgn: `e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 {Hit the bishop and the e5 pawn immediately.} exd4 cxd4 {Now you have two centre pawns side by side.} Bb4+
          Bd2 {Block the check with development.} Bxd2+ Nbxd2 {Recapture with the b1 knight so the f3 knight stays active.} d5 {Black's key move: break the centre before it rolls forward.}
          exd5 Nxd5 Qb3 {Double attack on the d5 knight (queen and bishop) and pressure on b7.} Nce7 O-O {Finish development; your pieces are more active.}`,
      },
      {
        id: 'italian-fried-liver',
        name: 'Two Knights Defense: Fried Liver Attack',
        eco: 'C57',
        aka: 'Fegatello Attack',
        summary: 'When Black plays the Two Knights and recaptures on d5 with the knight, the sacrifice on f7 is devastating.',
        pgn: `e4 e5 Nf3 Nc6 Bc4 Nf6 {The Two Knights Defence. It leaves f7 a little short of defenders.} Ng5 {Two pieces now attack f7.} d5 {The only good way to block the bishop.}
          exd5 Nxd5 {A mistake! Black should play ...Na5. Now the king gets dragged out.} Nxf7 {The Fried Liver sacrifice: fork the queen and rook so the king must take.} Kxf7
          Qf3+ {Check, and a second attacker on the pinned d5 knight.} Ke6 {The only way to keep the knight, but the king is in the middle of the board.}
          Nc3 {Pile up on d5. Every move comes with a threat.} Ncb4 O-O {Bring the rook into the attack; Re1 or d4 comes next.} c6 d4 {Blow open the centre against the exposed king.}`,
      },
      {
        id: 'italian-shilling',
        name: 'Italian Game: Blackburne Shilling Gambit',
        eco: 'C50',
        aka: 'Blackburne-Kostić Gambit',
        summary: 'After 3...Nd4, grabbing e5 loses to ...Qg5. Just trade knights and enjoy the better position.',
        pgn: `e4 e5 Nf3 Nc6 Bc4 Nd4 {A trap. If you take on e5, ...Qg5 hits the knight and g2 and you get mated quickly.}
          Nxd4 {Simple and strong: remove the knight.} exd4 O-O {You are ahead in development and Black's d4 pawn is weak.} Nf6 Re1 {Protect e4 and line up against the black king.} d6 c3 {Open the centre while Black is still undeveloped.}`,
      },
    ],
  },
  {
    id: 'london',
    name: 'London System',
    side: 'white',
    blurb: 'A solid 1.d4 setup you can play against nearly everything. Learn one structure, not twenty variations.',
    ideas: [
      'Bishop to f4 before playing e3, so it is not locked in.',
      'Build the pyramid: pawns on d4, e3 and c3.',
      'Knights go to f3 and d2, the other bishop to d3.',
      'A typical plan is Ne5 followed by f4 and a kingside attack.',
    ],
    lines: [
      {
        id: 'london-main',
        name: 'London System',
        eco: 'D02',
        aka: 'Queen\'s Pawn Game, London System',
        summary: 'The standard setup. Remember to drop the bishop back to g3 when Black offers a trade on d6.',
        pgn: `d4 d5 Bf4 {The London bishop comes out before e3 shuts the door.} Nf6 e3 {Solid support for d4.} e6 Nf3 c5 c3 {The pyramid is complete: c3, d4, e3.} Nc6
          Nbd2 {Not c3 for this knight, which is taken by the pawn.} Bd6 Bg3 {Keep the bishop. If Black trades on g3, hxg3 opens the h-file for your rook.} O-O
          Bd3 {Aiming at h7.} b6 Ne5 {The knight lands on its dream square.} Bb7 f4 {Cement the knight and prepare to attack on the kingside.}`,
      },
      {
        id: 'london-qb6',
        name: 'Accelerated London System: Steinitz Countergambit',
        eco: 'D00',
        summary: 'Black attacks b2. Meet it with Qb3: a queen trade opens the a-file for your rook.',
        pgn: `d4 d5 Bf4 c5 e3 Nc6 c3 Qb6 {The main drawback of Bf4: b2 is undefended.} Qb3 {Defend b2 by offering a trade on your terms.} Qxb3 axb3 {Doubled pawns, but your a1 rook is suddenly active.}
          cxd4 exd4 {Recapture towards the centre and open the e-file.} Bf5 Nf3 e6 b4 {The doubled pawn becomes a battering ram: b5 will chase the knight.}`,
      },
      {
        id: 'london-kid',
        name: 'London System against the King\'s Indian',
        eco: 'A48',
        aka: 'King\'s Indian, London System',
        summary: 'When Black fianchettoes, play Be2 and h3 so your bishop has a safe home on h2.',
        pgn: `d4 Nf6 Bf4 g6 Nf3 Bg7 e3 O-O Be2 {Against a g6 pawn the bishop has nothing to bite on d3, so e2 is better.} d6 h3 {A hideaway on h2 for the bishop against ...Nh5.} c5
          c3 {Keep the centre solid.} Nc6 O-O {Development complete with a rock-solid position.}`,
      },
    ],
  },
  {
    id: 'queens-gambit',
    name: 'Queen\'s Gambit',
    side: 'white',
    blurb: 'Offer the c-pawn to pull Black\'s d-pawn out of the centre. It is not a real gambit: you get the pawn back.',
    ideas: [
      '2.c4 attacks d5. If Black takes, you win the centre and regain the pawn.',
      'Develop Nc3, Nf3 and Bg5 to pile pressure on d5.',
      'Play e3 only after the dark-squared bishop is outside the pawn chain.',
      'The c-file often opens: a rook on c1 is well placed.',
    ],
    lines: [
      {
        id: 'qg-declined',
        name: 'Queen\'s Gambit Declined: Orthodox Defense, Capablanca\'s Freeing Manoeuvre',
        eco: 'D67',
        aka: 'Orthodox Defense, Bd3 line',
        summary: 'Classical development for both sides. You get more space and easy play.',
        pgn: `d4 d5 c4 {The Queen's Gambit: attack the d5 pawn from the side.} e6 Nc3 {More pressure on d5.} Nf6 Bg5 {Pin the knight that defends d5.} Be7
          e3 {Now this is fine: the bishop is already outside.} O-O Nf3 Nbd7 Rc1 {The rook takes the file that is about to open.} c6
          Bd3 dxc4 Bxc4 {You regain the pawn with a developing move.} Nd5 Bxe7 Qxe7 O-O {A comfortable position with more space in the centre.}`,
      },
      {
        id: 'qg-exchange',
        name: 'Queen\'s Gambit Declined: Exchange Variation',
        eco: 'D36',
        aka: 'Carlsbad structure',
        summary: 'A simple plan with cxd5. Just never grab the d5 pawn with your knight: the pin on f6 is an illusion.',
        pgn: `d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 {Sets the Elephant Trap.} cxd5 exd5 e3 {Not Nxd5?? Nxd5! Bxd8 Bb4+ and Black wins a piece.} c6
          Bd3 {The bishop takes the best diagonal.} Be7 Qc2 {Queen and bishop line up on h7 and stop ...Bf5.} O-O Nf3 Re8 O-O {Next: Rab1 and b4-b5, the minority attack.}`,
      },
      {
        id: 'qg-accepted-trap',
        name: 'Queen\'s Gambit Accepted: Old Variation, 3...b5',
        eco: 'D20',
        summary: 'If Black takes on c4 and tries to keep the pawn with ...b5, you win material by force.',
        pgn: `d4 d5 c4 dxc4 e3 {Opens the bishop's path to c4.} b5 {Greedy. Black tries to hold the extra pawn.} a4 {Undermine the pawn chain at once.} c6
          axb5 cxb5 Qf3 {The point! The rook on a8 is attacked and Black must give up a piece to save it.}`,
      },
      {
        id: 'qg-accepted',
        name: 'Queen\'s Gambit Accepted: Classical Defense',
        eco: 'D26',
        summary: 'When Black takes and develops sensibly, just regain the pawn and castle.',
        pgn: `d4 d5 c4 dxc4 e3 Nf6 Bxc4 {Pawn recovered, bishop developed.} e6 Nf3 c5 O-O {You have a healthy centre and a lead in development.}`,
      },
      {
        id: 'qg-slav',
        name: 'Slav Defense: Czech Variation, Dutch Variation',
        eco: 'D19',
        aka: 'Main line Slav',
        summary: 'Black supports d5 with the c-pawn. Play a4 to stop ...b5 and win the c4 pawn back.',
        pgn: `d4 d5 c4 c6 {The Slav: support d5 without blocking the c8 bishop.} Nf3 Nf6 Nc3 dxc4 a4 {Stops ...b5, so the c4 pawn cannot be defended.} Bf5
          e3 e6 Bxc4 {Pawn regained with a classical centre.} Bb4 O-O {Castle and prepare e4 with Qe2.}`,
      },
    ],
  },
  {
    id: 'e4e5-black',
    name: 'Open Games: 1.e4 e5 as Black',
    side: 'black',
    blurb: 'The most principled reply to 1.e4. Match White in the centre, develop naturally and castle.',
    ideas: [
      'Defend e5 with ...Nc6, then develop the bishop to c5 and knight to f6.',
      'Against an early queen raid, defend calmly and gain time by attacking the queen.',
      'Castle early; many beginner disasters happen on f7 with the king in the middle.',
      'Break with ...d5 when White plays c3 and d4.',
    ],
    lines: [
      {
        id: 'e5-scholars',
        name: 'King\'s Pawn Game: Wayward Queen Attack',
        eco: 'C20',
        aka: 'Danvers Opening, Parham Attack',
        summary: 'White brings the queen out early to mate on f7. Block with ...g6 and develop with tempo.',
        pgn: `e4 e5 Qh5 {Attacks e5 and eyes f7.} Nc6 {Defend e5 first.} Bc4 {Now Qxf7 is checkmate if you ignore it!} g6 {Blocks the queen and attacks it.}
          Qf3 {Threatens mate on f7 again.} Nf6 {Blocks the queen's path with a developing move.} Ne2 Bg7 {You are safe, developed, and White's queen is misplaced.}`,
      },
      {
        id: 'e5-italian',
        name: 'Giuoco Piano: Giuoco Pianissimo',
        eco: 'C54',
        aka: 'Italian Game, Classical Variation',
        summary: 'Mirror White\'s development, castle, and tuck the bishop away on a7.',
        pgn: `e4 e5 Nf3 Nc6 Bc4 Bc5 {Develop the bishop actively. This also sidesteps the Fried Liver.} c3 Nf6 {Attack e4 while White prepares d4.} d3 d6
          O-O a6 {Makes a home on a7 for the bishop, safe from d4 and b4.} Re1 Ba7 Bb3 O-O h3 h6 {Stops Bg5 and Ng5. A balanced game.}`,
      },
      {
        id: 'e5-italian-d4',
        name: 'Giuoco Piano: Center Attack, 7.Bd2',
        eco: 'C54',
        aka: 'Italian Game, Classical Variation',
        summary: 'When White grabs the centre with d4, check on b4 and then strike back with ...d5.',
        pgn: `e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ {Don't retreat passively. The check wins time.} Bd2 Bxd2+ Nbxd2 d5 {The key move: break up White's pawn centre before it advances.}`,
      },
      {
        id: 'e5-ruy',
        name: 'Ruy Lopez: Morphy Defense, Closed Variation',
        eco: 'C90',
        aka: 'Spanish Game, Closed Defence',
        summary: 'Chase the bishop with ...a6 and ...b5, develop, and castle. A setup worth knowing for life.',
        pgn: `e4 e5 Nf3 Nc6 Bb5 {The Ruy Lopez: pressure on the defender of e5.} a6 {Ask the bishop a question. Bxc6 does not win the e5 pawn yet.} Ba4 Nf6 {Counterattack e4.}
          O-O Be7 {Prepare to castle and block the e-file.} Re1 b5 {Now e5 really was threatened, so chase the bishop away.} Bb3 d6 {Solidly protects e5.} c3 O-O`,
      },
      {
        id: 'e5-ruy-exchange',
        name: 'Ruy Lopez: Exchange Variation, Gligorić Variation',
        eco: 'C69',
        aka: 'Barendregt Variation (5.O-O)',
        summary: 'Recapture with the d-pawn. You get the bishop pair and open lines.',
        pgn: `e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 {Take towards the open d-file. If Nxe5, ...Qd4 forks knight and pawn and wins it back.} O-O f6 {Solid protection for e5.}
          d4 exd4 Nxd4 c5 {Kick the knight and offer a queen trade.} Nb3 Qxd1 Rxd1 Bg4 {The bishop pair gives you good chances in the endgame.}`,
      },
      {
        id: 'e5-scotch',
        name: 'Scotch Game: Classical Variation',
        eco: 'C45',
        summary: 'Take on d4, then develop the bishop to c5 and the queen to f6 with pressure on d4.',
        pgn: `e4 e5 Nf3 Nc6 d4 exd4 {Always take: otherwise White gains space for free.} Nxd4 Bc5 {Develops and attacks the knight.} Be3 Qf6 {A third attacker on d4, and it threatens mate ideas on f2.}
          c3 Nge7 {Keeps the f6 queen's diagonal open.} Bc4 O-O`,
      },
    ],
  },
  {
    id: 'caro-kann',
    name: 'Caro-Kann Defence',
    side: 'black',
    blurb: 'A rock-solid alternative to 1...e5. Support ...d5 with the c-pawn and get the light bishop out before playing ...e6.',
    ideas: [
      'Play ...c6 then ...d5 to challenge e4 with a well-supported pawn.',
      'Develop the c8 bishop to f5 or g4 before playing ...e6.',
      'Your pawn structure is very sound, so endgames tend to be pleasant.',
      'Against the Advance, attack White\'s pawn chain with ...c5.',
    ],
    lines: [
      {
        id: 'caro-advance',
        name: 'Caro-Kann Defense: Advance Variation, Short Variation',
        eco: 'B12',
        summary: 'White gains space with e5. Get the bishop out, then undermine the centre with ...c5.',
        pgn: `e4 c6 {Prepares ...d5.} d4 d5 e5 Bf5 {The bishop comes out before ...e6 locks it in.} Nf3 e6 Be2 c5 {Attack the base of the pawn chain.} O-O Nc6
          c3 cxd4 cxd4 Nge7 {The knight heads for f5 or c6 to pressure d4.}`,
      },
      {
        id: 'caro-exchange',
        name: 'Caro-Kann Defense: Exchange Variation, Rubinstein Variation',
        eco: 'B13',
        summary: 'A symmetrical structure. Develop the bishop to g4 and reach a comfortable middlegame.',
        pgn: `e4 c6 d4 d5 exd5 cxd5 Bd3 {Stops your bishop from going to f5.} Nc6 {Attacks d4.} c3 Nf6 Bf4 Bg4 {The bishop gets out anyway, with tempo on the queen.}
          Qb3 {Hits b7.} Qd7 {Calmly defends b7.} Nd2 e6 Ngf3 Bxf3 Nxf3 Bd6 {Trade off White's best bishop for equality.}`,
      },
      {
        id: 'caro-classical',
        name: 'Caro-Kann Defense: Classical Variation, Spassky Variation',
        eco: 'B19',
        aka: 'Capablanca Variation, main line',
        summary: 'Take on e4 and develop the bishop to f5. Remember ...h6 to give the bishop an escape square.',
        pgn: `e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 {Develop with a threat on the knight.} Ng3 Bg6 h4 {Threatens h5, trapping the bishop.} h6 {An escape square on h7.}
          Nf3 Nd7 {Stops Ne5.} h5 Bh7 Bd3 Bxd3 Qxd3 e6 {No weaknesses and no bad pieces: a typical Caro-Kann position.}`,
      },
      {
        id: 'caro-panov',
        name: 'Caro-Kann Defense: Panov-Botvinnik Attack',
        eco: 'B14',
        aka: 'Panov Attack',
        summary: 'White plays c4 to attack d5. Develop solidly and blockade the isolated pawn later.',
        pgn: `e4 c6 d4 d5 exd5 cxd5 c4 {The Panov: White accepts an isolated d-pawn for active pieces.} Nf6 Nc3 e6 {Reinforce d5.} Nf3 Be7 {Get ready to castle.}`,
      },
    ],
  },
  {
    id: 'qgd-black',
    name: 'Closed Games: 1.d4 d5 as Black',
    side: 'black',
    blurb: 'Hold the centre with ...d5 and ...e6. Solid, easy to learn, and it works against the Queen\'s Gambit and the London.',
    ideas: [
      'Decline the gambit with ...e6 and keep a strong point on d5.',
      'Develop ...Nf6, ...Be7 and castle before anything else.',
      'Solve the problem of the c8 bishop with ...b6 and ...Bb7.',
      'Free your position later with ...c5.',
    ],
    lines: [
      {
        id: 'qgd-tartakower',
        name: 'Queen\'s Gambit Declined: Tartakower Defense',
        eco: 'D58',
        aka: 'Tartakower-Makogonov-Bondarevsky System',
        summary: 'Castle first, ask the g5 bishop a question with ...h6, then fianchetto your problem bishop.',
        pgn: `d4 d5 c4 e6 {Decline the pawn and keep the centre.} Nc3 Nf6 Bg5 Be7 {Break the pin.} e3 O-O Nf3 h6 {Make the bishop decide.} Bh4 b6 {The bishop will be happy on b7.}
          Bd3 Bb7 O-O Nbd7 {Fully developed. Next comes ...c5.}`,
      },
      {
        id: 'qgd-exchange-black',
        name: 'Queen\'s Gambit Declined: Exchange Variation',
        eco: 'D36',
        aka: 'Carlsbad structure',
        summary: 'After cxd5 exd5 your c8 bishop is free. Set up ...c6, ...Be7, ...O-O and ...Re8.',
        pgn: `d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 {Recapture with the pawn to keep a foothold in the centre.} Bg5 c6 {Supports d5.} e3 Be7 Bd3 O-O Qc2 Nbd7 Nf3 Re8 {The rook takes the half-open file; ...Nf8 comes next.}`,
      },
      {
        id: 'qgd-elephant',
        name: 'Queen\'s Gambit Declined: Elephant Trap',
        eco: 'D51',
        aka: 'Modern Variation, Knight Defense',
        summary: 'If White grabs the "pinned" d5 pawn, you sacrifice the queen and win a piece.',
        pgn: `d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 {The trap is set: d5 looks like it is hanging.} cxd5 exd5 Nxd5 {White thinks the f6 knight is pinned.} Nxd5 {It isn't!}
          Bxd8 Bb4+ {The only way to block is with the queen.} Qd2 Bxd2+ Kxd2 Kxd8 {You are a whole piece ahead.}`,
      },
      {
        id: 'qgd-london',
        name: 'London System',
        eco: 'D02',
        aka: 'Queen\'s Pawn Game, London System',
        summary: 'Challenge the centre with ...c5 and offer to trade White\'s London bishop with ...Bd6.',
        pgn: `d4 d5 Bf4 Nf6 e3 c5 {Take space on the queenside.} c3 Nc6 Nd2 e6 Ngf3 Bd6 {Neutralise White's best piece.} Bg3 O-O`,
      },
    ],
  },
  {
    id: 'traps',
    name: 'Traps and Tricks',
    side: 'both',
    blurb: 'Famous opening traps. Learn the patterns so you can spring them, and never fall into them.',
    ideas: [
      'A pinned piece is not always really pinned: check what happens if it moves.',
      'An early queen adventure usually costs time, or the queen.',
      'Look for checks and captures on every move.',
    ],
    lines: [
      {
        id: 'trap-legal',
        name: 'Philidor Defense: Légal Trap',
        eco: 'C41',
        aka: 'Légal\'s Mate, Blackburne Trap',
        side: 'white',
        summary: 'Give up the queen and mate with three minor pieces.',
        pgn: `e4 e5 Nf3 d6 Bc4 Bg4 {A pin on the f3 knight, but the bishop is undefended.} Nc3 g6 {A wasted move. Now the trick works.} Nxe5 {The knight ignores the pin!}
          Bxd1 {Black takes the queen and gets mated.} Bxf7+ Ke7 Nd5# {Checkmate with bishop and two knights.}`,
      },
      {
        id: 'trap-petrov',
        name: 'Petrov\'s Defense: Damiano Variation',
        eco: 'C42',
        aka: 'Russian Game, 3...Nxe4',
        side: 'white',
        summary: 'In the Petrov, copying White\'s moves loses the queen to a discovered check.',
        pgn: `e4 e5 Nf3 Nf6 Nxe5 Nxe4 {A mistake. Black should play ...d6 first.} Qe2 {Pins the knight to the king along the e-file.} Nf6 {Retreating loses the queen.}
          Nc6+ {Discovered check from the queen, and the knight attacks the black queen.}`,
      },
      {
        id: 'trap-englund',
        name: 'Englund Gambit: Main Line',
        eco: 'A40',
        side: 'white',
        summary: 'Black hopes for 6.Bc3?? Bb4. Play 6.Nc3 and Black\'s queen gets into trouble.',
        pgn: `d4 e5 {The Englund Gambit.} dxe5 Nc6 Nf3 Qe7 Bf4 {Hold on to the pawn.} Qb4+ {Forks the king and the f4 bishop... or does it?} Bd2 Qxb2
          Nc3 {The key move. Bc3?? loses to ...Bb4. Now the rook is defended and Rb1 is coming.} Bb4 Rb1 {Chase the queen.} Qa3 Nd5 {Threatens the bishop and a fork on c7. White is winning.}`,
      },
      {
        id: 'trap-noahs-ark',
        name: 'Ruy Lopez: Modern Steinitz Defense, Noah\'s Ark Trap',
        eco: 'C71',
        aka: 'Neo-Steinitz Defence',
        side: 'black',
        summary: 'In the Ruy Lopez, White\'s bishop on b3 can get buried alive by your queenside pawns.',
        pgn: `e4 e5 Nf3 Nc6 Bb5 a6 Ba4 d6 d4 b5 {Chase the bishop to b3.} Bb3 Nxd4 Nxd4 exd4 Qxd4 {Looks natural, but it loses a piece.} c5 {Gain time on the queen.}
          Qd5 {Threatens the rook and mate on f7.} Be6 {Blocks both threats and attacks the queen.} Qc6+ Bd7 Qd5 c4 {The bishop on b3 is trapped.}`,
      },
    ],
  },
];

function buildLine(course: RawCourse, r: RawLine): Line {
  const chess = new Chess();
  const moves: LineMove[] = [];
  const tokens = r.pgn.match(/\{[^}]*\}|\S+/g) ?? [];
  for (const tok of tokens) {
    if (tok.startsWith('{')) {
      const last = moves[moves.length - 1];
      if (last) last.comment = tok.slice(1, -1).replace(/\s+/g, ' ').trim();
      continue;
    }
    const fenBefore = chess.fen();
    let m;
    try {
      m = chess.move(tok);
    } catch {
      throw new Error(`Illegal move "${tok}" in line ${r.id} after ${chess.history().join(' ')}`);
    }
    moves.push({
      san: m.san,
      from: m.from,
      to: m.to,
      promotion: m.promotion,
      fenBefore,
      fenAfter: chess.fen(),
    });
  }
  const side = r.side ?? (course.side === 'both' ? 'white' : course.side);
  return { id: r.id, name: r.name, eco: r.eco, aka: r.aka, summary: r.summary, side, moves };
}

export const courses: Course[] = raw.map((c) => ({
  ...c,
  lines: c.lines.map((l) => buildLine(c, l)),
}));

export const allLines: Line[] = courses.flatMap((c) => c.lines);

export function findLine(id: string): { course: Course; line: Line } | undefined {
  for (const course of courses) {
    const line = course.lines.find((l) => l.id === id);
    if (line) return { course, line };
  }
  return undefined;
}

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
