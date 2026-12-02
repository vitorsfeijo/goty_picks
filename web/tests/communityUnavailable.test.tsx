import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { GotyStatsView } from '../src/components/GotyStatsView';
import { StatsView } from '../src/components/StatsView';
import { edition } from './fixtures';

const openEdition = { ...edition, year: 2026, status: 'open' as const };

// The community data could not be loaded (e.g. the database function is missing).
vi.mock('../src/hooks/useEditionBallots', () => ({ useEditionBallots: () => ({
  ballots: undefined, loading: false, error: 'Não foi possível carregar as escolhas da comunidade.', refresh: vi.fn(),
}) }));
vi.mock('../src/hooks/useGotyHistory', () => ({ useGotyHistory: () => ({
  data: [{ edition: openEdition, distribution: undefined }], loading: false, failedYears: [], retry: vi.fn(),
}) }));

const editions = [{ year: 2026, title: 'TGA 2026', status: 'open' as const, categories_count: 2, has_winners: false }];

it('says live GOTY votes are unavailable instead of showing zeros', () => {
  render(<GotyStatsView editions={editions} onChooseYear={vi.fn()} />);
  expect(screen.getByText('Votos indisponíveis no momento')).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar os votos de 2026');
  expect(screen.queryByText(/0 · 0%|0 pessoas/)).not.toBeInTheDocument();
});

it('explains that a signed-out GOTY pick only lives in this browser', () => {
  localStorage.setItem('goty_picks_ballot_2026', JSON.stringify({ goty: 'alpha' }));
  render(<GotyStatsView editions={editions} onChooseYear={vi.fn()} />);
  expect(screen.getByText(/está salva só neste navegador/)).toHaveTextContent('Sua escolha (Alpha)');
});

it('does not hint at a local pick for signed-in players', () => {
  localStorage.setItem('goty_picks_ballot_2026', JSON.stringify({ goty: 'alpha' }));
  render(<GotyStatsView editions={editions} onChooseYear={vi.fn()} currentUserId="ana" />);
  expect(screen.queryByText(/salva só neste navegador/)).not.toBeInTheDocument();
});

it('shows the load error without claiming the edition has no picks', () => {
  render(<StatsView edition={openEdition} votes={{ goty: 'alpha' }} currentPlayer={null} configured />);
  expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar as escolhas da comunidade.');
  expect(screen.getByText(/salvas só neste navegador e ainda não contam aqui/)).toBeInTheDocument();
  expect(screen.queryByText(/Ainda não há escolhas/)).not.toBeInTheDocument();
});
