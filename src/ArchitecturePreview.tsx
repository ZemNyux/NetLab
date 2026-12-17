import { useId } from 'react';
import { kindMeta, type Architecture, type NodeKind } from './model';

interface Props { architecture: Architecture; }
interface Point { x: number; y: number; }

const abbreviations: Record<NodeKind, string> = {
  client: 'CL', trafficGenerator: 'GEN', loadBalancer: 'LB', apiGateway: 'API', firewall: 'FW', cdn: 'CDN',
  webServer: 'WEB', appServer: 'APP', worker: 'WRK', redis: 'CACHE', database: 'DB', readReplica: 'RO', messageQueue: 'MQ',
};

export default function ArchitecturePreview({ architecture }: Props) {
  const markerId = `topology-arrow-${useId().replace(/:/g, '')}`;
  const positions = new Map<string, Point>();
  const nodes = architecture.nodes;
  const minX = nodes.length ? Math.min(...nodes.map(node => node.position.x)) : 0;
  const maxX = nodes.length ? Math.max(...nodes.map(node => node.position.x)) : 1;
  const minY = nodes.length ? Math.min(...nodes.map(node => node.position.y)) : 0;
  const maxY = nodes.length ? Math.max(...nodes.map(node => node.position.y)) : 1;
  const scale = (value: number, min: number, max: number, start: number, end: number) => max === min ? (start + end) / 2 : start + (value - min) / (max - min) * (end - start);

  for (const node of nodes) positions.set(node.id, {
    x: scale(node.position.x, minX, maxX, 28, 292),
    y: scale(node.position.y, minY, maxY, 24, 84),
  });

  return <svg className="topology-preview" viewBox="0 0 320 108" role="img" aria-label={`${architecture.name} topology preview`}>
    <defs><pattern id={`${markerId}-grid`} width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="#34363c"/></pattern><marker id={markerId} markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0 0 L5 2.5 L0 5" fill="none" stroke="#858891" strokeWidth="1"/></marker></defs>
    <rect width="320" height="108" fill={`url(#${markerId}-grid)`}/>
    {architecture.edges.map(edge => {
      const source = positions.get(edge.source);
      const target = positions.get(edge.target);
      if (!source || !target) return null;
      return <path key={edge.id} d={`M ${source.x + 17} ${source.y} L ${target.x - 19} ${target.y}`} fill="none" stroke="#777a83" strokeWidth="1" markerEnd={`url(#${markerId})`}/>;
    })}
    {nodes.map(node => {
      const point = positions.get(node.id)!;
      return <g key={node.id} transform={`translate(${point.x - 17} ${point.y - 10})`}>
        <title>{node.data.label} · {kindMeta[node.type].label}</title>
        <rect width="36" height="20" rx="3" fill="#191a1e" stroke="#555861" strokeWidth="1"/>
        <path d="M1 1 V19" stroke="#E5852A" strokeWidth="2"/>
        <text x="20" y="13.5" textAnchor="middle" fill="#D6D7DB" fontSize="7" fontFamily="ui-monospace, monospace">{abbreviations[node.type]}</text>
      </g>;
    })}
  </svg>;
}