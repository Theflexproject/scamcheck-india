import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-center">
      <h1 className="text-xl font-bold text-gray-900">Page not found</h1>
      <p className="mt-1 text-sm text-gray-600">यह पृष्ठ नहीं मिला।</p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-700"
      >
        Back to ScamCheck / ScamCheck पर वापस
      </Link>
    </main>
  );
}
