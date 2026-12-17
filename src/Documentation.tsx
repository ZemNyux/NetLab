const metricDefinitions = [
  ['Throughput', 'Completed requests divided by the configured simulation duration (requests/s).'],
  ['Average / P50 / P95 / P99 latency', 'Percentiles use the nearest-rank method over completed and failed request samples; the average uses the same collected samples.'],
  ['Error rate', 'Failed request samples divided by all collected request samples, expressed as a percentage.'],
  ['Availability', 'Completed request samples divided by all collected samples, expressed as a percentage.'],
  ['Utilization', 'Accumulated modeled busy time divided by simulation duration and the configured parallel resource slots.'],
  ['Cache hit ratio', 'Cache-served read hits divided by cache hits plus read misses. Writes invalidate matching keys.'],
];

const sections = [
  { id: 'simulation-model', label: 'Simulation model' },
  { id: 'metric-definitions', label: 'Metric definitions' },
  { id: 'scope-limitations', label: 'Scope & limitations' },
  { id: 'save-import-export', label: 'Save, import & export' },
];

export default function Documentation() {
  return <div className="secondary-page docs-page">
    <header className="secondary-heading">
      <h1>Documentation</h1>
      <p>How NetLab models requests, reports measurements, and stores your work.</p>
    </header>
    <div className="docs-layout">
      <nav className="docs-toc" aria-label="Documentation contents">
        {sections.map(section => <a key={section.id} href={`#${section.id}`}>{section.label}</a>)}
      </nav>
      <main className="docs-content">
        <section id="simulation-model">
          <h2>Simulation model</h2>
          <p>NetLab processes a seeded workload through the directed connections in your architecture. A deterministic event queue orders arrivals and completions; each request follows connected components, consumes modeled processing time, and can wait for finite resource slots or fail at configured limits.</p>
          <p>Constant, burst, ramp, and Poisson arrival profiles are supported. The Poisson profile samples inter-arrival times; the other profiles schedule arrivals from their configured rate. The same graph, workload, and seed produce repeatable results.</p>
          <aside className="docs-callout">All numbers are synthetic model outputs. They are useful for comparing controlled designs, not for predicting production infrastructure exactly.</aside>
        </section>
        <section id="metric-definitions">
          <h2>Metric definitions</h2>
          <dl className="metric-definitions">
            {metricDefinitions.map(([term, definition]) => <div key={term}><dt>{term}</dt><dd>{definition}</dd></div>)}
          </dl>
        </section>
        <section id="scope-limitations">
          <h2>Scope &amp; limitations</h2>
          <p>This is a local educational simulation, not a network emulator, deployment tool, or production monitoring system. It does not send traffic over a network. Processing, cache behavior, health checks, and resource capacity use simplified assumptions selected to make architectural trade-offs observable.</p>
          <ul>
            <li>Network delay and loss are applied as modeled link effects, not packet-level transport behavior.</li>
            <li>Health checks are simplified routing decisions; they do not model real probe scheduling or recovery protocols.</li>
            <li>Cache keys and replacement policies are abstracted; this is not a Redis compatibility implementation.</li>
            <li>Results compare designs under the same assumptions and should not be read as benchmark forecasts.</li>
          </ul>
        </section>
        <section id="save-import-export">
          <h2>Save, import &amp; export</h2>
          <p>Save keeps the current architecture in this browser. Export downloads a versioned JSON architecture file; Import validates its schema, nodes, settings, and connections before replacing the workspace.</p>
          <p>Experiment snapshots and learning progress are also stored locally in this browser. Clearing site data removes those records. No account or remote service is required.</p>
        </section>
      </main>
    </div>
  </div>;
}