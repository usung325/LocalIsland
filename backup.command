#!/bin/zsh
# Packs what's worth keeping and isn't in Git into one zip in private-backup/, to be copied off this computer. SETUP.md says how it goes back.
# It only reads and copies. It holds saves, so Git ignores it here. The only place for it is the branch `backup` on GitHub.
cd "${0:A:h}" || exit 1
HERE=$PWD
d=$HERE; while [ "$d" != / ] && [ ! -f "$d/island.py" ]; do d=${d:h}; done
[ "$d" = / ] && { echo "The island folder (the one with island.py in it) isn't above this one."; exit 1; }
ISLAND=$d
umask 077
NAME="localisland-private-$(date +%Y-%m-%d-%H%M%S)"
mkdir -p "$HERE/private-backup"
WORK=$(mktemp -d) && P="$WORK/$NAME" && mkdir -p "$P/island/v2" "$P/town-saves" "$P/git" "$P/small" || exit 1
trap 'rm -rf "$WORK"' EXIT
setopt null_glob
copy() { cp -Rp "$1" "$2" || { echo "This couldn't be copied: $1"; exit 1; } }

# Yoo Sung, 2026-12-25: Hornet's island is kept, but not his memories, logs and keys, and nothing of Sprout's memory and chat log.
W="$ISLAND/v2/hornet/world.json"
if [ -f "$W" ]; then
  mkdir -p "$P/island/v2/hornet"
  "$ISLAND/tools/node/bin/node" -e 'const fs = require("fs"), [from, to] = process.argv.slice(1), w = JSON.parse(fs.readFileSync(from, "utf8")); w.hornet = null; fs.writeFileSync(to, JSON.stringify(w, null, 1) + "\n");' "$W" "$P/island/v2/hornet/world.json" || { echo "Hornet's island couldn't be copied."; exit 1; }
fi

for c in "$ISLAND/v2" "$ISLAND"/.claude/worktrees/*; do
  t="$c/trials/nameless-town"; n=${c:t}
  [ -d "$t/saves" ] && mkdir -p "$P/town-saves/$n" && copy "$t/saves" "$P/town-saves/$n/"
  s=("$t"/look/sounds/*~*README.md(N)); [ ${#s} -gt 0 ] && mkdir -p "$P/town-saves/$n" && copy "$t/look/sounds" "$P/town-saves/$n/"
  for f in "$c/.claude/launch.json" "$t/look/numbers.jsonl" "$t"/talk/out/stand-in.*; do [ -f "$f" ] && mkdir -p "$P/small/$n" && copy "$f" "$P/small/$n/"; done
done
NOTES="$HOME/.claude/projects/$(echo "$ISLAND" | sed 's/[^A-Za-z0-9]/-/g')/memory"
[ -d "$NOTES" ] && copy "$NOTES" "$P/claude-notes"

git -C "$ISLAND" bundle create -q "$P/git/town-and-v1.bundle" --exclude=refs/remotes/origin/backup --all || exit 1
[ -e "$ISLAND/v2/.git" ] && { git -C "$ISLAND/v2" bundle create -q "$P/git/v2.bundle" --exclude=refs/remotes/origin/backup --all || exit 1; }
echo "What this is and how it goes back: SETUP.md, in the repository. Private: it holds saves." > "$P/README.txt"

OUT="$HERE/private-backup/$NAME.zip"
ditto -c -k --keepParent "$P" "$OUT" && unzip -tq "$OUT" >/dev/null || { echo "The zip isn't right. Nothing was changed. Try again."; exit 1; }
echo "Packed: $OUT ($(du -h "$OUT" | cut -f1 | tr -d ' '))"
(cd "$P" && du -sh -- */ | sed 's/^/  /')
echo "Now copy it off this computer. A copy on here is gone when the computer is wiped."
