import type { OutboundEmailDiscordMeta } from "@/lib/discord";
import { isOutboundEmailDisabled } from "@/lib/outbound-email";
import { isZohoConfigured, sendZohoEmail } from "@/lib/zoho";

export async function ensureZohoConfigured(channel: string): Promise<void> {
  if (!(await isZohoConfigured())) {
    throw new Error(`${channel}: Zoho outbound email is not configured`);
  }
}

export async function deliverZohoEmail(input: {
  channel: string;
  toAddress: string;
  subject: string;
  content: string;
  discord: OutboundEmailDiscordMeta;
  sendClass?: import("@/lib/outbound-email-unsubscribe").OutboundEmailSendClass;
}): Promise<void> {
  // With outbound email turned off (E2E, integration tests), sendZohoEmail skips the
  // send and reports success. Checking the Zoho config first would turn that skip into
  // a "not configured" failure, which callers log as an operational error.
  if (!isOutboundEmailDisabled()) {
    await ensureZohoConfigured(input.channel);
  }

  const result = await sendZohoEmail({
    toAddress: input.toAddress,
    subject: input.subject,
    content: input.content,
    sendClass: input.sendClass,
    discord: {
      ...input.discord,
      channel: input.discord.channel || input.channel,
    },
  });

  if (!result.success) {
    throw new Error(
      `${input.channel} email failed: ${result.error ?? "unknown error"}`,
    );
  }
}
