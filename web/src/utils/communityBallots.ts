import type { UserVotes } from '../types';
import type { RawVoteDistribution } from './communityStats';

export interface PlayerBallot {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  picks: UserVotes;
  updatedAt: string | null;
}

export interface CurrentPlayer {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
}

/**
 * Show the signed-in player's live picks instead of the copy fetched from the
 * server, so a new pick appears in the community view right away.
 */
export function withOwnBallot(ballots: PlayerBallot[], player: CurrentPlayer | null, picks: UserVotes): PlayerBallot[] {
  if (!player) return ballots;
  const others = ballots.filter((ballot) => ballot.userId !== player.userId);
  if (Object.keys(picks).length === 0) return others;
  const previous = ballots.find((ballot) => ballot.userId === player.userId);
  return [{ ...player, picks, updatedAt: previous?.updatedAt ?? null }, ...others];
}

export function ballotsToDistribution(ballots: PlayerBallot[]): RawVoteDistribution[] {
  const counts = new Map<string, RawVoteDistribution>();
  for (const ballot of ballots) {
    for (const [categoryId, nomineeId] of Object.entries(ballot.picks)) {
      const key = `${categoryId}\u0000${nomineeId}`;
      const row = counts.get(key) ?? { category_id: categoryId, nominee_id: nomineeId, total_votes: 0 };
      row.total_votes += 1;
      counts.set(key, row);
    }
  }
  return [...counts.values()];
}

/** Players who picked each nominee in a category, keyed by nominee id. */
export function votersByNominee(ballots: PlayerBallot[], categoryId: string): Record<string, PlayerBallot[]> {
  const voters: Record<string, PlayerBallot[]> = {};
  for (const ballot of ballots) {
    const nomineeId = ballot.picks[categoryId];
    if (nomineeId) (voters[nomineeId] ??= []).push(ballot);
  }
  return voters;
}

/** Number of categories where two ballots chose the same nominee. */
export function countSharedPicks(a: UserVotes, b: UserVotes): number {
  return Object.entries(a).filter(([categoryId, nomineeId]) => b[categoryId] === nomineeId).length;
}
