"use client";

/**
 * Global error boundary — any uncaught render/runtime error degrades to this
 * instead of a blank screen or crash. Bilingual, with a retry.
 */
import { useEffect } from "react";
import Link from "next/link";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Surfaced to the browser console; server errors are captured server-side.
    console.error("[ui] render error:", error.message);
  }, [error]);

  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-center">
      <h1 className="text-xl font-bold text-gray-900">Something went wrong</h1>
      <p className="mt-1 text-sm text-gray-600">कुछ गड़बड़ हो गई। कृपया पुनः प्रयास करें।</p>
      <p className="mt-2 text-sm text-gray-600">
        Please try again. If it keeps happening, come back in a little while.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="min-h-11 rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-700"
        >
          Try again / पुनः प्रयास करें
        </button>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-800"
        >
          Home
        </Link>
      </div>
    </main>
  );
}
