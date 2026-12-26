import type { Roster, ScoreRanking, Standing } from '@/types/players';

export interface SeatScore {
  score: number;
  seatId: string;
}

/**
 * Ranks the seats from best to worst. Equal scores share a rank, and the next rank is skipped,
 * so a tie for first is followed by third. Seats keep their seating order inside a tie.
 */
export function rankScores(
  roster: Roster,
  scores: readonly SeatScore[],
  ranking: ScoreRanking,
  format: (score: number) => string = String
): Standing[] {
  const entries = roster.flatMap((seat) => {
    const entry = scores.find((candidate) => candidate.seatId === seat.id);

    return entry ? [{ score: entry.score, seat }] : [];
  });

  const sorted = [...entries].sort((first, second) =>
    ranking === 'highest' ? second.score - first.score : first.score - second.score
  );

  return sorted.map((entry, index) => {
    const before = sorted[index - 1];
    const firstWithScore = sorted.findIndex((other) => other.score === entry.score);

    return {
      display: format(entry.score),
      name: entry.seat.name,
      rank: before && before.score === entry.score ? firstWithScore + 1 : index + 1,
      score: entry.score,
      seatId: entry.seat.id,
      tone: entry.seat.tone,
    };
  });
}

/** The seats that share first place. More than one means a tie. */
export const winnersOf = (standings: readonly Standing[]): Standing[] =>
  standings.filter((standing) => standing.rank === 1);
