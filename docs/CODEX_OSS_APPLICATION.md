# Codex for Open Source — Application Worksheet

**DO NOT SUBMIT AUTOMATICALLY.** The repository owner must review every field
and submit the form personally at
<https://openai.com/form/codex-for-oss/>.

Research basis (checked 2026-12-27, official sources only):

- Application form fields (openai.com/form/codex-for-oss): first name, last
  name, email (must match the applicant's ChatGPT account), public profile
  URL, public repository URL, and a primary/core maintainer selection.
- Programme terms (developers.openai.com/codex/codex-for-oss-terms): benefits
  may include 6 months of ChatGPT Pro (incl. Codex), conditional Codex Security
  access for qualified repos, and API credits for maintainer workflows.
  Applications are reviewed on a rolling basis; selection is discretionary.
- Review signals mentioned on the programme page: repository usage, ecosystem
  importance, evidence of active maintenance (PR review, issue triage,
  release management). Selection is **not** guaranteed — be honest about where
  the project stands today.

## Form fields

| Field | Value |
|---|---|
| First name | `__OWNER_FIRST_NAME__` |
| Last name | `__OWNER_LAST_NAME__` |
| Email (ChatGPT account) | `__OWNER_EMAIL__` |
| Public profile URL | https://github.com/Devmon432hz |
| Public repository URL | https://github.com/Devmon432hz/KayaMarblesERP |
| Role | ☐ Primary maintainer — ☑ select **Primary maintainer** (verify: sole committer on `main`) |

## Role verification note

Git history currently shows a single "Initial commit" on `main`. If the
owner made earlier commits elsewhere (another machine, squashed import), those
should be reflected in the repo history before applying — reviewers look for
evidence of sustained maintenance. Regular, honest commit activity going
forward is the strongest signal.

## Project justification (draft for any free-text follow-up)

> KayaMarblesERP is an offline-first ERP platform developed for real-world
> marble manufacturing and trading operations. It is currently used daily by a
> marble business and is under active development. I am its primary maintainer,
> responsible for building and maintaining its inventory, production,
> supplier management and GST invoicing modules. The project addresses
> practical ERP needs for specialised businesses that require reliable local
> operations without cloud dependency.

Honesty check: the repo is new to public view (one commit) and has no external
users yet. The strongest truthful claims are **real daily business usage** and
a **working, tested application** — not adoption metrics. Do not claim stars,
users, or downloads that do not exist.

## API credits justification (if requested)

If accepted, API credits could support:

- **Automated PR review** — the codebase is small enough that Codex-powered
  review on every PR is practical and keeps a one-maintainer project safe.
- **Test generation** — expanding the `node:test` suite toward the roadmap
  items (edit/delete operations, stock movements, GST edge cases).
- **Bug detection & triage** — summarising and deduplicating issue reports,
  which matters when the maintainer is also running a business.
- **Documentation** — keeping README/architecture docs in sync with code
  changes.
- **Invoice/GST correctness work** — careful review of tax calculation and
  compliance-adjacent code, where errors have real financial impact.
- **Release automation** — changelog drafting and release-note generation for
  tagged versions.

## Additional information (if requested)

- **Specialised problem:** marble manufacturing/trading needs combined
  inventory + production + GST invoicing in one offline tool; generic ERP
  suites are cloud-dependent and overpriced for 1–5 user workshops.
- **Offline-first:** Electron + Express + SQLite; zero cloud dependency;
  all data on the owner's machine.
- **Actual operational use:** used daily by a real marble business for
  inventory, GST invoicing and production management (business unnamed for
  privacy).
- **Current development:** active; this open-source preparation itself is
  evidence — audit, tests, CI, and docs were added in a single focused effort.
- **Open-source ambition:** MIT licence, public issue/PR templates, CI, and a
  documented roadmap; goal is a credible, maintainable public project other
  small manufacturers can adopt.

## Checklist before submitting

- [ ] Repository is **public** on GitHub (currently verify visibility)
- [ ] GitHub profile visibility set to public
- [ ] README renders correctly; screenshots added (pending)
- [ ] LICENSE present (MIT — applied on this branch, pending merge)
- [ ] `npm test` and `npm run build:frontend` pass on a clean clone
- [ ] No real business data anywhere in repo or git history (WAL files —
      **verify history before going public**)
- [ ] Owner has personally reviewed every field above
