---
title: How I control Claude Code from my phone with Telegram
description: I run Claude Code on my own computer and answer it from my phone. How aipager puts each session in Telegram, how to set it up, and what I use it for.
date: 2026-12-08
updated: 2026-12-09
slug: claude-code-from-my-phone-with-telegram
cover: /blog/covers/claude-code-from-my-phone-with-telegram.en.png
coverTitle: How I control Claude Code from my phone with Telegram
tags: [claude-code, telegram, aipager, remote-control]
---

**TL;DR:** aipager puts my Claude Code sessions in Telegram. Claude Code still runs on my own computer, inside `dtach`. aipager turns each turn into one live card in a chat, sends permission prompts and Claude's questions to me as buttons, and types what I send into the session as if I were at the keyboard. Setup is four commands on Linux or macOS, plus a Telegram bot of your own. It is free and MIT licensed.

## Why does Claude Code wait for me at the keyboard?

Because a turn that needs a permission or an answer stops until someone at the terminal gives it. Claude Code asks before it runs a tool your settings say needs approval, and it asks you to choose when a decision is yours.

That is the right behaviour. It is also why I kept coming back to my desk to find a session that had stopped early, waiting on one question I could have answered from anywhere. I wanted the question to come to me instead of waiting for me.

## What is aipager?

aipager is, in its own words on PyPI, a "Telegram remote-control daemon for Claude Code CLI sessions running in dtach". Your Claude Code sessions show up in Telegram, next to your family, your friends and your team, and they run on your own computer.

Claude Code runs in a real terminal, inside `dtach`, so nobody has to keep a window open. Each step fires a hook that sends one datagram to the aipager daemon over a local socket, and the daemon edits a message in your chat. Your answers travel back the same way: a verdict to the hook holding the call, or keystrokes into the session. The terminal stays the source of truth.

It costs nothing. aipager is MIT licensed, the bot is yours, and Claude Code keeps using whatever plan or key it already uses.

## What do I need before I start?

A computer running Linux or macOS (any architecture), Claude Code logged in on it, and a Telegram bot of your own. You create the bot with @BotFather and press Start in it. That is the whole list.

## How do I set it up?

Four commands, straight from the README:

```sh
curl -fsSL https://aipager.run/install | sh   # uv, pipx or Homebrew: whichever you have
aipager config                                # your bot token, your chat, Claude Code's hooks
aipager service install                       # keeps the daemon running after you log out
aipager session api                           # Claude Code in this folder, and in your chat
```

The installer uses `uv` if you have it, else `pipx`, else (on macOS) Homebrew, and installs `uv` when none is there. `dtach` comes with aipager, so there is nothing else to install. `aipager config` is a wizard: it checks the bot token and your chat, then adds aipager's hooks to `~/.claude/settings.json` for you. You never edit a file by hand.

`aipager service install` keeps the daemon running in the background: a systemd user unit on Linux or a launchd agent on macOS. The last line starts a session named `api` in the current folder, and it shows up in your chat as well as in the terminal.

If you would rather use a package manager, the README lists these:

- `uv tool install aipager`
- `pipx install aipager`
- `brew install dev-aly3n/tap/aipager`
- `nix profile install github:dev-aly3n/aipager`
- `snap install aipager`
- the Docker image, `ghcr.io/dev-aly3n/aipager:latest`

## What does it look like on my phone?

One live card per turn, and a button for every decision. The card shows what Claude is doing right now: its tool calls, context, cost and changed lines, then the answer. It edits itself, so the chat stays calm.

![Claude asks whether to raise the timeout or wait for the cookie; the answer tapped in Telegram is picked in the terminal](/blog/img/question.webp)

When Claude wants permission, the card becomes a prompt that shows the real command under Claude's own description of it, with four buttons: `✅ Allow`, `❌ Deny`, `🟢 Allow always` and `⏹ Stop`. Allow always appears only when Claude offers a standing rule. If a command contains a hidden Unicode direction character, the card shows it as a marker like `⟨U+202E⟩` and warns that the command may not run what it looks like.

Questions arrive the same way, with a button for each answer. My tap is typed into the session as if I were at the keyboard, and the terminal shows the same answer. A button left over from a finished task refuses instead of acting on the next one, so an old notification can never approve something new.

aipager's own text comes in fifteen languages, picked with `/language`. Persian and Arabic read right to left, with their own digits. Only aipager's words change: Claude answers in the language you write to it.

![A permission prompt in Persian, right to left, with Persian digits](/blog/img/languages.webp)

## How do I send Claude the next task?

I write a message. A plain message goes to the active session and reaches Claude immediately, even while a turn is running, exactly like typing into the terminal. Send several and they queue inside Claude itself.

The reaction on my message says where it is. 👀 means it was handed to the session but Claude has not taken it yet, 👍 means Claude took it, and 🤷 means it will never be taken (for example, because `/stop` dropped it).

With more than one session, `/new x1` starts a session named x1 and `/new x1 fix the tests` also sends its first message. `/x1` makes x1 the session my messages go to, and `/x1 <message>` sends a message straight to it. Replying to one of a session's messages talks to that session. The pinned message at the top of the chat says what needs me, for example `⏳ jim needs you - Bash: make deploy`.

## What do I actually use it for?

Mostly three things.

### Approving the risky step from wherever I am

New sessions start in 🤖 Auto, the default, where Claude Code's own safety check runs the safe actions and stops the risky ones for me to decide. Those are the prompts that reach my phone. 💬 Ask stops before each action, and 🔓 Full access runs everything with no checks. I switch with `/mode`, even while Claude works. Ask and Auto switch in place, with no restart; going to or from Full access restarts the session and keeps the conversation.

![The same task in Ask mode, Auto mode and Full access mode](/blog/img/modes.webp)

### Answering Claude's questions

A mode only decides what runs without asking. Questions from Claude still come to me in every mode, as buttons, and one tap answers them.

### Starting the next job without a terminal

`/new` in the chat starts a new session on my computer, ready for its first message. `/app` opens the Mini App, a dashboard inside Telegram: my sessions with Stop, End, Restart, Rename and the mode switch, and a diff viewer for every `Write` and `Edit`. And with the optional `voice` extra, a voice message is turned into text on my own computer and typed into the session.

## Is it safe to let my phone run code on my computer?

It is as safe as the list of people who can reach your bot, and aipager keeps that list in your hands. There is no aipager server and no aipager account: the daemon talks to the Telegram Bot API with your own bot token. It listens on no non-loopback port, so there is nothing to open or forward. Each Allow, Deny and answer is appended to `~/.claude/aipager-audit.jsonl`. And Claude Code still decides what needs asking; aipager relays the question and never elevates.

In a group, each member gets a role (`owner`, `admin`, `user` or `read_only`), and each message runs with its sender's role. Take the README's warning seriously: adding a member gives them the right to run code on your computer.

## What happens if I close the terminal or lose SSH?

Nothing stops. Claude runs inside `dtach`, so it keeps working after you close the terminal, lose SSH or restart the daemon. Back at the computer, `aipager session api` attaches to the running session again: the same one I was answering from my phone.

That is the whole setup. Claude Code stays where my code is, and the decisions come to the app I check anyway.

How is this different from Anthropic's own Remote Control? It works for a whole team, with an API key or a gateway, and after you close the terminal. The full side by side is in [aipager vs Claude Code Remote Control](/en/vs/claude-code-remote-control).

*Written against aipager 1.8.2.*
