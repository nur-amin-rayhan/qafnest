"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[QafNest Guest GlobalError]", error?.message, error?.digest);
  }, [error]);

  return (
    <html lang="ar" dir="rtl">
      <head>
        <title>QafNest</title>
      </head>
      <body className="min-h-screen flex items-center justify-center bg-[#06060B] text-white px-6">
        <main className="max-w-md text-center space-y-4">
          <h1 className="text-2xl font-bold">Something went wrong</h1>
          <p className="text-sm text-slate-400">
            Please try refreshing the page or returning to the homepage.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => reset()}
              className="px-5 py-2.5 rounded-xl bg-[#4F2396] text-white text-sm font-semibold hover:bg-[#3f1a7a] transition cursor-pointer"
            >
              Try again
            </button>
            <a
              href="/"
              className="px-5 py-2.5 rounded-xl border border-slate-700 text-sm font-semibold text-slate-200 hover:bg-slate-800 transition"
            >
              Go home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
