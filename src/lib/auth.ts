import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE } from "@/lib/session";

export { SESSION_COOKIE } from "@/lib/session";

export interface SessionPayload {
  sub: string;
  name: string;
  email: string;
  role: string;
}

function secretKey(): Uint8Array {
  return new TextEncoder().encode(
    process.env.AUTH_SECRET || "dev-secret-change-me-in-production"
  );
}

export async function createSession(staff: {
  id: number;
  name: string;
  email: string;
  role: string;
}): Promise<void> {
  const token = await new SignJWT({ name: staff.name, email: staff.email, role: staff.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(staff.id))
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey());

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function login(
  email: string,
  password: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const staff = await prisma.staff.findUnique({
    where: { email: email.trim().toLowerCase() },
  });
  if (!staff || !staff.passwordHash || !staff.active) {
    return { ok: false, error: "Invalid email or password." };
  }
  const valid = await bcrypt.compare(password, staff.passwordHash);
  if (!valid) return { ok: false, error: "Invalid email or password." };

  await createSession({
    id: staff.id,
    name: staff.name,
    email: staff.email ?? "",
    role: staff.role,
  });
  return { ok: true };
}

/** Fetch the currently logged-in staff member (or null). */
export async function getCurrentStaff() {
  const session = await getSession();
  if (!session) return null;
  return prisma.staff.findUnique({ where: { id: Number(session.sub) } });
}
