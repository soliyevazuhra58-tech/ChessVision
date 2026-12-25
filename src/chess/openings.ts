import type { OpeningInfo } from '../types/chess';

export const OPENINGS_DB: OpeningInfo[] = [
  { eco: 'C50', name: 'Italian Game', moves: 'e4 e5 Nf3 Nc6 Bc4' },
  { eco: 'C54', name: 'Italian Game: Giuoco Piano', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3' },
  { eco: 'C57', name: 'Two Knights Defense: Fried Liver Attack', moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7' },
  { eco: 'C55', name: 'Two Knights Defense', moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6' },
  { eco: 'C60', name: 'Ruy Lopez', moves: 'e4 e5 Nf3 Nc6 Bb5' },
  { eco: 'C65', name: 'Ruy Lopez: Berlin Defense', moves: 'e4 e5 Nf3 Nc6 Bb5 Nf6' },
  { eco: 'C42', name: 'Petrov Defense', moves: 'e4 e5 Nf3 Nf6' },
  { eco: 'C41', name: 'Philidor Defense', moves: 'e4 e5 Nf3 d6' },
  { eco: 'C45', name: 'Scotch Game', moves: 'e4 e5 Nf3 Nc6 d4' },
  { eco: 'C44', name: 'King’s Pawn Game', moves: 'e4 e5 Nf3 Nc6' },
  { eco: 'C30', name: 'King’s Gambit', moves: 'e4 e5 f4' },
  { eco: 'C20', name: 'Wayward Queen Attack', moves: 'e4 e5 Qh5' },
  { eco: 'C23', name: 'Bishop’s Opening', moves: 'e4 e5 Bc4' },
  { eco: 'C25', name: 'Vienna Game', moves: 'e4 e5 Nc3' },
  { eco: 'C00', name: 'French Defense', moves: 'e4 e6' },
  { eco: 'C02', name: 'French Defense: Advance Variation', moves: 'e4 e6 d4 d5 e5' },
  { eco: 'C10', name: 'French Defense: Classical', moves: 'e4 e6 d4 d5 Nc3' },
  { eco: 'B10', name: 'Caro-Kann Defense', moves: 'e4 c6' },
  { eco: 'B12', name: 'Caro-Kann: Advance Variation', moves: 'e4 c6 d4 d5 e5' },
  { eco: 'B20', name: 'Sicilian Defense', moves: 'e4 c5' },
  { eco: 'B90', name: 'Sicilian Defense: Najdorf', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6' },
  { eco: 'B70', name: 'Sicilian Defense: Dragon', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6' },
  { eco: 'B33', name: 'Sicilian Defense: Sveshnikov', moves: 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5' },
  { eco: 'B01', name: 'Scandinavian Defense', moves: 'e4 d5' },
  { eco: 'B06', name: 'Modern Defense', moves: 'e4 g6' },
  { eco: 'B07', name: 'Pirc Defense', moves: 'e4 d6 d4 Nf6 Nc3' },
  { eco: 'D06', name: 'Queen’s Gambit', moves: 'd4 d5 c4' },
  { eco: 'D30', name: 'Queen’s Gambit Declined', moves: 'd4 d5 c4 e6' },
  { eco: 'D20', name: 'Queen’s Gambit Accepted', moves: 'd4 d5 c4 dxc4' },
  { eco: 'D10', name: 'Slav Defense', moves: 'd4 d5 c4 c6' },
  { eco: 'D02', name: 'London System', moves: 'd4 d5 Bf4' },
  { eco: 'D00', name: 'Queen’s Pawn Game', moves: 'd4 d5' },
  { eco: 'E60', name: 'King’s Indian Defense', moves: 'd4 Nf6 c4 g6' },
  { eco: 'E20', name: 'Nimzo-Indian Defense', moves: 'd4 Nf6 c4 e6 Nc3 Bb4' },
  { eco: 'E15', name: 'Queen’s Indian Defense', moves: 'd4 Nf6 c4 e6 Nf3 b6' },
  { eco: 'D80', name: 'Grünfeld Defense', moves: 'd4 Nf6 c4 g6 Nc3 d5' },
  { eco: 'A10', name: 'English Opening', moves: 'c4' },
  { eco: 'A04', name: 'Réti Opening', moves: 'Nf3' },
  { eco: 'B00', name: 'King’s Pawn Opening', moves: 'e4' },
  { eco: 'A40', name: 'Queen’s Pawn Opening', moves: 'd4' },
];

export function identifyOpening(sanHistory: string[]): OpeningInfo {
  const joined = sanHistory.join(' ');
  let bestMatch: OpeningInfo = {
    eco: 'A00',
    name: 'Starting Position',
    moves: '',
  };
  let bestLen = -1;

  for (const opening of OPENINGS_DB) {
    if (!opening.moves) continue;
    if (
      joined === opening.moves ||
      joined.startsWith(opening.moves + ' ')
    ) {
      if (opening.moves.length > bestLen) {
        bestMatch = opening;
        bestLen = opening.moves.length;
      }
    }
  }
  return bestMatch;
}

export interface SampleGame {
  id: string;
  title: string;
  subtitle: string;
  pgn: string;
  result: string;
}

export const SAMPLE_GAMES: SampleGame[] = [
  {
    id: 'opera-1858',
    title: 'The Opera Game (Morphy, 1858)',
    subtitle: 'Philidor Defense · 17 moves',
    result: '1-0',
    pgn: `[Event "Paris Opera"]
[Site "Paris FRA"]
[Date "1858.11.02"]
[White "Paul Morphy"]
[Black "Duke Karl / Count Isouard"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`,
  },
  {
    id: 'italian-tactical',
    title: 'Italian Game: Giuoco Piano',
    subtitle: 'Classical center battle · 12 moves',
    result: '*',
    pgn: `[Event "Practice Study"]
[White "White"]
[Black "Black"]
[Result "*"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+ 7. Bd2 Bxd2+ 8. Nbxd2 d5 9. exd5 Nxd5 10. Qb3 Nce7 11. O-O O-O 12. Rfe1 c6 *`,
  },
  {
    id: 'fried-liver',
    title: 'Fried Liver Attack Study',
    subtitle: 'Two Knights tactical sacrifice · 13 moves',
    result: '*',
    pgn: `[Event "Tactical Review"]
[White "White"]
[Black "Black"]
[Result "*"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Nb4 9. Qe4 c6 10. a3 Na6 11. d4 Nc7 12. Qxe5+ Kf7 13. O-O *`,
  },
];
