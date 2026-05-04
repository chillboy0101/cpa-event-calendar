import { appUrl } from "@/lib/email/urls";

type PasswordResetEmailInput = {
  to: string;
  name: string;
  token: string;
  expiresAt: string;
};

export function buildPasswordResetUrl(token: string): string {
  return `${appUrl()}/reset-password?token=${encodeURIComponent(token)}`;
}

export async function sendPasswordResetEmail(input: PasswordResetEmailInput): Promise<{ resetUrl: string; status: "sent" | "logged" }> {
  const resetUrl = buildPasswordResetUrl(input.token);
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    console.info(`[CPA Event Calendar] Password reset email for ${input.to}: ${resetUrl}`);
    return { resetUrl, status: "logged" };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: input.to,
      subject: "Reset your CPA Event Calendar password",
      text: [
        `Hello ${input.name},`,
        "",
        "A password reset was requested for your CPA Event Calendar account.",
        `Use this secure link to set a new password: ${resetUrl}`,
        `This link expires at ${input.expiresAt}.`,
        "",
        "If you did not expect this email, contact the CPA calendar administrator.",
      ].join("\n"),
      html: `
        <p>Hello ${input.name},</p>
        <p>A password reset was requested for your CPA Event Calendar account.</p>
        <p><a href="${resetUrl}">Set a new password</a></p>
        <p>This link expires at ${input.expiresAt}.</p>
        <p>If you did not expect this email, contact the CPA calendar administrator.</p>
      `,
    }),
  });

  if (!response.ok) {
    throw new Error("Password reset email could not be sent.");
  }

  return { resetUrl, status: "sent" };
}
