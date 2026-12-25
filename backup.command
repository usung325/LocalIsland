#!/bin/zsh
# Packs everything that isn't in Git into one zip in private-backup/, to be copied off this computer. SETUP.md says how it goes back.
# It only reads and copies. It holds Hornet's keys, so it never goes into Git (.gitignore).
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

for f in "$ISLAND"/memory*.json "$ISLAND"/talk-archive.json "$ISLAND"/chat-log*.txt "$ISLAND"/books; do copy "$f" "$P/island/"; done
[ -d "$ISLAND/v2/hornet" ] && copy "$ISLAND/v2/hornet" "$P/island/v2/"

INK=""
for c in "$ISLAND/v2" "$ISLAND"/.claude/worktrees/*; do
  t="$c/trials/nameless-town"; n=${c:t}
  [ -d "$t/saves" ] && mkdir -p "$P/town-saves/$n" && copy "$t/saves" "$P/town-saves/$n/"
  s=("$t"/look/sounds/*~*README.md(N)); [ ${#s} -gt 0 ] && mkdir -p "$P/town-saves/$n" && copy "$t/look/sounds" "$P/town-saves/$n/"
  for f in "$c/.claude/launch.json" "$t/look/numbers.jsonl" "$t"/talk/out/stand-in.*; do [ -f "$f" ] && mkdir -p "$P/small/$n" && copy "$f" "$P/small/$n/"; done
  [ -z "$INK" ] && [ -f "$t/look/ink-studio/dist/ink-studio.bake.js" ] && INK="$t/look/ink-studio"
done
[ -n "$INK" ] && copy "$INK" "$P/ink-studio"

NOTES="$HOME/.claude/projects/$(echo "$ISLAND" | sed 's/[^A-Za-z0-9]/-/g')/memory"
[ -d "$NOTES" ] && copy "$NOTES" "$P/claude-notes"

git -C "$ISLAND" bundle create -q "$P/git/town-and-v1.bundle" --all || exit 1
[ -e "$ISLAND/v2/.git" ] && { git -C "$ISLAND/v2" bundle create -q "$P/git/v2.bundle" --all || exit 1; }
echo "What this is and how it goes back: SETUP.md, in the repository. Private: it holds Hornet's keys and everybody's saves." > "$P/README.txt"

OUT="$HERE/private-backup/$NAME.zip"
ditto -c -k --keepParent "$P" "$OUT" && unzip -tq "$OUT" >/dev/null || { echo "The zip isn't right. Nothing was changed. Try again."; exit 1; }
echo "Packed: $OUT ($(du -h "$OUT" | cut -f1 | tr -d ' '))"
(cd "$P" && du -sh -- */ | sed 's/^/  /')
echo "Now copy it off this computer. A copy on here is gone when the computer is wiped."
