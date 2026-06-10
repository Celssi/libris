import type { Metadata } from "next";
import { LibraryHome } from "@/components/library-home";

export const metadata: Metadata = {
  title: "Your local library · Kirjasto",
  description: "Browse and read EPUBs from your local library folder.",
};

export default function Home() {
  return <LibraryHome />;
}
