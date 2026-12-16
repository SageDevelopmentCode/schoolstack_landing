import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  composeEmail,
  emailCta,
  emailDetailCard,
  emailHeading,
  emailDigestActivityCard,
  emailDigestSectionHeader,
} from "./email-layout";
import { PRODUCTION_SITE_URL } from "./site";

describe("Garden email layout", () => {
  it("draws digest sections as pastel strips and activity cards as ink-bordered cards", () => {
    const section = emailDigestSectionHeader("Calendar");
    const card = emailDigestActivityCard({
      title: "Harvest festival <planning> meeting",
      actionLabel: "Added",
      details: ["Saturday, September 27, 2026"],
      actorName: "Ms. Taylor Reyes",
      occurredAtLabel: "Yesterday at 3:15 PM",
    });

    assert.match(section, /bgcolor="#FFE58A"/);
    assert.match(section, />Calendar</);
    assert.match(card, /border:2px solid #2B241D/);
    assert.match(card, /Harvest festival &lt;planning&gt; meeting/);
    assert.match(card, /By Ms\. Taylor Reyes · Yesterday at 3:15 PM/);
  });

  it("composes a light-only cream email with no dark-mode overrides", () => {
    const html = composeEmail({
      preheader: "Committee activity update",
      contentHtml: `${emailDigestSectionHeader("Members")}${emailCta({
        label: "Open committee",
        href: "https://example.com/a?b=1&c=2",
      })}`,
    });

    assert.match(html, /bgcolor="#F7F1E7"/);
    assert.match(html, /<meta name="color-scheme" content="light">/);
    assert.doesNotMatch(html, /prefers-color-scheme: dark/);
    assert.doesNotMatch(html, /box-shadow/);
    // The clay button sits in a bgcolor cell so Outlook draws it; the href is escaped.
    assert.match(html, /bgcolor="#A05C45"/);
    assert.match(html, /href="https:\/\/example\.com\/a\?b=1&amp;c=2"/);
  });

  it("keeps MudKitchen's phone and inbox out of the footer unless asked", () => {
    const school = composeEmail({ preheader: "x", contentHtml: "<p>Body</p>" });
    const prospect = composeEmail({ preheader: "x", contentHtml: "<p>Body</p>", footer: "contact" });
    assert.doesNotMatch(school, /mailto:/);
    assert.match(prospect, /mailto:/);
  });

  it("puts the heading accent phrase in clay after a space", () => {
    const html = emailHeading("You're all set,", "Jane");
    assert.match(html, /You're all set, <span style="color:#A05C45;">Jane<\/span>/);
  });
});

describe("emailDetailCard", () => {
  it("renders valueHtml without escaping links while escaping labels", () => {
    const html = emailDetailCard([
      {
        label: "Location<script>",
        value: "plain fallback",
        valueHtml:
          '<a href="https://www.google.com/maps/search/?api=1&query=test">Google Maps</a>',
      },
    ]);
    assert.match(html, /Location&lt;script&gt;/);
    assert.match(html, /href="https:\/\/www\.google\.com\/maps/);
    assert.doesNotMatch(html, /plain fallback/);
  });

  it("escapes plain value when valueHtml is omitted", () => {
    const html = emailDetailCard([{ label: "Note", value: "A & B" }]);
    assert.match(html, /A &amp; B/);
  });
});

describe("composeEmail siteUrl", () => {
  it("uses an explicit siteUrl for logo and footer links", () => {
    const customBase = "https://preview.example.com";
    const html = composeEmail({
      preheader: "Test",
      contentHtml: "<p>Body</p>",
      siteUrl: customBase,
    });

    assert.match(html, new RegExp(`src="${customBase}/images/Logo.png"`));
    assert.match(html, new RegExp(`href="${customBase}"`));
    assert.match(html, />preview\.example\.com</);
    assert.doesNotMatch(html, /trymudkitchen\.com/);
  });

  it("defaults to production logo when env is localhost and siteUrl omitted", () => {
    const previous = process.env.NEXT_PUBLIC_SITE_URL;
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    try {
      const html = composeEmail({
        preheader: "Test",
        contentHtml: "<p>Body</p>",
      });
      assert.match(
        html,
        new RegExp(`src="${PRODUCTION_SITE_URL}/images/Logo.png"`),
      );
      assert.doesNotMatch(html, /localhost/);
    } finally {
      if (previous === undefined) {
        delete process.env.NEXT_PUBLIC_SITE_URL;
      } else {
        process.env.NEXT_PUBLIC_SITE_URL = previous;
      }
    }
  });

  it("defaults header links to production when siteUrl is omitted", () => {
    const html = composeEmail({
      preheader: "Test",
      contentHtml: "<p>Body</p>",
      siteUrl: PRODUCTION_SITE_URL,
    });

    assert.match(
      html,
      new RegExp(`src="${PRODUCTION_SITE_URL}/images/Logo.png"`),
    );
  });
});
