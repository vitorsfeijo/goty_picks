import { useState } from 'react';
import type { PlayerBallot } from '../utils/communityBallots';

export function PlayerAvatar({ name, avatarUrl, className = 'w-4 h-4 text-[9px]' }: { name: string; avatarUrl: string | null; className?: string }) {
  if (avatarUrl) {
    return <img src={avatarUrl} alt="" className={`${className} shrink-0 rounded-full object-cover`} referrerPolicy="no-referrer" loading="lazy" />;
  }
  return (
    <span aria-hidden="true" className={`${className} shrink-0 rounded-full bg-violet-500/20 text-violet-200 font-bold uppercase flex items-center justify-center`}>
      {name.trim().charAt(0) || '?'}
    </span>
  );
}

interface VoterChipsProps {
  voters: PlayerBallot[];
  currentUserId?: string;
  onSelectPlayer?: (userId: string) => void;
  max?: number;
}

/** Names of the players who picked a nominee; each opens that player's ballot. */
export function VoterChips({ voters, currentUserId, onSelectPlayer, max = 8 }: VoterChipsProps) {
  const [expanded, setExpanded] = useState(false);
  if (voters.length === 0) return null;
  const shown = expanded ? voters : voters.slice(0, max);
  const hidden = voters.length - shown.length;

  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {shown.map((voter) => {
        const isMe = voter.userId === currentUserId;
        const label = isMe ? 'Você' : voter.displayName;
        const className = `inline-flex max-w-[11rem] items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] transition-colors ${
          isMe ? 'border-amber-500/40 bg-amber-500/10 text-amber-200' : 'border-slate-700 bg-slate-900 text-slate-300'
        }`;
        const content = <><PlayerAvatar name={voter.displayName} avatarUrl={voter.avatarUrl} /><span className="truncate">{label}</span></>;
        return onSelectPlayer ? (
          <button
            key={voter.userId}
            type="button"
            onClick={() => onSelectPlayer(voter.userId)}
            title={`Ver as escolhas de ${voter.displayName}`}
            className={`${className} cursor-pointer hover:border-violet-400 hover:text-white`}
          >
            {content}
          </button>
        ) : (
          <span key={voter.userId} className={className} title={voter.displayName}>{content}</span>
        );
      })}
      {(hidden > 0 || expanded) && voters.length > max && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="rounded-full border border-slate-800 px-2 py-0.5 text-[11px] text-violet-300 hover:border-violet-400 cursor-pointer"
        >
          {expanded ? 'Mostrar menos' : `+${hidden} ${hidden === 1 ? 'pessoa' : 'pessoas'}`}
        </button>
      )}
    </div>
  );
}
