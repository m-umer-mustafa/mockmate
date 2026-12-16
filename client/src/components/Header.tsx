import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import AiKeyMenu from "./AiKeyMenu";

export default function Header({ right }: { right?: ReactNode }) {
  return (
    <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-4 sm:px-6 sm:py-5">
      <Link to="/" className="flex items-center gap-2.5">
        <span className="relative h-8 w-8 rounded-full" style={{ background: "radial-gradient(circle at 35% 30%, #f1eeff, #8b7bff 45%, #3b23d6)" }}>
          <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-lime ring-2 ring-mist" />
        </span>
        <span className="font-display text-xl font-bold tracking-tight">MockMate</span>
      </Link>
      <div className="flex min-w-0 flex-wrap items-center justify-end gap-x-4 gap-y-2 text-sm text-muted">
        <AiKeyMenu />
        {right}
      </div>
    </header>
  );
}
