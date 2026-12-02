import React, { useMemo, useState } from 'react';
import { Users, RefreshCw, LayoutList, UserRound } from 'lucide-react';
import { Edition, UserVotes } from '../types';
import { CategoryStatsTable } from './CategoryStatsTable';
import { PlayersView } from './PlayersView';
import { useEditionBallots } from '../hooks/useEditionBallots';
import { ballotsToDistribution, withOwnBallot, type CurrentPlayer } from '../utils/communityBallots';

interface StatsViewProps {
  edition: Edition;
  votes: UserVotes;
  currentPlayer: CurrentPlayer | null;
  configured: boolean;
}

const PHASE_TEXT: Record<Edition['status'], string> = {
  open: 'Votação aberta: as escolhas de cada pessoa aparecem aqui assim que ela vota.',
  locked: 'Votação encerrada: estas são as escolhas finais de cada pessoa.',
  concluded: 'Edição concluída: veja o que cada pessoa escolheu ao revisitar este ano.'
};

export const StatsView: React.FC<StatsViewProps> = ({ edition, votes, currentPlayer, configured }) => {
  const { ballots: remote, loading, error, refresh } = useEditionBallots(configured ? edition.year : undefined);
  const ballots = useMemo(() => (remote ? withOwnBallot(remote, currentPlayer, votes) : undefined), [remote, currentPlayer, votes]);
  const distribution = useMemo(() => (ballots ? ballotsToDistribution(ballots) : undefined), [ballots]);
  const [view, setView] = useState<'categories' | 'people'>('categories');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);

  const openPlayer = (userId: string) => {
    setSelectedPlayerId(userId);
    setView('people');
  };

  const participants = ballots?.length ?? 0;
  const totalPicks = ballots?.reduce((sum, ballot) => sum + Object.keys(ballot.picks).length, 0) ?? 0;
  const tabClass = (active: boolean) => `inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
    active ? 'bg-violet-500/20 text-violet-200' : 'text-slate-400 hover:text-slate-200'
  }`;

  return <div className="space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="flex items-center gap-2 text-slate-300"><Users className="w-5 h-5 text-violet-400" /><h3 className="text-lg font-semibold">O olhar da comunidade</h3></div>
        <p className="mt-1 text-sm text-slate-400">{PHASE_TEXT[edition.status]}</p>
      </div>
      {configured && (
        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-violet-400 hover:text-white disabled:opacity-60 cursor-pointer sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Atualizar
        </button>
      )}
    </div>

    {!configured && <p className="rounded-xl bg-slate-900 p-4 text-sm text-slate-400">As escolhas das outras pessoas aparecem quando o site está conectado ao banco de dados.</p>}
    {error && (
      <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4 text-sm text-rose-200">
        {error} <button type="button" onClick={refresh} className="underline cursor-pointer">Tentar novamente</button>
      </div>
    )}
    {loading && !ballots && <p role="status" className="text-sm text-slate-400">Carregando escolhas da comunidade...</p>}
    {configured && !currentPlayer && Object.keys(votes).length > 0 && (
      <p className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-4 text-sm text-violet-200">
        Suas escolhas estão salvas só neste navegador e ainda não contam aqui. Entre na sua conta para elas aparecerem para todos.
      </p>
    )}

    {ballots ? <>
      <div className="grid grid-cols-2 gap-3 sm:max-w-md">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4"><p className="text-2xl font-bold text-violet-300">{participants}</p><p className="text-xs text-slate-400 mt-1">{participants === 1 ? 'pessoa votou' : 'pessoas votaram'}</p></div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4"><p className="text-2xl font-bold text-violet-300">{totalPicks}</p><p className="text-xs text-slate-400 mt-1">escolhas feitas</p></div>
      </div>

      <div role="tablist" aria-label="Como ver as escolhas" className="inline-flex rounded-xl border border-slate-800 bg-slate-900 p-1">
        <button type="button" role="tab" aria-selected={view === 'categories'} onClick={() => setView('categories')} className={tabClass(view === 'categories')}>
          <LayoutList className="w-4 h-4" />Por categoria
        </button>
        <button type="button" role="tab" aria-selected={view === 'people'} onClick={() => setView('people')} className={tabClass(view === 'people')}>
          <UserRound className="w-4 h-4" />Por pessoa
        </button>
      </div>

      {view === 'categories' ? (
        <CategoryStatsTable
          edition={edition}
          userVotes={votes}
          realDistribution={distribution}
          ballots={ballots}
          currentUserId={currentPlayer?.userId}
          onSelectPlayer={openPlayer}
        />
      ) : (
        <PlayersView
          edition={edition}
          ballots={ballots}
          myVotes={votes}
          currentUserId={currentPlayer?.userId}
          selectedPlayerId={selectedPlayerId}
          onSelectPlayer={setSelectedPlayerId}
        />
      )}
    </> : !configured && <CategoryStatsTable edition={edition} userVotes={votes} />}
  </div>;
};
