# Requirements practice

How to write `docs/requirements.md` so that every downstream agent (marketer, copywriter, designer, developer, tester) can act on it without coming back to ask questions.

## 1. User stories

Format (Connextra template, used by Atlassian and the Agile Alliance glossary):

> **As a** <type of user>, **I want** <goal>, **so that** <benefit>.

- The user is a real persona from [product-context.md](product-context.md), such as "independent techno producer releasing via DistroKid" or "small-label manager with 2 releases a month". Avoid writing "as a user".
- The goal describes what the user does, not how it is implemented. Write "copy the Spotify pitch", not "click a button that calls `navigator.clipboard`".
- The benefit says why it matters. If you can't write one, question whether the story is needed.
- Give each story an ID (`US-01`) so tests and commits can refer to it.

Example:

> **US-03.** As an independent artist, I want a timeline counted back from my release date, so that I know the last safe day to upload to my distributor and to pitch Spotify editorial.

## 2. INVEST checklist

Check every story against INVEST (Bill Wake, 2003; popularised by Mike Cohn, *User Stories Applied*):

| Letter | Meaning | Test for this project |
|---|---|---|
| **I**ndependent | Can be built and delivered on its own | The "download .ics" story should not require the "print" story |
| **N**egotiable | Not a fixed contract; details are agreed later | Leave UI details to `ux-ui-designer` |
| **V**aluable | Delivers value to the user | Each story traces to a pain point in product-context.md |
| **E**stimable | The team can size it | If it can't be sized, split it or do a spike |
| **S**mall | Fits in one iteration | "Generate all outputs" is too big. Split it into timeline, pitch copy and promo calendar |
| **T**estable | Has pass/fail acceptance criteria | Without criteria, it is not ready |

## 3. Acceptance criteria: Given / When / Then

Atlassian defines acceptance criteria as the predefined conditions a story must meet to count as complete. They describe the outcome, not the method. Write them in Gherkin-style Given/When/Then so `qa-tester` can turn each one straight into a Vitest or Playwright test.

```gherkin
Scenario: Spotify pitch milestone is placed at R-21
  Given a release date of 2027-03-05
  And the distributor is "DistroKid"
  When I generate the plan
  Then the timeline shows "Pitch to Spotify for Artists" on 2027-02-12
  And the milestone links to the Spotify pitching help article

Scenario: Short runway warning
  Given today is 2027-02-20 and the release date is 2027-03-05
  When I generate the plan
  Then milestones dated before today are marked "missed"
  And a warning explains that fewer than 4 weeks remain for DistroKid

Scenario: Pitch stays within the character limit
  Given a track with a long mood description
  When the Spotify pitch is generated
  Then it is 500 characters or fewer
  And a live character counter shows the count
```

Rules:

- Each criterion has one clear pass or fail. Avoid words like "fast", "nice" or "intuitive" unless you attach a measure to them.
- Cover the edge cases: a release date in the past, a release date today, a runway of less than 6 weeks, empty optional fields, very long titles, non-ASCII artist names, time zones and DST shifts in the date math.
- Put numbers from `docs/` (offsets, limits) in the criteria and link the doc they come from. Mark any number flagged **(unverified)** in `docs/` as unverified here too.
- Include non-functional criteria: WCAG 2.2 AA, works at 360 px wide, prints cleanly, and makes no network calls to a backend.

## 4. Scope with MoSCoW

MoSCoW comes from DSDM (Agile Business Consortium) and sorts requirements into four groups:

- **Must have:** without it, v1 fails. For example: track form, timeline from R, the three output tabs, copy, print, `.ics` download.
- **Should have:** important but not vital. For example: `.md`/`.txt` download, live character counters, a saved draft in `localStorage`.
- **Could have:** nice extras. For example: multiple-track EP mode, theme toggle.
- **Won't have (this time):** stated out loud so nobody builds it. For example: user accounts, backend, API calls to Spotify or distributors, analytics.

DSDM guidance: keep Musts to about 60% or less of the estimated effort, and keep a pool of Coulds (about 20%) as contingency. Map Must to v1. Should and Could go to v1 if there is time, otherwise to v2. Won't goes to the non-goals section.

## 5. Definition of Done (DoD)

The DoD applies to every story. Acceptance criteria are specific to one story.

A story is done when:

1. All acceptance criteria pass as automated tests (Vitest for logic, Playwright for UI) or are recorded as a manual check.
2. `npm run build` succeeds with no errors and `npm test` passes.
3. Accessibility: keyboard-only use works, focus is visible, and contrast is AA (see `knowledge/ux-ui-designer/accessibility.md`).
4. Mobile at 360 px and print preview are checked.
5. Every fact or limit shown in the UI has a source listed on the Resources page.
6. There are no backend calls, secrets or tracking scripts.
7. The orchestrator has merged it, and the Netlify build passes.

## 6. Skeleton for docs/requirements.md

```markdown
# Requirements: Release-Plan Generator
## 1. Goal and users          (link product-context)
## 2. Track-details object    (field, type, required, validation, example)
## 3. Outputs                 (timeline, pitch copy, promo calendar; export formats)
## 4. User stories            (US-xx + Given/When/Then)
## 5. Non-functional          (a11y, mobile, print, no backend, performance)
## 6. Scope: MoSCoW → v1 / v2 / won't
## 7. Definition of done
## 8. Open questions / unverified facts
```

## Sources

- Atlassian, user stories: https://www.atlassian.com/agile/project-management/user-stories
- Atlassian, acceptance criteria: https://www.atlassian.com/work-management/project-management/acceptance-criteria
- Agile Alliance glossary, INVEST: https://agilealliance.org/glossary/invest
- Agile Alliance glossary, user stories: https://agilealliance.org/glossary/user-stories
- Agile Alliance glossary, Given-When-Then: https://agilealliance.org/glossary/given-when-then
- Agile Alliance glossary, Definition of Done: https://agilealliance.org/glossary/definition-of-done
- Agile Business Consortium, MoSCoW prioritisation (DSDM): https://www.agilebusiness.org/resource/moscow-prioritization-template/
- GOV.UK Service Manual, deciding on priorities: https://www.gov.uk/service-manual/agile-delivery/deciding-on-priorities
- Cucumber, Gherkin reference: https://cucumber.io/docs/gherkin/reference/
