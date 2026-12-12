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

Some plans have a `letter` (written by the `school-letter` skill). The letter is mailed first, with a QR
card to their demo and snapshot, and /admin/research holds the first email until 5 business days after
Julius logs it as mailed. These plans use the **letter sequence** below (approved by Julius, Dec 12 2026,
on Coastal Sage, Bright Minds, Piedmont Forest School and Paradise Earth). `outreach-plans.test.ts` applies
these rules to every plan with a `letter`; `scripts/outreach/check-letter-sequences.ts <slug>` checks one
plan quickly.

**The first email says what the note gave them.**
1. The note, and the two things its card held, each on its own line with its link:
   - "Your own version of MudKitchen, set up for <your school / short name>: {demo link}"
   - "A one-page look at <school / your enrollment> from a parent's side, starting with what you already
     do well: {snapshot link}"
   Vary the opening sentence ("Last week I mailed you a handwritten note…", "My handwritten note last
   week came with a card…", "Last week's handwritten note about <letter topic> had a card…").
2. **One line on how it helps them**, written as what it does for *them*, from their own facts (a
   founder who also teaches, several programs, several campuses, funding families, a tour-first
   process). Never what they lack, never a gap from the snapshot. If it's something we'd build (custom
   capabilities, several campuses), say "We'd set it up so…".
3. **One question about their goal**, not their process: "Would something like this help as <school>
   grows toward <their goal> / when <their enrollment> opens / as <new campus> opens?" Only use a goal or
   date their sources give; otherwise "…as <school> heads into next year's enrollment?".
4. **Who's asking**, one or two sentences: "My fiancée Sabrina and I run Sage Field, an outdoor
   microschool in Round Rock, Texas, and I built MudKitchen to run it." Add "We went from 0 to 35
   students in under 3 months" when it doesn't sound boastful next to their own story.
   The "too playful" clause (school-letter reference) may replace the plain line, at most once, only for
   outdoor or play-based schools.
5. 50–125 words, both links counted. Re-contact plans still mention `priorContact.when` ("I first
   emailed you in July, and last week mailed a handwritten note…").

**The subject points at the note, plus something only they'd recognise**, 2–6 words: the letter's topic
(the podcast, the fort, the new building), their place, or their plans. Good: "My note about the fort",
"My handwritten note from Texas", "My note about your new campuses", "My note from Round Rock". Never a
product topic or MudKitchen, software, demo, tuition, billing or payment (the validator fails those), and
never the old "<Name>, the card I mailed" pattern.

**Never ask about what they're doing wrong**, in any step: no "how do you keep track of…", "where do
balances live…", "four lists in two places". The snapshot holds the observations; the emails don't.

## Letter sequence

| Step | Business day | Adds |
| --- | --- | --- |
| `first` | 0 | The note, their demo and snapshot links, how it helps, one goal question, who's asking (above) |
| `follow-1` | 3 | Warmth, no links: one true detail from the letter's `founderFacts` or their site said kindly (a podcast line, a milestone, a value from their FAQ), then the letter's own closing question or another friendly one ("Which campus opens first?") |
| `social` | 5 | A hello where they post, no pitch, under 200 characters |
| `follow-2` | 8 | 15 minutes with Julius and Sabrina, "no slides": swap notes on running a small school and walk them through their version, with an easy way out ("if it isn't for you, we'd still be glad we met") and one either-or timing question (morning or afternoon, before or after school) |
| `close` | 20 | A kind goodbye: one specific, true wish for them (their goal, a program, a new building), the door left open with Sabrina, "your version stays ready". Don't open with "This is my last note". |

No `{loom link}` and no second `{snapshot link}` in letter sequences: they already have both. Don't write
date-bound lines ("Happy new year", "before the break") unless the plan's step days were set around a
known calendar and `checkBeforeSending` says when the first email must go.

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
- Subject: 2–6 words, honest, lowercase is fine. With a letter: about the note (above). Without one:
  specific to them ("TEFA families at Athena").
- At most one link in the first email; prefer none. Letter plans are the exception: their first email
  links `{demo link}` and `{snapshot link}`.
- Greet "Hi {first name}," and sign "Julius". Contractions are good. No colons-into-feature-lists,
  no groups of three adjectives, no exclamation marks.

## Phrases that make it read as generated (the test rejects these)

quick question · I hope this finds you · hope you're well · worth a look · yours to keep · touch base ·
circle back · I came across · just following up · following up on my last email · did you get a chance ·
fellow founder · best-in-class · game-changer · take it to the next level · streamline · leverage ·
just checking in · bumping this · any thoughts · haven't heard back · per my last

The full list lives in `STOCK_PHRASES` in `src/lib/admin-crm/outreach-email.ts`.

## Sequence (plans without a letter)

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

**Letter plans (Dec 12 2026).** The approved models are the whole sequences in
`src/data/outreach/coastal-sage-montessori.ts`, `bright-minds-future-leaders.ts`,
`piedmont-forest-school.ts` and `paradise-earth-academy.ts`. First email, Coastal Sage
(subject *My handwritten note from Texas*):

```
Hi Signe,

Last week I mailed you a handwritten note from Texas, with a card holding two things I made for Coastal Sage:

Your own version of MudKitchen, set up for your school: {demo link}
A one-page look at your enrollment from a parent's side, starting with what you already do well: {snapshot link}

With you leading a classroom and running admissions, it keeps inquiries, tours, enrollment and tuition in one place, so families go from a first visit to enrolled without the back-and-forth landing on you.

Would something like this help as Coastal Sage grows toward 120?

My fiancée Sabrina and I run Sage Field, an outdoor microschool in Round Rock, and I built MudKitchen to run it.

Julius
```

follow-1, Piedmont Forest School (warmth, the letter's thread, no links):

```
Hi Sheri,

Since my note, I saw on Instagram that the Nature Explorers found an old dock tangled in vines at the creek and want it at base camp for a treehouse. It felt like the sequel to the fort.

So I have to ask: did the dock make it to base camp?

Julius
```

The examples below are for plans **without** a letter.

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
