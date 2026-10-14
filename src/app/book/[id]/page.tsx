import type { Metadata } from "next";
import { BookReader } from "@/components/book-reader";
import { ErrorBoundary } from "@/components/error-boundary";
import { copy } from "@/lib/copy";

type BookPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: copy.meta.readerTitle,
    description: copy.meta.readerDescription,
  };
}

export default async function BookPage({ params }: BookPageProps) {
  const { id } = await params;
  return (
    <ErrorBoundary>
      <BookReader id={id} />
    </ErrorBoundary>
  );
}
