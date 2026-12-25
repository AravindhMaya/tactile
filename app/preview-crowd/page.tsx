import type { Metadata } from "next";
import Demo from "./Demo";

export const metadata: Metadata = { title: "Handoff with seven helpers", robots: { index: false } };

export default function Page() {
  return <Demo />;
}
