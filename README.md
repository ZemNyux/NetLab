<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:0d1117,100:1a4b8c&height=210&section=header&text=NetLab&fontSize=70&fontColor=58a6ff&fontAlignY=38&desc=Interactive%20Network%20%26%20Distributed%20Systems%20Laboratory&descSize=18&descAlignY=60" width="100%" alt="[NetLab — Interactive Network and Distributed Systems Laboratory](https://netlab-gamma.vercel.app/)" />
</p>

<div align="center">

[![CI](https://github.com/ZemNyux/NetLab/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ZemNyux/NetLab/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6?logo=typescript&logoColor=white)
[![License](https://img.shields.io/github/license/ZemNyux/NetLab)](LICENSE)

</div>

<p align="center">
  Build an infrastructure, send it synthetic traffic, and explore how architecture choices shape latency, queues, cache load, and availability.
</p>

<p align="center"><strong>A local educational simulation — not a production network emulator or monitoring tool.</strong></p>

<p align="center">
  <img src="screenshots/netlab-workspace.png" width="100%" alt="NetLab workspace showing a balanced web service topology" />
</p>

## ✨ Features

- Drag and connect 13 component types on a node-based canvas. Move, duplicate, delete, rename, multi-select, undo, redo, zoom, and fit the architecture.
- Configure traffic sources, API gateways, firewalls, load balancers, web and app servers, workers, Redis-like caches, databases, read replicas, CDNs, and message queues.
- Run constant, Poisson, burst, and ramp traffic with configurable duration, seed, read/write mix, link latency, and packet loss.
- Route requests over directed connections through finite component resources and bounded queues. Disconnected sources fail instead of completing implicitly.
- Compare Round Robin, Weighted Round Robin, Least Connections, Least Response Time, and Random routing with the same seeded workload. Compare cache behavior or capacity where a load balancer is absent.
- Model cache TTL, hot-key reuse, capacity, LRU/LFU/FIFO eviction, read hits, write invalidation, and downstream database load.
- Inject offline or degraded component states, server failure probability, firewall packet loss, rate limits, traffic spikes, and network loss.
- Inspect request events, request rates, latency distributions, health, queue pressure, and rule-based bottleneck findings.
- Replay the deterministic event history: node visit counts and active edges follow the selected time. Restore an experiment snapshot and rerun it with the original architecture, workload, and seed.
- Use eight editable starter architectures, 17 structured lessons across three levels, and five measurable challenges. Challenge evaluation checks the original workload and the architecture fingerprint that produced its metrics. Lesson and challenge completion, the current architecture, and the 12 most recent experiment snapshots are stored locally in the browser.
- Import and export a versioned JSON architecture. Imports are validated before they replace the open canvas.

## 🧰 Technology

- React 19, TypeScript (strict mode), Vite
- `@xyflow/react` for the architecture canvas
- Recharts for lazy-loaded monitoring charts
- Vitest and React Testing Library for engine and workspace tests
- Playwright for browser-level workflows

The first release runs entirely in the browser and does not require an API key, account, or backend service.

## 🏗️ Architecture overview

The UI, architecture model, simulation engine, analysis rules, and persistence are kept in separate modules. The React workspace adapts editable graph nodes to the simulator's versioned architecture schema. A run passes a validated architecture and workload to the pure simulation module; the returned request samples, event records, time series, node metrics, and findings drive the monitoring panels and replay view.

```mermaid
flowchart LR
  UI[React workspace and canvas] --> V[Topology validation]
  V --> M[Versioned architecture model]
  M --> S[Seeded discrete-event simulator]
  S --> R[Requests, events, and metrics]
  R --> O[Replay, charts, logs, analysis]
  M <--> P[Local storage and JSON import/export]
```

The main code boundaries are `src/App.tsx` for workspace composition, `src/ArchitectureCanvas.tsx` for graph interaction, and `src/model.ts` for types, validation, event scheduling, simulation, and findings. Charts and the canvas load as separate chunks. The simulator currently runs synchronously on the main thread; a worker is a planned improvement before raising the per-run arrival cap.

## 🚀 Getting started

Requirements: Node.js 20.19+ or 22.12+, and pnpm 10+.

```bash
pnpm install
pnpm dev
```

Open the local URL printed by Vite. Choose a starter topology from **Architecture Library**, then set the arrival profile and run an experiment from **Workspace**.

## 🧪 Development checks

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

The production build is written to `dist/`. Browser tests run against the production preview. GitHub Actions installs Chromium and runs lint, type checking, unit/integration tests, end-to-end tests, and the production build on pushes and pull requests.

## ⚙️ Simulation model

The engine in [`src/model.ts`](src/model.ts) is independent of React. It uses a binary-heap event queue ordered by virtual time and insertion sequence, plus a seeded pseudo-random number generator. Requests are generated during the selected arrival window; resource reservations and completion events are processed on the same virtual clock. Equal architecture, workload, and seed inputs produce equal request samples and event histories.

Requests traverse only outgoing graph edges. A load balancer selects one healthy direct backend using the configured policy. Server-like components reserve one of a finite number of concurrency slots. The earliest slot determines queue wait; an estimated queue beyond the configured bound fails. Database service time reflects query latency and the selected read or write capacity. Application concurrency is also bounded by the configured RAM setting using a simplified memory-per-request assumption.

The Redis-like cache uses a synthetic hot-key share and otherwise unique keys. A cache miss continues to the next connected storage or service component. Successful database reads populate the cache on completion; writes bypass the cache and invalidate the selected key on completion. TTL is measured from insertion. Eviction uses LRU, LFU, or FIFO ordering. This is intentionally much simpler than Redis.

### 📊 Metric definitions

- **Throughput:** successful completions divided by the configured simulation duration.
- **Latency:** completion time minus creation time, including modeled queue, component, and link delays. Average and nearest-rank P50/P95/P99 use the collected request samples.
- **Error rate:** failed samples divided by all generated samples.
- **Availability:** successful samples divided by all generated samples.
- **Utilization:** reserved service time divided by simulation duration and configured parallel slots, capped at 100%.
- **Queue length:** the maximum estimated waiting count derived from queue wait and service time.
- **Cache hit ratio:** cache hits divided by cache hits plus read misses. Writes are excluded from lookup counts.
- **Database load:** visits to database and read-replica nodes.

The event timeline drains requests already created when the arrival window ends. Completion rate charts show completions inside the configured duration; summary throughput includes all generated requests that complete during the drain.

## 🔒 Data and privacy

Project and experiment data stay in browser `localStorage` until the user exports a JSON architecture. Clearing site data removes those local records. NetLab sends no telemetry and makes no service calls.

## ⚠️ Known limitations

- The model is request-level, not a packet-level emulator. It uses a single fixed link delay per hop and simplified failure/health-check timing.
- Component failure probability applies independently to requests. There is no persistent crash recovery, in-flight cancellation, retry policy, circuit breaker, bulkhead isolation, replication lag, or consistency model yet.
- Queue depth is estimated from reserved service slots. Cache popularity, payload impact, memory bounds, and queue processing simplify real systems.
- There is no full particle renderer, worker-based simulation, IndexedDB project database, experiment deletion UI, or restored in-memory checkpoint. Event playback reconstructs node visits and active request paths from saved deterministic samples; restoring a snapshot reruns the model.
- The Learning Lab includes 17 structured lessons and five result-based challenges, but does not yet cover every topic in the long-term product plan. Challenges evaluate the submitted simulator result and topology against explicit targets; they are not adaptive grading, and there is no separate multi-step lab scoring engine. CAP, consistency, circuit breakers, and replication lag are conceptual content only, not simulated mechanisms.
- The client-side simulator caps generated arrivals at 50,000 per experiment to keep browser work bounded. Larger experiments should move the engine to a Web Worker before increasing that limit.
- In the production build, the entry JavaScript chunk is about 293 kB minified, the canvas chunk about 235 kB, and the charts chunk about 411 kB. The canvas and charts are loaded separately. These are bundle sizes, not runtime performance benchmarks; no supported maximum graph size or response-time target has been measured yet.

## 🗺️ Roadmap

1. Move the simulation to a Web Worker and record per-hop resource intervals for denser playback; establish browser performance targets against representative graphs and workloads.
2. Add checkpoint-based state restoration, fault-injection schedules, retries, circuit breakers, and bulkheads.
3. Add architecture comparison across cache, replica, traffic, and protection strategies with persisted experiment collections.
4. Add interactive models for retry policies, circuit breakers, consistency, replication lag, and advanced guided-lab scoring.
5. Add accessibility and performance review on representative desktop and mobile browsers.

## 🤝 Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md). Please include a test for changes to the engine, import validation, or user workflows.

## 📄 License

MIT. See [`LICENSE`](LICENSE).
