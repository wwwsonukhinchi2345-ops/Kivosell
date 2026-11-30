interface SignupHeaderProps {
  onForgotLoginClick: () => void;
  onSignInClick: () => void;
}

export function SignupHeader({
  onForgotLoginClick,
  onSignInClick,
}: SignupHeaderProps) {
  return (
    <header className="pt-safe w-full">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 pt-4 pb-2 sm:px-8 sm:pt-7">
        {/* Top Left: Forgot Login */}
        <button
          type="button"
          onClick={onForgotLoginClick}
          className="inline-flex min-h-[44px] items-center text-[13px] sm:text-sm font-medium text-slate-400 transition-colors duration-150 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 focus-visible:rounded-lg whitespace-nowrap shrink-0"
        >
          Forgot Login
        </button>

        {/* Top Right: Existing User? Sign In */}
        <button
          type="button"
          onClick={onSignInClick}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] sm:text-sm font-medium text-slate-400 transition-colors duration-150 hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 focus-visible:rounded-lg whitespace-nowrap shrink-0"
        >
          <span>Existing User?</span>
          <span className="font-semibold text-cyan-400 transition-colors hover:text-cyan-300">
            Sign In
          </span>
        </button>
      </div>
    </header>
  );
}
