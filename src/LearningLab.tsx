import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Check, CircleHelp, FlaskConical, Gauge, LockKeyhole, Play, Target } from 'lucide-react';
import { challenges, evaluateChallenge, lessons, type Challenge, type ChallengeAssessment, type LearningLevel } from './learning';
import type { Architecture, SimResult } from './model';
import './LearningLab.css';
import './LearningLab.lessons.css';

interface Props {
  architecture: Architecture;
  result: SimResult | null;
  activeChallengeId: string | null;
  onStartChallenge: (challenge: Challenge) => void;
  showToast: (message: string) => void;
}

const levels: ('All levels' | LearningLevel)[] = ['All levels', 'Beginner', 'Intermediate', 'Advanced'];

export default function LearningLab({ architecture, result, activeChallengeId, onStartChallenge, showToast }: Props) {
  const [mode, setMode] = useState<'Lessons' | 'Challenges'>(() => activeChallengeId ? 'Challenges' : 'Lessons');
  const [level, setLevel] = useState<(typeof levels)[number]>('All levels');
  const [selectedLessonId, setSelectedLessonId] = useState(lessons[0].id);
  const [completed, setCompleted] = useState<string[]>(loadCompleted);
  const visibleLessons = useMemo(() => lessons.filter(item => level === 'All levels' || item.level === level), [level]);
  const selectedLesson = visibleLessons.find(item => item.id === selectedLessonId) ?? visibleLessons[0] ?? lessons[0];
  const selectedChallenge = challenges.find(item => item.id === activeChallengeId) ?? challenges[0];
  const assessment = result && activeChallengeId ? assessSafely(activeChallengeId, architecture, result) : null;

  const markLessonComplete = (id: string) => {
    const next = [...new Set([...completed, id])];
    try { localStorage.setItem('netlab-learning', JSON.stringify(next)); } catch { showToast('Could not save learning progress in this browser'); return; }
    setCompleted(next);
    showToast('Lesson completion saved locally');
  };

  return <div className="secondary-page learning-page">
    <div className="secondary-heading"><div className="eyebrow">LEARN / EXPERIMENT / EXPLAIN</div><h1>Learning Lab</h1><p>Lessons explain implemented behavior; challenges evaluate real simulation metrics and topology.</p></div>
    <div className="learning-mode-tabs" role="tablist" aria-label="Learning activities">
      <button role="tab" aria-selected={mode === 'Lessons'} className={mode === 'Lessons' ? 'active' : ''} onClick={() => setMode('Lessons')}><BookOpen size={14}/>Lessons <span>{lessons.filter(item => completed.includes(item.id)).length}/{lessons.length}</span></button>
      <button role="tab" aria-selected={mode === 'Challenges'} className={mode === 'Challenges' ? 'active' : ''} onClick={() => setMode('Challenges')}><Target size={14}/>Challenges <span>{challenges.length}</span></button>
    </div>

    {mode === 'Lessons' ? <>
      <div className="learning-filters" aria-label="Filter lessons by level">{levels.map(item => <button key={item} className={level === item ? 'chosen' : ''} onClick={() => setLevel(item)}>{item}</button>)}</div>
      <div className="learning-layout learning-content-layout">
        <nav className="topic-list" aria-label="Lessons">{visibleLessons.map((item, index) => <button key={item.id} className={selectedLesson.id === item.id ? 'selected' : ''} onClick={() => setSelectedLessonId(item.id)}><span>{item.level}</span><b>{item.title}</b><small>{completed.includes(item.id) ? '✓ Completed' : `${String(index + 1).padStart(2, '0')} / ${visibleLessons.length}`}</small></button>)}</nav>
        <article className="lesson-panel learning-lesson">
          <div className="lesson-eyebrow">{selectedLesson.level} · LESSON</div><h2>{selectedLesson.title}</h2>
          <section><h3>Definition</h3><p>{selectedLesson.definition}</p></section>
          <section><h3>Why it matters</h3><p>{selectedLesson.whyItMatters}</p></section>
          <section><h3>How it works</h3><p>{selectedLesson.howItWorks}</p></section>
          <section><h3>Try it step by step</h3><ol>{selectedLesson.steps.map(step => <li key={step}>{step}</li>)}</ol></section>
          <div className="lesson-example"><b>Practical example</b><p>{selectedLesson.example}</p></div>
          <div className="lesson-columns"><section><h3>Advantages</h3><ul>{selectedLesson.advantages.map(item => <li key={item}>{item}</li>)}</ul></section><section><h3>Trade-offs</h3><ul>{selectedLesson.disadvantages.map(item => <li key={item}>{item}</li>)}</ul></section></div>
          <section><h3>Common mistakes</h3><ul>{selectedLesson.commonMistakes.map(item => <li key={item}>{item}</li>)}</ul></section>
          <section><h3>Real-world use cases</h3><div className="learning-tags">{selectedLesson.useCases.map(item => <span key={item}>{item}</span>)}</div></section>
          <div className="lesson-experiment"><FlaskConical size={15}/><div><b>Interactive experiment</b><p>{selectedLesson.experiment}</p></div><button onClick={() => { setMode('Challenges'); showToast('Choose a measurable challenge to open its starter architecture'); }}>Explore <ArrowRight size={12}/></button></div>
          <button className="lesson-complete" onClick={() => markLessonComplete(selectedLesson.id)} disabled={completed.includes(selectedLesson.id)}>{completed.includes(selectedLesson.id) ? <><Check size={14}/>Completed</> : <><Check size={14}/>Mark lesson complete</>}</button>
        </article>
      </div>
    </> : <div className="challenge-layout">
      <section className="challenge-list" aria-label="Available challenges">{challenges.map(challenge => <button key={challenge.id} className={selectedChallenge.id === challenge.id ? 'selected' : ''} onClick={() => { if (activeChallengeId !== challenge.id) setMode('Challenges'); onStartChallenge(challenge); }}><span>{challenge.level}</span><b>{challenge.title}</b><small>{challenge.objective}</small><i>Load experiment <ArrowRight size={12}/></i></button>)}</section>
      <article className="challenge-detail">
        <div className="lesson-eyebrow">{selectedChallenge.level} · MEASURABLE CHALLENGE</div><h2>{selectedChallenge.title}</h2><p>{selectedChallenge.objective}</p>
        <div className="challenge-workload"><Gauge size={15}/><span>Workload: {selectedChallenge.workload.rps} req/s · {selectedChallenge.workload.pattern} · {selectedChallenge.workload.duration}s · seed {selectedChallenge.workload.seed}</span></div>
        <h3>What to do</h3><ol>{selectedChallenge.steps.map(step => <li key={step}>{step}</li>)}</ol>
        {activeChallengeId !== selectedChallenge.id ? <button className="challenge-start" onClick={() => onStartChallenge(selectedChallenge)}><Play size={14}/>Load challenge in Workspace</button> : assessment ? <ChallengeResult assessment={assessment} onMarkComplete={() => markLessonComplete(`challenge:${selectedChallenge.id}`)} completed={completed.includes(`challenge:${selectedChallenge.id}`)}/> : <div className="challenge-waiting"><CircleHelp size={15}/><span>Challenge loaded. Edit the architecture and run the seeded workload in Workspace; return here to evaluate the result.</span></div>}
        <div className="challenge-honesty"><LockKeyhole size={13}/>Only the selected challenge's architecture and simulation output are evaluated. This remains an educational model, not a production benchmark.</div>
      </article>
    </div>}
  </div>;
}

function ChallengeResult({ assessment, onMarkComplete, completed }: { assessment: ChallengeAssessment; onMarkComplete: () => void; completed: boolean }) {
  return <section className={`challenge-result ${assessment.passed ? 'passed' : 'needs-work'}`} aria-live="polite">
    <div className="challenge-result-heading"><b>{assessment.passed ? 'Challenge passed' : 'Keep experimenting'}</b><span>{assessment.criteria.filter(item => item.passed).length}/{assessment.criteria.length} criteria met</span></div>
    <div className="challenge-criteria">{assessment.criteria.map(item => <div key={item.label}><span className={item.passed ? 'criterion-pass' : 'criterion-fail'}>{item.passed ? 'PASS' : 'CHECK'}</span><b>{item.label}</b><span>{formatValue(item.actual)} · {item.expected}</span></div>)}</div>
    {assessment.passed && <button className="lesson-complete" onClick={onMarkComplete} disabled={completed}><Check size={14}/>{completed ? 'Challenge recorded' : 'Record challenge completion'}</button>}
  </section>;
}

function formatValue(value: number) { return Number.isInteger(value) ? String(value) : value.toFixed(1); }

function assessSafely(challengeId: string, architecture: Architecture, result: SimResult): ChallengeAssessment | null {
  try { return evaluateChallenge(challengeId, architecture, result); } catch { return null; }
}

function loadCompleted(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem('netlab-learning') ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch { return []; }
}