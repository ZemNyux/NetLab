import type { Workload } from './model';

export interface GuidedScenario {
  id: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  title: string;
  objective: string;
  hypothesis: string;
  templateIndex: number;
  workload: Workload;
  controlledVariable: string;
  steps: string[];
  measurements: string[];
}

const workload = (rps: number, duration: number, seed: number, pattern: Workload['pattern'] = 'constant', multiplier = 1, writeRatio = 0.1): Workload => ({
  rps,
  duration,
  seed,
  pattern,
  spikeAt: Math.min(8, duration - 1),
  multiplier,
  writeRatio,
  networkLatencyMs: 2,
  networkLossPct: 0,
});

export const scenarios: GuidedScenario[] = [
  {
    id: 'backend-capacity',
    level: 'Beginner',
    title: 'Does Round Robin respect backend capacity?',
    objective: 'Compare how routing policy distributes the same requests when backend capacity is not identical.',
    hypothesis: 'Round Robin assigns requests in turn; after one backend is constrained, a capacity-aware policy may avoid its queue.',
    templateIndex: 0,
    workload: workload(48, 24, 231),
    controlledVariable: 'Change one setting per run; reuse the same workload and seed for each comparison.',
    steps: [
      'Run the baseline and note the requests and utilization on each app server.',
      'Reduce App server B capacity, then run again with the same workload and seed.',
      'With the constrained backend unchanged, switch the load-balancer algorithm and compare the server metrics.',
    ],
    measurements: ['Requests per backend', 'Backend utilization and queue', 'P95 latency and error rate'],
  },
  {
    id: 'cache-database-load',
    level: 'Beginner',
    title: 'How much work can a cache remove from the database?',
    objective: 'Measure how repeated reads change database demand and response latency when a cache serves hot keys.',
    hypothesis: 'A higher cache hit ratio should reduce database visits for this read-heavy workload, while cache misses still reach storage.',
    templateIndex: 2,
    workload: workload(42, 24, 517, 'constant', 1, 0.05),
    controlledVariable: 'Cache hit behavior; keep the read-heavy workload, seed, and remaining architecture settings fixed.',
    steps: [
      'Run the baseline and record cache hits, database load, and P95 latency.',
      'Set the Redis hot-key share to zero and run the same workload again.',
      'Restore the original value, then explain which measurements changed and why.',
    ],
    measurements: ['Cache hit ratio', 'Database requests and utilization', 'Average and P95 latency'],
  },
  {
    id: 'traffic-spike',
    level: 'Intermediate',
    title: 'Where does a sudden traffic spike become overload?',
    objective: 'Trace a burst through a constrained origin and identify whether compute capacity, its queue, or storage becomes the first bottleneck.',
    hypothesis: 'When burst demand exceeds service capacity, queues and tail latency rise before bounded queues begin rejecting work.',
    templateIndex: 4,
    workload: workload(18, 24, 864, 'burst', 4),
    controlledVariable: 'One capacity limit at a time; keep the burst timing, multiplier, and random seed fixed.',
    steps: [
      'Run the baseline and inspect the event timeline around the traffic increase.',
      'Find the first saturated component and record its queue and error events.',
      'Change one capacity or queue setting, rerun, and compare the measured impact.',
    ],
    measurements: ['Queue peak and overflow events', 'Throughput and failed requests', 'P95 latency before and after the burst'],
  },
  {
    id: 'backend-failure',
    level: 'Intermediate',
    title: 'What does redundancy protect during a backend failure?',
    objective: 'Compare a healthy two-backend baseline with a run where one backend is offline and health-aware routing is enabled.',
    hypothesis: 'A healthy redundant backend can keep new requests flowing, but shared dependencies and reduced capacity can still cause failures.',
    templateIndex: 5,
    workload: workload(34, 24, 1021),
    controlledVariable: 'Backend health state; keep health checks, workload, and seed unchanged between runs.',
    steps: [
      'Run the healthy baseline and note availability, throughput, and backend distribution.',
      'Mark Web A offline without changing the workload, then run again.',
      'Inspect routing and failures; identify any shared dependency that remains a single point of failure.',
    ],
    measurements: ['Availability and error rate', 'Requests routed to each backend', 'Database load and P95 latency'],
  },
];