import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useEditions } from '../src/hooks/useEditions';

const summary = (year: number, status: 'open' | 'locked' | 'concluded', categories_count: number) =>
  ({ year, title: `TGA ${year}`, status, categories_count, has_winners: status === 'concluded' });

function mockData(manifest: ReturnType<typeof summary>[]) {
  vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve({
    ok: true,
    json: () => Promise.resolve(url.endsWith('editions.json') ? manifest : { year: 0, categories: [] }),
  })));
}

afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});

it('opens on the newest edition that already has nominees', async () => {
  mockData([summary(2027, 'open', 0), summary(2026, 'open', 30), summary(2025, 'concluded', 30)]);
  const { result } = renderHook(() => useEditions());
  await waitFor(() => expect(result.current.selectedYear).toBe(2026));
});

it('keeps the current edition during the ceremony', async () => {
  mockData([summary(2026, 'locked', 30), summary(2025, 'concluded', 30)]);
  const { result } = renderHook(() => useEditions());
  await waitFor(() => expect(result.current.selectedYear).toBe(2026));
});

it('honours a year from the URL', async () => {
  window.history.replaceState(null, '', '/?year=2025');
  mockData([summary(2026, 'open', 30), summary(2025, 'concluded', 30)]);
  const { result } = renderHook(() => useEditions());
  await waitFor(() => expect(result.current.selectedYear).toBe(2025));
});
