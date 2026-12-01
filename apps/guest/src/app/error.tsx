"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GuestError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[QafNest Guest ErrorBoundary]", error?.message, error?.digest);
  }, [error]);

  return (
    <main className="min-h-[60vh] flex flex-col items-center justify-center px-6 py-16 text-center">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
        Something went wrong
      </h1>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 max-w-md">
        Please try refreshing the page or return to the homepage.
      </p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="px-5 py-2.5 rounded-xl bg-[#4F2396] text-white text-sm font-semibold hover:bg-[#3f1a7a] transition cursor-pointer"
        >
          Try again
        </button>
        <Link
          href="/"
          className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
        >
          Go home
        </Link>
      </div>
    </main>
  );
}
