import { notFound } from "next/navigation";
import Cases from "./Cases";

/** A test page. It only exists in builds made for the browser tests. */
export default function Page() {
  if (!process.env.NEXT_PUBLIC_STRESS) notFound();
  return <Cases />;
}
