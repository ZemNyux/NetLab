# NetLab

<p align="center">
  <a href="https://netlab-gamma.vercel.app/"><strong>🚀 Open the live demo</strong></a>
  ·
  <a href="https://netlabsystem.netlify.app/"><strong>Netlify mirror</strong></a>
</p>

<p align="center">
  <img src="screenshots/netlab-workspace.png" width="100%" alt="NetLab workspace showing a sample infrastructure topology" />
</p>

<p align="center">
  <strong>An interactive system-design lab for experimenting with infrastructure, traffic, bottlenecks, and failure scenarios.</strong>
</p>

<p align="center">
  <a href="https://github.com/ZemNyux/NetLab/actions/workflows/ci.yml"><img src="https://github.com/ZemNyux/NetLab/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status" /></a>
  <img src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white" alt="TypeScript strict" />
  <a href="https://github.com/ZemNyux/NetLab/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ZemNyux/NetLab" alt="MIT License" /></a>
</p>

> NetLab is an educational, request-level simulation. It is not a packet-level network emulator, a production observability platform, or a replacement for load-testing real services.

## Why I built it

I wanted a practical way to explore system-design trade-offs instead of only reading about them. NetLab lets me assemble a small infrastructure, generate a repeatable workload, introduce constraints or failures, and inspect how those choices affect request paths, latency, queues, and availability.

The goal is to make concepts such as load balancing, caching, capacity limits, and bottlenecks observable and testable in one interactive environment.

## Project ownership and development

NetLab is developed and maintained as an individual project. I own the project direction, make the architecture and product decisions, integrate the application, and maintain the public releases.

AI coding assistants were used as development tools during implementation. I do not present the project as code written without AI assistance: the repository is the integrated product I take responsibility for, including its behavior, limitations, and future work.

The best way to evaluate the work is to inspect the implementation and tests linked below, run the project locally, and experiment with the live demo.

## What you can do

- **Build an architecture:** create and connect 13 component types on a node-based canvas. Move, duplicate, delete, rename, multi-select, undo, redo, zoom, and fit the topology.
- **Generate traffic:** use constant, Poisson, burst, or ramp arrival patterns. Configure duration, seed, read/write mix, network latency, and packet loss.
- **Explore routing:** compare Round Robin, Weighted Round Robin, Least Connections, Least Response Time, and Random load-balancer policies.
- **Model constrained resources:** configure component capacity, concurrency, queue limits, processing delay, and failure probability.
- **Experiment with caching:** inspect cache hits and misses, TTL expiration, hot-key reuse, write invalidation, and LRU/LFU/FIFO eviction.
- **Inject faults:** take components offline, degrade them, introduce request failures, rate limits, traffic spikes, firewall drops, and network loss.
- **Inspect results:** review request samples, event logs, throughput, latency percentiles, errors, availability, utilization, queue estimates, cache hit ratio, and database visits.
- **Replay experiments:** move through a run's event timeline and inspect request paths and node visits. Save and restore experiment snapshots by rerunning the original architecture and workload.
- **Learn by doing:** use eight starter architectures, 17 guided lessons across three levels, and five measurable challenges.
- **Keep your work:** save the current architecture and recent experiment history in the browser, or import/export a versioned JSON architecture.

## How the simulator works

The simulation logic is separated from the React interface. The UI edits a versioned architecture model; the engine receives that architecture and a workload and returns request samples, events, time-series data, per-node metrics, and findings.

```mermaid
flowchart LR
  UI[React workspace and canvas] --> V[Topology validation]
  V --> M[Versioned architecture model]
  M --> S[Seeded simulation engine]
  S --> R[Requests, events, and metrics]
  R --> O[Replay, charts, logs, and findings]
  M <--> P[Local persistence and JSON import/export]
```

### Core implementation

The main simulation implementation is in [`src/model.ts`](src/model.ts).

- **Virtual event scheduling:** a binary-heap event queue orders scheduled arrivals and completions by virtual time, preserving insertion order when timestamps tie.
- **Repeatable workloads:** a seeded pseudo-random number generator controls stochastic behavior. Repeating an experiment with the same architecture, workload, and seed produces repeatable request samples and event history.
- **Graph-based routing:** requests follow outgoing directed connections. A load balancer chooses among its direct backends according to the selected policy; disconnected or invalid paths do not silently become successful requests.
- **Finite resources:** server-like components reserve a bounded number of service slots. The model estimates waiting time and rejects work when its estimated queue exceeds the configured limit.
- **Cache behavior:** the Redis-like cache models key reuse, TTL, capacity, eviction, read hits, cache fills, and write invalidation. It is deliberately a simplified teaching model, not an implementation of Redis.
- **Analysis findings:** rule-based checks use simulation output to highlight potential saturation, limited backend redundancy, low cache hit ratio, and high tail latency.

### Metric definitions

| Metric | Meaning in NetLab |
|---|---|
| Throughput | Successful completions divided by the configured simulation duration |
| Average latency | Mean completion time minus request creation time |
| P50 / P95 / P99 | Nearest-rank latency percentiles from collected request samples |
| Error rate | Failed samples divided by all generated samples |
| Availability | Successful samples divided by all generated samples |
| Utilization | Reserved service time divided by modeled duration and parallel slots, capped at 100% |
| Queue length | Estimated peak waiting count derived from queue wait and service time |
| Cache hit ratio | Cache hits divided by cache hits plus read misses; writes are excluded |
| Database load | Visits to database and read-replica nodes |

Requests already created during the arrival window are allowed to finish during a drain period. As a result, summary throughput can include completions after the arrival window, while the per-second completion chart only shows completions inside the configured duration.

## Technology

- React 19
- TypeScript in strict mode
- Vite
- `@xyflow/react` for the node-based architecture editor
- Recharts for monitoring charts
- Vitest and React Testing Library
- Playwright for browser-level workflows

The application runs in the browser and does not require an account, API key, or backend service.

## Code map

| Path | Responsibility |
|---|---|
| [`src/App.tsx`](src/App.tsx) | Main workspace composition and application flows |
| [`src/ArchitectureCanvas.tsx`](src/ArchitectureCanvas.tsx) | Interactive node-and-edge architecture editor |
| [`src/model.ts`](src/model.ts) | Architecture types, validation, event scheduling, simulation, metrics, and findings |
| [`src/model.test.ts`](src/model.test.ts) | Deterministic primitives, validation, routing, capacity, cache, and simulation tests |
| [`src/App.test.tsx`](src/App.test.tsx) | Workspace and user-flow tests |
| [`e2e/workspace.spec.ts`](e2e/workspace.spec.ts) | Browser-level end-to-end workflows |
| [`.github/workflows/ci.yml`](.github/workflows/ci.yml) | Automated verification workflow |

## Verification

The repository includes:

- **18 unit and integration test cases** across the simulator and workspace test files.
- **7 Playwright end-to-end scenarios** covering experiment execution, routing comparisons, snapshots, architecture selection, event inspection, and workspace interactions.
- A GitHub Actions workflow configured to install dependencies and Chromium, then run type checking, linting, tests, the production build, and browser tests.

Run the checks locally:

```bash
pnpm install
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

Requirements: Node.js 20.19+ or 22.12+, and pnpm 11.25+.

Start the development server:

```bash
pnpm dev
```

The production build is written to `dist/`.

## Data and privacy

Architecture data, lesson progress, and recent experiment snapshots are stored in browser `localStorage`. NetLab does not send telemetry or require a remote service. Clearing the site's browser data removes locally stored project data, so export architectures you want to keep.

## Current limitations

I want the model's boundaries to be explicit. NetLab is useful for learning and controlled comparisons, but its results should not be mistaken for production capacity predictions.

- It is a request-level model, not a packet-level network simulator. Each hop uses a simplified fixed network delay.
- Health and failure behavior are simplified. There is no persistent crash recovery, in-flight cancellation, retry policy, circuit breaker, bulkhead isolation, replication lag, or consistency model.
- Queue depth is estimated from reserved service slots rather than modeled as a full queueing system.
- Cache popularity, payload impact, memory bounds, and queue processing are simplified abstractions.
- The simulator runs synchronously on the browser's main thread. A Web Worker is a planned improvement.
- Event playback reconstructs node visits and active request paths from deterministic samples; restoring a snapshot reruns the experiment rather than restoring an in-memory engine checkpoint.
- CAP, consistency, circuit breakers, and replication lag appear as learning concepts, not as fully simulated mechanisms.
- A run is capped at 50,000 generated arrivals to keep browser work bounded.
- Bundle size and runtime performance still need a systematic performance review on representative devices and larger topologies.

## Roadmap

1. Move simulation work to a Web Worker and improve per-hop resource timing for replay.
2. Add checkpoint-based state restoration and scheduled fault injection.
3. Model retries, circuit breakers, and bulkhead isolation.
4. Expand architecture comparisons and advanced guided labs.
5. Establish repeatable browser performance targets and complete accessibility review.

## License

MIT. See [`LICENSE`](LICENSE).
