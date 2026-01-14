import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db, users } from "@/lib/db";
import { eq } from "drizzle-orm";
import { encrypt } from "@/lib/encryption";

const SESSION_COOKIE_NAME = "trading_session";
const SESSION_EXPIRY_DAYS = 30;

function getJweSecret(): Uint8Array {
  const secret = process.env.JWE_SECRET;
  if (!secret) {
    throw new Error("JWE_SECRET environment variable is not set");
  }
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  provider: string;
  externalId: string;
  username: string;
  email?: string;
  avatarUrl?: string;
  exp?: number;
}

export async function createSession(payload: Omit<SessionPayload, "exp">) {
  const secret = getJweSecret();
  const token = await new SignJWT(payload as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(`${SESSION_EXPIRY_DAYS}d`)
    .setIssuedAt()
    .sign(secret);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_EXPIRY_DAYS * 24 * 60 * 60,
    path: "/",
  });

  return token;
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  try {
    const secret = getJweSecret();
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function requireSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) {
    return null;
  }

  const user = await db.query.users.findFirst({
    where: eq(users.id, session.userId),
  });

  return user;
}

export async function createOrUpdateUser(params: {
  provider: "github" | "vercel";
  externalId: string;
  accessToken: string;
  refreshToken?: string;
  username: string;
  email?: string;
  avatarUrl?: string;
}) {
  const { provider, externalId, accessToken, refreshToken, username, email, avatarUrl } = params;
  const encryptedAccessToken = encrypt(accessToken);
  const encryptedRefreshToken = refreshToken ? encrypt(refreshToken) : null;

  // Check for existing user
  const existingUser = await db.query.users.findFirst({
    where: eq(users.externalId, externalId),
  });

  if (existingUser) {
    // Update existing user
    await db
      .update(users)
      .set({
        accessToken: encryptedAccessToken,
        refreshToken: encryptedRefreshToken,
        username,
        email,
        avatarUrl,
        lastLoginAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(users.id, existingUser.id));

    return existingUser;
  }

  // Create new user
  const userId = crypto.randomUUID();
  await db.insert(users).values({
    id: userId,
    provider,
    externalId,
    accessToken: encryptedAccessToken,
    refreshToken: encryptedRefreshToken,
    username,
    email,
    avatarUrl,
  });

  return {
    id: userId,
    provider,
    externalId,
    username,
    email,
    avatarUrl,
  };
}

export function getEnabledAuthProviders(): ("github" | "vercel")[] {
  const providers = process.env.NEXT_PUBLIC_AUTH_PROVIDERS || "github";
  return providers.split(",").map((p) => p.trim()) as ("github" | "vercel")[];
}
