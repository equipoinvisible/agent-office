# Agent Office

**English** · [Español](README.es.md)

**Your coding agents, at their desks, doing what they are really doing right now. Slow today? Slap them.**

![Walking up to Claude Code and motivating it](docs/office.gif)

A first-person 3D office that reads the logs Claude Code and Codex already keep on your computer. Every session working on your project gets a robot, a desk, a name plate with its task and a monitor with its live plan. The whiteboard shows your `TODO.md`. The wall shows your last commits.

You can walk around, look over their shoulders, and file HR complaints. The complaints are ignored.

## Run it

You need Node 20+ and a browser. Nothing to install.

```bash
git clone https://github.com/equipoinvisible/agent-office && cd agent-office
node server.mjs --demo                 # made-up agents
node server.mjs path/to/your/project   # yours
```

Open http://127.0.0.1:7920.

| Key | What it does |
|---|---|
| `WASD` + mouse | Walk and look. `Shift` runs |
| Click or `E` | Motivate the nearest agent |
| Right click or `F` | Foam dart |
| `Esc` | Get your mouse back |

On a phone: left thumb walks, right thumb looks, tap to motivate.

## If the office runs slowly

Agent Office is a 3D scene. Hardware acceleration can improve performance, but results vary by device. It requests a high-performance GPU for WebGL, but the browser and operating system choose the renderer.

In Chrome, open `chrome://gpu` and check WebGL. "Hardware accelerated" means it is using hardware; "Software only" means it is not. In Edge, check `edge://gpu`.

If WebGL is software-only, check Chrome Settings > System > Use graphics acceleration when available, then relaunch Chrome. If it is still unavailable, check your graphics driver and browser support. Other browsers have similar settings.

## What it reads, and what it never shows

Everything stays on your computer: the server answers `127.0.0.1` only and refuses requests from other websites.

It takes the session name, the current plan step, the kind of action and the **file name**. It never shows your prompts, the answers, commands or file contents. Emails, IP addresses, home folders and anything that looks like a key are masked before they reach a sign, because this will end up on a stream. Task names are still yours: look at the signs before you share your screen.

- Claude Code: `~/.claude/projects/<your project>`
- Codex: `~/.codex/sessions`, only sessions opened inside your project folder

These log formats are not public APIs and can change. If your robots go home early, open an issue.

## Make it yours

- Doors, signs and what the robots say: `src/office.js`
- The robot: `src/robot.js`. Every model is code, there are no asset files
- Another agent: return `{id, kind, name, working, time, doing, task, plan}` from `agents.mjs`

Not affiliated with Anthropic, OpenAI or Google. No robots were harmed.

## License

MIT. Uses [three.js](https://threejs.org) (MIT) from jsDelivr.
