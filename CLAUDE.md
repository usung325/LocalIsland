# Island: start here

**Active work is v2, in the `v2/` folder. Go there first and read `v2/CLAUDE.md`.** It says where v2 is, how to run it, and what to read next.

Everything else in this folder is **v1**: Sprout's terminal island (`island.py`), which is **running live on this Mac mini**. Use v1 as context only:
- `PROJECT.md`: v1's full record. Section 8 has the working rules, section 10 what we noticed about the creature, section 9 the original v2 decisions.
- `island.py`: v1's brain, which v2 rewrites in JavaScript piece by piece.
- `reference/amix-video-notes.md`: the look v2 is drawn after.

Don't change v1's files unless Yoo Sung asks for v1 work. Never edit `memory.json`, `chat-log.txt`, `talk-archive.json` or `open.pid`: the live island overwrites them, and the logs are private. Test anything on copies in the scratchpad.

**Rules for any agent here**
- Ask Yoo Sung before reading or checking anything outside this folder, even read-only. Say what and why first.
- Ask before adding a dependency or package.
- Take things out of a creature's mind into an archive file. Never delete them.
- Yoo Sung often follows from a phone over Tailscale SSH. Keep updates short, and give one-line commands to run there.
- Node is not installed system-wide. It's in `tools/node/` (run it as `tools/node/bin/node`).
