# Lookback

Your WhatsApp group's year in review. Export the chat, drop it in, and get up to 15 flyer-style
slides about your group: the top yappers, the 2 AM crew, the words of the year, awards night
and more.

It runs in your browser. Your chat is never uploaded.

_Not affiliated with WhatsApp or Meta._

## Export your chat

In WhatsApp, open the group, tap ⋮ (or the group name on iPhone) → More → **Export chat** →
**Without media**. You'll get a `.txt` file, or a `.zip` on iPhone.

## Make your Lookback

You need Node.js 22 or newer.

```shell
$ npm install
$ cp .env.example .env      # optional: add a Gemini key
```

Put your exported chat in the `chats/` folder, then run:

```shell
$ npm run wrap
```

That reads the newest chat in `chats/` and writes one file, `websites/<group-name>/index.html`,
with every slide and the group's data inside it. Double-click it to watch, send it to the group,
or put it on any static host. Use `npm run wrap -- --no-ai` to skip Gemini.

Without a Gemini key, every slide still gets plain text; the words of the year and awards
slides need Gemini.

## Development

```shell
$ npm test
$ npm run typecheck
$ npm run sample     # writes a made-up chat to chats/ for testing
$ npm run inspect -- path/to/chat.txt
$ npm run dev        # live-edit the slides against the last generated data
```

`inspect` prints what Lookback found in a chat and every slide it would show. Add `--ai` to
include Gemini (one call, then cached).

## Privacy

- The chat is read in your browser and never uploaded.
- With a Gemini key, Gemini receives the computed counts, the candidate phrases, and a small
  sample of messages with links and phone numbers removed, so it can name topics and hand out
  awards. Members saved as phone numbers are shown as "Number ending 1234".
- Slides never quote a message: any AI text that repeats six words in a row from the chat is
  thrown away.
- People who never post only ever appear as a number.
- The generated website contains members' names and counts, never messages. Share it with
  the group, not publicly, unless everyone is happy with that.

## License

[MIT](./LICENSE)
