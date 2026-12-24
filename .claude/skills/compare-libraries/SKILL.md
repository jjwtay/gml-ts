---
name: compare-libraries
description: Compare gml-ts with the other JavaScript and TypeScript libraries for GML, by running all of them on the same cases, files and measurements, and report to the user. Use when the user asks for the library comparison, how gml-ts does against competitors or alternatives, or whether a new GML library appeared.
argument-hint: "[--local]"
---

# Compare gml-ts with other libraries

Report to the user how gml-ts does against the other libraries for GML, what changed since the last time, and where we are behind. Judge our own library as strictly as the others.

Arguments: $ARGUMENTS. With `--local` our packages come from the working tree, to see what an unreleased change does. Otherwise they are the published ones.

**Change nothing in the repository, and open no issue, until the user agrees.** All work happens in the scratchpad directory.

## 1. Run

Both at the same time. The first takes about a minute and needs an empty directory:

```sh
node .claude/skills/compare-libraries/scripts/compare.mjs <scratchpad>/compare [--local]
node .claude/skills/compare-libraries/scripts/find.mjs
```

- `compare.mjs` installs the newest versions, without their install scripts, and prints versions, scores, speed, size and what changed since `previous.json`. The details are in `results/` of the directory: `geometry.txt`, `files.txt`, `behavior.txt`, `round-trip.txt` and `size.txt`. Read them all.
- `find.mjs` lists the packages on npm. `libraries.json` has those that we compare, and those left out with the reason. Look at what is `unlisted`: most have nothing to do with converting GML. When one does, read what it can do and tell the user.
- `--local` builds the packages and packs them, which changes `dist/`. Do not run other checks of the repository meanwhile.
- When a part FAILED, a new version of a library most likely has another API. Fix the script, and never report a library as bad because of our script.

Then look at how alive the main rivals are, OpenLayers, loaders.gl and `s-gml`: `npm view <name> time.modified`, their stars and open issues with `gh api repos/<owner>/<name>`, and their release notes when their version changed. Search the web when the user wants more than npm.

## 2. Check before reporting

- **Look at every verdict that changed,** and at every case that we miss: is it the library, the case or our script? In the first comparison the script counted repeated positions as wrong, and used the wrong reader of OpenLayers.
- **Give each library its best chance:** the reader and options that somebody who knows it would use.
- **`swapped`** means right but for the order of latitude and longitude. Report both scores, since some libraries keep the order of the document on purpose.
- Repeat the measurement when a difference in speed matters. Compare times only within one run: another computer or version of Node.js gives others.
- To add a case, work out its answer by hand, and not with a library. Say in the report that the number of cases changed.

## 3. Report

Keep it short, with the outcome first:

- What changed since the last comparison, with its date, and whether ours are the published packages or the working tree.
- A table: correct, correct when the order of axes is ignored, speed, and size in the browser.
- The main rivals: what each does better than we do, and what it lacks.
- Where we are behind, the most important first, and which open issues of gml-ts are about it.
- The limits, always: we wrote the cases, the files come from our own tests, OpenLayers runs with jsdom and not in a browser, and one of its misses is a disputed convention of GML 2. GDAL is not compared.

End by asking what the user wants to do, such as opening issues for new gaps, and saving the results as below.

## 4. Save, after the user agrees

Only for a run with the published packages in which nothing failed: copy `results/summary.json` to `.claude/skills/compare-libraries/previous.json`, and add what was learned about new packages to `libraries.json`. Run `npx oxfmt` and commit both on a branch.
