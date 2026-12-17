# Contributing to NetLab

Thanks for helping improve NetLab. Keep the simulator educational, deterministic, and explicit about its assumptions.

## Development setup

1. Install Node.js 20.19+ or 22.12+ and pnpm 11.25+.
2. Run `pnpm install` and `pnpm dev`.
3. Before opening a pull request, run `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build`.

## Change guidelines

- Keep simulation logic in `src/model.ts`, independent from React.
- Add deterministic tests when changing event ordering, request routing, resource capacity, cache behavior, metrics, or serialization.
- Keep node configuration fields connected to actual model behavior. Remove or label settings that the model does not implement.
- Explain material model assumptions and simplifications in the Documentation view and README.
- Do not add external telemetry, backend services, credentials, or real network traffic.
- Avoid fabricated benchmark claims. Report only measurements produced by executed simulations.

## Pull requests

Include a short problem statement, the change made, test commands and results, and any remaining model limitations. Keep each pull request focused on a coherent user-facing improvement.
