---
title: "aipager vs Claude Code Remote Control: which one should you use?"
description: Remote Control is Anthropic's built-in way to drive Claude Code from your phone. aipager does it from Telegram. Where each one fits, checked against both docs.
date: 2026-12-09
slug: aipager-vs-claude-code-remote-control
cover: /blog/covers/aipager-vs-claude-code-remote-control.en.png
coverTitle: aipager vs Claude Code Remote Control
tags: [claude-code, remote-control, telegram, aipager, comparison]
---

**TL;DR:** Remote Control is Anthropic's own way to continue a Claude Code session from the Claude app or claude.ai/code. If you sign in with a claude.ai plan, it is the easier choice: there is nothing to install on your computer, and you get a native app with push notifications. aipager puts the session in Telegram, through a bot you own. It fits where Remote Control does not run: an API key, a gateway or proxy, a long-lived `claude setup-token` sign-in, Claude Code's background traffic switched off, or a team that wants to steer one session from a group. In both, Claude runs on your own computer.

*Checked on December 9, 2026, against Anthropic's [Remote Control documentation](https://code.claude.com/docs/en/remote-control) and aipager 1.8.2. Remote Control changes often, so check its page for anything newer.*

## What is the difference between aipager and Remote Control?

Remote Control is a feature of Claude Code, made by Anthropic, that you use from the Claude app or a browser. aipager is a separate open-source tool (MIT) that you use from Telegram. Both send your prompts to a Claude Code session on your own machine and bring its questions back to you.

| | Claude Code Remote Control | aipager |
|---|---|---|
| Made by | Anthropic, built into Claude Code | Independent, open source (MIT) |
| Where you use it | Claude app (Code tab), claude.ai/code | Telegram, through your own bot |
| Setup | `claude remote-control` or `/remote-control` | Install, create a bot, run `aipager config` |
| Sign-in | A claude.ai plan: Pro, Max, Ultra; Team or Enterprise once an Owner turns it on. Not a `claude setup-token` token | Whatever your Claude Code already uses |
| API key or gateway | Not supported | Works; API key tested, auth token partly, `apiKeyHelper` not yet |
| Bedrock, Google Cloud, Foundry | Not supported | Should work, not tested yet |
| `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` set | Unavailable | Works; core flow tested, multiple-choice questions not yet |
| Zero Data Retention or HIPAA organization | Can't be turned on | Not blocked, but the chat goes through Telegram; your rules decide |
| Where the conversation is kept | Anthropic's servers, under its data usage policy | Telegram's servers, in your chats |
| Other people | A share link to read the conversation | A Telegram group with roles |
| You close the terminal | Offline until you bring it back | The session keeps running |
| Phone app | Native app, push notifications | Telegram |
| Started from | The CLI, the Desktop app or VS Code | The CLI or Telegram, on Linux or macOS |
| Price | Needs a paid claude.ai plan | Free; Claude usage is on your plan or key |

## When is Remote Control the better choice?

When you sign in to Claude Code with a claude.ai plan and work alone, Remote Control is the simpler pick. It is Anthropic's own feature, so there is no bot to create and no extra service to install.

- **Nothing to set up.** Run `claude remote-control`, or type `/remote-control` in a session you already have, and open the link or the QR code on your phone.
- **A real app.** It lives in the Code tab of the Claude app and at claude.ai/code. You get push notifications when Claude needs a decision or finishes a long task, a diff pane, photos and files you can attach, and a model picker.
- **It recovers by itself.** If your laptop sleeps or the network drops, Claude Code reconnects when the machine is back online.
- **Many sessions from one process.** Server mode runs many sessions at once (32 by default, set with `--capacity`), and you can start new ones from the phone.
- **One less service in the path.** Your messages go through Anthropic only, not through Telegram or a tunnel.

## When does aipager fit better?

When Remote Control can't run in your setup, or when more than one person needs to drive the same machine. These are the cases:

- **Remote Control doesn't accept your sign-in.** Remote Control does not support API keys (`ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `apiKeyHelper`), Amazon Bedrock, Google Cloud's Agent Platform, Microsoft Foundry, or an `ANTHROPIC_BASE_URL` that points at a gateway or proxy, and it refuses the long-lived token from `claude setup-token` (`CLAUDE_CODE_OAUTH_TOKEN`). aipager starts your own `claude` with your own environment and settings, so it signs in the way your terminal does. An API key behind a custom `ANTHROPIC_BASE_URL` is part of its release tests, and a `setup-token` sign-in is on its tested everyday path.
- **Your organization blocks it.** Organizations with Zero Data Retention or the HIPAA configuration can't turn Remote Control on, because it keeps the session transcript on Anthropic's servers. aipager does not send your session through Anthropic's servers for the remote part, but your messages do pass through Telegram, which keeps your chat history. Check that against your own rules before you use either.
- **You switched off Claude Code's background traffic.** With `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` or `CLAUDE_CODE_DISABLE_FEATURE_FLAGS` set, Remote Control is unavailable. aipager's release tests run with `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` on, and live cards, replies and permission prompts work there. Claude's multiple-choice questions have not been tested with it, and `CLAUDE_CODE_DISABLE_FEATURE_FLAGS` has not been tested at all.
- **A team shares one machine.** In a Telegram group each member gets a role (`owner`, `admin`, `user` or `read_only`), and each message runs with its sender's role. With Remote Control, a session belongs to your own claude.ai account, and you can share it by link so other people can read the conversation.
- **Sessions should outlive the terminal.** aipager runs Claude inside `dtach`, so a session keeps working after you close the terminal, lose SSH or restart aipager. A Remote Control session goes offline when its terminal closes, unless you started it inside `tmux` or `screen`.
- **You want what Telegram gives you.** Voice messages are turned into text on your own computer (an optional extra), aipager's own text comes in 15 languages with Persian and Arabic right to left, and every Allow, Deny and answer goes to an audit log.

## Does Remote Control work with an API key, Bedrock or a gateway?

No. Anthropic's requirements list it as available on the Pro, Max, Ultra, Team and Enterprise plans, with "API keys are not supported". It is also not available with Amazon Bedrock, Google Cloud's Agent Platform, Microsoft Foundry, an `ANTHROPIC_BASE_URL` that points somewhere other than `api.anthropic.com`, or a sign-in through an enterprise Claude apps gateway.

## Does aipager work with an API key, Bedrock or a gateway?

With `ANTHROPIC_API_KEY` behind a custom `ANTHROPIC_BASE_URL`, as with a gateway, yes, and that is tested; a key used directly goes the same way. `ANTHROPIC_AUTH_TOKEN`, which many gateways use, is only partly tested. Bedrock, Google Cloud and Foundry should work too, but nobody has run them with aipager yet. aipager does not have a sign-in of its own: it starts the `claude` you already have, with your environment, and answers the questions Claude Code asks at start, including the one about an API key. So a session from Telegram signs in the same way `claude` does in your terminal. Settings go in the `env` block of `~/.claude/settings.json` or in `~/.config/aipager/daemon.env`; the background service does not read `export` lines in your shell profile.

What has been tested, as of aipager 1.8.2:

| Sign-in | Status |
|---|---|
| claude.ai plan | Tested, the everyday path |
| `ANTHROPIC_API_KEY` with a custom `ANTHROPIC_BASE_URL` (a gateway) | Tested end to end: a session started from Telegram, permission prompts answered from Telegram |
| `ANTHROPIC_AUTH_TOKEN` | Partly tested |
| Amazon Bedrock, Google Cloud, Microsoft Foundry, `apiKeyHelper` | Not tested. They should work, because aipager runs Claude Code as you set it up |

The end-to-end runs use the real Claude Code in a real aipager daemon, against a stand-in API and a stand-in Telegram Bot API on the same machine, not a live account or real Telegram.

One thing depends on your setup: Auto mode, aipager's default, is Claude Code's own feature. Where it isn't available for your model or plan, the session stays in Ask mode and every permission prompt comes to Telegram.

## Where does my conversation go?

With Remote Control, the session transcript (your messages, Claude's answers and its tool activity) is stored on Anthropic's servers while you are connected, and it is kept under Anthropic's data usage policy. With aipager, there is no aipager server or account: the daemon on your computer sends Telegram what you see in your chats, using your own bot token. In both cases, Claude Code itself talks to your model provider as it always does.

aipager is not a privacy tool. Telegram carries every prompt, answer and command you see in the chat. The Mini App, its dashboard inside Telegram, reaches your computer through a Cloudflare tunnel by default. You can turn the Mini App off with `aipager miniapp disable`, or give it your own address.

## Can my team share one session?

With aipager, yes: add the bot to a Telegram group and give each person a role. A `user` can't run Bash or other code-running tools, and a `read_only` member only watches. Adding a member still gives them the right to run code on your computer, so treat the member list like SSH access. Remote Control sessions are tied to your own claude.ai account; you can share a session by link so others can read the conversation, and their view doesn't update live.

## What happens when I close the terminal or lose SSH?

aipager keeps the session running: Claude lives inside `dtach`, so closing the terminal, losing SSH or restarting aipager does not stop it, and `aipager session <name>` attaches to it again. A reboot does end it, though the conversation can be resumed. Remote Control reconnects on its own after sleep or a network drop. If you close its terminal the session goes offline until you bring it back, and in server mode it gives up after about 10 minutes without a connection.

## What does each one cost?

aipager is free and MIT licensed, and Claude Code keeps using whatever plan or key it already uses. Each time the aipager daemon starts, it sends one short prompt to Haiku on your sign-in, to check that the sign-in works. Remote Control comes with Claude Code, and it needs one of the claude.ai plans above.

## What can't aipager do?

- It runs on Linux and macOS only.
- You set it up yourself: a Telegram account, a bot of your own from @BotFather, and Python 3.10 or newer (or Docker, Nix or Snap).
- Your messages pass through Telegram, and the Mini App goes through a Cloudflare tunnel unless you turn it off.
- A reboot ends running sessions.
- In a group, the limits on a member who has Bash are best effort. Only give Bash to someone you would give a shell.
- It is marked beta.

If none of the cases above apply to you, start with Remote Control. If one does, aipager is the way to keep using Claude Code from your phone.
