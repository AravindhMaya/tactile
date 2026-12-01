import type { Metadata } from "next";
import BenchList from "@/components/BenchList";

export const metadata: Metadata = { title: "Bench" };

export default function BenchPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight text-tactile-ink">Bench</h1>
      <p className="mt-2 max-w-2xl text-tactile-muted">
        A canvas for arranging blocks side by side. For now it only remembers what you add, in this browser.
      </p>
      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div
          className="grid min-h-[420px] place-items-center rounded-3xl border border-dashed border-tactile-line bg-tactile-bg"
          style={{
            backgroundImage: "radial-gradient(var(--tactile-line) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        >
          <div className="rounded-2xl bg-tactile-page px-6 py-5 text-center shadow-sm">
            <p className="text-lg font-semibold text-tactile-ink">Coming soon</p>
            <p className="mt-1 text-sm text-tactile-muted">Drag blocks onto the canvas and compose them.</p>
          </div>
        </div>
        <BenchList />
      </div>
    </div>
  );
}
