import { describe, expect, it, vi } from 'vitest';
import { clearLocalBallots, listLocalBallotYears, mergeBallots, uploadLocalBallots } from '../src/utils/localBallots';

function stubClient(cloudByYear: Record<number, { category_id: string; nominee_id: string }[]>, failingYears: number[] = []) {
  const upsert = vi.fn((rows: { year: number }[]) => Promise.resolve({ error: failingYears.includes(rows[0].year) ? { message: 'rls' } : null }));
  const from = vi.fn(() => ({
    select: () => ({
      eq: (_column: string, year: number) => ({
        eq: () => Promise.resolve({ data: cloudByYear[year] ?? [], error: null })
      })
    }),
    upsert
  }));
  return { client: { from } as never, upsert };
}

describe('local ballots', () => {
  it('lists only editions with cached picks and clears only ballot keys', () => {
    localStorage.setItem('goty_picks_ballot_2024', JSON.stringify({ goty: 'alpha' }));
    localStorage.setItem('goty_picks_ballot_2025', JSON.stringify({}));
    localStorage.setItem('goty_picks_ballot_2026', JSON.stringify({ goty: 'zeta' }));
    localStorage.setItem('unrelated', 'keep');
    expect(listLocalBallotYears()).toEqual([2026, 2024]);
    clearLocalBallots();
    expect(listLocalBallotYears()).toEqual([]);
    expect(localStorage.getItem('goty_picks_ballot_2025')).toBeNull();
    expect(localStorage.getItem('unrelated')).toBe('keep');
  });

  it('keeps cloud picks on conflicts and returns the local picks to upload', () => {
    expect(mergeBallots({ goty: 'alpha' }, { goty: 'zeta', art: 'beta' })).toEqual({
      merged: { goty: 'alpha', art: 'beta' },
      missing: { art: 'beta' },
    });
  });

  it('uploads every cached edition separately and reports the ones rejected', async () => {
    localStorage.setItem('goty_picks_ballot_2024', JSON.stringify({ goty: 'zeta', art: 'beta' }));
    localStorage.setItem('goty_picks_ballot_2023', JSON.stringify({ goty: 'alpha' }));
    const { client, upsert } = stubClient({ 2024: [{ category_id: 'goty', nominee_id: 'alpha' }] }, [2023]);

    const { failedYears } = await uploadLocalBallots(client, 'player', [2024, 2023]);

    expect(upsert).toHaveBeenCalledWith([{ user_id: 'player', year: 2024, category_id: 'art', nominee_id: 'beta' }], { onConflict: 'user_id,year,category_id' });
    expect(upsert).toHaveBeenCalledWith([{ user_id: 'player', year: 2023, category_id: 'goty', nominee_id: 'alpha' }], { onConflict: 'user_id,year,category_id' });
    expect(failedYears).toEqual([2023]);
    // The accepted edition now mirrors the account; the rejected one keeps its picks for a retry.
    expect(JSON.parse(localStorage.getItem('goty_picks_ballot_2024')!)).toEqual({ goty: 'alpha', art: 'beta' });
    expect(JSON.parse(localStorage.getItem('goty_picks_ballot_2023')!)).toEqual({ goty: 'alpha' });
  });
});
