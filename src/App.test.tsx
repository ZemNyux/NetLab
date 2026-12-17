// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';

vi.mock('@xyflow/react', async () => {
  const React = await import('react');
  const noop = () => null;
  return {
    ReactFlow: ({ nodes, children, onNodeClick }: { nodes: { id: string; data: { label: string } }[]; children?: React.ReactNode; onNodeClick?: (event: unknown, node: { id: string }) => void }) => React.createElement('div', { 'data-testid': 'architecture-canvas' }, nodes.map(node => React.createElement('button', { key: node.id, onClick: event => onNodeClick?.(event, node) }, node.data.label)), children),
    Background: noop, Controls: noop, MiniMap: noop, Handle: noop,
    Position: { Left: 'left', Right: 'right' },
    addEdge: (edge: unknown, edges: unknown[]) => [...edges, edge],
    useNodesState: (initial: unknown[]) => { const [value, setValue] = React.useState(initial); return [value, setValue, (changes: { type: string; id: string }[]) => setValue(current => current.filter(node => !changes.some(change => change.type === 'remove' && change.id === (node as { id: string }).id)))]; },
    useEdgesState: (initial: unknown[]) => { const [value, setValue] = React.useState(initial); return [value, setValue, (changes: unknown[]) => setValue(current => [...current, ...changes])]; },
  };
});

afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); });

describe('NetLab workspace', () => {
  it('keeps guided scenarios distinct from the architecture catalog and starts a seeded experiment', () => {
    render(<App/>);
    fireEvent.click(screen.getByRole('button', { name: 'Scenarios' }));
    expect(screen.getByRole('heading', { name: 'Scenarios' })).toBeTruthy();
    expect(screen.getByText('Run a controlled experiment.')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Does Round Robin respect backend capacity?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Start scenario' }));
    expect(screen.getByRole('heading', { name: 'Balanced web service' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Active guided scenario' })).toBeTruthy();
    expect(screen.getByText(/48 REQ\/S · SEED 231/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /Run experiment/ })[0]);
    expect(screen.getByText(/Experiment complete/)).toBeTruthy();
    expect(screen.getByText('Throughput')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Architecture Library' }));
    expect(screen.getByRole('heading', { name: 'Architecture Library' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Cache-heavy storefront/ })).toBeTruthy();
    expect(screen.queryByText('Run a controlled experiment.')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Documentation' }));
    expect(screen.getByRole('navigation', { name: 'Documentation contents' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Metric definitions' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Learning Lab' }));
    expect(screen.getByRole('heading', { name: 'Learning Lab' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Load balancing/ }));
    expect(screen.getByRole('heading', { name: 'Load balancing' })).toBeTruthy();
  });

  it('runs a seeded experiment and shows measured results', async () => {
    render(<App/>);
    fireEvent.click(screen.getAllByRole('button', { name: /Run experiment/ })[0]);
    expect(screen.getByText(/Experiment complete/)).toBeTruthy();
    expect(screen.getByText('Throughput')).toBeTruthy();
    expect(screen.getByText('P95 latency')).toBeTruthy();
    expect(await screen.findByTestId('architecture-canvas')).toBeTruthy();
  });

  it('loads a challenge, runs its fixed workload, and evaluates the measured result', () => {
    render(<App/>);
    fireEvent.click(screen.getByRole('button', { name: 'Learning Lab' }));
    fireEvent.click(screen.getByRole('tab', { name: /Challenges/ }));
    fireEvent.click(screen.getByRole('button', { name: /Meet a latency budget/ }));
    expect(screen.getByRole('heading', { name: 'Cache first' })).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: /Run experiment/ })[0]);
    expect(screen.getByText(/Experiment complete/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Learning Lab' }));
    expect(screen.getByText(/Seeded workload/)).toBeTruthy();
    expect(screen.getAllByText(/P95 latency/).length).toBeGreaterThan(0);
  });
});
