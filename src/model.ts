export type NodeKind = 'client' | 'trafficGenerator' | 'loadBalancer' | 'apiGateway' | 'firewall' | 'cdn' | 'webServer' | 'appServer' | 'worker' | 'redis' | 'database' | 'readReplica' | 'messageQueue';
export type Config = Record<string, string | number | boolean>;
export interface GraphNode { id: string; type: NodeKind; position: { x: number; y: number }; data: { label: string; config: Config; status?: 'healthy' | 'degraded' | 'offline' }; }
export interface GraphEdge { id: string; source: string; target: string; label?: string; animated?: boolean; }
export interface Architecture { schemaVersion: number; name: string; nodes: GraphNode[]; edges: GraphEdge[]; }
export interface Workload { rps: number; duration: number; seed: number; pattern: 'constant' | 'burst' | 'ramp' | 'poisson'; spikeAt: number; multiplier: number; writeRatio: number; networkLatencyMs: number; networkLossPct: number; }
export function architectureFingerprint(architecture: Architecture): string {
  return JSON.stringify({
    nodes: architecture.nodes.map(node => ({ id: node.id, type: node.type, status: node.data.status, config: node.data.config })),
    edges: architecture.edges.map(edge => [edge.source, edge.target]),
  });
}
export interface RequestSample { id: string; at: number; createdAt: number; latency: number; requestType: 'read' | 'write'; status: 'completed' | 'failed'; error?: string; path: string[]; cacheHit: boolean; }
export interface SimEvent { time: number; type: string; message: string; nodeId?: string; requestId?: string; severity: 'info' | 'warn' | 'error' | 'success'; }
export interface SimResult {
  requests: RequestSample[]; events: SimEvent[];
  series: { second: number; rps: number; latency: number; errors: number; }[];
  nodeMetrics: Record<string, { requests: number; errors: number; queue: number; utilization: number; active: number; cacheHits: number; cacheMisses: number }>;
  summary: { total: number; completed: number; failed: number; throughput: number; avgLatency: number; p50: number; p95: number; p99: number; errorRate: number; availability: number; cacheHitRatio: number; dbLoad: number; }; findings: Finding[]; duration: number; workload: Workload; architectureFingerprint: string;
}
export interface Finding { severity: 'critical' | 'warning' | 'info'; title: string; evidence: string; cause: string; impact: string; recommendation: string; tradeoff: string; }

export const kindMeta: Record<NodeKind, { label: string; group: string; icon: string; color: string; defaults: Config }> = {
  client: { label: 'Client', group: 'Traffic', icon: '◇', color: '#58a6ff', defaults: { weight: 1, payloadKb: 4 } },
  trafficGenerator: { label: 'Traffic generator', group: 'Traffic', icon: '↗', color: '#58a6ff', defaults: { weight: 1, payloadKb: 4 } },
  loadBalancer: { label: 'Load balancer', group: 'Network', icon: '⇄', color: '#a78bfa', defaults: { algorithm: 'roundRobin', healthChecks: true, intervalMs: 1000 } },
  apiGateway: { label: 'API gateway', group: 'Network', icon: '⌘', color: '#a78bfa', defaults: { processingMs: 2, rateLimit: 160 } },
  firewall: { label: 'Firewall', group: 'Network', icon: '⬡', color: '#f87171', defaults: { processingMs: 1, rateLimit: 140, packetLoss: 0 } },
  cdn: { label: 'CDN', group: 'Network', icon: '▦', color: '#2dd4bf', defaults: { capacity: 500, ttl: 30, hitRate: 0.72, processingMs: 3 } },
  webServer: { label: 'Web server', group: 'Compute', icon: '▤', color: '#34d399', defaults: { capacity: 60, processingMs: 18, concurrency: 12, queueCapacity: 80, weight: 1, ramGb: 4, failureProbability: 0 } },
  appServer: { label: 'App server', group: 'Compute', icon: '▣', color: '#34d399', defaults: { capacity: 45, processingMs: 28, concurrency: 8, queueCapacity: 70, weight: 1, ramGb: 8, failureProbability: 0 } },
  worker: { label: 'Worker', group: 'Compute', icon: '⚙', color: '#34d399', defaults: { capacity: 35, processingMs: 42, concurrency: 6, queueCapacity: 100, weight: 1, ramGb: 4, failureProbability: 0 } },
  redis: { label: 'Redis cache', group: 'Storage', icon: '▧', color: '#fb7185', defaults: { capacity: 240, ttl: 45, eviction: 'LRU', readMs: 1, writeMs: 2, hitRate: 0.78 } },
  database: { label: 'Database', group: 'Storage', icon: '▤', color: '#fbbf24', defaults: { readCapacity: 38, writeCapacity: 18, processingMs: 34, connections: 40, failureProbability: 0 } },
  readReplica: { label: 'Read replica', group: 'Storage', icon: '▤', color: '#fbbf24', defaults: { readCapacity: 48, processingMs: 24, connections: 30, failureProbability: 0 } },
  messageQueue: { label: 'Message queue', group: 'Messaging', icon: '☷', color: '#fb923c', defaults: { capacity: 800, processingMs: 1, consumers: 4 } },
};

const node = (id: string, type: NodeKind, x: number, y: number, label?: string, config: Config = {}): GraphNode => ({ id, type, position: { x, y }, data: { label: label ?? kindMeta[type].label, config: { ...kindMeta[type].defaults, ...config }, status: 'healthy' } });
const edge = (source: string, target: string): GraphEdge => ({ id: `${source}-${target}`, source, target, animated: true });
export const templates: { name: string; description: string; architecture: Architecture }[] = [
  { name: 'Balanced web service', description: 'Load balanced app servers with a shared cache and database.', architecture: { schemaVersion: 1, name: 'Balanced web service', nodes: [node('client', 'client', 40, 170), node('lb', 'loadBalancer', 250, 170), node('app-a', 'appServer', 490, 65, 'App server A'), node('app-b', 'appServer', 490, 275, 'App server B'), node('cache', 'redis', 735, 170), node('db', 'database', 955, 170)], edges: [edge('client', 'lb'), edge('lb', 'app-a'), edge('lb', 'app-b'), edge('app-a', 'cache'), edge('app-b', 'cache'), edge('cache', 'db')] } },
  { name: 'Basic three tier', description: 'A client, one server, and a single database.', architecture: { schemaVersion: 1, name: 'Basic three tier', nodes: [node('client', 'client', 80, 175), node('server', 'webServer', 390, 175), node('db', 'database', 700, 175)], edges: [edge('client', 'server'), edge('server', 'db')] } },
  { name: 'Cache first', description: 'Compare cache hits with the database-only path.', architecture: { schemaVersion: 1, name: 'Cache first', nodes: [node('client', 'client', 50, 180), node('api', 'apiGateway', 270, 180), node('app', 'appServer', 485, 180), node('cache', 'redis', 700, 180), node('db', 'database', 915, 180)], edges: [edge('client', 'api'), edge('api', 'app'), edge('app', 'cache'), edge('cache', 'db')] } },
  { name: 'Queue and workers', description: 'Buffer work and process it asynchronously.', architecture: { schemaVersion: 1, name: 'Queue and workers', nodes: [node('client', 'client', 60, 180), node('api', 'apiGateway', 290, 180), node('queue', 'messageQueue', 520, 180), node('worker-a', 'worker', 760, 70, 'Worker A'), node('worker-b', 'worker', 760, 290, 'Worker B'), node('db', 'database', 980, 180)], edges: [edge('client', 'api'), edge('api', 'queue'), edge('queue', 'worker-a'), edge('queue', 'worker-b'), edge('worker-a', 'db'), edge('worker-b', 'db')] } },
  { name: 'Overloaded origin', description: 'A single constrained server under a sudden traffic spike.', architecture: { schemaVersion: 1, name: 'Overloaded origin', nodes: [node('client', 'trafficGenerator', 50, 175, 'Load generator'), node('firewall', 'firewall', 280, 175), node('server', 'webServer', 520, 175, 'Small web server', { capacity: 18, concurrency: 4, queueCapacity: 24, processingMs: 48 }), node('db', 'database', 770, 175, 'Primary database', { readCapacity: 20 })], edges: [edge('client', 'firewall'), edge('firewall', 'server'), edge('server', 'db')] } },
  { name: 'High availability', description: 'Redundant servers behind health aware routing.', architecture: { schemaVersion: 1, name: 'High availability', nodes: [node('client', 'client', 45, 170), node('lb', 'loadBalancer', 270, 170), node('web-a', 'webServer', 510, 55, 'Web A'), node('web-b', 'webServer', 510, 275, 'Web B'), node('db', 'database', 760, 170)], edges: [edge('client', 'lb'), edge('lb', 'web-a'), edge('lb', 'web-b'), edge('web-a', 'db'), edge('web-b', 'db')] } },
  { name: 'Cache-heavy storefront', description: 'Put CDN and Redis in front of a deliberately small database.', architecture: { schemaVersion: 1, name: 'Cache-heavy storefront', nodes: [node('client', 'client', 35, 175), node('cdn', 'cdn', 235, 175), node('app', 'appServer', 445, 175), node('redis', 'redis', 655, 175), node('db', 'database', 865, 175, 'Small database', { readCapacity: 18 })], edges: [edge('client', 'cdn'), edge('cdn', 'app'), edge('app', 'redis'), edge('redis', 'db')] } },
  { name: 'Fault isolation', description: 'Gateway and firewall protections in front of redundant services.', architecture: { schemaVersion: 1, name: 'Fault isolation', nodes: [node('client', 'trafficGenerator', 25, 175), node('gateway', 'apiGateway', 210, 175), node('firewall', 'firewall', 405, 175), node('lb', 'loadBalancer', 600, 175), node('app-a', 'appServer', 810, 70, 'Service A'), node('app-b', 'appServer', 810, 285, 'Service B'), node('db', 'database', 1040, 175)], edges: [edge('client', 'gateway'), edge('gateway', 'firewall'), edge('firewall', 'lb'), edge('lb', 'app-a'), edge('lb', 'app-b'), edge('app-a', 'db'), edge('app-b', 'db')] } },
];

export function newNode(type: NodeKind, x: number, y: number, count: number): GraphNode {
  const id = `${type}-${count + 1}`;
  return node(id, type, x, y, `${kindMeta[type].label} ${count + 1}`);
}
export function validateArchitecture(a: Architecture): string[] {
  const errors: string[] = [];
  if (!a || typeof a !== 'object' || a.schemaVersion !== 1 || typeof a.name!=='string' || !Array.isArray(a.nodes) || !Array.isArray(a.edges)) return ['Unsupported or malformed architecture file. Expected schema version 1.'];
  if (!a.name.trim()) errors.push('Architecture name cannot be empty.');
  const ids = new Set<string>();
  for (const n of a.nodes) {
    if (!n||typeof n!=='object'||typeof n.id!=='string'||!n.id||ids.has(n.id)) { errors.push(`Node id is missing or duplicated: ${n?.id || '(empty)'}.`); continue; }
    ids.add(n.id);
    const meta = typeof n.type === 'string' && Object.hasOwn(kindMeta, n.type) ? kindMeta[n.type] : undefined;
    if (!meta) errors.push(`Unknown component type on ${n.id}.`);
    if(!n.position||!Number.isFinite(n.position.x)||!Number.isFinite(n.position.y))errors.push(`${n.id} has an invalid canvas position.`);
    if(!n.data||typeof n.data.label!=='string'||!n.data.config||typeof n.data.config!=='object'||Array.isArray(n.data.config)){errors.push(`${n.id} has malformed component settings.`);continue;}
    if (n.data.status !== undefined && !['healthy','degraded','offline'].includes(n.data.status)) errors.push(`${n.data.label}: unknown health state.`);
    for (const [key, value] of Object.entries(n.data.config)) {
      const expected = meta?.defaults[key];
      if (expected !== undefined && typeof value !== typeof expected) {
        errors.push(`${n.data.label}: ${key} must be a ${typeof expected}.`);
        continue;
      }
      if (typeof value === 'number') {
        if (!Number.isFinite(value) || value < 0) errors.push(`${n.data.label}: ${key} must be a non-negative number.`);
        if (['failureProbability','hitRate'].includes(key) && value > 1) errors.push(`${n.data.label}: ${key} must be between 0 and 1.`);
        if (key === 'packetLoss' && value > 100) errors.push(`${n.data.label}: packetLoss must be between 0 and 100.`);
        if (key === 'weight' && value === 0) errors.push(`${n.data.label}: weight must be greater than 0.`);
      }
      if (typeof value === 'string' && key === 'algorithm' && !['roundRobin','weighted','leastConnections','leastResponse','random'].includes(value)) errors.push(`${n.data.label}: unsupported load-balancing algorithm.`);
      if (typeof value === 'string' && key === 'eviction' && !['LRU','LFU','FIFO'].includes(value)) errors.push(`${n.data.label}: unsupported cache eviction policy.`);
    }
  }
  const connections = new Set<string>();
  for (const e of a.edges) {
    if(!e||typeof e!=='object'||typeof e.source!=='string'||typeof e.target!=='string'){errors.push('A connection is malformed.');continue;}
    if (!ids.has(e.source) || !ids.has(e.target)) errors.push(`Connection ${e.id??'(unnamed)'} points to a missing component.`);
    if (e.source === e.target) errors.push(`Connection ${e.id??'(unnamed)'} cannot loop to itself.`);
    const key = `${e.source}\u0000${e.target}`;
    if (connections.has(key)) errors.push(`Connection ${e.id??'(unnamed)'} duplicates an existing link.`);
    connections.add(key);
  }
  return [...new Set(errors)];
}

export function validateWorkload(workload: Workload): string[] {
  if (!workload || typeof workload !== 'object') return ['Workload configuration is malformed.'];
  const errors: string[] = [];
  const numericFields: (keyof Workload)[] = ['rps','duration','seed','spikeAt','multiplier','writeRatio','networkLatencyMs','networkLossPct'];
  for (const key of numericFields) if (typeof workload[key] !== 'number' || !Number.isFinite(workload[key])) errors.push(`${key} must be a finite number.`);
  if (typeof workload.rps === 'number' && (workload.rps < 0 || workload.rps > 500)) errors.push('Requests per second must be between 0 and 500.');
  if (typeof workload.duration === 'number' && (!Number.isInteger(workload.duration) || workload.duration < 1 || workload.duration > 300)) errors.push('Simulation duration must be a whole number between 1 and 300 seconds.');
  if (typeof workload.seed === 'number' && !Number.isSafeInteger(workload.seed)) errors.push('Random seed must be a safe whole number.');
  if (!['constant','burst','ramp','poisson'].includes(workload.pattern)) errors.push('Unknown traffic pattern.');
  if (workload.pattern === 'burst' && typeof workload.spikeAt === 'number' && typeof workload.duration === 'number' && (workload.spikeAt < 0 || workload.spikeAt > workload.duration)) errors.push('Traffic change time must be within the simulation duration.');
  if (typeof workload.multiplier === 'number' && workload.multiplier < 1) errors.push('Traffic multiplier must be at least 1.');
  if (typeof workload.writeRatio === 'number' && (workload.writeRatio < 0 || workload.writeRatio > 1)) errors.push('Write ratio must be between 0 and 1.');
  if (typeof workload.networkLatencyMs === 'number' && workload.networkLatencyMs < 0) errors.push('Network latency cannot be negative.');
  if (typeof workload.networkLossPct === 'number' && (workload.networkLossPct < 0 || workload.networkLossPct > 100)) errors.push('Network packet loss must be between 0 and 100 percent.');
  return [...new Set(errors)];
}

export class SeededRandom {
  private state: number;
  constructor(seed: number) { this.state = (seed >>> 0) || 1; }
  next() { let t = this.state += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  int(max: number) { return Math.floor(this.next() * max); }
}
export class EventQueue<T> {
  private a: { time: number; seq: number; value: T }[] = []; private seq = 0;
  get size() { return this.a.length; }
  push(time: number, value: T) { this.a.push({ time, seq: this.seq++, value }); let i = this.a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (this.less(this.a[p], this.a[i])) break; [this.a[p], this.a[i]] = [this.a[i], this.a[p]]; i = p; } }
  pop() { if (!this.a.length) return undefined; const top = this.a[0]; const last = this.a.pop()!; if (this.a.length) { this.a[0] = last; let i = 0; while (true) { let c = i * 2 + 1; if (c >= this.a.length) break; if (c + 1 < this.a.length && this.less(this.a[c + 1], this.a[c])) c++; if (this.less(this.a[i], this.a[c])) break; [this.a[i], this.a[c]] = [this.a[c], this.a[i]]; i = c; } } return top; }
  private less(x: {time:number;seq:number}, y:{time:number;seq:number}) { return x.time < y.time || (x.time === y.time && x.seq < y.seq); }
}
const config = (n: GraphNode, key: string, fallback: number) => Number(n.data.config[key] ?? fallback);
const isCache = (t: NodeKind) => t === 'redis' || t === 'cdn';
const isCapacity = (t: NodeKind) => ['webServer','appServer','worker','database','readReplica','messageQueue'].includes(t);
const percentile = (values: number[], p: number) => values.length ? [...values].sort((a,b)=>a-b)[Math.min(values.length-1, Math.ceil(p*values.length)-1)] : 0;

export function simulate(architecture: Architecture, workload: Workload): SimResult {
  const errors = validateArchitecture(architecture); if (errors.length) throw new Error(errors.join(' '));
  const workloadErrors = validateWorkload(workload); if (workloadErrors.length) throw new Error(workloadErrors.join(' '));
  const duration = workload.duration; const rng = new SeededRandom(workload.seed); const nodes = new Map(architecture.nodes.map(n => [n.id,n])); const children = new Map<string,string[]>();
  for (const e of architecture.edges) children.set(e.source, [...(children.get(e.source) ?? []), e.target]);
  const sources = architecture.nodes.filter(n => n.type === 'client' || n.type === 'trafficGenerator');
  type Scheduled = { kind:'arrival'; id:number; source:string } | { kind:'completion'; sample:RequestSample; pendingCache:{nodeId:string;key:string;operation:'fill'|'invalidate'}[] };
  const samples: RequestSample[] = []; const events: SimEvent[] = []; const queue = new EventQueue<Scheduled>();
  const nodeMetrics: SimResult['nodeMetrics'] = Object.fromEntries(architecture.nodes.map(n => [n.id, { requests:0, errors:0, queue:0, utilization:0, active:0, cacheHits:0, cacheMisses:0 }]));
  const slots = new Map<string, number[]>(); const resourceBusy = new Map<string, number>(); const rr = new Map<string, number>(); const weightedCurrent = new Map<string,Map<string,number>>(); const cache = new Map<string, Map<string, number>>(); const cacheOrder = new Map<string,string[]>(); const cacheUse = new Map<string,Map<string,number>>(); const rate = new Map<string, Map<number,number>>();
  const log = (time:number,type:string,message:string,severity:SimEvent['severity']='info',nodeId?:string,requestId?:string) => events.push({time,type,message,severity,nodeId,requestId});
  if (!sources.length) log(0,'topology','No traffic source found. Add a Client or Traffic Generator.', 'warn');
  let id = 0; const lambda = workload.rps;
  const weightTotal=sources.reduce((sum,n)=>sum+config(n,'weight',1),0)||1;
  for (const source of sources) { let t=0; const sourceRate=lambda*config(source,'weight',1)/weightTotal; if (sourceRate === 0) continue; while (t < duration*1000 && id < 50000) { const elapsedSec=t/1000; const spike = workload.pattern === 'burst' && elapsedSec >= workload.spikeAt ? workload.multiplier : workload.pattern === 'ramp' ? 1 + (workload.multiplier - 1) * Math.min(1,elapsedSec/duration) : 1; const interval = workload.pattern === 'poisson' ? -Math.log(Math.max(0.000001,1-rng.next()))*1000/(Math.min(500,sourceRate*spike)) : 1000/(Math.min(500,sourceRate*spike)); t += interval; if (t <= duration*1000) queue.push(t,{kind:'arrival',id:++id,source:source.id}); } }
  const choose = (from: GraphNode, candidates: GraphNode[], now: number): GraphNode | undefined => {
    const healthReady=now>=config(from,'intervalMs',1000);
    let active = from.type==='loadBalancer' && Boolean(from.data.config.healthChecks) && healthReady ? candidates.filter(n => n.data.status !== 'offline') : [...candidates];
    if (!active.length) return undefined;
    if (from.type === 'loadBalancer') {
      const algo = String(from.data.config.algorithm ?? 'roundRobin');
      if (algo === 'random') return active[rng.int(active.length)];
      if (algo === 'leastConnections') return active.sort((a,b)=>( (slots.get(a.id)??[]).filter(v=>v>now).length-(slots.get(b.id)??[]).filter(v=>v>now).length) || a.id.localeCompare(b.id))[0];
      if (algo === 'leastResponse') return active.sort((a,b)=>{ const wa = Math.max(0,(slots.get(a.id)??[0]).reduce((m,v)=>Math.min(m,v),Infinity)-now); const wb = Math.max(0,(slots.get(b.id)??[0]).reduce((m,v)=>Math.min(m,v),Infinity)-now); return wa+config(a,'processingMs',20)-wb-config(b,'processingMs',20); })[0];
      if (algo === 'weighted') { const currents=weightedCurrent.get(from.id)??new Map<string,number>();const total=active.reduce((s,n)=>s+config(n,'weight',1),0);for(const n of active)currents.set(n.id,(currents.get(n.id)??0)+config(n,'weight',1));const selected=active.reduce((best,n)=>!best||currents.get(n.id)!>currents.get(best.id)!?n:best,undefined as GraphNode|undefined)!;currents.set(selected.id,currents.get(selected.id)!-total);weightedCurrent.set(from.id,currents);return selected; }
      const index = rr.get(from.id) ?? 0; rr.set(from.id,index+1); return active[index % active.length];
    }
    return active[0];
  };
  let processed=0;
  while (queue.size && processed++ < 100000) {
    const item=queue.pop()!;
    if(item.value.kind==='completion') {
      for(const fill of item.value.pendingCache){const n=nodes.get(fill.nodeId);if(!n)continue;const store=cache.get(fill.nodeId)??new Map<string,number>();const capacity=config(n,'capacity',300);const policy=String(n.data.config.eviction??'LRU');const order=cacheOrder.get(fill.nodeId)??[];const uses=cacheUse.get(fill.nodeId)??new Map<string,number>();
        if(fill.operation==='invalidate'){store.delete(fill.key);uses.delete(fill.key);cache.set(fill.nodeId,store);cacheUse.set(fill.nodeId,uses);cacheOrder.set(fill.nodeId,order.filter(x=>x!==fill.key));continue;}
        if(capacity<=0)continue;
        if(!store.has(fill.key)&&store.size>=capacity){let victim:string|undefined;if(policy==='LFU')victim=[...store.keys()].sort((a,b)=>(uses.get(a)??0)-(uses.get(b)??0)||order.indexOf(a)-order.indexOf(b))[0];else victim=order[0];if(victim){store.delete(victim);uses.delete(victim);}}
        store.set(fill.key,item.time+config(n,'ttl',30)*1000);uses.set(fill.key,(uses.get(fill.key)??0)+1);cache.set(fill.nodeId,store);cacheUse.set(fill.nodeId,uses);cacheOrder.set(fill.nodeId,[...order.filter(x=>x!==fill.key),fill.key]);
      }
      const sample=item.value.sample;samples.push(sample);log(item.time,'request-complete',`${sample.id} ${sample.status==='completed'?'completed':'ended'} in ${sample.latency.toFixed(1)} ms${sample.cacheHit?' (cache hit)':''}${sample.error?` · ${sample.error}`:''}`,sample.status==='completed'?'success':'error',sample.path.at(-1),sample.id);continue;
    }
    const at=item.time; const reqId=`R${String(item.value.id).padStart(5,'0')}`; let current=nodes.get(item.value.source)!; let time=at; let path:string[]=[]; let done=false; let failed=''; let hit=false; let hops=0; const requestType:'read'|'write' = rng.next()<Math.max(0,Math.min(1,workload.writeRatio))?'write':'read'; let key=`cold-${reqId}`; const pendingCache:{nodeId:string;key:string;operation:'fill'|'invalidate'}[]=[];
    log(at,'request',`${reqId} entered the system`, 'info',current.id,reqId);
    while(!done && hops++<32) {
      path.push(current.id); const metric=nodeMetrics[current.id]; metric.requests++;
      log(time,'node-visit',`${reqId} reached ${current.data.label}`,'info',current.id,reqId);
      if(current.data.status==='offline') { failed=`${current.data.label} is offline`; metric.errors++; break; }
      if(current.data.status==='degraded') time+=config(current,'processingMs',20)*0.8;
      if(current.type==='firewall'||current.type==='apiGateway') { const limit=config(current,'rateLimit',Infinity); const sec=Math.floor(time/1000); const bySec=rate.get(current.id)??new Map<number,number>(); bySec.set(sec,(bySec.get(sec)??0)+1); rate.set(current.id,bySec); if((bySec.get(sec)??0)>limit) { failed=`Rate limit exceeded at ${current.data.label}`; metric.errors++; log(time,'blocked',`${reqId} was blocked by the rate limit`, 'warn',current.id,reqId); break; } if(current.type==='firewall'&&rng.next()<config(current,'packetLoss',0)/100) { failed='Packet dropped by firewall'; metric.errors++; break; } }
      if(current.data.status==='degraded' && rng.next()<0.04) { failed=`${current.data.label} timed out while degraded`; metric.errors++; break; }
      if(isCache(current.type)) {
        key=rng.next()<config(current,'hitRate',0.65)?'hot-key':`cold-${reqId}`;
        const store=cache.get(current.id)??new Map<string,number>(); const expires=store.get(key); const exists=expires!==undefined&&expires>time;
        if(requestType==='read'&&exists) { hit=true; done=true; metric.cacheHits++; const order=cacheOrder.get(current.id)??[]; if(current.data.config.eviction!=='FIFO')cacheOrder.set(current.id,[...order.filter(x=>x!==key),key]); const uses=cacheUse.get(current.id)??new Map<string,number>();uses.set(key,(uses.get(key)??0)+1);cacheUse.set(current.id,uses);time+=config(current,'readMs',config(current,'processingMs',2)); cache.set(current.id,store); log(time,'cache-hit',`${reqId} served from ${current.data.label}`, 'success',current.id,reqId); break; }
        if(requestType==='write'){pendingCache.push({nodeId:current.id,key,operation:'invalidate'});log(time,'cache-invalidate',`${reqId} will invalidate ${current.data.label} after the write`, 'info',current.id,reqId);}else{metric.cacheMisses++;if(expires!==undefined) store.delete(key); cache.set(current.id,store);pendingCache.push({nodeId:current.id,key,operation:'fill'});log(time,'cache-miss',`${reqId} missed ${current.data.label}`, 'info',current.id,reqId);time+=config(current,'writeMs',config(current,'processingMs',2));}
      }
      if(isCapacity(current.type)) {
        const configuredCap=Math.floor(current.type==='database'||current.type==='readReplica'?config(current,'connections',20):current.type==='messageQueue'?config(current,'consumers',4):config(current,'concurrency',8));const memoryCap=current.type==='webServer'||current.type==='appServer'||current.type==='worker'?Math.floor(config(current,'ramGb',4)*4):configuredCap;const cap=Math.max(1,Math.min(configuredCap,memoryCap));
        const serviceLimit=current.type==='database'?(requestType==='write'?config(current,'writeCapacity',18):config(current,'readCapacity',38)):current.type==='readReplica'?config(current,'readCapacity',48):current.type==='messageQueue'?config(current,'consumers',4):config(current,'capacity',40);
        if(configuredCap<=0||serviceLimit<=0||memoryCap<=0){failed=`${current.data.label} has zero available capacity`;metric.errors++;break;}
        const times=slots.get(current.id)??Array(cap).fill(0); while(times.length<cap) times.push(0); if(times.length>cap) times.length=cap;
        const index=times.indexOf(Math.min(...times)); const start=Math.max(time,times[index]); const wait=start-time; const processMs=current.type==='database'?Math.max(config(current,'processingMs',34),1000/(requestType==='write'?config(current,'writeCapacity',18):config(current,'readCapacity',38))):current.type==='readReplica'?Math.max(config(current,'processingMs',24),1000/config(current,'readCapacity',48)):current.type==='messageQueue'?config(current,'processingMs',1):Math.max(config(current,'processingMs',20),1000/config(current,'capacity',40));
        const estimatedQueue=Math.ceil(wait/Math.max(1,processMs)); metric.queue=Math.max(metric.queue,estimatedQueue); metric.active=Math.max(metric.active,times.filter(v=>v>time).length); const queueLimit=current.type==='messageQueue'?config(current,'capacity',800):config(current,'queueCapacity',80); if(estimatedQueue>queueLimit) { failed=`Queue capacity exceeded at ${current.data.label}`; metric.errors++; log(time,'queue-full',`${current.data.label} rejected ${reqId}: queue limit reached`, 'error',current.id,reqId); break; }
        time=start+processMs; times[index]=time; slots.set(current.id,times); resourceBusy.set(current.id,(resourceBusy.get(current.id)??0)+processMs);
        if(rng.next()<config(current,'failureProbability',0)) { failed=`${current.data.label} failed during processing`; metric.errors++; break; }
      } else if(current.type==='redis'||current.type==='cdn') { time+=config(current,'readMs',config(current,'processingMs',2)); }
      else time+=config(current,'processingMs',1);
      const outgoing=(children.get(current.id)??[]).map(id=>nodes.get(id)!).filter(Boolean);
      if(!outgoing.length) { if(current.type==='client'||current.type==='trafficGenerator'){failed='Traffic source has no connected route';metric.errors++;}else done=true; break; }
      let next:GraphNode|undefined;
      if(current.type==='loadBalancer') next=choose(current,outgoing,time);
      else if(current.type==='redis'||current.type==='cdn') next=choose(current,outgoing.filter(n=>n.type==='database'||n.type==='readReplica'||n.type==='appServer'),time)??choose(current,outgoing,time);
      else if(current.type==='database') { done=true; break; }
      else if(current.type==='readReplica'&&requestType==='write') { next=outgoing.find(n=>n.type==='database'); if(!next){failed='Write request reached a read-only replica';break;} }
      else next=choose(current,outgoing,time);
      if(!next) { failed=`No healthy backend is available after ${current.data.label}`; break; }
      time+=Math.max(0,workload.networkLatencyMs)+config(nodes.get(item.value.source)!,'payloadKb',4)*.04;
      if(rng.next()<Math.max(0,Math.min(100,workload.networkLossPct))/100){failed=`Network packet lost between ${current.data.label} and ${next.data.label}`;log(time,'packet-loss',`${reqId} was dropped on a network link`,'warn',current.id,reqId);break;}
      current=next;
    }
    if(hops>=32&&!done&&!failed) failed='Routing loop detected';
    if(!done&&!failed&&path.length&&!(children.get(current.id)?.length)) done=true;
    if(!done&&!failed) failed='No valid route reaches a service';
    const latency=Math.max(0,time-at); const status=failed?'failed':'completed'; if(failed)log(time,'request-failed',`${reqId} failed: ${failed}`, 'error',current.id,reqId);
    queue.push(time,{kind:'completion',sample:{id:reqId,at:time,createdAt:at,latency,requestType,status,error:failed||undefined,path,cacheHit:hit},pendingCache:failed?[]:pendingCache});
  }
  const bins: SimResult['series']=Array.from({length:duration},(_,second)=>({second,rps:0,latency:0,errors:0})); const latBySec:number[][]=Array.from({length:duration},()=>[]);
  for(const s of samples){const b=Math.floor(s.at/1000); if(b>=0&&b<duration){bins[b].rps++;latBySec[b].push(s.latency);if(s.status==='failed')bins[b].errors++;}}
  bins.forEach((b,i)=>{b.latency=latBySec[i].length?latBySec[i].reduce((a,v)=>a+v,0)/latBySec[i].length:0;});
  for(const n of architecture.nodes){const m=nodeMetrics[n.id];const parallel=n.type==='database'||n.type==='readReplica'?config(n,'connections',20):n.type==='messageQueue'?config(n,'consumers',4):config(n,'concurrency',1);m.utilization=Math.min(100,(resourceBusy.get(n.id)??0)/(duration*1000*Math.max(1,parallel))*100);}
  const success=samples.filter(s=>s.status==='completed'); const failures=samples.length-success.length; const lats=samples.map(s=>s.latency); const cacheMetrics=Object.values(nodeMetrics).reduce((a,m)=>a+m.cacheHits,0); const cacheMisses=Object.values(nodeMetrics).reduce((a,m)=>a+m.cacheMisses,0); const dbNodes=architecture.nodes.filter(n=>n.type==='database'||n.type==='readReplica'); const dbLoad=dbNodes.reduce((s,n)=>s+nodeMetrics[n.id].requests,0);
  const summary={total:samples.length,completed:success.length,failed:failures,throughput:success.length/duration,avgLatency:lats.reduce((a,v)=>a+v,0)/(lats.length||1),p50:percentile(lats,.5),p95:percentile(lats,.95),p99:percentile(lats,.99),errorRate:samples.length?failures/samples.length*100:0,availability:samples.length?success.length/samples.length*100:100,cacheHitRatio:cacheMetrics+cacheMisses?cacheMetrics/(cacheMetrics+cacheMisses)*100:0,dbLoad};
  const findings:Finding[]=[];
  const dbSaturated=dbNodes.some(n=>nodeMetrics[n.id].utilization>80||nodeMetrics[n.id].queue>3); if(dbSaturated)findings.push({severity:'critical',title:'Database is approaching saturation',evidence:`Database utilization peaks at ${Math.max(...dbNodes.map(n=>nodeMetrics[n.id].utilization)).toFixed(0)}%; ${dbLoad} requests reached storage.`,cause:'Read demand is close to the configured connection and processing capacity.',impact:'Queueing at storage increases end-to-end tail latency and can trigger upstream timeouts.',recommendation:'Add a read replica, raise capacity in small steps, or serve repeat reads from cache.',tradeoff:'Replicas add consistency and operational complexity; more capacity has a cost.'});
  for(const n of architecture.nodes.filter(n=>isCapacity(n.type))){const m=nodeMetrics[n.id];if(m.utilization>85||m.queue>5)findings.push({severity:'warning',title:`${n.data.label} is a bottleneck`,evidence:`${m.requests} requests visited it; estimated peak queue ${m.queue}, utilization ${m.utilization.toFixed(0)}%.`,cause:'Offered work is high relative to this component’s service capacity.',impact:'Waiting time grows and a finite queue can reject work.',recommendation:'Scale out behind a load balancer, increase concurrency, or reduce per-request work.',tradeoff:'Additional instances increase cost and may expose shared-state constraints.'});}
  const lb=architecture.nodes.find(n=>n.type==='loadBalancer'); const backends=lb?(children.get(lb.id)??[]).map(id=>nodes.get(id)!).filter(n=>n&&isCapacity(n.type)):[]; if(backends.length===1)findings.push({severity:'warning',title:'Single backend limits availability',evidence:`${lb?.data.label} has one direct compute backend.`,cause:'All requests depend on one instance.',impact:'An instance failure leaves no healthy target.',recommendation:'Add a second backend and keep health checks enabled.',tradeoff:'More replicas require health checks and shared state handling.'});
  if(cacheMetrics+cacheMisses>20&&summary.cacheHitRatio<30)findings.push({severity:'info',title:'Cache hit ratio is low',evidence:`Only ${summary.cacheHitRatio.toFixed(0)}% of cache lookups were served from cache.`,cause:'Keys may have low reuse, short TTL, or insufficient capacity.',impact:'More reads continue to reach the database.',recommendation:'Inspect key reuse and TTL, then tune capacity or cacheability.',tradeoff:'Longer TTL can serve older data.'});
  if(summary.p95>summary.avgLatency*2.2&&summary.total>20)findings.push({severity:'warning',title:'Tail latency is much higher than average',evidence:`P95 is ${summary.p95.toFixed(0)} ms vs ${summary.avgLatency.toFixed(0)} ms average.`,cause:'A subset of requests waited in queues or hit a slower path.',impact:'Some users see much slower responses even when average latency looks healthy.',recommendation:'Compare per-node queues and tail latencies; add capacity at the constrained hop.',tradeoff:'Extra capacity may sit idle during normal traffic.'});
  if(!findings.length)findings.push({severity:'info',title:'No major bottleneck detected',evidence:`${summary.completed} requests completed with ${summary.errorRate.toFixed(1)}% errors.`,cause:'Observed demand stayed within the modeled limits.',impact:'Current topology handles this workload in the simplified model.',recommendation:'Increase traffic or inject a failure to explore the safety margin.',tradeoff:'Results depend on the assumptions and parameters in this experiment.'});
  return {requests:samples,events:events.sort((a,b)=>a.time-b.time),series:bins,nodeMetrics,summary,findings,duration,workload:{...workload},architectureFingerprint:architectureFingerprint(architecture)};
}
