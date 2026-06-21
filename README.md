# ScamCheck India

A web-first "Is this legit?" checker for India. Paste a suspicious message, screenshot, link,
phone number, UPI ID, or offer → get a risk verdict (Safe / Caution / High Risk / Could Not Verify),
the reasons, and a sourced "what to do now" playbook.

## How to work on this in Claude Code (read this)

This repo is built to **survive token-limit resets**. The rule is simple:

> **Every session, tell Claude Code: "Read CLAUDE.md and PROGRESS.md, then continue from the Next Action."**

- `CLAUDE.md` — the standing brief (what we're building, stack, architecture, hard rules). Auto-read.
- `PROGRESS.md` — the live state. **Read first, update last.** This is how we never lose our place.
- `BUILD_PLAN.md` — the phased roadmap. One phase per session; finish → update PROGRESS → commit → stop.

If a session ends mid-way, the next one resumes from `PROGRESS.md → Next Action`. Nothing is lost.

## Docs
- `ARCHITECTURE.md` — system design + data model
- `docs/verdict-rulebook.md` — the verdict logic
- `docs/legal-and-remediation.md` — sourced legal framework + remediation pipeline
- `docs/api-and-tools-registry.md` — every API/lib/tool
- `docs/product-description.md` — the product spec
- `docs/research/` — the source research (ground truth)

## Status
Phase 0 complete (scaffold + control system). Next: Phase 1 — Foundations. See `PROGRESS.md`.
