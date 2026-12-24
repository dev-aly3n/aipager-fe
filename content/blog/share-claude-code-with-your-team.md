---
title: How to share Claude Code with your team in a Telegram group
description: One Claude Code on one machine, a Telegram group, and a role for each person. How to set it up, who can approve what, and whose account should pay for it.
date: 2026-12-25
updated: 2026-12-25
slug: share-claude-code-with-your-team
cover: /blog/covers/share-claude-code-with-your-team.en.png
coverTitle: Share Claude Code with your team in a Telegram group
tags: [claude-code, telegram, aipager, teams]
---

**TL;DR:** Put Claude Code on one machine, add your aipager bot to a Telegram group, and give each person a role. Everyone can follow the same sessions from their own phone, each message runs with its sender's rights, and every Allow is posted with the name of whoever tapped it. Three things to know first: a `user` has no shell, so only admins and the owner can have Claude run commands. By default a `user` can still approve a command an admin asked for, and one setting changes that. And a team should run on an API key or a cloud provider, not on somebody's personal Pro or Max plan.

*Checked on December 25, 2026, against aipager 1.10.3, Anthropic's [Consumer Terms](https://www.anthropic.com/legal/consumer-terms), the [Claude Code legal page](https://code.claude.com/docs/en/legal-and-compliance) and the [Claude Tag docs](https://claude.com/docs/claude-tag/overview).*

## Can a whole team use one Claude Code?

Yes, if you share the session and not the login. Claude Code itself is a program for one person at one terminal. aipager runs next to it on the same machine and connects its sessions to Telegram, so a group can prompt it, watch it work and answer its questions.

Nobody in the group needs Claude Code on their own computer, an account on the machine or a terminal. They need Telegram and a role.

![A Telegram group: a user's shell command is blocked, an admin's deploy waits for approval, a read_only member's tap is refused, and the lead's Allow is posted with a name](/blog/img/team.webp)

## Should I do this, or something else?

It depends on where your team talks and on who needs a shell.

| Your team | What fits |
|---|---|
| Works in Slack, on a Claude Team or Enterprise plan | [Claude Tag](https://claude.com/docs/claude-tag/overview), Anthropic's own. It runs in a sandbox, not on your machine |
| Every developer needs a full shell all day | A Claude Code for each of them, on their own computer |
| One person, several devices | [Remote Control](/en/vs/claude-code-remote-control), or aipager in a private chat |
| A few people around one machine, some of whom should only ask or watch | A Telegram group with aipager |

The last row is what the rest of this post is about: a small team with a staging box, a lead who wants to approve the risky steps, a product manager who wants to see progress without asking for it.

## Whose account should it run on?

Not your personal plan. Anthropic's Consumer Terms cover Free, Pro, Max and Ultra, and they say you may not "make your Account available to anyone else". I am not a lawyer, but a group of people prompting a machine that is signed in with your Max plan looks like exactly that.

Use an API key from the Claude Console, or Amazon Bedrock, Google Cloud or Microsoft Foundry, billed to the company. Anthropic's legal page says its rules do not restrict setting up a key "for use by the customer's own authorized users", as long as the usage is billed to the key's owner and not resold. On Claude Team or Enterprise, each member signs in with their own account, so ask your admin or Anthropic before you put one seat behind a group.

A separate key is the safer choice anyway. You can put a spend limit on it, and revoking it does not sign you out of your own Claude Code. aipager has no sign-in of its own: it uses whatever Claude Code on that machine is set up with.

## How do I set it up?

Install aipager on the machine and connect your own private chat first. That part is four commands, and it is covered in [How I control Claude Code from my phone with Telegram](/en/blog/claude-code-from-my-phone-with-telegram). I would use a spare machine or a VM for a team, not the laptop with your whole life on it.

Then add the group:

1. Add your bot to the Telegram group and make it an admin with the right to pin messages. It needs that for the status bar at the top.
2. Run `aipager config` on the machine and pick **Add a group scope**.
3. Send `/start` in the group so the wizard can find it.
4. Add yourself as `owner`, then each person with a role. The default is `user`.
5. Choose the members' root folder. This is the only place a `user` can work, so put the project inside it.

The wizard reloads the running daemon, so nothing restarts. If you prefer a script, the same thing without questions looks like this:

```sh
aipager setup detect-group      # send /start in the group first
aipager setup group --chat-id -1001234567890 --label team \
  --member 111111111:alice:owner \
  --member 222222222:bob:user
```

Use one ordinary group per team. Forum topics are not supported: in a group with topics, cards and prompts may land in General.

## What can each role do?

There are four, and what counts is the role a person has in that chat.

| | `owner` | `admin` | `user` | `read_only` |
|---|---|---|---|---|
| See everything in the group | Yes | Yes | Yes | Yes |
| Send prompts | Yes | Yes | Yes | No |
| Tap Allow and Deny, answer questions | Yes | Yes | Yes | No |
| Have Claude run shell commands | Yes | Yes | No | No |
| Edit files | Anywhere | Almost anywhere | In the project | No |
| Full access mode, group settings, updates | Yes | Yes | No | No |

The row people miss is the shell. A `user` can ask Claude to explain code, plan a change and write it, but their turn cannot run the tests, install a package or make a commit. If Claude tries, the command is refused and the turn stops. Someone with the `admin` role has to ask for that step.

That is deliberate. Give `admin` only to people you would give a shell on that machine, because that is what it is: the rules that limit an admin's commands are a filter, not a wall. There should be one `owner`, the person who runs the machine. Being an admin of the Telegram group itself changes nothing in aipager.

## Who approves the risky steps?

By default, anyone except `read_only`. That includes a `user`: they cannot ask for a shell command themselves, but they can tap Allow on one that an admin's turn is waiting for.

If you want approvals to stay with the lead, turn that off in `~/.config/aipager/policy.yaml`:

```yaml
roles:
  user:
    can_approve: false
```

Check the file with `aipager policy validate`, then run `aipager service stop` and `aipager service start` to load it. Your sessions keep running. The setting also covers Claude's questions, so after this a `user` cannot answer those either.

Every decision is posted under the session's card with a name:

```
✅ x1 · Allowed · @alice · Bash: ls -la /tmp
🚫 x1 · Denied · @bob · WebFetch: https://example.com
```

The same goes into an audit log on the machine, `~/.claude/aipager-audit.jsonl`.

## What does a normal day look like?

Someone sends `/new api` and a session named api starts. After that you talk to it by replying to one of its messages, or with `/api fix the login test`. The bot ignores the rest of the group's chat, so people can discuss the work right there without Claude reading along.

Each person has their own current session, so two people can work with two sessions in one group. The pinned bar lists them all and says which one is waiting for somebody.

If you write while a colleague's turn is running, your message gets a 👀 and waits. It then runs as its own turn, with your rights and not theirs. If two people's messages do end up in one turn, the stricter rules win.

Two sessions in the same folder edit the same files, exactly as two terminals would. Give parallel work its own clone inside the root folder.

## What should I watch out for?

- **Adding someone means they can run code on your machine through Claude**, within their role. Treat the member list like SSH access.
- **Everyone in the group reads everything**: prompts, answers, commands and file names. `read_only` stops people from acting, not from seeing. If a person should not see a project, use another group.
- **It all goes through Telegram.** The bot is yours and there is no aipager server, but this is not a privacy tool.
- **Usage is not split by person.** `/usage` shows tokens by day and by model. For a hard limit, set it on the API key.
- **Removing someone takes two steps.** Remove them in `aipager config`, which takes effect at once, and then from the Telegram group, or they can keep reading.

## How do I start small?

Make a group with one colleague, give them `user`, and point the root folder at one clone of one project. Let them ask for a change, and approve it from your phone. After a day you will know whether they need `admin`, and whether you want `can_approve` off.

The full rules are in [Team mode](/en/docs/groups), and the comparison with the other Telegram bots is in [Claude Code in Telegram, compared](/en/blog/claude-code-in-telegram-compared). aipager is free and MIT licensed.

*Written against aipager 1.10.3.*
