"use client";

/**
 * Data-principal rights UI (shown to signed-in users): access (view my data),
 * correction (display name), and erasure. Calls the /api/privacy/* endpoints.
 */
import { useState } from "react";
import { getStrings, type Locale } from "@/lib/i18n";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function PrivacyControls({ locale }: { locale: Locale }) {
  const d = getStrings(locale).dpdp;
  const [data, setData] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  async function viewData() {
    setData("…");
    const res = await fetch("/api/privacy/data");
    setData(JSON.stringify(await res.json(), null, 2));
  }

  async function save() {
    setSaved(false);
    const res = await fetch("/api/privacy/correct", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName: name }),
    });
    if (res.ok) {
      setSaved(true);
      setEditing(false);
    }
  }

  async function erase() {
    if (!window.confirm(d.rightsEraseConfirm)) return;
    const res = await fetch("/api/privacy/erase", { method: "POST" });
    if (res.ok) {
      await createSupabaseBrowserClient().auth.signOut();
      window.alert(d.erased);
      window.location.reload();
    }
  }

  return (
    <div className="mt-4 border-t border-gray-200 pt-4">
      <h3 className="text-sm font-semibold text-gray-900">{d.rightsTitle}</h3>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={viewData} className="min-h-10 rounded-lg border border-gray-300 px-3 py-2 text-sm">
          {d.rightsView}
        </button>
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="min-h-10 rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          {d.rightsCorrect}
        </button>
        <button
          type="button"
          onClick={erase}
          className="min-h-10 rounded-lg border border-red-400 px-3 py-2 text-sm font-medium text-red-700"
        >
          {d.rightsErase}
        </button>
      </div>

      {editing && (
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={d.displayNameLabel}
            aria-label={d.displayNameLabel}
            className="min-w-0 flex-1 rounded-lg border border-gray-300 p-2.5 text-sm"
          />
          <button type="button" onClick={save} className="min-h-10 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white">
            {d.save}
          </button>
        </div>
      )}
      {saved && <p className="mt-2 text-sm font-medium text-green-800">{d.saved}</p>}

      {data && (
        <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap rounded-md bg-gray-50 p-3 text-xs text-gray-700">
          {data}
        </pre>
      )}
    </div>
  );
}
