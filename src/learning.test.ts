import { describe, expect, it } from 'vitest';
import { challenges, evaluateChallenge, lessons } from './learning';
import { simulate, templates } from './model';

describe('Learning Lab content', () => {
  it('provides complete lesson material across beginner, intermediate, and advanced topics', () => {
    expect(lessons.length).toBeGreaterThanOrEqual(15);
    expect(new Set(lessons.map(lesson => lesson.level))).toEqual(new Set(['Beginner', 'Intermediate', 'Advanced']));
    for (const lesson of lessons) {
      expect(lesson.definition).toBeTruthy();
      expect(lesson.whyItMatters).toBeTruthy();
      expect(lesson.howItWorks).toBeTruthy();
      expect(lesson.steps.length).toBeGreaterThanOrEqual(2);
      expect(lesson.example).toBeTruthy();
      expect(lesson.advantages.length).toBeGreaterThan(0);
      expect(lesson.disadvantages.length).toBeGreaterThan(0);
      expect(lesson.commonMistakes.length).toBeGreaterThan(0);
      expect(lesson.useCases.length).toBeGreaterThan(0);
      expect(lesson.experiment).toBeTruthy();
    }
  });

  it('evaluates challenge criteria from measured simulation results and architecture state', () => {
    expect(challenges.length).toBeGreaterThanOrEqual(5);
    const challenge = challenges.find(item => item.id === 'latency-budget');
    expect(challenge).toBeDefined();
    const architecture = structuredClone(templates[challenge!.templateIndex].architecture);
    const result = simulate(architecture, challenge!.workload);
    const assessment = evaluateChallenge(challenge!.id, architecture, result);

    expect(assessment.criteria.length).toBeGreaterThanOrEqual(2);
    expect(assessment.criteria.every(item => Number.isFinite(item.actual))).toBe(true);

    const impossibleLatency = {
      ...result,
      summary: { ...result.summary, p95: challenge!.targets.maxP95LatencyMs + 1_000 },
    };
    const failed = evaluateChallenge(challenge!.id, architecture, impossibleLatency);
    expect(failed.passed).toBe(false);
    expect(failed.criteria.some(item => !item.passed)).toBe(true);

    const changedWorkload = { ...result, workload: { ...result.workload, rps: 0 } };
    const wrongProfile = evaluateChallenge(challenge!.id, architecture, changedWorkload);
    expect(wrongProfile.passed).toBe(false);
    expect(wrongProfile.criteria.find(item => item.label === 'Seeded workload')?.passed).toBe(false);

    const editedArchitecture = structuredClone(architecture);
    editedArchitecture.nodes[0].data.config.weight = 2;
    const staleResult = evaluateChallenge(challenge!.id, editedArchitecture, result);
    expect(staleResult.passed).toBe(false);
    expect(staleResult.criteria.find(item => item.label === 'Simulated architecture')?.passed).toBe(false);
  });
});