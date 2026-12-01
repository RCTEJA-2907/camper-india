import "server-only";
import { authConfig, whatsappMode } from "./config";

/**
 * Sends a login code through the WhatsApp Business Cloud API using an approved
 * AUTHENTICATION template (body "{{1}} is your verification code." + a copy-code button).
 * In mock mode the code is only printed to the server log.
 */
export async function sendWhatsAppCode(phone: string, code: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const mode = whatsappMode();
  if (mode === "off") return { ok: false, error: "WhatsApp login isn't set up yet." };
  if (mode === "mock") {
    console.log(`[auth:mock] WhatsApp code for ${phone}: ${code}`);
    return { ok: true };
  }

  const { accessToken, phoneNumberId, template, language, apiVersion } = authConfig.whatsapp;
  const res = await fetch(`https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: phone.replace(/^\+/, ""),
      type: "template",
      template: {
        name: template,
        language: { code: language },
        components: [
          { type: "body", parameters: [{ type: "text", text: code }] },
          { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] },
        ],
      },
    }),
  }).catch((e: unknown) => ({ ok: false, status: 0, text: async () => String(e) }) as const);

  if (!res.ok) {
    console.error(`[auth] WhatsApp send failed (${res.status}): ${await res.text()}`);
    return { ok: false, error: "We couldn't send a WhatsApp message to that number. Check it has WhatsApp and try again." };
  }
  return { ok: true };
}
