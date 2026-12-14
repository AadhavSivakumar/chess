/**
 * The learning path: an ordered curriculum built from the sources below.
 * The order follows what they agree on: rules and safety first, then the
 * basic mates, opening principles, tactics, simple endgames, and only then
 * a memorised repertoire.
 */

export interface Source {
  id: string;
  title: string;
  author: string;
  note: string;
  url?: string;
}

export const SOURCES: Source[] = [
  {
    id: 'fischer',
    title: 'Bobby Fischer Teaches Chess',
    author: 'Bobby Fischer, Stuart Margulies and Donn Mosenfelder (1966)',
    note: 'A programmed course of hundreds of one-move questions, almost all about checkmate and the back rank. The usual first book.',
  },
  {
    id: 'capablanca',
    title: 'Chess Fundamentals',
    author: 'José Raúl Capablanca (1921)',
    note: 'A world champion starts with the simple mates and king-and-pawn endings before openings. Public domain.',
    url: 'https://www.gutenberg.org/ebooks/search/?query=capablanca+chess+fundamentals',
  },
  {
    id: 'chernev',
    title: 'Logical Chess: Move by Move',
    author: 'Irving Chernev (1957)',
    note: 'Thirty-three master games with every single move explained. The classic bridge from rules to real games.',
  },
  {
    id: 'seirawan',
    title: 'Winning Chess Tactics',
    author: 'Yasser Seirawan (1995)',
    note: 'One chapter per tactic: forks, pins, skewers, discovered attacks and the rest, with tests.',
  },
  {
    id: 'silman',
    title: "Silman's Complete Endgame Course",
    author: 'Jeremy Silman (2007)',
    note: 'Endgames arranged by rating. The first section is exactly the mates and pawn endings in this path.',
  },
  {
    id: 'steps',
    title: 'The Steps Method',
    author: 'Rob Brunia and Cor van Wijgerden',
    note: 'The Royal Dutch Chess Federation’s six-step curriculum. Step 1 covers the rules, check, mate and defending.',
    url: 'https://www.stappenmethode.nl/en/',
  },
  {
    id: 'mattson',
    title: 'Starting Out Study Guide (0-600)',
    author: 'NM Dane Mattson, chess.com',
    note: 'Rules and the three ways out of check, basic mates, piece values, then opening principles. Don’t memorise openings yet.',
    url: 'https://www.chess.com/article/view/coach-danes-beginner-improvement-guide',
  },
  {
    id: 'ramirez',
    title: 'Beginner Study Guide (600-1000)',
    author: 'NM Robert Ramirez, chess.com',
    note: 'Tactics first (forks, pins, skewers, discovered attacks, mate in 1 and 2), then king-and-pawn endgames, then 1.e4 e5 for four or five moves.',
    url: 'https://www.chess.com/article/view/nm-robert-ramirezs-beginner-study-guide-600-1000-elo',
  },
  {
    id: 'lichess',
    title: 'Lichess Practice',
    author: 'lichess.org',
    note: 'Free interactive lessons: piece checkmates, checkmate patterns, fundamental tactics, pawn and rook endgames.',
    url: 'https://lichess.org/practice',
  },
];

export type Task =
  /** Solve `count` puzzles with this Lichess theme cleanly. */
  | { kind: 'puzzles'; theme: string; count: number; label: string }
  /** Complete an endgame drill. */
  | { kind: 'drill'; id: string }
  /** Learn `count` lines of a course (all of them if omitted). */
  | { kind: 'course'; id: string; count?: number }
  /** Complete a gauntlet. */
  | { kind: 'gauntlet'; id: string }
  /** Something to do elsewhere in the app, ticked off by hand. */
  | { kind: 'check'; id: string; label: string; href?: string };

export interface Lesson {
  id: string;
  title: string;
  /** Short paragraphs: the lesson itself. */
  text: string[];
  /** Rules of thumb to remember. */
  keys: string[];
  tasks: Task[];
  sources: string[];
}

export interface Unit {
  id: string;
  title: string;
  goal: string;
  lessons: Lesson[];
}

export const PATH: Unit[] = [
  {
    id: 'safety',
    title: 'Check and safety',
    goal: 'See every check, and stop giving pieces away.',
    lessons: [
      {
        id: 'check',
        title: 'Getting out of check',
        text: [
          'When your king is attacked you must deal with it at once, and there are only three ways: Capture the attacking piece, Protect the king by blocking the line, or Run with the king to a safe square. Chess.com teaches this as "King CPR".',
          'Checkmate is a check with no answer: none of the three ways works. Whenever you are in check, look for all three before choosing, and when you give check, ask whether your opponent has any of them.',
        ],
        keys: ['Capture, block, or run.', 'A check from a knight cannot be blocked.', 'Before every move, look at every check you can give and every check your opponent can give.'],
        tasks: [{ kind: 'puzzles', theme: 'mateIn1', count: 5, label: 'Mate in 1' }],
        sources: ['steps', 'mattson'],
      },
      {
        id: 'values',
        title: 'Piece values and safe captures',
        text: [
          'The standard values: pawn 1, knight 3, bishop 3, rook 5, queen 9. The king is beyond price.',
          'A piece is "hanging" when it can be taken for free. At the beginner level, most games are decided by hanging pieces, so the single most useful habit is to ask before each move: what does my move leave undefended, and what did my opponent\'s last move attack?',
        ],
        keys: ['Count attackers and defenders before you capture.', 'Trade when you are ahead in material; avoid trades when behind.', 'Your opponent\'s last move is a clue: ask what it threatens.'],
        tasks: [{ kind: 'puzzles', theme: 'hangingPiece', count: 5, label: 'Hanging piece' }],
        sources: ['mattson', 'ramirez'],
      },
    ],
  },
  {
    id: 'mates',
    title: 'The basic checkmates',
    goal: 'Win when you are a queen or rook up, every time.',
    lessons: [
      {
        id: 'queen-mate',
        title: 'Queen and king',
        text: [
          'Capablanca starts Chess Fundamentals here, and so does almost every course. With a queen against a lone king, you drive the king to the edge, then bring your king up and mate.',
          'The trap is stalemate: if the defending king has no legal move and is not in check, the game is a draw. Most missed wins at this stage are stalemates.',
        ],
        keys: ['A knight\'s move away: the queen shadows the king.', 'Once the king is on the edge, stop and bring your king.', 'Before every queen move, check the enemy king still has a move.'],
        tasks: [{ kind: 'drill', id: 'queen-mate' }],
        sources: ['capablanca', 'silman', 'lichess'],
      },
      {
        id: 'rook-mates',
        title: 'Two rooks, then one',
        text: [
          'Two rooks mate on their own with the "ladder": one rook holds a rank, the other checks on the next one, and they take turns.',
          'A single rook needs its king. The rook cuts the enemy king off, your king walks up to face it, and a check pushes it back one row at a time.',
        ],
        keys: ['Ladder: guard a rank, check on the next.', 'Lone rook: cut off, face the king, check.', 'Keep rooks far from the enemy king.'],
        tasks: [
          { kind: 'drill', id: 'two-rooks-mate' },
          { kind: 'drill', id: 'rook-mate' },
        ],
        sources: ['capablanca', 'silman', 'lichess'],
      },
      {
        id: 'back-rank',
        title: 'The back rank',
        text: [
          'Most of Bobby Fischer Teaches Chess is about one idea: a king behind its own unmoved pawns can be mated by a single rook or queen on the back rank.',
          'Learn to spot it from both sides. In your own games, make an escape square (a "luft") with a quiet pawn move like h3 once the opening is over.',
        ],
        keys: ['A castled king with three unmoved pawns is a back-rank target.', 'A pawn move like h3 or g3 can save the game.'],
        tasks: [{ kind: 'puzzles', theme: 'backRankMate', count: 5, label: 'Back-rank mate' }],
        sources: ['fischer'],
      },
    ],
  },
  {
    id: 'principles',
    title: 'Opening principles',
    goal: 'Start every game well without memorising anything.',
    lessons: [
      {
        id: 'centre',
        title: 'Centre, development, castling',
        text: [
          'Every beginner guide gives the same three rules: put a pawn in the centre (e4 or d4), bring out your knights and bishops, and castle early. Logical Chess: Move by Move explains these ideas move after move in real games.',
          'Two classic mistakes: moving the same piece twice in the opening, and bringing the queen out early where it gets chased around.',
        ],
        keys: ['Pawn to the centre, knights before bishops, castle.', 'Each opening move should develop a new piece.', 'Don\'t grab pawns with the queen in the opening.'],
        tasks: [
          { kind: 'gauntlet', id: 'early-queen' },
          {
            kind: 'check',
            id: 'coach-opening',
            label: 'Play a game with the Coach and get through the first 10 moves with no mistakes or blunders',
            href: '#/coach',
          },
        ],
        sources: ['mattson', 'ramirez', 'chernev'],
      },
      {
        id: 'first-opening',
        title: 'Your first opening: the Italian Game',
        text: [
          'Ramirez advises starting with 1.e4 e5 and learning only the first four or five moves. The Italian Game (1.e4 e5 2.Nf3 Nc6 3.Bc4) puts the opening principles straight onto the board.',
          'Learn a couple of lines with the trainer, then play them. Spaced repetition brings each line back just before you would forget it.',
        ],
        keys: ['Know why each move is played, not just the move.', 'When your opponent leaves the book, go back to the principles.'],
        tasks: [{ kind: 'course', id: 'italian', count: 2 }],
        sources: ['ramirez', 'chernev'],
      },
    ],
  },
  {
    id: 'tactics',
    title: 'The core tactics',
    goal: 'Win material with double attacks.',
    lessons: [
      {
        id: 'fork',
        title: 'The fork',
        text: [
          'One piece attacks two things at once. Your opponent can only save one. Knights are the best forkers because their attacks are easy to miss; a queen check that also hits a loose piece is the most common fork in beginner games.',
        ],
        keys: ['Look for two unprotected targets a knight\'s jump apart.', 'Checks make the best forks: the king must move first.'],
        tasks: [{ kind: 'puzzles', theme: 'fork', count: 5, label: 'Fork' }],
        sources: ['seirawan', 'ramirez', 'lichess'],
      },
      {
        id: 'pin-skewer',
        title: 'Pins and skewers',
        text: [
          'A pin attacks a piece that cannot move without exposing something more valuable behind it. If that something is the king, the pinned piece cannot legally move at all.',
          'A skewer is a pin in reverse: the valuable piece is in front, it moves away, and the piece behind is taken. Bishops, rooks and queens pin and skewer; knights cannot.',
        ],
        keys: ['Line up pieces on a file, rank or diagonal: that is a target.', 'Attack a pinned piece again: it cannot run.'],
        tasks: [
          { kind: 'puzzles', theme: 'pin', count: 5, label: 'Pin' },
          { kind: 'puzzles', theme: 'skewer', count: 3, label: 'Skewer' },
        ],
        sources: ['seirawan', 'ramirez', 'lichess'],
      },
      {
        id: 'discovered',
        title: 'Discovered attacks',
        text: [
          'Move one piece out of the way and the piece behind it attacks. The moving piece is free to make its own threat at the same time, so you get two attacks for one move. When the uncovered attack is a check, it is a discovered check, one of the strongest tactics there is.',
        ],
        keys: ['Look at your pieces lined up behind your own pieces.', 'With a discovered check, the moving piece can go anywhere, even where it can be taken.'],
        tasks: [{ kind: 'puzzles', theme: 'discoveredAttack', count: 5, label: 'Discovered attack' }],
        sources: ['seirawan', 'ramirez', 'lichess'],
      },
      {
        id: 'mate-in-two',
        title: 'Mate in two',
        text: [
          'Now combine: a forcing first move (usually a check or a sacrifice) that leaves only one reply, then mate. Look at checks first, captures second, threats third.',
        ],
        keys: ['Checks, captures, threats: in that order.', 'A queen sacrifice is fine if it mates.'],
        tasks: [{ kind: 'puzzles', theme: 'mateIn2', count: 5, label: 'Mate in 2' }],
        sources: ['ramirez', 'fischer'],
      },
    ],
  },
  {
    id: 'traps',
    title: 'Traps and how to avoid them',
    goal: 'Never lose to a cheap trick in the opening.',
    lessons: [
      {
        id: 'italian-traps',
        title: 'Defending against the classic traps',
        text: [
          'Now that you know the tactics, meet them in the opening. The Fried Liver Attack, Légal\'s mate and the Jerome Gambit all go after f7, the weakest square near Black\'s king at the start.',
          'The gauntlets give you each trap move by move. Find the defense; a wrong move shows you how the trap ends.',
        ],
        keys: ['f7 and f2 are guarded only by the king at the start.', 'Before taking a "free" piece, ask why it was offered.'],
        tasks: [
          { kind: 'gauntlet', id: 'italian-traps' },
          { kind: 'course', id: 'traps', count: 3 },
        ],
        sources: ['chernev', 'mattson'],
      },
      {
        id: 'punish-gambits',
        title: 'Punishing dubious gambits',
        text: [
          'Unsound openings like the Englund Gambit, the Stafford and the Latvian are popular at low ratings because they set traps. Knowing the one or two safe replies turns them into easy wins.',
        ],
        keys: ['Develop and stay calm: most traps rely on a greedy reply.', 'Take the pawn only when you know the follow-up.'],
        tasks: [{ kind: 'gauntlet', id: 'gambits-as-white' }],
        sources: ['ramirez'],
      },
    ],
  },
  {
    id: 'pawn-endings',
    title: 'King and pawn endings',
    goal: 'Know when a pawn queens.',
    lessons: [
      {
        id: 'square',
        title: 'The rule of the square',
        text: [
          'Can a king catch a runaway pawn? Draw a square from the pawn to the promotion square. If the king can step into it, it catches the pawn. This saves you from counting moves one by one.',
        ],
        keys: ['Square from the pawn to its queening square.', 'If it is your move, you can step into it.'],
        tasks: [{ kind: 'drill', id: 'rule-of-square' }],
        sources: ['ramirez', 'silman', 'capablanca'],
      },
      {
        id: 'opposition',
        title: 'Opposition and the king in front',
        text: [
          'With king and pawn against king, the king leads and the pawn follows. When the two kings face each other with one square between, the side that has to move must give way: that is the opposition.',
          'A king on the sixth rank in front of its pawn always wins. A spare pawn move can hand the move to your opponent and win the opposition.',
        ],
        keys: ['King first, pawn second.', 'Get your king in front of the pawn.', 'Kings face to face: whoever must move gives way.'],
        tasks: [
          { kind: 'drill', id: 'king-in-front' },
          { kind: 'drill', id: 'opposition' },
          { kind: 'puzzles', theme: 'pawnEndgame', count: 3, label: 'Pawn endgame' },
        ],
        sources: ['capablanca', 'silman', 'ramirez', 'lichess'],
      },
    ],
  },
  {
    id: 'repertoire',
    title: 'A beginner repertoire',
    goal: 'Have a plan against the openings you will actually meet.',
    lessons: [
      {
        id: 'as-black',
        title: 'Answering 1.e4 and 1.d4',
        text: [
          'As Black, meet 1.e4 with 1...e5 (the same principles as the Italian, from the other side) and 1.d4 with 1...d5. If you prefer something solid against 1.e4, the Caro-Kann is a common choice.',
          'Learn the main lines, then run the gauntlet of popular white openings.',
        ],
        keys: ['Mirror the principles: centre, develop, castle.', 'Learn ideas, not just moves.'],
        tasks: [
          { kind: 'course', id: 'e4e5-black', count: 3 },
          { kind: 'course', id: 'qgd-black', count: 2 },
          { kind: 'gauntlet', id: 'black-vs-popular' },
        ],
        sources: ['ramirez', 'mattson'],
      },
      {
        id: 'as-white',
        title: 'Against the main defenses',
        text: [
          'As White, have a simple answer to each common defense: the Sicilian, French, Caro-Kann, Scandinavian, Pirc and Petrov. The gauntlet gives one sound line against each.',
        ],
        keys: ['Against an unfamiliar defense, fall back on the opening principles.'],
        tasks: [
          { kind: 'course', id: 'italian' },
          { kind: 'gauntlet', id: 'white-vs-defenses' },
        ],
        sources: ['ramirez'],
      },
    ],
  },
  {
    id: 'rook-endings',
    title: 'Rook endgames',
    goal: 'Win the winnable and hold the drawable.',
    lessons: [
      {
        id: 'lucena-philidor',
        title: 'Lucena and Philidor',
        text: [
          'Rook endgames are the most common endgames in real games. Two positions are the foundation of all of them.',
          'The Lucena is the win: your pawn is one step from queening and your king is stuck in front of it, so you "build a bridge" with your rook to shelter it from checks. The Philidor is the draw: the defending rook holds the third rank, then checks from behind once the pawn advances.',
        ],
        keys: ['Lucena: check the king away, rook to the fourth rank, walk out.', 'Philidor: rook on the third rank, then checks from behind.'],
        tasks: [
          { kind: 'drill', id: 'lucena' },
          { kind: 'drill', id: 'philidor' },
          { kind: 'puzzles', theme: 'rookEndgame', count: 3, label: 'Rook endgame' },
        ],
        sources: ['silman', 'lichess'],
      },
    ],
  },
  {
    id: 'games',
    title: 'Playing and reviewing',
    goal: 'Use everything in real games.',
    lessons: [
      {
        id: 'play-review',
        title: 'Play, then review every game',
        text: [
          'All the guides end in the same place: play slower games (15+10 or longer), and look at every one afterwards. Find the move where the game turned, and ask which lesson it belongs to.',
          'Logical Chess: Move by Move is the book for this stage: guess each move before reading the explanation.',
        ],
        keys: ['Play slow games, not bullet.', 'After a loss, find the first mistake, not the last.', 'Keep solving a few puzzles every day.'],
        tasks: [
          { kind: 'check', id: 'coach-game', label: 'Finish a whole game with the Coach at level 3 or higher', href: '#/coach' },
          { kind: 'check', id: 'play-win', label: 'Beat the engine at level 3 in Play', href: '#/play' },
          { kind: 'puzzles', theme: '', count: 50, label: 'any theme' },
        ],
        sources: ['chernev', 'mattson', 'ramirez'],
      },
    ],
  },
];

export const allLessons = PATH.flatMap((u) => u.lessons);
