export function SignOutButton({ email }: { email?: string | null }) {
  return (
    <form action="/auth/signout" method="post" className="flex flex-col gap-2">
      {email && <p className="truncate px-3 text-xs text-ink-muted">{email}</p>}
      <button
        type="submit"
        className="flex min-h-touch w-full items-center gap-2 rounded-lg px-3 text-sm font-medium text-ink-muted hover:bg-slate-100"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="m16 17 5-5-5-5M21 12H9" />
        </svg>
        Sair
      </button>
    </form>
  );
}
