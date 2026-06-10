import type { Metadata } from "next";
import { BookReader } from "@/components/book-reader";
import { getBookById } from "@/lib/db";
import { stripReadingOrderPrefix } from "@/lib/title";

type BookPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: BookPageProps): Promise<Metadata> {
  const { id } = await params;
  const book = getBookById(id);

  if (!book) {
    return {
      title: "Book not found · Kirjasto",
      description: "This book is not in your library.",
    };
  }

  const title = stripReadingOrderPrefix(book.title);
  return {
    title: `${title} · Kirjasto`,
    description: `Read ${title} by ${book.author} in your local EPUB library.`,
  };
}

export default async function BookPage({ params }: BookPageProps) {
  const { id } = await params;
  return <BookReader id={id} />;
}
