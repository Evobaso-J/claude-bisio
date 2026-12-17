# claude-bisio 👨🏻‍🦲

Claudio Bisio greets you every time you start `claude`! 👋

A [Claude Code](https://claude.com/claude-code) plugin that draws a Claudio Bisio banner above Claude's welcome logo, in full color, right inside Claude's own screen (fullscreen mode included).

Ships with [`/claudiosay`](#-claudiosay), which pipes messages through Bisio's mouth.

<img src="assets/bisio-preview.gif" alt="claude-bisio banner preview" width="800">

## 🚀 Install

At the Claude Code prompt:

```text
/plugin install bisio --marketplace Evobaso-J/claude-bisio
```

The banner shows from the next session on. Updates come through `/plugin` like any other plugin (`claude plugin update bisio`).

### Coming from the zsh plugin?

The old zsh wrapper is retired. Install the plugin as above, then delete the `claude-bisio` line from `~/.zshrc` (and `rm -rf ~/.claude-bisio` if you used the installer). Your Bisiodex carries over: the first run imports it.

## ▶️ Usage

Start `claude` as usual: Bisio is there, above the welcome logo, until the conversation pushes him up.

- `/bisio` draws another one, whenever you miss him.
- `/claudiosay <text>` makes him talk.
- `/halloffame` opens your Hall of Fame. It shows up once the Bisiodex is complete.

### 💬 claudiosay

Who needs `cowsay` when you can replace the cow with Claudio Bisio?

```text
/claudiosay solai
```

Want it in your shell too? `scripts/claudiosay.sh` works on its own (needs [`chafa`](https://hpjansson.org/chafa/)):

```sh
git clone https://github.com/Evobaso-J/claude-bisio ~/.claude-bisio
ln -s ~/.claude-bisio/scripts/claudiosay.sh ~/.local/bin/claudiosay

claudiosay 'solai'
git log -1 --format=%s | claudiosay
```

## 🎱 Catch 'em all

Each session picks a portrait at random. Several Bisios roam the wild 🌿 and a lucky few have glimpsed the rarest ✨. What happens if you discover them all?

## ⚙️ Configuration

In `/config`, under the plugin's options:

| Option | Default | What it does |
| ------ | ------- | ------------ |
| `reserve` | `4` | Rows kept free under the banner for the welcome box and the prompt. Raise it if the banner pushes the prompt off screen. |
| `maxHeight` | `35` | Most rows the portrait may take on a tall terminal. |
| `titleColor` | `#D97757` | Color of the "Claude Code" title. |
| `dexColor` | `#FFC367` | Color of the Bisiodex line. |
| `counter` | `true` | Keep the Bisiodex. Off: no progress line, and `/claudiosay` picks any Bisio. |

## 🛑 Disable

`/plugin`, then disable or uninstall `bisio`.

## 📋 Requirements

- Claude Code with plugin mods, in a terminal (the desktop and IDE apps show the plain logo).
- A terminal with true color for the best look (iTerm2, WezTerm, Ghostty, kitty, recent Terminal.app).

## 🛠️ Development

```sh
claude --plugin-dir .        # run the working copy, reloads on save
claude plugin validate .
claude plugin test .         # hooks/*.test.ts
bats tests/                  # asset and shell checks
```

`node scripts/render-bisio.mts assets/bisio/01-main.png` prints a portrait with the banner's renderer; `node scripts/demo-hof.mts` writes a sample Hall of Fame to `assets/hof-demo.html`. More in [`AGENTS.md`](AGENTS.md).

## 📜 License

MIT - see [LICENSE](LICENSE).
