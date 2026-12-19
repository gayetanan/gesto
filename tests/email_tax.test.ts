import { describe, it, expect } from "vitest";
import { parseStored, publicConfig, fromHeader, EmailConfigInput } from "../src/lib/emailconfig";
import { ApprovalPolicy, needsApproval, APPROVAL_TYPES } from "../src/lib/approvalpolicy";
describe("email settings", () => {
  it("parses stored config defensively", () => {
    expect(parseStored(null).provider).toBe("env");
    const config = parseStored({ provider: "smtp", smtpHost: "smtp.x.com", smtpPort: 9999, secretEnc: "abc", fromEmail: "a@b.co" });
    expect(config.smtpPort).toBe(587); expect(config.provider).toBe("smtp"); expect(config.secretEnc).toBe("abc");
  });
  it("never exposes the secret", () => {
    const publicView = publicConfig(parseStored({ provider: "resend", secretEnc: "zzz" }));
    expect(publicView.hasSecret).toBe(true); expect(JSON.stringify(publicView)).not.toContain("zzz");
  });
  it("sanitises the From header", () => {
    expect(fromHeader('Ma "Biz"\r\nBcc: x', "a@b.co")).toBe('"Ma BizBcc: x" <a@b.co>'); expect(fromHeader("", "a@b.co")).toBe("a@b.co");
  });
  it("rejects unsafe ports and bad emails", () => {
    expect(EmailConfigInput.safeParse({ provider: "smtp", smtpPort: 22 }).success).toBe(false);
    expect(EmailConfigInput.safeParse({ provider: "smtp", fromEmail: "nope" }).success).toBe(false);
    expect(EmailConfigInput.safeParse({ provider: "smtp", smtpPort: "465", fromEmail: "a@b.co" }).success).toBe(true);
  });
});
describe("tax remittance approval", () => {
  it("is an approval type gated by financial corrections", () => {
    expect(APPROVAL_TYPES.TAX_REMITTANCE.perm).toBe("accounting:approve");
    const on = ApprovalPolicy.parse({ financialCorrections: true }), policy = ApprovalPolicy.parse({ financialCorrections: false });
    expect(needsApproval("TAX_REMITTANCE", on, 100, false)).toBe(true);
    expect(needsApproval("TAX_REMITTANCE", on, 100, true)).toBe(false);
    expect(needsApproval("TAX_REMITTANCE", policy, 100, false)).toBe(false);
  });
});
