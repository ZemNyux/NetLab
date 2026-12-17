import { describe, expect, it } from 'vitest';
import { simulate, templates, validateArchitecture, validateWorkload } from './model';
import { scenarios } from './scenario-data';

describe('guided scenario presets', () => {
  it.each(scenarios)('$title starts from a valid, measurable baseline', scenario => {
    const architecture = templates[scenario.templateIndex].architecture;

    expect(validateArchitecture(architecture)).toEqual([]);
    expect(validateWorkload(scenario.workload)).toEqual([]);
    expect(simulate(architecture, scenario.workload).summary.total).toBeGreaterThan(0);
  });
});