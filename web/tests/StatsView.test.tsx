import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { StatsView } from '../src/components/StatsView';
import { edition } from './fixtures';

vi.mock('../src/hooks/useEditionBallots', () => ({ useEditionBallots: () => ({
  ballots: [
    { userId: 'ana', displayName: 'Ana', avatarUrl: null, picks: { goty: 'alpha', art: 'beta' }, updatedAt: null },
    { userId: 'bruno', displayName: 'Bruno', avatarUrl: null, picks: { goty: 'zeta' }, updatedAt: null },
  ],
  loading: false, error: null, refresh: vi.fn(),
}) }));

const openEdition = { ...edition, year: 2026, status: 'open' as const };

// jsdom has no layout, so it does not implement scrolling.
Element.prototype.scrollIntoView = vi.fn();

it('shows who picked each nominee and opens a player ballot from their name', () => {
  render(<StatsView edition={openEdition} votes={{ goty: 'alpha' }} currentPlayer={null} configured />);

  expect(screen.getByText(/Votação aberta/)).toBeInTheDocument();
  expect(screen.getByText('pessoas votaram').previousSibling).toHaveTextContent('2');
  expect(screen.getByText('escolhas feitas').previousSibling).toHaveTextContent('3');

  // Ana appears under Alpha (GOTY) and Beta (Art).
  expect(screen.getAllByTitle('Ver as escolhas de Ana')).toHaveLength(2);
  fireEvent.click(screen.getAllByTitle('Ver as escolhas de Ana')[0]);

  expect(screen.getByRole('tab', { name: /Por pessoa/ })).toHaveAttribute('aria-selected', 'true');
  const ana = screen.getByRole('button', { name: /Ana/, expanded: true });
  expect(ana).toHaveTextContent('2 de 2 categorias · 1 escolha em comum com você');
  const ballot = ana.nextElementSibling as HTMLElement;
  expect(within(ballot).getByText('Alpha')).toBeInTheDocument();
  expect(within(ballot).getByText('Beta')).toBeInTheDocument();
  expect(within(ballot).getByTitle('Você escolheu o mesmo')).toBeInTheDocument();
});

it('marks the signed-in player and shows their current picks', () => {
  render(<StatsView edition={openEdition} votes={{ goty: 'zeta' }} currentPlayer={{ userId: 'ana', displayName: 'Ana', avatarUrl: null }} configured />);
  // Ana's server copy (Alpha + Beta) is replaced by her live pick (Zeta).
  const chips = screen.getAllByTitle(/Ver as escolhas de/).map(chip => chip.textContent);
  expect(chips).toEqual(['AVocê', 'BBruno']);
});
