import { describe, expect, test } from "vitest";
import { internal } from "../convex/_generated/api";
import {
  buildGoogleProfile,
  splitGoogleAccountProfile
} from "../convex/model/auth/google";
import {
  buildPasswordProfile,
  validatePasswordRequirements
} from "../convex/model/auth/password";
import { ERROR_CODES, isAppErrorWithCode } from "../convex/lib/errors";
import { expectAppErrorCode, makeTest } from "./helpers";

describe("buildPasswordProfile", () => {
  test("normalizes signup profile fields", () => {
    const profile = buildPasswordProfile({
      email: "  JANE@EXAMPLE.COM  ",
      firstName: " Jane ",
      lastName: " Doe ",
      flow: "signUp",
    });

    expect(profile).toEqual({
      email: "jane@example.com",
      firstName: "Jane",
      lastName: "Doe",
      name: "Jane Doe",
    });
  });
});

describe("buildGoogleProfile", () => {
  test("maps google profile fields into the users schema shape", () => {
    const profile = buildGoogleProfile({
      aud: "audience",
      azp: "client",
      email: "  JANE@EXAMPLE.COM  ",
      email_verified: true,
      exp: 0,
      family_name: " Doe ",
      given_name: " Jane ",
      iat: 0,
      iss: "https://accounts.google.com",
      name: "Jane Doe",
      picture: " https://example.com/avatar.png ",
      sub: "google-user-1",
    });

    expect(profile).toEqual({
      id: "google-user-1",
      email: "jane@example.com",
      emailVerified: true,
      firstName: "Jane",
      lastName: "Doe",
      name: "Jane Doe",
      pictureUrl: "https://example.com/avatar.png",
    });
  });

  test("separates provider account id from the users-table profile payload", () => {
    const googleProfile = buildGoogleProfile({
      aud: "audience",
      azp: "client",
      email: "  JANE@EXAMPLE.COM  ",
      email_verified: true,
      exp: 0,
      family_name: " Doe ",
      given_name: " Jane ",
      iat: 0,
      iss: "https://accounts.google.com",
      name: "Jane Doe",
      picture: " https://example.com/avatar.png ",
      sub: "google-user-1",
    });

    expect(splitGoogleAccountProfile(googleProfile)).toEqual({
      accountId: "google-user-1",
      pictureUrl: "https://example.com/avatar.png",
      userProfile: {
        email: "jane@example.com",
        emailVerified: true,
        firstName: "Jane",
        lastName: "Doe",
        name: "Jane Doe",
      },
    });
  });
});

describe("validatePasswordRequirements", () => {
  test("throws AppError(PASSWORD_TOO_SHORT) when the password is shorter than 8 characters", () => {
    try {
      validatePasswordRequirements("short7");
      throw new Error("expected validatePasswordRequirements to throw");
    } catch (error) {
      expect(
        isAppErrorWithCode(error, ERROR_CODES.PASSWORD_TOO_SHORT),
      ).toBe(true);
    }
  });

  test("accepts a password with at least 8 characters", () => {
    expect(() => validatePasswordRequirements("longenough")).not.toThrow();
  });
});

describe("recycleUnverifiedPasswordSignup", () => {
  test("rejects signup when the password account already belongs to a verified user", async () => {
    const t = makeTest();
    await t.run(async (ctx) => {
      const userId = await ctx.db.insert("users", {
        email: "jane@example.com",
        emailVerificationTime: Date.now(),
      });
      await ctx.db.insert("authAccounts", {
        userId,
        provider: "password",
        providerAccountId: "jane@example.com",
        emailVerified: "jane@example.com",
      });
    });

    try {
      await t.mutation(
        internal.internal.auth.recycleUnverifiedPasswordSignup,
        {
          email: "jane@example.com",
        },
      );
      throw new Error("expected duplicate signup to be rejected");
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.ACCOUNT_ALREADY_EXISTS);
    }
  });
});
