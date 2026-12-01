import { useState, useEffect } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { Edition, UserVotes } from '../types';
import {
  ballotStorageKey,
  listLocalBallotYears,
  mergeBallots,
  readLocalBallot,
  uploadLocalBallots,
  writeLocalBallot
} from '../utils/localBallots';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error' | 'local';

export function useBallot(edition: Edition | null, user: User | null) {
  const year = edition?.year;
  const storageKey = year ? ballotStorageKey(year) : null;
  const [votes, setVotes] = useState<UserVotes>({});
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>(user ? 'idle' : 'local');
  const userId = user?.id;

  // On sign-in, also move the picks this browser cached for other editions into
  // the account. The edition on screen is merged by the effect below.
  useEffect(() => {
    if (!userId || !supabase) return;
    const otherYears = listLocalBallotYears().filter((cachedYear) => cachedYear !== year);
    if (otherYears.length === 0) return;
    void uploadLocalBallots(supabase, userId, otherYears).then(({ failedYears }) => {
      if (failedYears.length > 0) console.warn('Could not move cached picks to the account for:', failedYears.join(', '));
    });
    // Runs once per sign-in (`year` is read but deliberately not a dependency);
    // switching editions is handled by the per-edition merge.
  }, [userId]);

  useEffect(() => {
    if (!year) {
      setVotes({});
      setSaveStatus(user ? 'idle' : 'local');
      return;
    }
    if (!user || !supabase) {
      setVotes(readLocalBallot(storageKey));
      setSyncError(null);
      setSaveStatus('local');
      return;
    }

    let active = true;
    setSyncing(true);
    setSyncError(null);
    setSaveStatus('saving');

    const localVotes = readLocalBallot(storageKey);

    void supabase.from('votes').select('category_id, nominee_id').eq('year', year).eq('user_id', user.id)
      .then(async ({ data, error }) => {
        if (!active) return;
        if (error) {
          setSyncing(false);
          setSyncError('Não foi possível carregar seus escolhas salvos.');
          setVotes(localVotes);
          setSaveStatus('error');
          return;
        }

        const cloudVotes: UserVotes = Object.fromEntries(
          (data ?? []).map((vote) => [vote.category_id, vote.nominee_id])
        );

        // Merge: local votes that are missing in cloud get preserved and uploaded
        const { merged, missing } = mergeBallots(cloudVotes, localVotes);
        const pendingUpload = edition?.status === 'locked'
          ? []
          : Object.entries(missing).map(([category_id, nominee_id]) => ({ user_id: user.id, year, category_id, nominee_id }));

        let uploadFailed = false;
        if (pendingUpload.length > 0 && supabase) {
          const { error: upsertError } = await supabase.from('votes').upsert(
            pendingUpload,
            { onConflict: 'user_id,year,category_id' }
          );
          if (upsertError) {
            uploadFailed = true;
            console.warn('Could not sync pending local votes to cloud:', upsertError.message);
          }
        }

        if (!active) return;
        setSyncing(false);
        setVotes(merged);
        // Keep the local cache (merged picks included) so a failed upload is retried on the next load.
        if (storageKey) writeLocalBallot(storageKey, merged);
        if (uploadFailed) {
          setSyncError('Algumas escolhas feitas antes do login ainda não foram salvas na sua conta. Recarregue a página para tentar de novo.');
          setSaveStatus('error');
        } else {
          setSaveStatus('saved');
        }
      });

    return () => { active = false; };
  }, [year, storageKey, user, edition?.status]);

  const setVote = async (categoryId: string, nomineeId: string) => {
    if (!year || !storageKey) return;
    if (edition?.status === 'locked') {
      setSyncError('A votação desta edição está congelada durante a transmissão da cerimônia.');
      return;
    }
    const previous = votes;
    const updated = { ...previous, [categoryId]: nomineeId };
    setVotes(updated);

    try { localStorage.setItem(storageKey, JSON.stringify(updated)); }
    catch (error) { console.warn('Could not save votes to localStorage:', error); }

    if (!user || !supabase) {
      setSaveStatus('local');
      return;
    }

    setSyncing(true);
    setSyncError(null);
    setSaveStatus('saving');
    const { error } = await supabase.from('votes').upsert(
      { user_id: user.id, year, category_id: categoryId, nominee_id: nomineeId },
      { onConflict: 'user_id,year,category_id' }
    );
    setSyncing(false);
    if (error) {
      setVotes(previous);
      try { localStorage.setItem(storageKey, JSON.stringify(previous)); }
      catch {}
      setSyncError(error.message.includes('row-level security') ? 'Esta edição não está aceitando escolhas no momento.' : 'Não foi possível salvar seu escolha.');
      setSaveStatus('error');
    } else {
      setSaveStatus('saved');
    }
  };

  const clearVotes = async () => {
    if (!year || !storageKey) return;
    if (edition?.status === 'locked') {
      setSyncError('A votação desta edição está congelada durante a transmissão da cerimônia.');
      return;
    }
    const previous = votes;
    setVotes({});
    try { localStorage.removeItem(storageKey); }
    catch (error) { console.warn('Could not clear votes from localStorage:', error); }

    if (!user || !supabase) {
      setSaveStatus('local');
      return;
    }

    setSyncing(true);
    setSyncError(null);
    setSaveStatus('saving');
    const { error } = await supabase.from('votes').delete().eq('year', year).eq('user_id', user.id);
    setSyncing(false);
    if (error) {
      setVotes(previous);
      try { localStorage.setItem(storageKey, JSON.stringify(previous)); }
      catch {}
      setSyncError('Não foi possível limpar seus escolhas.');
      setSaveStatus('error');
    } else {
      setSaveStatus('saved');
    }
  };

  const totalCategories = edition?.categories.length || 0;
  const totalVoted = Object.keys(votes).length;
  const progressPercentage = totalCategories > 0 ? Math.round((totalVoted / totalCategories) * 100) : 0;

  return { votes, setVote, clearVotes, totalVoted, totalCategories, progressPercentage, syncing, syncError, saveStatus };
}
