# README setup and routing review · 2026-12-07

## Why this changed

The README described the completed Next.js migration near the top but still gave the earlier Node 20 setup, named worker.mjs as the deployment entrypoint and described direct Wrangler deployment later on. These conflicting instructions matter to someone setting up a fresh checkout.

## What was checked and corrected

Read the complete README and contribution, security and conduct rules. Compared the package manifest, pinned Node version, Wrangler configuration, Worker wrapper, deployment guide and integrated history at base commit 915cced0240d15044ed919ef434c753e8497db19. The manifest requires Node 24.x, packageManager specifies npm 10.9.2, Wrangler selects worker-next.mjs, and the deployment guide specifies npm run check followed by npm run deploy. The latter includes the security gate, OpenNext build, deployment script and live verification.

Updated those README instructions, used npm ci for the committed lockfile, identified the current app/components UI and retained earlier ui modules, and linked the existing Korean/English/Japanese integrated history. No route, provider, secret, workflow or deployment configuration changed. A changelog entry records this documentation correction.

## Verification record

Retrieved all 153 tracked files and verified their Git blob hashes before preparing the documentation change. Installed the committed dependency set with npm 10.9.2 and --ignore-scripts; 363 packages were installed. The execution host uses Node 24.22.3, distinct from the pinned production Node 24.22.1.

The initial required checks passed: npm run check ran 161 tests with zero failures or skips; npm run test:journal passed 5 tests; npm run prepare:journal compiled 29 entries in 5 date groups and the integrated history. The first check invocation used the host npm 11.19.1; the finalized record is checked again with the declared npm 10.9.2. The environment's http-proxy warning and node-domexception deprecation notice were recorded; neither stopped installation or checks.

No production deployment, live upstream data check, Next.js product build, OpenNext deployment build or browser interaction is claimed. Generated journal output and installed dependencies are excluded from the commit. Existing source links were checked against the inspected Git tree, not by claiming that all external destinations were visited.
