import { useState } from 'react';
import { ArrowRight, Check, CircleHelp, FlaskConical, Gauge, Play, Target } from 'lucide-react';
import { templates } from './model';
import { scenarios, type GuidedScenario } from './scenario-data';
import './Scenarios.css';

interface Props {
  activeScenarioId: string | null;
  onStartScenario: (scenario: GuidedScenario) => void;
  onReturnToWorkspace: () => void;
}

export default function Scenarios({ activeScenarioId, onStartScenario, onReturnToWorkspace }: Props) {
  const [selectedId, setSelectedId] = useState(() => activeScenarioId ?? scenarios[0].id);
  const selected = scenarios.find(scenario => scenario.id === selectedId) ?? scenarios[0];
  const loaded = activeScenarioId === selected.id;

  return <div className="secondary-page scenarios-page">
    <div className="secondary-heading"><div className="eyebrow">CONTROLLED EXPERIMENTS</div><h1>Scenarios</h1><p>Follow a focused experiment: start from a known baseline, change one factor, and explain the measured result.</p></div>
    <div className="scenario-purpose"><FlaskConical size={16}/><span><b>Experiments, not templates.</b> Scenarios provide a question and repeatable workload; use <strong>Architecture Library</strong> when you just need an editable starting topology. These runs are educational simulations, not production benchmarks.</span></div>
    <div className="scenarios-layout">
      <nav className="scenario-catalog" aria-label="Guided scenarios">
        {scenarios.map((scenario, index) => <button type="button" key={scenario.id} className={`scenario-card ${selected.id === scenario.id ? 'selected' : ''}`} aria-pressed={selected.id === scenario.id} onClick={() => setSelectedId(scenario.id)}>
          <span className="scenario-card-top"><i>{String(index + 1).padStart(2, '0')}</i><span>{scenario.level}</span></span>
          <b>{scenario.title}</b>
          <small>{scenario.objective}</small>
          <span className="scenario-card-footer">{scenario.workload.rps} req/s · {scenario.workload.pattern} · seed {scenario.workload.seed}<ArrowRight size={13}/></span>
        </button>)}
      </nav>
      <article className="scenario-detail">
        <div className="scenario-detail-heading"><span>{selected.level.toUpperCase()} · GUIDED EXPERIMENT</span>{loaded&&<i><Check size={12}/> Loaded</i>}</div>
        <h2>{selected.title}</h2>
        <section className="scenario-objective"><Target size={15}/><div><b>Objective</b><p>{selected.objective}</p></div></section>
        <section className="scenario-hypothesis"><CircleHelp size={15}/><div><b>Starting hypothesis</b><p>{selected.hypothesis}</p></div></section>
        <div className="scenario-facts">
          <div><span>BASELINE</span><b>{templates[selected.templateIndex].name}</b></div>
          <div><span>WORKLOAD</span><b>{selected.workload.rps} req/s · {selected.workload.pattern} · {selected.workload.duration}s</b></div>
          <div><span>RANDOM SEED</span><b>{selected.workload.seed}</b></div>
          <div><span>KEEP CONSTANT</span><b>{selected.controlledVariable}</b></div>
        </div>
        <div className="scenario-guide-columns">
          <section><h3>Experiment steps</h3><ol>{selected.steps.map(step => <li key={step}>{step}</li>)}</ol></section>
          <section><h3>Measurements to inspect</h3><ul>{selected.measurements.map(item => <li key={item}>{item}</li>)}</ul></section>
        </div>
        <div className="scenario-detail-footer"><span><Gauge size={14}/> Same seed makes the offered workload reproducible.</span><div>{loaded&&<button type="button" className="button-secondary" onClick={onReturnToWorkspace}>Continue in Workspace</button>}<button type="button" className="button-run" onClick={() => onStartScenario(selected)}><Play size={13}/>{loaded ? 'Reload baseline' : 'Start scenario'}</button></div></div>
      </article>
    </div>
  </div>;
}