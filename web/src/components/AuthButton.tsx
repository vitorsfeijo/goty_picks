import { useEffect, useRef, useState, type FormEvent } from 'react';
import { LogIn, LogOut, Mail, X, Loader2, CircleCheck } from 'lucide-react';

interface AuthButtonProps {
  configured: boolean;
  loading: boolean;
  email?: string;
  displayName?: string;
  onSendMagicLink: (email: string) => Promise<{ error?: string }>;
  onSignOut: () => Promise<void>;
}

type LoginStatus = { kind: 'sent' | 'error'; text: string } | null;

export function AuthButton({ configured, loading, email, displayName, onSendMagicLink, onSignOut }: AuthButtonProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState<LoginStatus>(null);
  const [submitting, setSubmitting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close the login panel on outside click or Escape. A fixed overlay would not
  // cover the page here: the navbar's backdrop blur confines fixed children.
  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  if (!configured) {
    return (
      <span
        className="hidden sm:inline-flex items-center rounded-lg border border-slate-800 px-3 py-1.5 text-xs text-slate-500"
        title="Login indisponível: Supabase não configurado"
      >
        Modo local
      </span>
    );
  }

  if (email) {
    const name = displayName || email.split('@')[0];
    return (
      <div className="flex items-center gap-2">
        <span
          className="hidden sm:inline-flex items-center gap-2 max-w-[12rem] rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300"
          title={email}
        >
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-[10px] font-bold uppercase">
            {name.charAt(0)}
          </span>
          <span className="truncate">{name}</span>
        </span>
        <button
          type="button"
          onClick={() => void onSignOut()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 px-2.5 py-1.5 text-xs text-slate-300 hover:border-rose-500/40 hover:text-rose-300 transition-colors cursor-pointer"
          title={`Sair de ${email}`}
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sair</span>
        </button>
      </div>
    );
  }

  const submitEmail = async (event: FormEvent) => {
    event.preventDefault();
    const address = input.trim();
    setSubmitting(true);
    setStatus(null);
    const { error } = await onSendMagicLink(address);
    setStatus(error
      ? { kind: 'error', text: error }
      : { kind: 'sent', text: `Enviamos um link de acesso para ${address}. Confira sua caixa de entrada (e o spam).` });
    setSubmitting(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={loading}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => { setOpen((value) => !value); setStatus(null); }}
        className="inline-flex items-center gap-1.5 sm:gap-2 rounded-lg bg-amber-500 px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400 disabled:opacity-50 transition-colors cursor-pointer"
      >
        <LogIn className="w-4 h-4" />
        Entrar
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Entrar no GOTY Picks"
          className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-700 bg-slate-950 p-4 shadow-2xl"
        >
          <button
            type="button"
            aria-label="Fechar"
            onClick={() => setOpen(false)}
            className="absolute top-3 right-3 text-slate-500 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <p className="text-sm font-semibold text-slate-100">Entrar no GOTY Picks</p>
          <p className="mt-1 mb-3 pr-4 text-xs text-slate-400">
            Sem senha: enviamos um link de acesso para o seu e-mail. Assim suas escolhas ficam salvas em qualquer dispositivo.
          </p>

          {status?.kind === 'sent' ? (
            <div className="flex gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              <CircleCheck className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{status.text}</span>
            </div>
          ) : (
            <form onSubmit={submitEmail} className="space-y-2">
              <label htmlFor="login-email" className="sr-only">E-mail</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  id="login-email"
                  required
                  autoFocus
                  type="email"
                  autoComplete="email"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="voce@email.com"
                  className="w-full rounded-lg bg-slate-900 border border-slate-700 pl-9 pr-3 py-2.5 text-sm text-slate-100 outline-none focus:border-amber-400"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-3 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                Enviar link de acesso
              </button>
              {status?.kind === 'error' && <p className="text-xs text-rose-300">{status.text}</p>}
            </form>
          )}
        </div>
      )}
    </div>
  );
}
