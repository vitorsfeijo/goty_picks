import { describe, expect, it } from 'vitest';
import { ballotsToDistribution, countSharedPicks, votersByNominee, withOwnBallot, type PlayerBallot } from '../src/utils/communityBallots';

const ballot = (userId: string, picks: Record<string, string>): PlayerBallot => ({ userId, displayName: userId, avatarUrl: null, picks, updatedAt: null });
const ballots = [ballot('ana', { goty: 'alpha', art: 'beta' }), ballot('bia', { goty: 'alpha' }), ballot('caio', { goty: 'zeta' })];

describe('community ballots', () => {
  it('counts picks per nominee', () => {
    expect(ballotsToDistribution(ballots)).toEqual(expect.arrayContaining([
      { category_id: 'goty', nominee_id: 'alpha', total_votes: 2 },
      { category_id: 'goty', nominee_id: 'zeta', total_votes: 1 },
      { category_id: 'art', nominee_id: 'beta', total_votes: 1 },
    ]));
  });

  it('groups who picked each nominee', () => {
    const voters = votersByNominee(ballots, 'goty');
    expect(voters.alpha.map(v => v.userId)).toEqual(['ana', 'bia']);
    expect(voters.zeta.map(v => v.userId)).toEqual(['caio']);
    expect(votersByNominee(ballots, 'art').gamma).toBeUndefined();
  });

  it('shows the signed-in player with their live picks first', () => {
    const me = { userId: 'bia', displayName: 'Bia', avatarUrl: null };
    const updated = withOwnBallot(ballots, me, { goty: 'zeta' });
    expect(updated[0]).toMatchObject({ userId: 'bia', displayName: 'Bia', picks: { goty: 'zeta' } });
    expect(updated).toHaveLength(3);
    expect(withOwnBallot(ballots, { ...me, userId: 'new' }, { goty: 'alpha' })).toHaveLength(4);
    expect(withOwnBallot(ballots, me, {}).map(b => b.userId)).toEqual(['ana', 'caio']);
    expect(withOwnBallot(ballots, null, { goty: 'zeta' })).toBe(ballots);
  });

  it('counts picks two players share', () => {
    expect(countSharedPicks({ goty: 'alpha', art: 'beta' }, { goty: 'alpha', art: 'gamma' })).toBe(1);
  });
});
