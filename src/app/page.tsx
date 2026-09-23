import type { Metadata } from "next";
import { LibraryHome } from "@/components/library-home";

export const metadata: Metadata = {
  title: "Your library · Libris",
  description: "Browse and read EPUBs from your Cloud Storage library.",
};

export default function Home() {
  return <LibraryHome />;
}
