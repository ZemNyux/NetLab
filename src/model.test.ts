import { describe, expect, it } from 'vitest';
import { EventQueue, SeededRandom, simulate, templates, validateArchitecture, validateWorkload, type Architecture, type GraphNode, type Workload } from './model';

const workload: Workload = { rps: 36, duration: 12, seed: 94, pattern: 'constant', spikeAt: 4, multiplier: 5, writeRatio: 0, networkLatencyMs: 2, networkLossPct: 0 };
const clone = <T,>(value: T): T => structuredClone(value);

describe('deterministic primitives', () => {
  it('orders queued events by time and preserves insertion order for ties', () => {
    const queue = new EventQueue<string>();
    queue.push(8, 'later'); queue.push(2, 'first'); queue.push(2, 'second');
    expect([queue.pop()?.value, queue.pop()?.value, queue.pop()?.value]).toEqual(['first', 'second', 'later']);
    expect(queue.size).toBe(0);
  });

  it('repeats seeded random values for the same seed', () => {
    const left = new SeededRandom(321); const right = new SeededRandom(321);
    expect(Array.from({ length: 8 }, () => left.next())).toEqual(Array.from({ length: 8 }, () => right.next()));
  });
});

describe('architecture validation', () => {
  it('accepts versioned starter topologies', () => {
    for (const template of templates) expect(validateArchitecture(template.architecture)).toEqual([]);
  });

  it('rejects missing edge endpoints and negative settings', () => {
    const architecture = clone(templates[1].architecture);
    architecture.edges[0].target = 'missing';
    architecture.nodes[1].data.config.capacity = -1;
    const errors = validateArchitecture(architecture);
    expect(errors.some(e => e.includes('missing component'))).toBe(true);
    expect(errors.some(e => e.includes('non-negative'))).toBe(true);
  });

  it('rejects component settings with the wrong type or an invalid range', () => {
    const architecture = clone(templates[1].architecture);
    architecture.nodes[1].data.config.capacity = 'many';
    expect(validateArchitecture(architecture).join(' ')).toContain('capacity');

    architecture.nodes[1].data.config.capacity = 60;
    architecture.nodes[1].data.config.failureProbability = 1.5;
    expect(validateArchitecture(architecture).join(' ')).toContain('failureProbability');
  });

  it('rejects unsupported options, health states, and duplicate links', () => {
    const architecture = clone(templates[0].architecture);
    architecture.nodes.find(n => n.type === 'loadBalancer')!.data.config.algorithm = 'roundSomething';
    architecture.nodes[0].data.status = 'unknown' as GraphNode['data']['status'];
    architecture.edges.push({ ...architecture.edges[0], id: 'duplicate-link' });

    const errors = validateArchitecture(architecture).join(' ');
    expect(errors).toContain('unsupported load-balancing algorithm');
    expect(errors).toContain('unknown health state');
    expect(errors).toContain('duplicates an existing link');
  });

  it('returns a recovery message for malformed data', () => {
    expect(validateArchitecture({ schemaVersion: 8, nodes: [], edges: [] } as unknown as Architecture)[0]).toContain('schema version 1');
  });
});

describe('workload validation', () => {
  it('rejects invalid rates, duration, and traffic ratios before simulation', () => {
    expect(validateWorkload({ ...workload, rps: -1 })).toContain('Requests per second must be between 0 and 500.');
    expect(validateWorkload({ ...workload, duration: 1.5 })).toContain('Simulation duration must be a whole number between 1 and 300 seconds.');
    expect(() => simulate(templates[1].architecture, { ...workload, writeRatio: 1.2 })).toThrow('Write ratio must be between 0 and 1.');
  });

  it('treats a zero arrival rate as zero requests', () => {
    const result = simulate(templates[1].architecture, { ...workload, rps: 0, duration: 30 });
    expect(result.summary.total).toBe(0);
    expect(result.summary.throughput).toBe(0);
  });
});

describe('request simulation', () => {
  it('is reproducible for identical architecture, workload, and seed', () => {
    const a = simulate(templates[0].architecture, workload);
    const b = simulate(templates[0].architecture, workload);
    expect(a.requests).toEqual(b.requests);
    expect(a.summary).toEqual(b.summary);
    expect(a.events).toEqual(b.events);
  });

  it('routes requests only over connected components', () => {
    const disconnected = clone(templates[1].architecture);
    disconnected.edges = [];
    const result = simulate(disconnected, { ...workload, duration: 2 });
    expect(result.summary.total).toBeGreaterThan(0);
    expect(result.summary.failed).toBe(result.summary.total);
    expect(result.requests.every(r => r.error?.includes('connected route'))).toBe(true);
  });

  it('lets a cache reduce database workload and produce real hit samples', () => {
    const architecture = clone(templates[2].architecture);
    const withCache = simulate(architecture, { ...workload, duration: 20 });
    const noCache = clone(architecture);
    noCache.nodes.find(n => n.type === 'redis')!.data.config.hitRate = 0;
    const bypassed = simulate(noCache, { ...workload, duration: 20 });
    expect(withCache.summary.cacheHitRatio).toBeGreaterThan(0);
    expect(withCache.summary.dbLoad).toBeLessThan(bypassed.summary.dbLoad);
  });

  it('routes around an offline backend after its health check interval', () => {
    const architecture = clone(templates[5].architecture);
    architecture.nodes.find(n => n.type === 'loadBalancer')!.data.config.intervalMs = 0;
    architecture.nodes.find(n => n.id === 'web-a')!.data.status = 'offline';
    const result = simulate(architecture, { ...workload, duration: 3 });
    expect(result.summary.total).toBeGreaterThan(0);
    expect(result.summary.failed).toBe(0);
  });

  it('fails requests when a component has zero service capacity', () => {
    const architecture = clone(templates[1].architecture);
    architecture.nodes.find(n => n.type === 'webServer')!.data.config.capacity = 0;
    const result = simulate(architecture, { ...workload, duration: 2 });
    expect(result.summary.failed).toBe(result.summary.total);
    expect(result.requests[0].error).toContain('zero available capacity');
  });

  it('spreads weighted round robin traffic according to backend weights', () => {
    const architecture = clone(templates[5].architecture);
    architecture.nodes.find(n => n.id === 'web-b')!.data.config.weight = 3;
    architecture.nodes.find(n => n.id === 'lb')!.data.config.algorithm = 'weighted';
    const result = simulate(architecture, { ...workload, rps: 60, duration: 10, writeRatio: 0 });
    const ratio = result.nodeMetrics['web-b'].requests / result.nodeMetrics['web-a'].requests;
    expect(ratio).toBeGreaterThan(2.4);
    expect(ratio).toBeLessThan(3.6);
  });
});
