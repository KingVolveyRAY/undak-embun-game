import { describe, expect, it } from "vitest";
import {
  hashPin,
  normalizeFarmerName,
  signSessionToken,
  verifyPin,
  verifySessionToken,
} from "@/lib/auth";

describe("Farmer PIN & Signed Session Auth", () => {
  it("hashes and verifies 4-digit PIN securely", () => {
    const { hash, salt } = hashPin("4829");
    expect(hash).not.toBe("4829");
    expect(verifyPin("4829", hash, salt)).toBe(true);
    expect(verifyPin("0000", hash, salt)).toBe(false);
  });

  it("signs and verifies farmer session tokens while rejecting tampering", () => {
    const token = signSessionToken("frm_1234567890abcdef");
    expect(verifySessionToken(token)).toBe("frm_1234567890abcdef");
    expect(verifySessionToken(`${token}a`)).toBeNull();
    expect(verifySessionToken("invalid")).toBeNull();
    expect(verifySessionToken(undefined)).toBeNull();
  });

  it("normalizes farmer names consistently", () => {
    expect(normalizeFarmerName("  Raka   Sawah  ")).toBe("raka sawah");
  });
});
