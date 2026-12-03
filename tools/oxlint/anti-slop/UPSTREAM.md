# Vendored anti-slop plugin

Source: the account-managed `install-anti-slop` skill assets (`assets/anti-slop/`), copied
verbatim into this repository.

An exact upstream repository and commit could not be established: the skill assets ship no
repository or revision metadata, and the skill's `scripts/install.mjs` copies from a directory
that is not present on this machine. The plugin source is recorded as unknown-provenance rather
than guessed. The one exception is the vendored padding-line rule, whose own provenance is known
and recorded in [`vendor/eslint-stylistic/UPSTREAM.md`](vendor/eslint-stylistic/UPSTREAM.md)
(ESLint Stylistic, commit `435c3ea0fd26a5fef9042c4b36b6e165fbbf8d08`, MIT, `LICENSE` retained).

## Installed paths

- `index.ts` — plugin entry point, registers 18 rules as `anti-slop/*`.
- `rules/*.ts` — the 18 rule implementations.
- `shared/*.ts` — shared AST, scope, and type-resolution helpers.
- `vendor/eslint-stylistic/*` — the padding-line rule consumed by
  `rules/require-readable-spacing.ts`, with its license and upstream record.

Registered in `.oxlintrc.json` as:

```json
"jsPlugins": [
  { "name": "anti-slop", "specifier": "./tools/oxlint/anti-slop/index.ts" }
]
```

`@oxlint/plugins` is pinned to exactly `1.94.0`, matching the installed `oxlint`.

## Intentional deviations

- **Copied by hand instead of `node scripts/install.mjs`.** The skill's installer reads its
  bundled assets from the skill directory, which is account-managed and not present on disk here,
  so the files were written from the skill assets directly. The resulting tree matches the
  installer's output, minus the opt-in Effect plugin.
- **No Effect plugin.** `effect` is not a dependency of this project, so
  `assets/anti-slop/effect/` was deliberately not installed and no `anti-slop-effect/*` rules are
  enabled.
- **No local rule edits.** The rules are unmodified; local policy decisions belong in
  `.oxlintrc.json`, not in the vendored source.

## Updating

Read the skill's `references/update.md` path and diff the incoming assets against this directory
before replacing anything, so any local deviation stays visible. Keep the pinned
`@oxlint/plugins` version in step with `oxlint`, and keep
`vendor/eslint-stylistic/LICENSE` with the vendored rule.
