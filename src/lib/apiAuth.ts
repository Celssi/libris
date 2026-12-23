import { copy } from "@/lib/copy";
import { ALLOWED_EMAILS } from "@/lib/firebase";
import { verifyIdToken } from "@/lib/firebase-admin";

export async function requireAllowedUser(request: Request) {
  const header = request.headers.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return {
      error: Response.json({ error: copy.api.signInRequired }, { status: 401 }),
    };
  }

  try {
    const decoded = await verifyIdToken(token);
    const email = (decoded.email ?? "").trim().toLowerCase();
    const allowed = ALLOWED_EMAILS.map((item) => item.trim().toLowerCase());
    if (!email || decoded.email_verified === false || !allowed.includes(email)) {
      return {
        error: Response.json({ error: copy.api.notAuthorized }, { status: 403 }),
      };
    }
    return { uid: decoded.uid, email };
  } catch {
    return {
      error: Response.json({ error: copy.api.invalidSession }, { status: 401 }),
    };
  }
}
