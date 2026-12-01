import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Search, Check } from 'lucide-react';
import type { Edition, UserVotes } from '../types';
import { countSharedPicks, type PlayerBallot } from '../utils/communityBallots';
import { PlayerAvatar } from './VoterChips';

interface PlayersViewProps {
  edition: Edition;
  ballots: PlayerBallot[];
  myVotes: UserVotes;
  currentUserId?: string;
  selectedPlayerId: string | null;
  onSelectPlayer: (userId: string | null) => void;
}

/** Everyone who voted in the edition; opening a player shows their full ballot. */
export function PlayersView({ edition, ballots, myVotes, currentUserId, selectedPlayerId, onSelectPlayer }: PlayersViewProps) {
  const [search, setSearch] = useState('');
  const selectedRef = useRef<HTMLDivElement>(null);
  const totalCategories = edition.categories.length;
  const hasMyVotes = Object.keys(myVotes).length > 0;
  const players = ballots.filter((ballot) => ballot.displayName.toLocaleLowerCase().includes(search.toLocaleLowerCase()));

  // Bring a player opened from another view (a name chip) into sight.
  useEffect(() => {
    if (selectedPlayerId) selectedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [selectedPlayerId]);

  if (ballots.length === 0) {
    return <p className="rounded-xl border border-slate-800 p-5 text-sm text-slate-400">Ninguém votou nesta edição ainda.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
        <input
          aria-label="Buscar pessoa"
          placeholder="Buscar pessoa..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2.5 pl-10 pr-3 text-sm focus:outline-none focus:border-violet-400"
        />
      </div>

      <div className="space-y-3">
        {players.map((player) => {
          const isMe = player.userId === currentUserId;
          const isOpen = player.userId === selectedPlayerId;
          const picksCount = Object.keys(player.picks).length;
          const shared = countSharedPicks(player.picks, myVotes);
          return (
            <div key={player.userId} ref={isOpen ? selectedRef : undefined} className={`scroll-mt-40 rounded-2xl border bg-slate-900/50 ${isOpen ? 'border-violet-500/50' : 'border-slate-800'}`}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => onSelectPlayer(isOpen ? null : player.userId)}
                className="flex w-full items-center gap-3 p-4 text-left cursor-pointer"
              >
                <PlayerAvatar name={player.displayName} avatarUrl={player.avatarUrl} className="w-9 h-9 text-sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-100">
                    {player.displayName}
                    {isMe && <span className="ml-2 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">VOCÊ</span>}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {picksCount} de {totalCategories} categorias
                    {hasMyVotes && !isMe && ` · ${shared} ${shared === 1 ? 'escolha' : 'escolhas'} em comum com você`}
                  </p>
                </div>
                <ChevronDown className={`w-4 h-4 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>

              {isOpen && (
                <ul className="grid gap-x-6 gap-y-2 border-t border-slate-800 p-4 sm:grid-cols-2">
                  {edition.categories.map((category) => {
                    const nomineeId = player.picks[category.id];
                    const nominee = category.nominees.find((n) => n.id === nomineeId);
                    const sameAsMine = !isMe && nomineeId !== undefined && myVotes[category.id] === nomineeId;
                    return (
                      <li key={category.id} className="min-w-0">
                        <p className="truncate text-[11px] uppercase tracking-wider text-slate-500">{category.title}</p>
                        <p className={`flex items-center gap-1.5 text-sm ${nominee ? 'text-slate-200' : 'text-slate-600'}`}>
                          <span className="truncate">{nominee?.name ?? 'Não escolheu'}</span>
                          {sameAsMine && (
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300" title="Você escolheu o mesmo">
                              <Check className="w-3 h-3" />igual
                            </span>
                          )}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
        {players.length === 0 && <p className="py-6 text-center text-sm text-slate-400">Ninguém encontrado com "{search}".</p>}
      </div>
    </div>
  );
}
