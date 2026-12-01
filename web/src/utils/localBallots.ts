import type { UserVotes } from '../types';
import type { supabase } from '../lib/supabase';

/**
 * Picks made in this browser are cached in localStorage, one key per edition.
 * Visitors who are not signed in only have this copy; on sign-in every
 * cached edition is merged into the account (see `uploadLocalBallots`).
 */
const BALLOT_KEY_PREFIX = 'goty_picks_ballot_';
const BALLOT_KEY_PATTERN = /^goty_picks_ballot_(\d{4})$/;

export const ballotStorageKey = (year: number) => `${BALLOT_KEY_PREFIX}${year}`;

export function readLocalBallot(storageKey: string | null): UserVotes {
  if (!storageKey) return {};
  try {
    const saved = localStorage.getItem(storageKey);
    return saved ? JSON.parse(saved) : {};
  } catch (error) {
    console.warn('Could not read votes from localStorage:', error);
    return {};
  }
}

export function writeLocalBallot(storageKey: string, votes: UserVotes) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(votes));
  } catch (error) {
    console.warn('Could not update localStorage cache:', error);
  }
}

/** Editions that have at least one pick cached in this browser. */
export function listLocalBallotYears(): number[] {
  const years: number[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const match = BALLOT_KEY_PATTERN.exec(localStorage.key(i) ?? '');
      if (match && Object.keys(readLocalBallot(match[0])).length > 0) years.push(Number(match[1]));
    }
  } catch (error) {
    console.warn('Could not list cached ballots:', error);
  }
  return years.sort((a, b) => b - a);
}

/** Forget every cached edition, so the next person on this device starts clean. */
export function clearLocalBallots() {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && BALLOT_KEY_PATTERN.test(key)) keys.push(key);
    }
    keys.forEach((key) => localStorage.removeItem(key));
  } catch (error) {
    console.warn('Could not clear cached ballots:', error);
  }
}

/** Cloud picks win on conflicts; local picks fill the categories the cloud does not have. */
export function mergeBallots(cloud: UserVotes, local: UserVotes) {
  const merged: UserVotes = { ...cloud };
  const missing: UserVotes = {};
  for (const [categoryId, nomineeId] of Object.entries(local)) {
    if (!merged[categoryId]) {
      merged[categoryId] = nomineeId;
      missing[categoryId] = nomineeId;
    }
  }
  return { merged, missing };
}

type BallotClient = NonNullable<typeof supabase>;

/**
 * Merge the picks cached in this browser for the given editions into the account.
 * Each edition is sent separately so one rejected year (for example, a locked
 * edition) does not block the others. Returns the editions that could not be sent.
 */
export async function uploadLocalBallots(client: BallotClient, userId: string, years: number[]) {
  const failedYears: number[] = [];
  for (const year of years) {
    const storageKey = ballotStorageKey(year);
    const local = readLocalBallot(storageKey);
    if (Object.keys(local).length === 0) continue;

    const { data, error } = await client.from('votes').select('category_id, nominee_id').eq('year', year).eq('user_id', userId);
    if (error) {
      failedYears.push(year);
      continue;
    }

    const cloud: UserVotes = Object.fromEntries((data ?? []).map((vote) => [vote.category_id, vote.nominee_id]));
    const { merged, missing } = mergeBallots(cloud, local);
    const rows = Object.entries(missing).map(([category_id, nominee_id]) => ({ user_id: userId, year, category_id, nominee_id }));
    if (rows.length > 0) {
      const { error: upsertError } = await client.from('votes').upsert(rows, { onConflict: 'user_id,year,category_id' });
      if (upsertError) {
        failedYears.push(year);
        continue;
      }
    }
    writeLocalBallot(storageKey, merged);
  }
  return { failedYears };
}
