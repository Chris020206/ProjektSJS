import type { Metadata } from "next";
import { App } from "@/components/App";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: `Chatt, jobb och CV – ${SITE_NAME}` };

export default function Page() {
  return <App />;
}
