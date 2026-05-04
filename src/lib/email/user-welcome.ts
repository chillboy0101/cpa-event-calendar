import { buildPasswordResetUrl } from "@/lib/email/password-reset";

type UserWelcomeEmailInput = {
  to: string;
  name: string;
  email: string;
  temporaryPassword: string;
  resetToken?: string;
  expiresAt?: string;
  managedAuth?: boolean;
};

export async function sendUserWelcomeEmail(
  input: UserWelcomeEmailInput,
): Promise<{ resetUrl: string; status: "sent" | "logged" }> {
  const resetUrl = input.resetToken ? buildPasswordResetUrl(input.resetToken) : "";
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const passwordInstruction = input.managedAuth
    ? "A secure password setup email has also been sent to you. Use that link to set your own password before entering the system."
    : `Sign in with the temporary password, then set your own password before entering the system.${
        resetUrl ? ` You can also set your password directly here: ${resetUrl}` : ""
      }`;

  if (!apiKey || !from) {
    console.info(
      `[CPA Event Calendar] New user credentials for ${input.to}: email=${input.email} temporaryPassword=${input.temporaryPassword}${
        resetUrl ? ` resetUrl=${resetUrl}` : " managedAuth=true"
      }`,
    );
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
      subject: "Your CPA Event Calendar account",
      text: [
        `Hello ${input.name},`,
        "",
        "Your CPA Event Calendar account has been created.",
        `Email: ${input.email}`,
        `Temporary password: ${input.temporaryPassword}`,
        "",
        passwordInstruction,
        input.expiresAt ? `This link expires at ${input.expiresAt}.` : "",
        "",
        "If you did not expect this account, contact the CPA calendar administrator.",
      ]
        .filter(Boolean)
        .join("\n"),
      html: `
        <p>Hello ${input.name},</p>
        <p>Your CPA Event Calendar account has been created.</p>
        <p><strong>Email:</strong> ${input.email}</p>
        <p><strong>Temporary password:</strong> ${input.temporaryPassword}</p>
        <p>${passwordInstruction}</p>
        ${resetUrl ? `<p><a href="${resetUrl}">Set your password now</a></p>` : ""}
        ${input.expiresAt ? `<p>This link expires at ${input.expiresAt}.</p>` : ""}
        <p>If you did not expect this account, contact the CPA calendar administrator.</p>
      `,
    }),
  });

  if (!response.ok) {
    throw new Error("New user credentials email could not be sent.");
  }

  return { resetUrl, status: "sent" };
}
