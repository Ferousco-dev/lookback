# SWE Year Wrap Up (Lookback)

**Status, 2 December 2026:** engine built and tested (WhatsApp parser, group analytics, one-call Gemini layer, 15-slide story with fallback text, session, worker). 29 tests pass. Waiting on a real export and the flyer design.

A year-in-review for the SWE class WhatsApp group (Software Engineering, OAU). Someone exports
the group chat, drops the file in, and the whole class gets a set of flyer-style slides about
their year together. Everything runs in the browser. The chat is never uploaded.

## The vibe

A Nigerian uni group chat in one year: test panic, "abeg who has past questions", the course rep
posting at 7 AM, the 2 AM crew, voice notes nobody asked for, and fifty people who read
everything and never type. The wrap should make everyone feel seen and laugh, and nobody
should feel embarrassed.

## Design direction: the campus flyer, made premium

Every slide is a flyer, like the ones that get posted in the group for a hangout, a birthday or
a departmental week, but polished.

- Big condensed headlines, one bold accent colour, lots of black and paper white.
- Flyer details: "FEATURING", "LIVE AT SWE", date ribbons, ticket stubs, sticker badges,
  "VIP" tags, "Special guest" lines, halftone texture.
- Each person shows up as a generated avatar (initials or a playful face), never a real photo.
- Every slide works as a 9:16 image for WhatsApp Status, because that's where it'll be shared.
- Fonts from your rules: no Inter. Hugeicons for icons.

## The slides

1. **The cover flyer.** "SWE Year Wrap Up, live in your group chat." Total messages,
   members, days the group was active.
2. **The headline act.** The busiest day of the year and what it was about (Gemini reads the
   topic, never quotes anyone). "When the 201 test date dropped, you sent 1,240 messages in 3 hours."
3. **The top yappers.** A podium of the five biggest senders, with their message counts.
4. **The 2 AM crew.** The peak hour, and who's always awake when everyone else is asleep.
5. **The course rep award.** Whoever posts the announcements, the "good evening everyone"
   person. Gemini spots this from message style.
6. **Exam season.** The chat's heartbeat across the year, with the spikes labelled: tests,
   deadlines, results, strikes.
7. **Words of the year.** The phrases the class lived on: "abeg", "omo", "who has the
   material", "is there class today". Counted in code, picked out by Gemini.
8. **The plug.** Who shares the most links, PDFs and past questions. The class saviour.
9. **The voice note president and the sticker lord.**
10. **Emoji of the year,** plus each top member's signature emoji.
11. **The question asker vs the answer giver.** Who asks "please how do I..." most, and who
    replies with the answer.
12. **"This message was deleted."** Who deleted the most. "We'll never know."
13. **The silent majority.** A kind slide: "42 of you read everything and said nothing. We see
    you." Shown as a count, never as a list of names.
14. **Awards night.** Gemini gives each active member a title: the Hype Man, the Comedian,
    the Plug, the 3 AM Philosopher, the "I didn't read the group" person.
15. **The final flyer.** One share card with the group's year on it, made for Status.

**Optional, and a crowd-pleaser: "Find yourself".** Anyone picks their name and gets a
personal card: their messages, their peak hour, their emoji, their award.

## Keeping it kind

- Never quote a message on a share card. Talk about topics and counts, not what someone said.
- Lurkers appear only as a number.
- Before sharing, the person who exported can hide or rename any member.
- Roast lightly. Gemini is told to keep it playful, never mean, and never about anyone's looks,
  grades or private life.

## How it's built (reusing Scrollback)

Taken from Scrollback as they are:
- reading the file in a Web Worker
- the session object (idle, processing, ready, error) and the React hook
- the Gemini client: two calls per run, a response cache, and the guard that drops any AI text
  with numbers the code didn't produce
- fallback text when Gemini is unavailable
- sound
- the env setup

New for this project:
- **A WhatsApp parser** that handles Android and iPhone exports, every date format (day/month or
  month/day, 12 or 24 hour), messages that span several lines, system lines (joined, left,
  added), media placeholders, deleted and edited markers, and the iPhone ZIP with `_chat.txt`.
- **Group analytics:** per-member counts, peak hours, bursts, streaks, emoji, links, voice notes,
  deletions, silences, who starts conversations.
- **Gemini prompts:** label the topic of busy days, pick the words of the year, give awards. All in one call.
- **The flyer UI and 9:16 share export.**

## What we need

1. **A real export** of the group (WhatsApp → the group → ⋮ → More → Export chat → Without
   media). It stays on your machine; we only use it to test the parser.
2. **The designers' flyer style.** This plan is their brief.
3. **The group's real name and year,** for the cover.

## Order of work

1. WhatsApp parser + tests on a real export (start here, it's the foundation).
2. Group analytics + tests.
3. Gemini prompts for topics, words and awards.
4. Flyer slides once the design lands.
5. "Find yourself" and the share export.
