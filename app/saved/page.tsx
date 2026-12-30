import type { Metadata } from "next";
import SavedList from "@/components/SavedList";

export const metadata: Metadata = { title: "Saved" };

export default function SavedPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight text-tactile-ink">Saved</h1>
      <p className="mt-2 text-tactile-muted">Your blocks and their settings, kept in this browser.</p>
      <SavedList />
    </div>
  );
}
