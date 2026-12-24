---
title: "The best ways to control Claude Code from your phone, compared"
description: Remote Control, T3 Code, Happy, Orca, Paseo, HAPI, cc-connect, aipager and more, checked against their own docs and code. What each one is best at.
date: 2026-12-25
updated: 2026-12-25
slug: best-ways-to-control-claude-code-from-your-phone
cover: /blog/covers/best-ways-to-control-claude-code-from-your-phone.en.png
coverTitle: The best ways to control Claude Code from your phone
tags: [claude-code, comparison, aipager, telegram, remote-control]
---

**TL;DR:** There is no single best one. If you work alone on a claude.ai plan, start with Anthropic's **Remote Control**: it is built in. If you want a full app for many coding agents, take **T3 Code**. If you care most about encryption, look at **Paseo** or **HAPI**. If your team lives in Slack, use **Claude Tag**. And if you want your real Claude Code sessions in Telegram, with a role for each person and risky steps that wait for a tap, that is what I built **aipager** for.

*I make aipager, so read this with that in mind. I checked everything on December 25, 2026, in each project's own docs, and in the code for the claims that matter most. I did not install and test the other tools. Most of them ship new versions every week, so if something is out of date, [tell me](https://github.com/dev-aly3n/aipager/issues) and I will fix it.*

## Which one should I pick?

| You want | Pick |
|---|---|
| The official way, with nothing to set up | [Remote Control](https://code.claude.com/docs/en/remote-control) |
| Claude to work while your computer is off | [Claude Code cloud sessions](https://code.claude.com/docs/en/claude-code-on-the-web) |
| Claude in your team's Slack | [Claude Tag](https://claude.com/docs/claude-tag/overview) |
| One polished app for Claude, Codex and more | [T3 Code](https://t3.codes) |
| An encrypted app and no account | [Paseo](https://paseo.sh) |
| The same session in the terminal and on the phone, on your own hub | [HAPI](https://hapi.run) |
| Discord, Slack, Feishu, LINE or another chat app | [cc-connect](https://github.com/chenhg5/cc-connect) |
| Your own Claude Code in Telegram, alone or with a team | [aipager](https://aipager.run/en) |

## How do they compare?

Two columns matter more than people expect. One is whether a new session asks you before a risky step, because that is what you will be tapping on your phone. The other is what happens when a second person joins.

| | Where you use it | Does a new session ask first? | More than one person |
|---|---|---|---|
| **aipager** | Telegram | Yes, for risky steps | A role for each person; a `user` has no shell |
| **Remote Control** | Claude app, browser | Your Claude Code mode decides | Others can read through a link |
| **T3 Code** | iOS, Android, web, desktop | No, Full access is the default | Guest link to one thread, for 24 hours |
| **Happy** | iOS, Android, web, desktop | Desktop app: an AI reviewer decides. CLI: yes | Invite people to steer a session |
| **Orca** | Desktop, iOS and Android (beta) | No, it skips prompts by default | People you add to a bot |
| **Paseo** | iOS, Android, web, desktop | Yes, for risky steps | Owner and collaborator accounts |
| **HAPI** | Web, iOS, Android, Telegram | Yes | Separate users, sessions not shared |
| **CloudCLI** | Phone browser | Your Claude settings decide | One user when you host it |
| **cc-connect** | 13 or more chat apps | Yes, in its sample config | Roles for chat commands and rate limits |
| **TeleCoder** | Telegram | Yes, for risky steps | Admins, contributors, spectators, approvers |
| **claude-code-telegram** | Telegram | No, buttons are an option | One list of allowed people |
| **ccgram** | Telegram | No, it skips prompts by default | One list of allowed people |

Every tool here that starts without prompts lets you change that, and aipager has a Full access mode too. The difference is what you get before you touch any setting.

## What does Anthropic offer?

**Remote Control** shows the Claude Code session on your computer in the Claude app. It has push notifications and a diff view, and there is no bot to create. It needs a claude.ai plan and does not work with API keys, Bedrock, Vertex, Foundry or a gateway. If you close the terminal, the session goes offline until you bring it back. I compared it with aipager in detail in [aipager vs Claude Code Remote Control](/en/vs/claude-code-remote-control).

**Cloud sessions** run on Anthropic's machines, so your computer can be off. They work on a clone of your repository, not on the folder on your computer.

**Channels** brings Telegram, Discord or iMessage into a session that is already open. It is a research preview, and its Telegram plugin sends approval buttons only to direct messages.

**Claude Tag** lives in Slack, on Team and Enterprise plans. Anyone in the channel can steer the same task. It runs in a cloud sandbox and nobody approves each step: an automatic check does.

## Which apps are worth a look?

**[T3 Code](https://t3.codes)** is the one most people will compare the others with. It is free and open source, it runs on macOS, Windows and Linux, and it drives Claude Code, Codex, Copilot and many more from one interface. Diffs, worktrees and pull requests are built in. If you want an app and use several agents, I would start here. Change the permission mode first if you want to be asked. Push notifications need its T3 Connect account.

**[Happy](https://happy.engineering)** has an end-to-end encrypted phone app and a voice agent that can read a permission request to you. The original command that wraps Claude Code still works but is in maintenance mode. The new desktop app runs Happy's own agent by default.

**[Orca](https://orca.dev)** is a workspace for many agents in parallel. It can run the raw CLI or a chat view, and switch between them. It treats each worktree as the sandbox, which is why it turns prompts off.

**[Paseo](https://paseo.sh)** has the clearest privacy story of the apps: no forced login, an end-to-end encrypted relay that is off until you enable it, and speech recognition that can run on your own machine.

**[HAPI](https://hapi.run)** is close to aipager in spirit. It runs on a hub you host, it asks before acting, and you can move between the terminal and the phone in the same session. It even has a Telegram Mini App. The web app is free and the native apps are paid.

**[CloudCLI](https://cloudcli.ai)** is a web interface that finds the Claude Code sessions you already have. You host it yourself and solve remote access and HTTPS yourself.

## Which chat bots are worth a look?

**[cc-connect](https://github.com/chenhg5/cc-connect)** covers the most ground by far: Slack, Discord, Telegram, Feishu, LINE and others, with more than ten agents and scheduled jobs. If your chat app is not Telegram, this is probably your answer. Set its list of allowed people first, because on Telegram it is open to everyone until you do.

**[TeleCoder](https://telecoder.dev)** is the closest to aipager. It drives the real `claude` in Telegram, it has roles, and it adds conversation branches and scheduled loops that aipager does not have. It has no dashboard, by choice, and turns voice into text in the cloud.

**[claude-code-telegram](https://github.com/overwirehq/claude-code-telegram)** adds cron jobs, GitHub webhooks and a spending limit per person. **[ccgram](https://github.com/alexei-led/ccgram)** sits on top of tmux and can adopt a session that is already running, and it has a Mini App with a live terminal.

## Can I just use SSH and tmux?

Yes, and it is a fine answer. An SSH app, tmux and Tailscale give you the whole terminal with any sign-in, for little or no money. You type into a terminal on a small keyboard, and nothing tells you that Claude is waiting unless you add a notification hook yourself.

## Where does aipager fit?

Many of the pieces exist elsewhere. Others have roles, others have a Mini App, others run the real `claude`. What I did not find in any other tool on this page is all of this together:

- **Your own Claude Code.** The same `claude` in a real terminal on your computer, with your settings, skills and `CLAUDE.md`. Close the terminal and it keeps running. Attach again and it is the same session.
- **Roles that reach Claude's tools.** A `user` can ask for changes but cannot have Claude run a shell command, and their edits land only inside the folder you chose. `read_only` can only watch. Each message runs with its sender's rights, and each Allow is posted with a name.
- **Asking is the default.** New sessions run safe steps and stop at the risky ones, with Allow and Deny in the chat, in groups too.
- **A dashboard inside Telegram.** Sessions, diffs, usage and settings, with no other app to install.
- **Any sign-in Claude Code supports,** including an API key, a gateway, Bedrock, Vertex and Foundry.
- **Voice that stays on your machine,** if you add the optional voice package.

![The aipager Mini App in Telegram: every session at a glance on the left, and the diff of what Claude changed on the right](/blog/img/miniapp.webp)

It is free, MIT licensed, and there is no aipager server or account.

## When is aipager the wrong choice?

- You use Codex or other agents too. aipager is for Claude Code only.
- You do not use Telegram. There is no other client.
- Your computer runs Windows. aipager runs on Linux and macOS.
- You want end-to-end encryption. Bot chats go through Telegram's servers, so aipager is not a privacy tool.
- You want scheduled jobs, or commit and pull request buttons. aipager has neither; you ask Claude.
- You want a big community. aipager is young and much smaller than T3 Code, Happy or cc-connect.

## So what should I do?

Try the one that matches your first row, and give it a day. If that is Telegram, aipager takes four commands:

```sh
curl -fsSL https://aipager.run/install | sh
aipager config
aipager service install
aipager session api
```

The setup is in [How I control Claude Code from my phone with Telegram](/en/blog/claude-code-from-my-phone-with-telegram), and the team side is in [How to share Claude Code with your team in a Telegram group](/en/blog/share-claude-code-with-your-team).

*Written against aipager 1.10.3.*
