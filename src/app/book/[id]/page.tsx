import type { Metadata } from "next";
import { BookReader } from "@/components/book-reader";

type BookPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Reader · Libris",
    description: "Read an EPUB from your library.",
  };
}

export default async function BookPage({ params }: BookPageProps) {
  const { id } = await params;
  return <BookReader id={id} />;
}
