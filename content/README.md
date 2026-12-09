# CheckFables content

> **Spoiler notice:** the puzzles and their answers are open content, and you're welcome to browse them. Reading ahead will spoil your own fun, so play first: [play CheckFables](https://collegeville.github.io/CheckFables/).

Every question lives here, one entry per question, in plain YAML you can edit on github.com. The format is ResearchFables' format, with an exchange (the task and the AI's answer) added.

- `types.yml`: the five puzzle types, each with a name and badge. A new type is one entry here and one file in `questions/`.
- `styles.yml`: the three question styles (what's wrong, which to trust, check first).
- `sources.yml`: every source a question may cite, with its link, the date it was checked, and whether it was verified.
- `questions/`: one file per type.

## A question

Questions use ResearchFables' format (see its content/README.md), with these additions:

```yaml
  exchange:
    context: travel            # email, meeting notes, travel, spreadsheet, recipe, contract, shopping, presentation
    task: "What was asked of the AI."
    given: "The text it was given."            # optional; the summary type needs it
    answer: "The AI's answer."                 # or answers: ["A", "B"] for the confident-tone type
  arithmetic:                  # ResearchFables' arithmetic claims, computed by the build
    - sum: [420, 85, 60, 35]
      not: 500                 # the AI's wrong figure
  invented: [Marlowe-Quill, Journal of Desk and Posture Studies]   # the source type: names to confirm
```

## Rules the build enforces

Besides the shared rules (a known source, type and style; exactly one best choice; a reviewer for reviewed questions; no unverified sources in reviewed questions):

- every question has an exchange with a context, a task, and one answer (two for the confident-tone type);
- no AI tool or AI company is named;
- every domain is invented: example.com, example.net, example.org, or a name ending in .example, .test or .invalid;
- every arithmetic claim is true, and its numbers are shown in the question; an arithmetic question plants the AI's wrong figure as a `not:` claim found in the AI's answer;
- every number in a summary is in its source text, or computed from it by a claim;
- a source question lists its invented names, each found in the question.

## Rules for writers

1. Every task and answer is written for the puzzle, never pasted from a real tool, and the AI is never named.
2. One planted flaw per puzzle, findable from the puzzle itself or by a check the player could really do.
3. Invent every person, journal, organization, case and address. Pick names unlikely to belong to anyone real; the reviewer confirms.
4. Everyday work, not research or code: email, meeting notes, travel, spreadsheets, recipes, contracts.
5. Wrong answers are real mistakes: trusting the confident tone, asking the same tool to check itself, and also the overcorrection that every AI answer is wrong.
