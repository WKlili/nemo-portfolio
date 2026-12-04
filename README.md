<div align="center">

# `~/nemo.sh`

**A little corner of the internet, disguised as a shell.**

一个藏在终端里的个人网站。

[**Enter the terminal ↗**](https://wklili.github.io/nemo-portfolio/) · [English](https://wklili.github.io/nemo-portfolio/en/)

</div>

```text
guest@nemo:~ $ ls
about.txt    posts/    misc/

guest@nemo:~ $ cat about.txt | head -3
Chen Huang
Senior Software Engineer · Senior Frontend · Full-stack AI Applications
Nanjing, China

guest@nemo:~ $ _
```

No menus to get lost in. No loading screens. Just a few files and a prompt.

### `$ help`

Click a filename, or try the shell yourself:

| Command | What happens |
| :--- | :--- |
| `cat about.txt` | Meet the human behind the terminal. |
| `cd posts` | Wander into technical notes. |
| `cd misc` | See what else is lying around. |
| `grep -i ai ~/about.txt` | Find something specific. |
| `theme dark` | Go nocturnal. |
| `help` | When curiosity runs out of commands. |

Tab completion and command history included. The filesystem is virtual, so
there's nothing real to accidentally delete.

### `$ git push`

The writing lives right here in the repository:

```text
posts/  ── technical writing
misc/   ── notes, experiments, and everything else
```

Add a Markdown file, commit it to `main`, and GitHub Actions takes it from
plain text to published page. No hand-editing HTML required.

### `$ npm start`

```sh
npm ci
npm start
```

Open [localhost:8765](http://127.0.0.1:8765/). That's it.

<sub>Built with HTML, CSS, a tiny virtual shell, and a fondness for terminals. · [Deployment](DEPLOY.md) · [SEO notes](SEO.md)</sub>
