import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';

import { verifyPayment } from "./core.js";

async function main() {
  const { values } = parseArgs({
    options: {
      network: { type: 'string' },
      operation: { type: 'string' },
      destination: { type: 'string' },
      asset: { type: 'string' },
      amount: { type: 'string' },
      memo: { type: 'string' },
    },
  });
  console.log(JSON.stringify(await verifyPayment(values), null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
