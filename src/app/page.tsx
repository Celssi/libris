import type { Metadata } from "next";
import { LibraryHome } from "@/components/library-home";
import { copy } from "@/lib/copy";

export const metadata: Metadata = {
  title: copy.meta.homeTitle,
  description: copy.meta.homeDescription,
};

export default function Home() {
  return <LibraryHome />;
}
