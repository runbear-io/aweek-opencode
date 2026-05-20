# Install

aweek ships as an OpenCode-focused fork with the `aweek` CLI and `/aweek:*` skills.

## Requirements

- macOS 10.15 (Catalina) or newer. Linux and Windows aren't
  supported yet.
- Node.js 20 or 22.
- An active OpenCode session.

## Install

```bash
pnpm install
pnpm build
pnpm link --global
```

This fork uses the local package entrypoint. Link it globally while developing,
then run `aweek --help` to confirm the CLI is available.

## Next: [Quickstart](/quickstart)

The 10-minute walkthrough hires your first agent and gets the heartbeat
running. Setup happens automatically on first use — no separate bootstrap
step required.
