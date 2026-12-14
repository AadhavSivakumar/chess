import type { Color } from '../lib/chess';

/**
 * Positions to play out against the engine at full strength. These are the
 * basic checkmates and endgames that beginner curricula teach first
 * (Capablanca's Chess Fundamentals opens with them; Silman's Complete
 * Endgame Course puts them in its first part).
 */
export interface Drill {
  id: string;
  title: string;
  side: Color;
  fen: string;
  /** mate: deliver checkmate. promote: make a queen and keep it. draw: hold the draw. */
  goal: 'mate' | 'promote' | 'draw';
  /** mate and promote: a good target number of moves. draw: moves to survive. */
  moves: number;
  brief: string;
  /** The technique, in a few short steps. */
  tips: string[];
}

export const drills: Drill[] = [
  {
    id: 'queen-mate',
    title: 'King and queen against king',
    side: 'white',
    fen: '8/8/8/4k3/8/8/8/4K2Q w - - 0 1',
    goal: 'mate',
    moves: 10,
    brief: 'The most important checkmate to know. Push the king to the edge, then bring your own king up to help.',
    tips: [
      "Put your queen a knight's move away from the enemy king. Every time it moves, follow it with the same knight's-move pattern: the box shrinks.",
      'Once the king is stuck on the edge, stop moving the queen and walk your own king over.',
      'Watch for stalemate: if the enemy king has no legal move and is not in check, the game is a draw. Always leave it a square until you mate.',
      'Mate on the edge with the queen right in front of the king, protected by your king.',
    ],
  },
  {
    id: 'two-rooks-mate',
    title: 'The ladder: two rooks',
    side: 'white',
    fen: '8/8/3k4/8/8/8/8/R3K2R w - - 0 1',
    goal: 'mate',
    moves: 6,
    brief: 'Two rooks mate without any help from the king, by climbing up the board like a ladder.',
    tips: [
      'One rook guards a rank, the other gives check on the next rank. The king must step back.',
      'Then the guarding rook leapfrogs to give the next check. Repeat until the king reaches the edge.',
      'If the king walks up to attack a rook, move that rook far away along its rank, to the other side of the board.',
    ],
  },
  {
    id: 'rook-mate',
    title: 'King and rook against king',
    side: 'white',
    fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1',
    goal: 'mate',
    moves: 20,
    brief: 'Slower than the queen mate: the rook cuts the king off and your king does half the work.',
    tips: [
      'Use the rook to cut the enemy king off along a rank or file, making its box smaller.',
      'Bring your king up so the two kings stand face to face (opposition), then check with the rook: the king must retreat.',
      'When the kings are not facing each other, make a waiting move with the rook along its line.',
      'Keep the rook far from the enemy king so it cannot be attacked.',
    ],
  },
  {
    id: 'rule-of-square',
    title: 'Catch the pawn: the rule of the square',
    side: 'white',
    fen: '7k/8/8/8/p7/8/8/4K3 w - - 0 1',
    goal: 'draw',
    moves: 6,
    brief: "Black's pawn is running for a1. Can your king catch it? Count the square before you move.",
    tips: [
      'Draw a square from the pawn to its promotion square and the same distance sideways: here a4-a1-d1-d4.',
      'If your king can step into that square, it catches the pawn. Here Kd2 (or Kd1) enters it.',
      'Head straight for the pawn diagonally; every wasted move lets it escape.',
    ],
  },
  {
    id: 'king-in-front',
    title: 'King and pawn: king in front',
    side: 'white',
    fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1',
    goal: 'promote',
    moves: 6,
    brief: 'Your king stands on the sixth rank in front of its pawn. That always wins: show how.',
    tips: [
      'The king clears the way; the pawn follows. Do not push the pawn while the enemy king can stand in front of it.',
      'Step to the side (Kd6 or Kf6) to keep control of the squares in front of the pawn.',
      'Push only when your king guards the square the pawn is moving to.',
    ],
  },
  {
    id: 'opposition',
    title: 'Taking the opposition',
    side: 'white',
    fen: '8/8/3k4/8/3K4/8/3P4/8 w - - 0 1',
    goal: 'promote',
    moves: 12,
    brief: 'The kings face each other. Use your spare pawn move to win the opposition, then march the king forward.',
    tips: [
      'Opposition: two kings facing each other with one square between. Whoever has to move must give way.',
      'Lead with the king, not the pawn. A pawn rushed ahead of its king is usually a draw.',
      'A one-square pawn move can be the tempo that hands the move to your opponent.',
      'Aim to get your king to the sixth rank in front of the pawn: from there it always wins.',
    ],
  },
  {
    id: 'lucena',
    title: 'Lucena position: build a bridge',
    side: 'white',
    fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1',
    goal: 'promote',
    moves: 10,
    brief: 'The most important winning rook endgame. Your king is stuck in front of its pawn; free it without running out of shelter from checks.',
    tips: [
      'First push the enemy king one more file away with a rook check (Rd1+).',
      'Then lift your rook to the fourth rank (Rd4): this is the bridge.',
      'Walk your king out. When the checks come, block one with the rook on the fourth rank.',
    ],
  },
  {
    id: 'philidor',
    title: 'Philidor position: the third-rank defense',
    side: 'black',
    fen: '3k4/8/8/3PK3/8/8/7R/r7 b - - 0 1',
    goal: 'draw',
    moves: 10,
    brief: "You are a pawn down in a rook endgame. Philidor's defense holds the draw.",
    tips: [
      "Put your rook on the third rank from White's side (Ra6), stopping the white king from coming forward.",
      'Wait there with the rook. Do not let it be driven off the rank.',
      'Once the pawn steps onto that rank, the king has no shelter: drop the rook back and check from behind, forever.',
    ],
  },
];

export const findDrill = (id: string) => drills.find((d) => d.id === id);
