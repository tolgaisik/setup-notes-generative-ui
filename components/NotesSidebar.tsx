"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

type Note = {
  id: number;
  prompt: string;
  followUp: string;
};

const NOTES: Note[] = [
  {
    id: 1,
    prompt: "help me split a dinner bill with tip between friends",
    followUp: "What if one friend didn't order drinks and should pay less?",
  },
  {
    id: 2,
    prompt: "packing list for a 5-day beach trip",
    followUp: "Can you add a section for kids and keep it simple?",
  },
  {
    id: 3,
    prompt: "easy chicken pasta recipe for tonight",
    followUp: "How can I make this vegetarian instead?",
  },
  {
    id: 4,
    prompt: "compare Sony vs Bose noise cancelling headphones",
    followUp: "Are there cheaper options that are still worth buying?",
  },
  {
    id: 5,
    prompt: "help me plan a weekend road trip",
    followUp: "What changes if it's actually just for 2 people instead?",
  },
];

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the execCommand fallback below.
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "0";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

function CopyIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
    >
      <rect
        x="9"
        y="9"
        width="11"
        height="11"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M5 15H4.6A1.6 1.6 0 0 1 3 13.4V5.6A1.6 1.6 0 0 1 4.6 4h7.8A1.6 1.6 0 0 1 14 5.6V6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
    >
      <path
        d="m5 12.5 4.5 4.5L19 7.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function NotesIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
    >
      <path
        d="M9 6h11M9 12h11M9 18h11"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="4.5" cy="6" r="1" fill="currentColor" />
      <circle cx="4.5" cy="12" r="1" fill="currentColor" />
      <circle cx="4.5" cy="18" r="1" fill="currentColor" />
    </svg>
  );
}

function ChevronLeftIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
    >
      <path
        d="m14.5 6-6 6 6 6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  async function handleClick() {
    const ok = await copyTextToClipboard(text);
    if (!ok) {
      return;
    }
    setCopied(true);
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, 1500);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="grid h-6 w-6 shrink-0 place-items-center rounded-md border border-border/70 bg-transparent text-muted transition-colors hover:border-border hover:bg-surface-soft hover:text-foreground"
      aria-label={`Copy ${label}`}
      title={`Copy ${label}`}
    >
      {copied ? <CheckIcon className="h-3.5 w-3.5" /> : <CopyIcon className="h-3.5 w-3.5" />}
    </button>
  );
}

function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onStoreChange);
      return () => media.removeEventListener("change", onStoreChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export function NotesSidebar() {
  const isMobile = useMediaQuery("(max-width: 767px)");
  const [userOpen, setUserOpen] = useState<boolean | null>(null);
  const open = userOpen ?? !isMobile;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setUserOpen(true)}
        className="fixed top-[72px] left-3 z-[5] flex items-center gap-2 rounded-full border border-border bg-surface/90 px-3 py-2 text-[13px] text-foreground shadow-sm backdrop-blur-[12px] transition-colors hover:bg-surface-soft"
        aria-label="Show notes"
        title="Show notes"
      >
        <NotesIcon className="h-4 w-4 text-muted" />
        Notes
      </button>
    );
  }

  return (
    <aside
      className="fixed top-[72px] left-3 z-[5] flex max-h-[calc(100dvh-88px)] w-[min(84vw,320px)] flex-col overflow-hidden rounded-2xl border border-border bg-surface/95 shadow-[0_16px_48px_rgba(0,0,0,0.14)] backdrop-blur-[16px]"
      aria-label="Notes"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/70 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <NotesIcon className="h-4 w-4 text-muted" />
          <h2 className="text-[13px] font-medium tracking-tight text-foreground">
            Notes
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setUserOpen(false)}
          className="grid h-6 w-6 place-items-center rounded-md text-muted transition-colors hover:bg-surface-soft hover:text-foreground"
          aria-label="Hide notes"
          title="Hide notes"
        >
          <ChevronLeftIcon className="h-4 w-4" />
        </button>
      </div>

      <ol className="overflow-y-auto overscroll-contain">
        {NOTES.map((note) => (
          <li
            key={note.id}
            className="border-b border-border/50 px-3.5 py-3 last:border-b-0"
          >
            <div className="flex items-start gap-2">
              <span className="mt-px shrink-0 font-mono text-[11px] leading-[1.5] text-muted">
                {note.id}.
              </span>
              <p className="min-w-0 flex-1 text-[13px] leading-[1.45] text-foreground">
                {note.prompt}
              </p>
              <CopyButton
                text={`${note.id}. ${note.prompt}`}
                label={`note ${note.id}`}
              />
            </div>
            <div className="mt-2 flex items-start gap-2 pl-[18px]">
              <p className="min-w-0 flex-1 text-[12px] leading-[1.45] text-muted">
                <span className="font-medium text-foreground/75">Follow-up:</span>{" "}
                {note.followUp}
              </p>
              <CopyButton
                text={`Follow-up: ${note.followUp}`}
                label={`follow-up for note ${note.id}`}
              />
            </div>
          </li>
        ))}
      </ol>
    </aside>
  );
}
