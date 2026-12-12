import "server-only";
import { headers } from "next/headers";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { getDb } from "@/db";
import * as schema from "@/db/schema";
import { getAdminEmail, sendOtpEmail } from "@/lib/email";

function createAuth() {
  const adminEmail = getAdminEmail();

  const trustedOrigins = [
    "http://localhost:3099",
    "http://localhost:3000",
    "https://redesign-one-xi.vercel.app",
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.VERCEL_BRANCH_URL
      ? `https://${process.env.VERCEL_BRANCH_URL}`
      : undefined,
  ].filter((origin): origin is string => Boolean(origin));

  return betterAuth({
    appName: "Aakash Portfolio Admin",
    baseURL:
      process.env.BETTER_AUTH_URL ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3099"),
    trustedOrigins,
    secret:
      process.env.BETTER_AUTH_SECRET ||
      "dev-fallback-secret-change-me-in-production-32chars",
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema,
    }),
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
    },
    databaseHooks: {
      user: {
        create: {
          before: async (userData) => {
            if (userData.email.trim().toLowerCase() !== adminEmail) {
              throw new Error(
                "Sign-ups are restricted to the portfolio owner account."
              );
            }
            return { data: userData };
          },
        },
      },
    },
    plugins: [
      twoFactor({
        issuer: "Aakash Portfolio",
        skipVerificationOnEnable: true,
        otpOptions: {
          async sendOTP({ user, otp }) {
            await sendOtpEmail(user.email, otp);
          },
        },
      }),
      nextCookies(),
    ],
  });
}

let cachedAuth: ReturnType<typeof createAuth> | null = null;

export function getAuth() {
  if (!cachedAuth) {
    cachedAuth = createAuth();
  }
  return cachedAuth;
}

/**
 * Verifies the current request has an authenticated session belonging strictly
 * to the single portfolio owner email.
 */
export async function getAdminSession() {
  try {
    const auth = getAuth();
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.email) return null;
    if (session.user.email.trim().toLowerCase() !== getAdminEmail()) {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}
