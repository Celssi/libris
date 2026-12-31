import { contentTypeForFormat, extensionForFormat } from '@/lib/book-format';
import { requireAllowedUser } from '@/lib/apiAuth';
import { copy } from '@/lib/copy';
import { getBookById } from '@/lib/db';
import { openBookWebStream } from '@/lib/storage';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAllowedUser(request);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const book = await getBookById(id);

  if (!book) {
    return Response.json({ error: copy.api.bookNotFound }, { status: 404 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const shouldDownload = searchParams.get('download') === '1';
    const extension = extensionForFormat(book.format);
    return new Response(openBookWebStream(book.filePath), {
      headers: {
        'Content-Type': contentTypeForFormat(book.format),
        'Content-Disposition': `${shouldDownload ? 'attachment' : 'inline'}; filename="${encodeURIComponent(book.title)}${extension}"`,
      },
    });
  } catch {
    return Response.json({ error: copy.api.unableToReadBook }, { status: 500 });
  }
}
