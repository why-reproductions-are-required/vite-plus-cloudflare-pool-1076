# vite-plus-cloudflare-pool-1076

Minimal reproduction for [voidzero-dev/vite-plus#1076](https://github.com/voidzero-dev/vite-plus/issues/1076): `vp test` crashed with `@cloudflare/vitest-pool-workers` while plain `vitest run` passed.

## The bug (vite-plus <= 0.1.x)

With a Cloudflare Workers test setup, `vp test` crashed during suite init:

```txt
TypeError: Cannot read properties of undefined (reading 'config')
❯ initSuite .../@voidzero-dev/vite-plus-test/dist/@vitest/runner/index.js:1203:25
    1203|     validateTags(runner.config, suiteTags);
       |                         ^
```

Plain `vitest run` passed in the same project, so the two diverged.

## Root cause

Old vite-plus shipped `@voidzero-dev/vite-plus-test`, a rebundled copy of Vitest that carried its **own** embedded `@vitest/runner`. `@cloudflare/vitest-pool-workers` peer-resolves the **real** upstream `@vitest/runner`, so two physical Vitest runner copies ended up in the same run. The suite was initialized by one copy while `runner` came from the other, whose `config` was never populated, hence `runner.config` is `undefined`. (Same reason pool-workers logged `vitest@0.1.13`, the wrapper's vite-plus version, instead of the real Vitest version.)

## The fix (vite-plus 0.2.0)

[#1588](https://github.com/voidzero-dev/vite-plus/pull/1588) deletes `@voidzero-dev/vite-plus-test`. `vp test` now runs upstream `vitest` directly (resolved via `resolveBundled('vitest/package.json')`), and the package-manager override pins a single `vitest` version that pool-workers' `^4.1.0` peers resolve to. One copy, no divergence.

## Verify

This repo pins the v0.2.0 release candidate build (`vite-plus@1856`, from the v0.2.0 release PR). Once v0.2.0 is on npm, you can switch the dep to `vite-plus@^0.2.0`.

**Install dependencies first.** `vp test` / `vp run test` load `vite.config.ts`, which imports `@cloudflare/vitest-pool-workers` and `vite-plus/test/config`; without `node_modules` you get `[UNRESOLVED_IMPORT] ... Module not found`. A `package-lock.json` is committed so the install is deterministic.

```sh
npm install          # required first; nothing resolves without it

npm test             # = vp test     -> 1 passed
vp run test          # same script via vp run -> 1 passed
npm run test:vitest  # = vitest run  -> 1 passed
```

All three pass and behave identically. On the old wrapper-based vite-plus, the `vp test` paths crashed with the `runner.config` error above while `vitest run` passed.

## Note on pnpm

Under pnpm's default nested layout, **both** `vp test` and `vitest run` hit an unrelated `No such module "vitest/worker"` ([known pool-workers + pnpm hoisting issue](https://developers.cloudflare.com/workers/testing/vitest-integration/known-issues/#module-resolution)), not the `#1076` crash. Use npm (flat `node_modules`) or pnpm `nodeLinker: hoisted` for a clean run.
