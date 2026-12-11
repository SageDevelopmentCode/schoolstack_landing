# Outreach reference

Everything the school-outreach-research skill writes from. The full playbook (with sources) is the
"MudKitchen Cold Outreach Playbook" doc: https://claude.ai/artifact/WD2mEghd6CUmHfLSixXDnq

## Signature and footer (added at send time, never write them into the body)

The body ends with "Julius". At send time the booking link goes right under it, then the legal footer:

```
Julius
Book a time with me          ← linked to https://trymudkitchen.com/get-started
--
Julius Cecilia · MudKitchen (trymudkitchen.com) · Sage Field, Round Rock, TX · {OUTREACH_POSTAL_ADDRESS}
If this isn't useful, reply "no thanks" and I won't email again.
```

## Who's writing

Julius Cecilia runs **Sage Field** with his fiancée **Sabrina**, Sage Field's co-founder: an outdoor-focused
private microschool in Round Rock, Texas (ages 4–11). Julius built MudKitchen (trymudkitchen.com) himself,
from the start, to run it (website, enrollment, tuition, parent portal, teacher and admin dashboards), and
it's a big part of how they grew. Now they offer it to other microschools. Emails are from Julius, a person,
not from "the MudKitchen team".

**The only personal details you may use** (Julius approved these, Dec 2026):
- Sabrina, his fiancée, is Sage Field's co-founder and runs it with him.
- Julius built MudKitchen himself.
- Sage Field is an outdoor microschool in Round Rock, Texas, for ages 4–11.
- Sage Field went from 0 to 35 students in under 3 months on MudKitchen.

Never invent a story, a feeling or a moment ("we did billing by hand our first summer", "I remember
how hard…"). A warm line built on a made-up detail costs more trust than it earns.

## When the school also gets a handwritten letter

Some plans have a `letter` (written by the `school-letter` skill). The letter is mailed first, and
/admin/research holds the first email until 5 business days after Julius logs the letter as mailed.
- The first email opens by mentioning the note in one plain clause ("I mailed you a handwritten note last
  week with a card for <school>…"). The validator checks for "note" or "letter".
- **The subject points at the letter, not a product topic**, so it reads as the next line of a
  conversation they've already started. 2–6 words; their first name or short school name is fine; no
  question mark, no "Re:". Vary them across schools. Good: "The note from Round Rock" (echoes the sticky
  note), "My letter to Bright Minds", "Angela, the card I mailed", "The card with the QR code". Never:
  "Payment plans at Bright Minds", "TEFA families at Athena", anything with MudKitchen, software, demo,
  tuition, billing or payment in it (the validator fails these for plans listed in
  `WARM_SEQUENCE_SLUGS` in `src/data/outreach/outreach-plans.test.ts`; add new letter plans there).
- Don't repeat the letter: no second founder hook, no "my fiancée and I". Keep the email's own angle
  (a snapshot detail or one real question) and its proof number.
- Re-contact plans still mention `priorContact.when` ("I first wrote about it in June").

## Proof points we can use

| Proof | Source | Notes |
| --- | --- | --- |
| Sage Field went from 0 to 35 students in under 3 months on MudKitchen | trymudkitchen.com/customers/sagefield (`src/components/customers/sagefield-garden/sagefield-copy.ts`) | Always safe to use |
| Rooted Meadows, a K–8 school in Rigby, Idaho, opened August 2026 on MudKitchen | Julius (customer, may be named) | Keep "opened on it this August" in `checkBeforeSending` until confirmed |

Never invent other customers, numbers or results.

## Voice rules

- Write like a short note to a founder you respect. Read it aloud; if you wouldn't say it, cut it.
- Open with one fact from **their own** site or a directory, with the detail that makes it real
  (a price, a program name, a step in how families join, a funding source).
- Say plainly why you're writing to *this* school.
- One number for proof (0 → 35 in under 3 months).
- **Name MudKitchen once in the first email**, as what Julius built and runs Sage Field on
  ("…0 to 35 students in under 3 months on MudKitchen, the system I built to run it").
  No link in the body: the footer carries trymudkitchen.com. The validator fails a first email without it.
- One small ask per email, and it's something they can answer by replying: permission ("Want me to send
  it?") or one easy question. Never ask for a meeting in the body. The "Book a time with me" link under
  the name is added at send time, so whoever wants a call has one; never write it into the body.
- First email 50–125 words (aim 60–90); follow-ups 25–90; social note under 200 characters.
- Subject: 2–6 words, honest, lowercase is fine. With a letter: about the letter (above). Without one:
  specific to them ("TEFA families at Athena").
- At most one link in the first email; prefer none.
- Greet "Hi {first name}," and sign "Julius". Contractions are good. No colons-into-feature-lists,
  no groups of three adjectives, no exclamation marks.

## Phrases that make it read as generated (the test rejects these)

quick question · I hope this finds you · hope you're well · worth a look · yours to keep · touch base ·
circle back · I came across · just following up · following up on my last email · did you get a chance ·
fellow founder · best-in-class · game-changer · take it to the next level · streamline · leverage ·
just checking in · bumping this · any thoughts · haven't heard back · per my last

The full list lives in `STOCK_PHRASES` in `src/lib/admin-crm/outreach-email.ts`.

## Sequence

| Step | Business day | Adds |
| --- | --- | --- |
| `first` | 0 | The researched fact + proof + permission ask (or one real question) |
| `follow-1` | 3 | The first email's question again, made tiny to answer, plus a 60-second Loom of *their* demo (`{loom link}`) |
| `social` | 5 | A hello on Instagram, Facebook or LinkedIn. No pitch (LinkedIn forbids promotional connection notes) |
| `follow-2` | 8 | Their snapshot, opening with something they already do well, "no reply needed" (`{snapshot link}`), plus Rooted Meadows or another fact from their site |
| `close` | 20 | A warm goodbye: something kind and specific to them, an offer to compare notes on running a small school ("no software talk"), the demo and snapshot stay up |

Any reply stops the sequence (the funnel does this automatically when the status moves to Replied).

## Follow-ups that get replies

The follow-ups are where founders decide whether a person is writing to them. Each one must make
replying easier, or make knowing us more appealing, than the email before it.

1. **Give before asking.** Every follow-up hands over something made for *them*: their demo video,
   their snapshot, an honest goodbye. Name what's in it in their words ("the curriculum fee on the
   checklist"), not ours.
2. **Make the reply tiny.** Bring the first email's question back once, with the answers already
   written out so a reply takes five seconds: "A one-word answer is plenty: a spreadsheet, QuickBooks,
   or mostly in your head?" Use their real options (their payment plans, their steps, their funding).
3. **One human line, at most, per email**, from the approved personal details only. Say why you're
   curious ("I built MudKitchen myself, so I'm always curious how other schools do it"). Name Sabrina
   once in the sequence, usually in the close.
4. **Founder to founder.** Be curious about their school, not our features. Point at something they do
   well before any gap. The close offers to compare notes on running a small school, with "no software
   talk", and wishes them well with something real (their enrollment season, a new campus, a program).
5. **No guilt, no bumping.** Never "I haven't heard back", "bumping this", "just checking in", "did you
   get a chance". Each email stands on its own, as if it were the first one they open.
6. **Don't mention what they opened.** Even when /admin/research shows they scanned the QR or opened the
   demo, never say so; it reads as being watched.

## Why these rules (data)

- Hunter, State of Email Outreach 2026 (31M emails, https://hunter.io/the-state-of-cold-email):
  69% of US decision makers are bothered by AI-written email unless it feels human; manually edited
  emails get 5.2% replies vs 4.4% automated; two personalized details 5.6% vs 3.6% with none;
  three messages 6.8% vs 3.3% for one, with three or more follow-ups doing worse; "quick question"
  subjects underperform; 5–6 word subjects reply best.
- Gong (300K+ emails): asking about interest books about 2x the meetings of proposing a time, cold.
- Cold Email, LinkedIn Outreach & Deliverability plugin: one sourced, dated fact tied to the offer;
  ask whether a task happens rather than presuming how; every follow-up needs a new reason; honest
  subjects; sender identity, postal address and opt-out in every email (CAN-SPAM has no B2B exemption:
  https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business).

## Approved examples

Each passed review. Use them for shape and tone, never copy their facts.

**The whole sequence, letter plan (Bright Minds, Dec 2026).** This is the model for every plan with a
`letter`. Subject: *The note from Round Rock*

```
Hi Angela,

I mailed you a handwritten note last week with a card for Bright Minds.

Your FAQ says families can pay yearly, monthly or every two weeks, in cash or by card, with a separate curriculum fee and testing fee on top.

With you teaching all day, how do you keep track of who's on which plan and what each family still owes?

I ask because I run Sage Field, a small outdoor microschool in Round Rock, TX. We went from 0 to 35 students in under 3 months on MudKitchen, the system I built to run it.

Julius
```

follow-1 (day 3):

```
Hi Angela,

Picking up my question about the payment plans. A one-word answer is plenty: a spreadsheet, QuickBooks, or mostly in your head? I built MudKitchen myself, so I'm always curious how other schools do it.

If it's easier to see than read about, here's a 60-second video of the Bright Minds version: a tour request coming in, the curriculum fee on the checklist, and yearly, monthly or biweekly billing.

{loom link}

Julius
```

follow-2 (day 8):

```
Hi Angela,

I also made a one-page snapshot of Bright Minds from a parent's side, from finding the price to paying tuition. It starts with what you already do well, like the online tour booking. No reply needed:

{snapshot link}

If a second example helps, Rooted Meadows, a K–8 school in Rigby, Idaho, opened this August on MudKitchen.

Julius
```

close (day 20):

```
Hi Angela,

This is my last note, so I'm not crowding your inbox in enrollment season. I hope Fall 2026 fills every grade.

If you ever want to compare notes on running a small school, Sabrina (my fiancée, who runs Sage Field with me) and I would love that, no software talk. The Bright Minds demo and snapshot stay up either way.

Julius
```

The first-email examples below predate the letters. Their bodies are still good models; their
subjects only fit plans without a letter.

**Why now (Athena Micro-academy).** Subject: *TEFA families at Athena*

```
Hi Mily,

Your FAQ says Athena is an approved TEFA vendor on Odyssey. At $17,000 tuition, a TEFA family still owes about $6,500 on top of the $10,474 the state pays, so one student can mean two payers.

I run Sage Field, a microschool in Round Rock. We went from 0 to 35 students in under 3 months on MudKitchen, the system I built to run it. I set up a version for Athena with your programs in it.

Want me to send it?

Julius
```

**One real question (Wild Hearts Adventure Co.).** Subject: *charter funds at Wild Hearts*

```
Hi Cara,

I was reading the Wild Hearts site. Families can pay with charter enrichment funds, afternoon classes are $60 a month each, and Family Info sits behind a shared password.

Do families come through more than one charter? I'm curious how you keep that straight alongside the afternoon class sign-ups.

I ask because I run a small outdoor microschool in Round Rock, TX, and billing like that is why I built MudKitchen, the software we run it on.

Julius
```

**Proof + their process (Zoe Learning House).** Subject: *Zoe's admissions steps*

```
Hi Emily,

Zoe's intro page lays out three steps to join: the interest form, a visit with the literacy and math check, then the Child Visit Day.

I run Sage Field, a microschool in Round Rock, and built MudKitchen to track every family through steps like that in one place. We grew from 0 to 35 students in under 3 months on it, and Rooted Meadows in Idaho opened on it this August.

I set up a version for Zoe with your interest form and 1–5 day options. Want me to send it?

Julius
```

**Do not email (Nature's Schoolhouse).** Wonderschool listed them as "currently pausing operations"
and their site returned 404, so the plan has `doNotEmail` and no steps.

## Research checklist

- [ ] Their site: home, about/team, FAQ, admissions, tuition, programs, family info
- [ ] Directories (Wonderschool, KaiPod, Alt Ed Austin, microschool.directory): open? enrolling?
- [ ] Job posts (WorkNOLA, Indeed, careers page)
- [ ] Facebook / Instagram / LinkedIn: recent news
- [ ] State funding programs that apply (TEFA in Texas, charter enrichment funds in California, ESAs elsewhere)
- [ ] What the demo actually shows (so the email doesn't over-claim)

## Re-contact and the snapshot (Nov 2026)

Why the re-contact sequence looks the way it does:

- **Offer, don't link, in the first email.** An Overloop A/B test found a URL in email 1 cut replies from
  9.4% to 5.1%, and Gong found interest-based asks book about 2x the meetings of meeting asks. So the
  first email offers the snapshot ("Want me to send the snapshot?") and follow-up 2 sends it anyway.
- **A new reason, honestly framed.** These schools already got the demo link by hand months ago. Vendor
  guidance says wait about 3 months and bring something new; the snapshot is that. Say once that you
  wrote before; never pretend it's a first email, and never "just following up".
- **No hard data on free reports in cold email** (only templates), so make the snapshot earn its place:
  4–8 real gaps found by auditing the whole site, each sourced, direct but kind, with what it costs a
  family and what we'd do. Judge it by replies after 30 schools.
- **Fixes can go beyond the demo.** If MudKitchen could solve a gap (shipped but not in their demo, or
  custom work we'd build), include it as "How MudKitchen helps", and list custom work in
  `checkBeforeSending`. Never present unbuilt work as existing.
- **Proof:** Sage Field 0 → 35 students in under 3 months (always fine). Rooted Meadows opened on
  MudKitchen in August 2026 (keep in `checkBeforeSending` until confirmed).
