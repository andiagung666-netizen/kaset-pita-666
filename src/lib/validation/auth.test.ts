import { describe, expect, it } from "vitest";
import { addressSchema, registerSchema } from "./auth";

describe("auth and address validation schemas", () => {
  it("rejects mismatched registration passwords", () => {
    const res = registerSchema.safeParse({
      fullName: "Deny",
      email: "deny@example.com",
      password: "Password123!",
      confirmPassword: "DifferentPassword",
    });
    expect(res.success).toBe(false);
  });

  it("normalizes country codes and rejects invalid ISO codes", () => {
    const valid = addressSchema.safeParse({
      recipientName: "Deny Alamsyah",
      phone: "+628123456789",
      addressLine1: "Jl. Kemang Raya No. 10",
      city: "Jakarta Selatan",
      stateProvince: "DKI Jakarta",
      postalCode: "12730",
      countryCode: "id",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.countryCode).toBe("ID");
    }

    const invalid = addressSchema.safeParse({
      recipientName: "Deny Alamsyah",
      phone: "+628123456789",
      addressLine1: "Jl. Kemang Raya No. 10",
      city: "Jakarta Selatan",
      stateProvince: "DKI Jakarta",
      postalCode: "12730",
      countryCode: "INDONESIA",
    });
    expect(invalid.success).toBe(false);
  });
});
