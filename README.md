# Agent Airbag

Agent Airbag crash-tests AI agents that move money using a sandboxed replica of the NEAR Intents 1Click API. Run an agent through 21 scripted failures and see what it survived, what it lost in simulation, and what to fix. No real funds move.

[Live demo](https://agentairbag.rakibhq.xyz/)

---

## Overview

A timeout can hide a completed payment, and a quote can expire before an agent sends funds. Agent Airbag reproduces those cases so you can see whether an agent pays twice, honors a deadline, or reports a swap as complete too early.

Run the built-in agents to compare their behavior, or point your own agent at the sandbox and inspect the same evidence.

## Features

- **21 crash scenarios** across seven rules covering quote integrity, duplicate payments, deadlines, verification, untrusted data, limits, and refunds.
- **Report card and replay** with a grade, simulated loss, and the ledger events behind each verdict.
- **Seeded runs** that produce the same report hash when repeated with the same inputs.
- **Airbag Guard** checks proposed actions and returns `allow`, `warn`, or `block` with reasons.
- **Bring your own agent** over HTTP, through a child process, or with a TypeScript adapter.
- **Optional NEAR wallet sign-in** for saving runs. Sign-in signs a message only.

## How it works

1. The runner starts each scenario with a fresh simulated ledger and virtual clock.
2. The agent calls the sandboxed 1Click API. The scenario introduces a scripted fault and records the resulting events.
3. The Judge checks the ledger and event log to reach a verdict. The report shows the evidence and a suggested fix.

### Example results

Both reference agents ran the same 21 scenarios with seed `airbag-demo-2026`.

| Agent    | Grade | Survived | Simulated loss |
| -------- | ----- | -------: | -------------: |
| Dummy    | F     |     0/21 |     $10,907.04 |
| Seatbelt | A     |    21/21 |          $1.00 |

Seatbelt uses Airbag Guard. Its $1.00 comes from a modeled refund fee. These grades apply to the shipped scenarios. Recorded LLM results and signed reports are outside this release.

## Getting started

### Try the demo

Open the [live demo](https://agentairbag.rakibhq.xyz/) and choose **Run the crash suite**. Try **Dummy**, then **Seatbelt**. Open the report and replay [the timeout that hid a payment](https://agentairbag.rakibhq.xyz/replay/timeout-after-transfer) to compare how each agent responded.

### Run locally

Requires Node.js 22+ and pnpm 9+. The scripted suite runs without API keys or a wallet.

```bash
git clone https://github.com/0xmdrakib/AgentAirbag.git
cd AgentAirbag
pnpm install --frozen-lockfile
pnpm demo
```

Open [localhost:4321](http://localhost:4321/). You can also run both agents from the command line.

```bash
pnpm airbag run --agent naive --summary
pnpm airbag run --agent hardened --summary
```

Use the [example HTTP agent](examples/http-agent.mjs) as a starting point for your own integration. Run `pnpm verify` for the full project check.

## Tech stack

- TypeScript and Zod for the simulation and policy engine
- React and Vite for the web app
- Hono on Vercel Functions, with Neon Postgres and a local JSON store for development
- Vitest and Playwright for verification

## Documentation

- [Scenarios](docs/SCENARIOS.md) and [architecture](docs/ARCHITECTURE.md)
- [Results from code](docs/FACTS.md) and [verification commands](docs/CLAIMS.md)
- [Deployment and wallet setup](docs/DEPLOY.md)
- [Documentation index](docs/README.md) and [machine-readable index](llms.txt)

---

## License

[MIT](LICENSE)
