// Workflow history compatibility check. Replays a previously exported Temporal history against current workflow code; replay failures can reveal non-deterministic code changes. Usage: node lib/replay.js <history.json>.
// Usage: node lib/replay.js history.json   Fails if the current workflow code cannot replay that history.
import { readFileSync } from 'node:fs';
import { Worker } from '@temporalio/worker';
import { historyFromJSON } from '@temporalio/common/lib/proto-utils';

async function main() {
  const text = readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, '');
  await Worker.runReplayHistory({ workflowsPath: require.resolve('./workflows') }, historyFromJSON(JSON.parse(text)));
  console.log('Replay OK: the code is compatible with this history');
}

main().catch((err) => { console.error(err); process.exit(1); });
