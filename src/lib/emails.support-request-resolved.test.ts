import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildAdminSupportRequestResolvedHtml,
  buildPublicSupportRequestResolvedHtml,
  readSupportRequestResolvedMessage,
} from "./emails";
import { SUPPORT_REQUEST_RESOLVED_MESSAGE_MAX_LENGTH } from "./support-requests/resolved-email-message";

const portalTicket = {
  submitterEmail: "jane.parent@example.com",
  schoolName: "Rooted Meadows",
  topic: "bug",
};

function postWith(body: string | undefined) {
  return new Request("https://example.com/api", { method: "POST", body });
}

describe("support request resolved emails", () => {
  it("sends the standard line when there is no custom message", () => {
    const html = buildAdminSupportRequestResolvedHtml(portalTicket);
    assert.match(html, /we&#39;ve resolved it|we've resolved it/);
    assert.match(html, /Hi Jane,/);
  });

  it("puts the admin's message in place of the standard line, one paragraph per block", () => {
    const html = buildAdminSupportRequestResolvedHtml({
      ...portalTicket,
      message: "First paragraph.\nSame paragraph.\n\nSecond <b>paragraph</b>.",
    });
    assert.doesNotMatch(html, /We reviewed the support request/);
    assert.match(html, /First paragraph\.<br \/>Same paragraph\./);
    // Plain text: markup is escaped, never rendered.
    assert.match(html, /Second &lt;b&gt;paragraph&lt;\/b&gt;\./);
    assert.equal(html.match(/First paragraph|Second &lt;b&gt;/g)?.length, 2);
    // The greeting and the reply line stay.
    assert.match(html, /Hi Jane,/);
    assert.match(html, /reply to this email/);
  });

  it("supports the message on public tickets too", () => {
    const html = buildPublicSupportRequestResolvedHtml({
      name: "Sam Visitor",
      topic: "other",
      message: "All sorted now.",
    });
    assert.match(html, /All sorted now\./);
    assert.doesNotMatch(html, /We reviewed the support request/);
  });
});

describe("readSupportRequestResolvedMessage", () => {
  it("treats no body or a blank message as the standard email", async () => {
    assert.deepEqual(await readSupportRequestResolvedMessage(postWith(undefined)), { message: null });
    assert.deepEqual(
      await readSupportRequestResolvedMessage(postWith(JSON.stringify({ message: "   " }))),
      { message: null },
    );
    assert.deepEqual(
      await readSupportRequestResolvedMessage(postWith(JSON.stringify({ message: null }))),
      { message: null },
    );
  });

  it("returns the trimmed message", async () => {
    assert.deepEqual(
      await readSupportRequestResolvedMessage(postWith(JSON.stringify({ message: "  Fixed!\n" }))),
      { message: "Fixed!" },
    );
  });

  it("rejects bad bodies and over-long messages", async () => {
    assert.ok("error" in (await readSupportRequestResolvedMessage(postWith("{nope"))));
    assert.ok(
      "error" in (await readSupportRequestResolvedMessage(postWith(JSON.stringify({ message: 42 })))),
    );
    const tooLong = "a".repeat(SUPPORT_REQUEST_RESOLVED_MESSAGE_MAX_LENGTH + 1);
    assert.ok(
      "error" in (await readSupportRequestResolvedMessage(postWith(JSON.stringify({ message: tooLong })))),
    );
  });
});
