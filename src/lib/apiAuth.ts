import { ALLOWED_EMAILS } from "@/lib/firebase";
import { verifyIdToken } from "@/lib/firebase-admin";

export async function requireAllowedUser(request: Request) {
  const header = request.headers.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return {
      error: Response.json({ error: "Sign-in required." }, { status: 401 }),
    };
  }

  try {
    const decoded = await verifyIdToken(token);
    const email = decoded.email ?? "";
    if (!email || !ALLOWED_EMAILS.includes(email)) {
      return {
        error: Response.json({ error: "Not authorized." }, { status: 403 }),
      };
    }
    return { uid: decoded.uid, email };
  } catch {
    return {
      error: Response.json({ error: "Invalid session." }, { status: 401 }),
    };
  }
}
