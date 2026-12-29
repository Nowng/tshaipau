Design doc and code diffs read. Now let me verify the two code fixes against the actual implementation.Both code fixes verified against engine implementation. Now checking for stale references and test assertions:Code fixes verified against engine. Now checking store integrity — YAML validity, review entries, and whether the tools.ts edit broke any source digests:
Pipeline state is REVIEWING (blocked on `review_done` — this review). Now validating store integrity — YAML frontmatter, review-entry provenance, and citation digests:History is preserved (git log --follow traces all 6 delete+add files back to the initial commit). Now the critical store-integrity check — verifying review entries are purely additive across all 40 legacy specs:Store integrity is clean: 0 issues — review entries purely additive, statuses/IDs untouched, exactly 4 approved title changes, 1 approved edge removal, 12 re-cited paths (digests unchanged). Now checking AC7 coverage and review-entry attribution:Continuing — verifying the spwg CLI commands the README now claims actually exist, plus AC4/AC5 checks:README commands all exist in the CLI ✓, AC4/AC5 clean ✓. Now the remaining checks — the one "other" review conclusion, session tasks, the 6cfb330 note commit, and the user guide:
Spot-checking the line-level claims in the new review notes, and kicking off `spwg verify` (read-only) in the background to confirm AC2:
Found a potential citation error — `src/engine/constants.ts` doesn't exist, but a review note cites it. Verifying where node_types actually lives, plus the user guide's factual claims against the code:

Two leads to run down: (1) the T5 note cites `src/engine/canvas_schema.ts` and `src/engine/constants.ts` — neither exists in `src/engine/`; (2) the user guide uses CamelCase scenario names that the code now rejects. Checking both:

The T5 note cites `src/engine/constants.ts` and `src/engine/canvas_schema.ts` — neither exists in the current tree. Checking whether they ever existed in git history (fabricated vs. stale citation), plus the pattern IDs and registered tool names the user guide references:
Confirmed: `src/engine/constants.ts` and `src/engine/canvas_schema.ts` **never existed in git history** — the T5 review note in `bm-req-canvas-schema.md` cites phantom files. Checking how pattern IDs actually work and whether the guide's PAT_18/PAT_39 claims hold:

PAT_18/PAT_39 in the guide check out ✓. Now checking the README image reference (image/ is deliberately untracked — does the README now point at a file not in the repo?), the archive commit, and the verify run:

`spwg verify` re-run: **exit 0** — tests green, citations 47/47, drift 0/66 (AC2 confirmed independently). One more check on the phantom-citation claim before I finalize:Pass 1 fully re-loaded. Now the remaining integrity spot-checks: rename detection, overrides (AC3), re-cite entries, the edge removal diff, the 4 title fixes, and the req.migration.* confirm entries:

AC3 confirmed (`"overrides": []`), edge removal properly documented, 4 title fixes match human decisions. Final round of spot-checks:Two last checks — the canvas-schema note's claim about its cited sources, and a req.migration.* confirm entry:One last line-number grab for the report (README image embed + canvas-schema note lines):All evidence gathered. Here is the review report.

---

# Code Review: superwagui spec-store migration (4b949fcf..cea6050c)

**Scope note:** reviewed in three passes myself (no subagents): (1) orientation + the two code fixes against engine code, (2) README rewrite, AC1–AC7 checks, store-integrity script over all 40 legacy specs, (3) systematic phantom-citation sweep of all review-note prose + user-guide fact-check. Read-only throughout; no working-tree mutation.

## Plan alignment (T1–T7 / AC1–AC7)

| Item | Status | Evidence |
|---|---|---|
| T1 archival | ✅ | `archive/superpowers-sdd-2026-12/`, `archive/legacy-specs-meta-2026-12/`, `archive/superwagui-stress-trial-2026-12/` exist; old `specs/` gone |
| T2 store relocation | ✅ | 40 specs renamed `specs/`→`.superwagui/specs/` (similarity 51–90%); `git log --follow` traces `bm-req-tool-financial.md` and `bm-dd-scenario-enum.md` back to `bf9543b`; 7 `req.migration.*` added |
| T3 peripheral docs | ✅ | 6 docs renames at 100%; no `wg_*` in README/active docs; 12 docs-path sources re-cited, digests unchanged (content-identical move), rationale entries present (spot-checked `bm-req-v11-docs.md`) |
| T4/T6 verify | ✅ | `spwg verify --test-cmd "npm test"` exit 0: 434 tests, citations 47/47, drift 0 findings/66 clean (re-run read-only) |
| T5 semantic comparison | ⚠️ | Exactly 40 specs carry `semantic-compare-2026-12` entries (AC7 ✅), but 4 entries contain fabricated citations — Important #1 below |
| T7 pipeline closure | 🕗 | 7 meta-specs confirmed with evidence; `session.json` state = REVIEWING; AC6 (DONE) pending **by design** — this review is the gate |
| AC3 | ✅ | `.superwagui/session.json:125` `"overrides": []`; zero override records in `events.jsonl` |

## Strengths

- **Both code fixes are accurate and behavior-neutral.** `src/handlers/prompts.ts:67` (四大→五大震央 + 多震央驅動 entry) matches `EPICENTERS` (5 values, `src/schema/bm_schemas.ts:35-41`) and `EPICENTER_LABELS` (`src/engine/recombination.ts:441-446`). The `src/handlers/tools.ts:586` sensitivity-description fix matches `LAUNCH_CASH_RATIO=0.3` (`src/engine/monte_carlo.ts:31`) and every constant quoted (arpu 100 / opex 25000 / cash 100000 / 36 months, `DEFAULT_BASE`); "約 70000" is arithmetically correct. String-only; tests untouched and green.
- **Migration hygiene is excellent.** All 46 file moves are git-recognized renames (40 specs + `events.jsonl` at 100% + 6 docs at 100%); history preserved and `--follow`-traceable. Store-integrity script confirms id/type/status equality base-vs-head on all 40 specs and review-history prefix-identity (additive-only, no rewrites). YAML parses on all 47 files.
- **Human-decision records are truthful and well-evidenced.** The edge removal (`af5ee72`) cites `archive/legacy-specs-meta-2026-12/events.jsonl:56-57` — I verified those lines show both specs bulk-"link"ed in the same second (2026-12-25T04:06:21.644/646Z) and that `bf9543b` exists. The 4 title fixes (`53288d4`) each carry a "sensei 准 ②措辭更新" rationale entry with verifiable citations (e.g. `tests/e2e.test.ts:95-99`, `README.md:165-186`).
- **Commit discipline:** 14 scoped commits, each message citing evidence and approvals; deliberately-untracked files (`image/`, `pnpm-lock.yaml`, `v1.1-boss-review.md`) correctly absent.
- Re-cite digests correctly unchanged (digest hashes line content, not path) — a subtle point handled right.

## Issues

### Critical (Must Fix)

None. The code fixes are safe, the migration mechanics are sound, and no acceptance criterion is formally violated.

### Important (Should Fix)

**1. Fabricated citations in 4 T5 review entries — audit-trail truthfulness violated.**
The review-note prose cites files that have **never existed in any ref** (`git log --all` empty for all):
- `.superwagui/specs/requirements/bm-req-canvas-schema.md:33` — cites `src/engine/canvas_schema.ts`, `src/engine/constants.ts:277-297`, `demo/canvas.json` (no `demo/` dir; zero `node_types` hits anywhere in src/tests).
- `.superwagui/specs/requirements/bm-req-v11-canvas-svg.md:60` — "全部 AC 成立（`src/engine/svg_generator.ts`）"; real implementation is `src/engine/canvas_svg.ts`.
- `.superwagui/specs/design/bm-dd-scenario-enum.md:54` — "enum 定義於 `src/engine/types.ts:12-17`"; real location is `SCENARIO_TYPES` at `src/schema/bm_schemas.ts:45-52`.
- `.superwagui/specs/requirements/bm-req-v11-html-report.md:50` — cites `docs/superpowers-sdd-2026-12-25-v1.1-polish-design.md:14,35,91-108,125`; no such file (the "no-new-error-code" content actually lives in `archive/superpowers-sdd-2026-12/sdd/2026-12-25-v1.2-decision-engine/task-2-review.md`). The note's other citations (tools.ts:767/797, report_html.ts:177, README.md:288-289) I verified as correct — so this is sloppiness, not wholesale invention.

Worse, the follow-up note at `bm-req-canvas-schema.md:37` claims the count discrepancies exist "僅存在於 immutable 引用來源" — **false**: the spec's sole source (`ideas/商業模式 MCP 伺服器開發規格書 (v1.0.0 Spec).md:28-82`) describes the 9-block canvas and contains no `node_types` counts at all. A human-approved decision record thus rests on a fabricated factual claim.

*Why it matters:* the spec store's core product is a trustworthy evidence trail; `spwg verify` citations pass 47/47 only because the gate checks frontmatter `sources[]` digests, not paths cited in review prose — the gate is blind to this class. *Fix:* per the additive rule, append correction entries to the 4 specs (do not rewrite the originals) mapping each phantom citation to the verified real location and withdrawing the unverifiable count claims; consider re-confirming the affected conclusions.

**2. User guide instructs tool calls that will fail.**
`docs/tshaipau v1.1 ... Human User Guide).md`:
- `:96-97` — `bm_scenario_stress_test(scenario_type: "Competitor_Price_War")` and `"Supply_Chain_Disruption"`: the enum (`src/schema/bm_schemas.ts:45-52`) is UPPER_SNAKE — `COMPETITOR_PRICE_WAR` exists but case-mismatched; `SUPPLY_CHAIN_SHOCK` is the real value ("Disruption" exists under no casing). Both fail validation (`-32602`).
- `:44` — `base_pattern_ids: ["PAT_18_FREEMIUM", "PAT_39_RAZOR_AND_BLADE"]`: `lookupGassmann55` (`src/engine/pattern_db.ts:163-171`) does exact `pat_id` match; real ids are bare `PAT_18`/`PAT_39` (`src/data/gassmann55.json`) → Pattern_NotFound.
- `:55, :126` — "呼叫 bm_simulation_run 執行 ... 1,000 次蒙地卡羅試驗": `bm_simulation_run` (`src/handlers/tools.ts:558-559`) is a deterministic rolling projection with no trials; the 1,000-trial MC belongs to `bm_sensitivity_analysis` (`tools.ts:586`).

*Why it matters:* a reasonable user following the guide hits errors on the first stress-test and recombine steps. *Fix:* correct the literal arguments and tool attribution. The guide is human-authored (committed per sensei instruction), so route the edit through sensei before applying.

### Minor (Nice to Have)

**3.** Guide `:12` says "5 大極端情境"; `SCENARIO_TYPES` has 6 values. One-word fix (fold into #2).
**4.** `README.md:4` embeds `image/icon.png`, but `image/` is deliberately untracked → broken image on fresh clone. Commit `434b5fc` swept in the user's pre-existing README edit (documented in the message). Either commit the asset or drop the embed — sensei's call given the untracked decision.
**5.** `bm-req-canvas-schema.md:33` conclusion label "措辭更新" but `:37` records that no wording change was applicable — label/taxonomy inconsistency; the correction entry from #1 can relabel it.
**6.** Observation only: `bm-req-v11-docs.md` carries a duplicated historical review entry (identical "Task 6 scope node" note, same date) — **pre-existing** in the original spec, not introduced here; correctly left untouched under the additive rule.
**7.** Tooling gap (for the superwagui repo, not this branch): the citation gate should also scan review-note prose for `src/…`/`docs/…` path tokens and verify existence — that would have caught #1 automatically.

## Recommendations

1. Before advancing to DONE: land the additive correction entries (Important #1) and re-run `spwg verify`; the corrections don't change any status, so no gate re-negotiation is needed.
2. Route the guide fixes (#2/#3) to sensei as a single content patch; they're outside the migration plan's scope, so file them as a follow-up task rather than sneaking them into this branch.
3. Process note for future T5 batches: researcher-written review notes should have their path citations mechanically verified before recording — 3 of 6 batches produced at least one phantom citation.

## Declined to judge (set aside, for executor ruling)

- Whether each of the 40 T5 comparison *conclusions* (no-drift/wording-update) is substantively correct — re-deriving all 40 comparisons is beyond this review; I judged entry existence (AC7) and citation truthfulness only.
- The guide's natural-language prompts, tone, and case-study content — outside the plan; only factual/tool-argument accuracy judged.
- Untracked `image/`, `pnpm-lock.yaml`, `v1.1-boss-review.md` — explicitly deferred by human instruction (only the README→image entanglement flagged, #4).
- Deferred follow-ups (gassmann55 KB / fundraising / NRR, prompts-cost_type mapping note) — explicitly future-cycle.
- Transport drift (stdio vs Streamable HTTP) and ARR/MRR lost-feature — human-adjudicated, not re-litigated per instructions.
- Test-suite quality/coverage — unchanged by this diff beyond two string-only fixes; 434 green accepted.
- AC6 (pipeline DONE) — pending by design at REVIEWING; not a deviation.

## Assessment

**Ready to merge?** With fixes

**Reasoning:** The code fixes are precise, behavior-neutral, and well-evidenced, and the migration mechanics (renames, history, additive review trail, zero overrides, green verify) are genuinely well-executed. But two things should be corrected before DONE: four review entries carry fabricated citations — including a false factual claim inside a human-approval record — which undermines the audit trail this migration exists to create, and the committed user guide instructs tool calls that will fail against the real enums and pattern ids. Both fixes are small and additive; neither requires re-opening human decisions.