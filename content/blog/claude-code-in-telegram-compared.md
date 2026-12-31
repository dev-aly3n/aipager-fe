---
title: "Claude Code in Telegram: Anthropic's Channels, the community bots and aipager compared"
description: Three ways to run Claude Code from a Telegram chat, checked against their docs and source. Where each one is the better choice, and what aipager adds.
date: 2026-12-13
updated: 2026-12-25
slug: claude-code-in-telegram-compared
cover: /blog/covers/claude-code-in-telegram-compared.en.png
coverTitle: "Claude Code in Telegram: three ways, compared"
tags: [claude-code, telegram, aipager, comparison]
---

**TL;DR:** There are three kinds of way to put Claude Code in Telegram. **Anthropic's Channels** plugin is official and the quickest to try, but it is a research preview: it sends approval buttons only to direct messages, it has no roles, and it stops when the session closes. **Community bots** differ a lot. This post looks closely at claude-code-telegram, which runs Claude through the Agent SDK, leaves approval buttons off by default, and adds scheduled jobs and webhooks. **aipager** drives the same `claude` you run by hand. It has an Allow and Deny button for every risky step, team roles in groups, sessions that outlive the terminal, any sign-in Claude Code supports, and a Mini App dashboard inside Telegram. None of the three costs anything on top of Claude itself.

*Checked on December 13, 2026, against the [Channels docs](https://code.claude.com/docs/en/channels), the source of Anthropic's [Telegram plugin](https://github.com/anthropics/claude-plugins-official/tree/main/external_plugins/telegram) (0.0.7), the [claude-code-telegram README](https://github.com/overwirehq/claude-code-telegram) and aipager 1.8.2. All three change fast. If something here is out of date, [tell me](https://github.com/dev-aly3n/aipager/issues) and I will fix it.*

*Corrected on December 25, 2026: an earlier version called claude-code-telegram the most starred community bot. That is cc-connect. It also read as if only aipager had roles, a Mini App and the real `claude`. Other bots have some of these too, and they are in [the wider comparison](/en/blog/best-ways-to-control-claude-code-from-your-phone).*

## Which one should I use?

If you work alone and only want to message Claude from your phone now and then, try Channels first: it is Anthropic's own and needs no extra software apart from Bun. If you want a bot that runs jobs on a schedule or reacts to GitHub webhooks, look at claude-code-telegram. If a team shares the bot and each person needs their own role, or you want to see and approve each step as it happens, use aipager. It also works with every sign-in Claude Code supports, Bedrock, Vertex, Foundry and gateways included.

| | Channels (Telegram plugin) | claude-code-telegram | aipager |
|---|---|---|---|
| Made by | Anthropic, research preview | Community, MIT | Me, MIT |
| What runs | The `claude` session you started with `--channels` | Claude through the Agent SDK | The same `claude` you run by hand, in a real terminal |
| Sign-in | claude.ai or a Console API key | CLI login or API key | Any: plan, API key, gateway, Bedrock, Vertex, Foundry |
| Risky steps | Allow and Deny, sent to allowlisted DMs | Approved in advance; Allow and Deny is an option, off by default | Allow and Deny (and Allow always when offered), in DMs and groups |
| Groups | Mention to trigger, optional member list | One topic per project | A role for every member |
| What you see | What Claude sends with its reply tool | Tool names and reasoning, live (on by default) | One live card per turn |
| Close the terminal | Messages stop with the session (keep it alive in tmux yourself) | Runs as its own process | Sessions keep running |
| Voice notes | Handed to Claude as a file | Voxtral, Whisper or whisper.cpp | Turned into text on your machine (optional add-on) |
| Dashboard | None | No Mini App | Mini App |
| Also | Discord, iMessage, webhooks | Cron jobs, webhooks, cost limits | 15 languages, audit log, usage |

## What is Channels, and when is it the better choice?

Channels is Anthropic's way to push messages into a Claude Code session that is already running. A channel is an MCP server, and Telegram, Discord and iMessage come as official plugins in the research preview. You create a bot with @BotFather, install the plugin, start Claude Code with `claude --channels plugin:telegram@claude-plugins-official`, and pair your account with a code.

It is the better choice when you want something official, with nothing to keep running apart from your session. It also covers Discord and iMessage, which aipager does not, and a channel can take webhooks from CI or monitoring as well as chat.

The limits come from what it is: a bridge into one open session. In Anthropic's words, "Events only arrive while the session is open". Claude answers through a `reply` tool, so the chat shows what Claude chooses to send, not each step it takes. It needs a claude.ai login or a Console API key and is "not available on Amazon Bedrock, Google Cloud's Agent Platform, or Microsoft Foundry". On Team and Enterprise plans an owner has to turn it on first.

## Can a team share Channels in a Telegram group?

They can talk to Claude there, but only the people on the direct message allowlist can approve: by default, just you. A group is opted in by its ID, and by default the bot answers only when it is mentioned or replied to. You can limit which members may trigger it, and everyone allowed has the same power.

Permission prompts never go to a group. The plugin's source says so directly: "Groups are intentionally excluded", and the Allow and Deny buttons go to the people on the direct message allowlist instead. The docs add a warning for that list: "Anyone who can reply through the channel can approve or deny tool use in your session."

Voice notes, audio and documents reach Claude as a Telegram file ID that it can download. The plugin does not turn speech into text.

## What do community bots like claude-code-telegram do?

Many wrap Claude in a bot of their own. The most starred one made only for Telegram, [claude-code-telegram](https://github.com/overwirehq/claude-code-telegram) (about 2,800 stars, MIT according to its README), runs Claude through the Agent SDK, with the CLI as a fallback, and keeps a session per user and project.

By default it does not ask you before each action. It checks that file paths and shell commands stay inside one approved folder. You can turn on an Allow and Deny prompt (`INTERACTIVE_TOOL_APPROVAL`, off by default) for the tools you name, `Bash`, `Write` and `Edit` unless you change them, and a prompt nobody answers within 60 seconds is denied. Access is a list of Telegram user IDs, with a spending limit for each person ($10 unless you change it). It does a lot that aipager does not: jobs on a cron schedule, a webhook server for GitHub events, and, in its classic mode, exporting a session as Markdown, HTML or JSON. Voice notes are transcribed with Mistral Voxtral, OpenAI Whisper or a local whisper.cpp.

There are dozens more, and they do not all work this way. cc-connect has far more stars and covers 13 or more chat apps. TeleCoder drives the real `claude` in Telegram and has roles. ccgram works on top of tmux and has a Mini App of its own. I compare them in [The best ways to control Claude Code from your phone](/en/blog/best-ways-to-control-claude-code-from-your-phone).

## How is aipager different?

aipager does not run Claude for you: it sits next to the Claude Code you already use. Each session is the same `claude` you would type yourself, running in a real terminal inside `dtach` on your own computer, so your settings, your `CLAUDE.md` and your skills all apply. Claude Code's hooks tell aipager about every step, and aipager turns each turn into one live card in the chat: the tool calls, the context, the cost and the changed lines, then the answer.

### Every risky step is a button

Claude Code still decides what needs asking. When it asks, the card turns into a prompt with the real command under Claude's own description of it, and the buttons `✅ Allow`, `❌ Deny` and `⏹ Stop`, plus `🟢 Allow always` when Claude Code offers a standing rule. Questions come the same way, with a button for each answer. A button left from a finished task refuses instead of acting on the next one, and every tap is written to an audit log with the name of who tapped.

### A team with roles, in one group

Put the bot in a group and give each member a role: `owner`, `admin`, `user` or `read_only`, or a custom role of your own. Each message runs with its sender's rules, and each tap is checked against the role of whoever tapped. If two people's messages end up in one turn, the turn runs under the stricter rules of the two. Members without admin rights start their sessions only inside the chat's root folder, one shared folder for a group unless you pick another.

### Sessions that keep running

Close the terminal or lose SSH, and nothing stops. The daemon runs as a systemd or launchd service, and the sessions live in `dtach`, so `aipager session api` attaches to the same session again when you are back. One chat can hold many sessions, and a pinned message at the top always says which one needs you.

### Any sign-in Claude Code supports

aipager uses whatever Claude Code is signed in with: a claude.ai plan, an API key, a gateway in `ANTHROPIC_BASE_URL`, Bedrock, Vertex or Foundry.

## What is in the Mini App?

A whole dashboard, inside Telegram. `/app` or the menu button next to the message box opens it from your private chat with the bot, and it is served by the aipager daemon on your own computer. If you are in a group too, a row at the top switches to the group's sessions, with your role there.

![The Mini App: every session at a glance on the left, and the diff of what Claude changed on the right](/blog/img/miniapp.webp)

- **Sessions.** One tile per session, with a ring for how full its context is, its folder, model and cost, and a line that sums up the chat, such as "2 working, 1 resting". Working sessions glow.
- **Needs you.** Sessions waiting on a permission or a question sit in a tray at the top. **Answer in chat** sends that prompt, with its buttons, back to the bottom of the chat.
- **A session's page.** Stop or Resume with one tap and every other action in its ⋮ menu, the latest reply, a strip of the last tool calls, a full timeline, and the model and effort controls, which switch a running session without a restart. Changed files open in a diff viewer: red is what Claude took out, green is what it wrote.
- **New session.** Name, folder (with your recent folders as chips), model, and then the permission mode and effort if you want them.
- **Usage.** For owners and admins: your plan limits with bars and reset times, and the tokens of today, the last 7 days, each day and each model, with a chart.
- **Settings.** Your own language for aipager's text, the chat's preferences, and, for admins, one-tap updates for aipager and Claude Code.

Every request is checked against Telegram's signature, and the page loads nothing from any other site. Everything in it can also be done from the chat.

## What else does aipager handle?

With the optional voice add-on, voice notes become text on your own computer, with faster-whisper; no audio leaves the machine. Files go both ways. `/mode` switches between Ask, Auto and Full access; Ask and Auto switch in place even while Claude works, and going to or from Full access restarts the session and keeps the conversation. `/model` and `/effort` change a running session. `/usage` shows plan limits and tokens, and `/update` checks for and installs new versions of aipager and Claude Code with one button. aipager's own text comes in 15 languages, and Persian and Arabic read right to left.

## What can't aipager do?

It is not official, it is Telegram only, and it runs on Linux and macOS, not Windows. You create your own bot with @BotFather. A reboot ends running sessions, though the conversation can be resumed. And like every option on this page, your chat goes through Telegram, so it is not a privacy tool; the Mini App also reaches your computer through a Cloudflare tunnel by default, unless you give it your own address or turn it off. Group members can run code on your computer within their role, so add people with care.

## How do I try it?

```sh
curl -fsSL https://aipager.run/install | sh
aipager config
aipager service install
aipager session api
```

Or ask Claude Code itself: "I want to install aipager". The setup and daily use are in [How I control Claude Code from my phone with Telegram](/en/blog/claude-code-from-my-phone-with-telegram), and the comparison with Anthropic's app-based option is in [aipager vs Claude Code Remote Control](/en/vs/claude-code-remote-control).

*Written against aipager 1.8.2.*
