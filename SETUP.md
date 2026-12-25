# Setting it all up on a clean computer

Written on 2026-12-25, before the Mac mini gets wiped. This says what isn't in Git, and how to get everything running again. It was tried out that day in an empty folder, with only a zip and a copy of the repository: everything came back the same, and every test passed. That zip still had all of Hornet's and Sprout's files and Ink Studio in it. The smaller zip was checked after that: the round island starts from it with the same things on it, and Ink Studio builds the same file from its source. The downloads weren't part of it. It isn't a plan: that's `PLAN.md`.

## Before wiping
**1. Pack what isn't in Git.** This makes one zip file in `private-backup/`, and says what's in it:
```bash
./backup.command
```
**2. Copy that zip off the computer:** an external drive, or a cloud folder that's yours. A copy on the computer itself is gone with it. It holds saves, so it's private. **The one from before the wipe is on GitHub too,** on the branch `backup` of this repository, which has nothing else in it (Yoo Sung, 2026-12-25). To put a newer one there: open that branch on github.com, then "Add file", "Upload files".

**3. Play nothing after packing,** or pack again. The zip has the game as it was at that moment.

**4. Look at these yourself.** They're outside of this folder, so nobody has packed them:
- `hornet-nameless-town-small.zip` in Downloads, the first brief with its reference pictures. Its pictures aren't ours, so it's not in Git.
- Everything else on the computer that has nothing to do with the island.
- Claude's old conversations about this project (`~/.claude/projects/`). What was decided in them is in `PLAN.md`.

**5. Make sure you can get back in** without this computer: GitHub (password, and the second step for signing in), Tailscale, and Claude.

## What's where
| What | In Git | In the zip |
|---|---|---|
| The town: code, models, story, sheets, pictures, tests, plan | yes, branch `main` | a second copy (`git/town-and-v1.bundle`) |
| Island v2's code | yes, branch `main` | a second copy, with its old branches (`git/v2.bundle`) |
| v1, Sprout's island | yes, branch `v1` | a second copy, in the same bundle as the town |
| **The town's saved games,** with the archive and the log | **no** | `town-saves/` |
| **Hornet's round island,** as it lies there: every thing on it and where | **no** | `island/v2/hornet/world.json` |
| Hornet's memories, logs and keys, and Sprout's memory and chat log | no | no: Yoo Sung lets them go with the wipe (2026-12-25). A new Hornet wakes on the same island, and `start.command` makes a new key |
| Sound files for the town, once there are some | yes, once they're committed | `town-saves/<checkout>/sounds/` |
| Ink Studio, the exact version that draws the town | no, somebody else's (MIT licence) | no, it's downloaded again (below) |
| Claude's notes about working on this | no. The parts that matter are in `CLAUDE.md` | `claude-notes/` |
| Node, GitHub's `gh`, Ollama and qwen3.5:9b, Tailscale | no | no, they're downloaded again (below) |
| What the town bakes (`look/baked/`) and `node_modules` | no | no, they're made again by themselves or by one command |

## Setting up
The folder should be at the same place as before, `/Users/yoosung/@yoosung.design/Github/1217_LocalIsland`, because the commands in `CLAUDE.md` name it. The game itself runs from anywhere.

**1. The folders.** The top one is v1, `v2/` is the real island, and the town gets a checkout of its own:
```bash
mkdir -p "$HOME/@yoosung.design/Github" && cd "$HOME/@yoosung.design/Github"
```
```bash
git clone -b v1 https://github.com/usung325/LocalIsland.git 1217_LocalIsland && cd 1217_LocalIsland
```
```bash
git clone https://github.com/usung325/LocalIsland.git v2
```
```bash
git worktree add .claude/worktrees/town -b town origin/main
```
GitHub asks who you are the first time. With `gh` it's `gh auth login`. (It was in `tools/gh/`, version 2.108.0, from github.com/cli/cli.)

**2. Node** v26.15.1, for Apple's chips, into `tools/node`:
```bash
mkdir -p tools/node && curl -fsSL https://nodejs.org/dist/v26.15.1/node-v26.15.1-darwin-arm64.tar.gz | tar -xz --strip-components 1 -C tools/node
```

**3. What was in the zip.** From inside `1217_LocalIsland`, fetch it and unpack it next to the folder. With more than one zip there, take the newest:
```bash
git clone -b backup --single-branch https://github.com/usung325/LocalIsland.git ../localisland-backup
```
```bash
ditto -x -k ../localisland-backup/localisland-private-*.zip ../localisland-backup
```
`<zip>` below is the folder that made, `../localisland-backup/localisland-private-<date>`:
```bash
cp -Rn "<zip>/island/" .
```
```bash
ls "<zip>/town-saves"
```
```bash
cp -R "<zip>/town-saves/<the checkout it shows>/saves" .claude/worktrees/town/trials/nameless-town/
```
Then Ink Studio, which draws the town. It has to be this version:
```bash
git clone https://github.com/siliconjungle/shapeshift-labs-ink-studio .claude/worktrees/town/trials/nameless-town/look/ink-studio
```
```bash
(cd .claude/worktrees/town/trials/nameless-town/look/ink-studio && git checkout -q ee23e527e767bd90a47edc8a817c6774dbfd7a83 && ../../../../../../../tools/node/bin/node scripts/build.js)
```

**4. The town.** The first start bakes every piece, in about a minute. After that it's quick:
```bash
.claude/worktrees/town/trials/nameless-town/start.command
```
Then `http://127.0.0.1:7180`. Whether everything is right, in about 20 seconds:
```bash
tools/node/bin/node .claude/worktrees/town/trials/nameless-town/look/tests.mjs
```

**5. Island v2,** only if it's wanted. It's switched off by Yoo Sung's decision:
```bash
cd v2 && PATH="../tools/node/bin:$PATH" npm ci
```
For Hornet to think, install Ollama from ollama.com (it was 0.40.26) and fetch the model, 7.6 GB. It was `d63f830f28d5` here:
```bash
ollama pull qwen3.5:9b
```

**6. Watching from other devices:** install Tailscale and sign in. The mini may get another address than `100.91.17.19`. If so, change it in `CLAUDE.md`. The town and the island find their own address by themselves.

**7. Claude's notes,** if the folder is at the same place as before:
```bash
mkdir -p ~/.claude/projects/-Users-yoosung--yoosung-design-Github-1217-LocalIsland && cp -R "<zip>/claude-notes" ~/.claude/projects/-Users-yoosung--yoosung-design-Github-1217-LocalIsland/memory
```

**If GitHub ever isn't there:** `git clone <zip>/git/town-and-v1.bundle` works like cloning from it.
