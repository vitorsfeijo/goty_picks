import { useEffect, useRef, useState, type FormEvent } from 'react';
import { LogIn, LogOut, Mail, X, Loader2, CircleCheck } from 'lucide-react';
import type { OAuthProvider } from '../hooks/useAuth';

interface AuthButtonProps {
  configured: boolean;
  loading: boolean;
  email?: string;
  displayName?: string;
  onSendMagicLink: (email: string) => Promise<{ error?: string }>;
  onSignInWithOAuth: (provider: OAuthProvider) => Promise<{ error?: string }>;
  onSignOut: () => Promise<void>;
}

type LoginStatus = { kind: 'sent' | 'error'; text: string } | null;

function DiscordIcon({ className = 'w-5 h-5 shrink-0' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" className={className} fill="currentColor" aria-hidden="true">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

function GitHubIcon({ className = 'w-5 h-5 shrink-0' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" className={className} fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

export function AuthButton({ configured, loading, email, displayName, onSendMagicLink, onSignInWithOAuth, onSignOut }: AuthButtonProps) {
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

  const handleOAuth = async (provider: OAuthProvider) => {
    setStatus(null);
    // On success the browser is redirected to the provider, so only errors come back here.
    const { error } = await onSignInWithOAuth(provider);
    if (error) setStatus({ kind: 'error', text: error });
  };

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
            Salve suas escolhas e acesse de qualquer dispositivo.
          </p>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => void handleOAuth('discord')}
              className="w-full flex items-center justify-center gap-2.5 rounded-lg bg-[#5865F2] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4752C4] transition-colors cursor-pointer"
            >
              <DiscordIcon />
              Continuar com Discord
            </button>
            <button
              type="button"
              onClick={() => void handleOAuth('github')}
              className="w-full flex items-center justify-center gap-2.5 rounded-lg border border-slate-700 bg-[#24292f] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#32383f] transition-colors cursor-pointer"
            >
              <GitHubIcon />
              Continuar com GitHub
            </button>
          </div>

          <div className="my-3 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-800" />
            <span className="text-[10px] uppercase tracking-wider text-slate-500">ou com e-mail, sem senha</span>
            <div className="h-px flex-1 bg-slate-800" />
          </div>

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
              <p className="text-[11px] text-slate-500">
                Abra o link neste mesmo navegador para levar as escolhas que você já fez para a sua conta.
              </p>
              {status?.kind === 'error' && <p className="text-xs text-rose-300">{status.text}</p>}
            </form>
          )}
        </div>
      )}
    </div>
  );
}
