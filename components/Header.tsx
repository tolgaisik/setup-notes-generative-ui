"use client";

type HeaderProps = {
  onStartOver: () => void;
  showStartOver?: boolean;
};

export function Header({ onStartOver, showStartOver = true }: HeaderProps) {
  return (
    <header className="fixed inset-x-0 top-0 z-[7] flex items-center justify-between px-5 py-4">
      <h1 className="text-[15px] font-medium tracking-tight text-foreground">
        Setup Notes
      </h1>
      {showStartOver && (
        <button
          type="button"
          onClick={onStartOver}
          className="flex items-center gap-2 rounded-full border border-border bg-surface/90 px-4 py-2 text-[13px] text-foreground shadow-sm backdrop-blur-[12px] transition-colors hover:bg-surface-soft"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            className="h-4 w-4"
          >
            <path
              d="M3 12a9 9 0 1 0 3-6.7M3 4v4h4"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Start over
        </button>
      )}
    </header>
  );
}
