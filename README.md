# CheckFables

Is the AI's answer right? A daily puzzle on checking an AI's everyday answers: the total that doesn't add up, the citation that doesn't exist, the summary that dropped a condition, the advice missing its caveat, and the answer that only sounds sure. Part of the Fables family's Professional Skills shelf, built on [FablesCore](https://github.com/Collegeville/FablesCore).

> **Spoiler notice:** the puzzles and their answers are open content, and you're welcome to browse them. Reading ahead will spoil your own fun, so play first: [play CheckFables](https://collegeville.github.io/CheckFables/).

AI answers arrive fluent and sure of themselves, and most of the time they're close. Checking them is now an everyday professional skill of its own, in email, meeting notes, travel plans, spreadsheets, recipes and contracts. CheckFables keeps the habit sharp. It is for practice and fun, never for grading. AI puzzles that belong to another subject stay in their own games: VnVFables (AI-written numerical code), SequelFables (AI-written queries) and ResearchFables (AI in research).

## Status: live

CheckFables went live on 2026-12-09 with 27 questions Mike had reviewed. As of 2026-12-30 it has **157 reviewed questions**: 52 days of daily puzzles, through 2027-01-29, and 157 Unlimited puzzles. When the daily puzzles run out, FablesCore replays the collection until new reviewed questions add days. Unlimited meets the family standard of 100; the daily puzzles are still short of 13 weeks ahead, so the weekly Family check will list CheckFables until more are added.

## How it plays

Each puzzle shows a short task someone gave an AI and the AI's answer, with one planted flaw. Each day brings three or four puzzles, mixed across five types:

| Type | Badge | About |
| --- | --- | --- |
| The Arithmetic | 🧮 | A budget, a conversion, a percentage change. Do the sum yourself |
| The Source | 📚 | A citation, quote or reference that may not exist as given |
| The Summary | 📝 | A summary that overclaims, drops a condition or flips a number |
| The Advice | 🧭 | Confident advice missing its key caveat, its date, or "check with an expert" |
| The Confident Tone | 🎭 | Two answers, one sure and one hedged. Which one holds up? |

Each puzzle asks **what's wrong?**, **which to trust** (two answers), or **check first** (the quickest check that would catch the flaw). Afterward, **Why** explains the answer and names its source with a link. Every question is also in Unlimited, where Skills in Stats tracks each type.

## Checked by code

- **The arithmetic.** Questions carry ResearchFables' arithmetic claims (`sum`, `ratio`, `percent_change` and the rest). The build computes each one and stops if it is wrong, or if a number in it isn't shown in the question. An arithmetic question must plant the AI's wrong figure as a `not:` claim, and that figure must be in the AI's answer.
- **The summary.** Every number in an AI's summary must appear in the source text it was given, or come out of a claim computed from that text. A flipped or lumped number is planted that way, so the build knows where it came from.
- **Everything is invented.** No AI tool or AI company is named. Every web address is one set aside for examples by RFC 2606 and RFC 6761 (`example.org` and the like). A source question lists its invented authors, journals and organizations in `invented`, and `review.html` shows them so the reviewer can confirm none is real.
- **Pictures, not pages.** Each task and answer is a small, labeled drawing with every value escaped.

The code is in `tools/checks.js`. `tools/content.js` is shared with ResearchFables, ChartFables, EthicsFables and SecurityFables: keep the copies the same.

## Reviewing questions (GitHub Desktop)

1. In GitHub Desktop, choose the **CheckFables** repository and the branch you were told.
2. Choose **Repository > Show in Finder** and double-click **`review.html`**: every question, drafts first, with its picture, the best answer marked, the explanation, its sources, and the invented names to confirm.
3. To play them, double-click **`preview.html`**. Add `?date=2026-12-15` to the address for the second day.
4. To edit a question, open its file in `content/questions/`. When a question is right, change `review: draft` to `review: reviewed` and put your initials in `reviewed_by`. Then ask Claude to rebuild the bank, which checks every rule, and commit in GitHub Desktop.

## Sources

[content/sources.yml](content/sources.yml): NIST AI 600-1, the Generative AI Profile (2024), and the AI RMF 1.0 (2023); Duke University Libraries on fake citations; the University of Chicago law library's guide to generative AI; MIT Sloan Teaching & Learning Technologies on AI errors; Mike Caulfield's SIFT moves; NIST SP 811 for unit conversions; and the TSA's liquids rule. Each has the date it was checked and what was read. **Policies such as the TSA's change: recheck them at least twice a year.**

## Launching

1. **Enough reviewed questions.** The family standard is 13 weeks of daily puzzles and 100 Unlimited; a smaller start works if Mike agrees.
2. **`LAUNCH_DAY`** in `tools/build-bank.js` is 2026-12-09, the day the game went live. Never change it.
3. **One-time GitHub settings,** on the GitHub website: **Settings > Pages > Build and deployment > Source:** choose **GitHub Actions**; and **Settings > Actions > General > Workflow permissions:** tick **Allow GitHub Actions to create and approve pull requests**.
4. Set `active: true` for CheckFables in FablesCore's `registry.json`, and add it to the Collegeville site's Professional Skills shelf.

## Publishing and FablesCore

`.github/workflows/publish.yml` tests, then builds `dist/` with only reviewed daily puzzles through today, and deploys to GitHub Pages every day and on every push to `main`, once `tools/ready.js` finds a reviewed daily puzzle. `preview.html`, `review.html`, `puzzles/preview.js` and `content/` are never published. The `fables-core` folder is FablesCore, kept current by the **Update FablesCore** workflow.

## Tests

`npm test` (Node 20 or later): every content rule; wrong arithmetic, and a wrong figure the AI never gave, stopping the build; summary numbers traced to the source text; AI tool names, real domains and missing invented-name lists stopping the build; exchanges that are labeled and escaped; the banks matching the content; and the published site leaving out the preview, the review page and the content.

## License

Code is under the [MIT License](LICENSE). Documents, written content (questions and explanations), images, audio, and video are under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); see [LICENSE-CONTENT](LICENSE-CONTENT). © 2026 Michael A. Heroux.

## Image policy

No photos or likenesses of any real person, living or dead, appear in this repo or on anything built from it. All images, including the icon and every picture of a task and an AI's answer, are created together with Claude, so Michael A. Heroux owns them and they are licensed CC BY 4.0. No real person, organization or AI product is named or imitated. The only exception is Michael himself: his standard professional portrait and an occasional informal photo. Any other exception needs Michael's explicit approval for that specific case. Future contributors, including AI coding sessions, must follow this policy.
