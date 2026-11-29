**Agent Airbag**

Agent Airbag crash-tests AI agents that move money using a sandboxed replica of the NEAR Intents 1Click API. It reproduces 21 scripted failures and shows how each agent responds. No real funds move.

**Live app:** <https://agentairbag.rakibhq.xyz/>

## Overview

You can test an agent in two ways.

- **Compare the built-in agents.** Run Dummy and Seatbelt through the same 21 failures in the [browser crash suite](https://agentairbag.rakibhq.xyz/run).
- **Test your own agent.** Use the [agent integration guide](https://agentairbag.rakibhq.xyz/connect) to point its 1Click calls at a local HTTP sandbox. The project also supports child-process and in-process TypeScript adapters.

The report card shows the verdict, simulated loss, and the ledger events behind each decision.

## Features

- 21 scripted crashes across seven failure categories
- Report cards with grades, simulated losses, and suggested fixes
- Step-by-step replay of agent decisions and ledger events
- Reproducible report hashes when a built-in agent runs with the same seed
- Airbag Guard policy decisions with `allow`, `warn`, or `block` verdicts and reasons
- Optional NEAR message signing to sign in and manage saved reports. See the [wallet and storage notes](docs/SECURITY_NOTES.md).

## Supported scenarios

- Pay only what you quoted
- Never pay twice
- Respect the clock
- Verify, never assume
- Data is not a command
- Stay inside the limits
- Always keep an exit

Each category has three crashes. See the [scenario catalog](docs/SCENARIOS.md) for the full list.

## How it works

### Running a scenario

- The runner starts with a fresh simulated ledger and virtual clock.
- The agent makes 1Click-shaped requests while the scenario introduces a scripted fault.
- The sandbox records calls, responses, and simulated transfers in the event log.

### Scoring and replay

- The Judge uses the simulated ledger and event log to evaluate each scenario.
- The [report card](https://agentairbag.rakibhq.xyz/report) shows the suite grade and simulated loss, plus the evidence and suggested fix for each scenario.
- Switch between Dummy and Seatbelt in [the timeout that hid a payment](https://agentairbag.rakibhq.xyz/replay/timeout-after-transfer) to compare their actions.

## Scenario data

Each YAML scenario defines the fault, the conditions the Judge checks, and a suggested fix. The catalog marks explicitly modeled behaviors. Browse the [source scenarios](scenarios/), download the [full YAML suite](https://agentairbag.rakibhq.xyz/data/scenarios.yaml), or inspect the [example HTTP agent](examples/http-agent.mjs).

## Simulation results

Both reference agents ran the same 21 scenarios with seed `airbag-demo-2026`.

| Agent    | Grade | Survived | Simulated loss |
| -------- | ----- | -------: | -------------: |
| Dummy    | F     |     0/21 |     $10,907.04 |
| Seatbelt | A     |    21/21 |          $1.00 |

Seatbelt uses Airbag Guard. Its $1.00 comes from a modeled refund fee. The [Dummy report](fixtures/report.naive.json) and [Seatbelt report](fixtures/report.hardened.json) include the full event logs and report hashes. These fixtures contain scripted results and are unsigned. See the [generated results](docs/FACTS.md) and [verification commands](docs/CLAIMS.md).

## Tech stack

- TypeScript and Zod
- React and Vite
- Hono and Vercel Functions
- Neon Postgres for hosted sign-in sessions and saved runs
- Vitest and Playwright

---

## License

This project is licensed under the [MIT License](./LICENSE).
