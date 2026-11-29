**Agent Airbag**

Agent Airbag crash-tests AI agents that move money using a sandboxed replica of the NEAR Intents 1Click API. It reproduces 21 scripted failures and shows how each agent responds. No real funds move.

**Live app:** <https://agentairbag.rakibhq.xyz/>

## Overview

You can test an agent in two ways.

- **Compare the built-in agents.** Run Dummy and Seatbelt through the same failures to see where a timeout, duplicate payment, or expired quote changes the outcome.
- **Test your own agent.** Connect it to the sandbox over HTTP, as a child process, or through a TypeScript adapter.

The report card shows the verdict, simulated loss, and the ledger events behind each decision.

## Features

- 21 scripted crashes across seven failure categories
- Report cards with grades, simulated losses, and suggested fixes
- Step-by-step replay of agent decisions and ledger events
- Seeded runs with reproducible report hashes
- Airbag Guard policy decisions with `allow`, `warn`, or `block` verdicts and reasons
- Optional NEAR wallet sign-in for saving runs through message signing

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

- The Judge checks the ledger and event log to reach a verdict.
- The report shows the grade, simulated loss, supporting evidence, and a suggested fix.
- The replay shows where the two reference agents behaved differently. See [the timeout that hid a payment](https://agentairbag.rakibhq.xyz/replay/timeout-after-transfer).

## Scenario data

Each YAML scenario defines the fault, the rules the agent must satisfy, and the suggested fix. Scenarios either mirror a documented API shape or explicitly model a failure. See the [source scenarios](scenarios/) and the [example HTTP agent](examples/http-agent.mjs).

## Simulation results

Both reference agents ran the same 21 scenarios with seed `airbag-demo-2026`.

| Agent    | Grade | Survived | Simulated loss |
| -------- | ----- | -------: | -------------: |
| Dummy    | F     |     0/21 |     $10,907.04 |
| Seatbelt | A     |    21/21 |          $1.00 |

Seatbelt uses Airbag Guard. Its $1.00 comes from a modeled refund fee. See the [results generated from code](docs/FACTS.md) and [verification commands](docs/CLAIMS.md).

## Tech stack

- TypeScript and Zod
- React and Vite
- Hono and Vercel Functions
- Neon Postgres
- Vitest and Playwright

---

## License

This project is licensed under the [MIT License](./LICENSE).
