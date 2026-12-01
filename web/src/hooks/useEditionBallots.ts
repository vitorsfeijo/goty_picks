import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { PlayerBallot } from '../utils/communityBallots';

// PostgREST caps each response (1000 rows by default), so larger editions are paged.
const PAGE_SIZE = 1000;

async function fetchEditionBallots(year: number): Promise<PlayerBallot[]> {
  if (!supabase) return [];
  const rows: PlayerBallot[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .rpc('get_edition_ballots', { p_year: year })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const page = data ?? [];
    rows.push(...page.map((row) => ({
      userId: row.user_id,
      displayName: row.display_name,
      avatarUrl: row.avatar_url,
      picks: row.picks ?? {},
      updatedAt: row.updated_at
    })));
    if (page.length < PAGE_SIZE) return rows;
  }
}

/** Every player's picks for one edition ("who picked what"), public in all phases. */
export function useEditionBallots(year: number | undefined) {
  const [state, setState] = useState<{ year?: number; ballots?: PlayerBallot[] }>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!year || !supabase) {
      setState({});
      setLoading(false);
      setError(null);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    fetchEditionBallots(year)
      .then((ballots) => { if (active) setState({ year, ballots }); })
      .catch((err: Error) => {
        if (!active) return;
        console.warn('Could not fetch edition ballots:', err.message);
        setState({ year });
        setError('Não foi possível carregar as escolhas da comunidade.');
      })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [year, attempt]);

  const refresh = useCallback(() => setAttempt((n) => n + 1), []);
  // A refresh keeps the previous list on screen; a different edition starts empty.
  const ballots = state.year === year ? state.ballots : undefined;
  return { ballots, loading, error, refresh };
}
