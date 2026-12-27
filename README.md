# Semantic Version Compatibility CLI

A lightweight Node.js (CommonJS) CLI utility that validates semantic versions and ranges, classifies update types (`patch`, `minor`, `major`), and checks compatibility policies using `semver`.

## Features

- Validates semantic versions and ranges (`semver.valid`, `semver.validRange`)
- Checks range satisfaction (`semver.satisfies`) and support bounds (`semver.compare`)
- Classifies update types (`semver.diff`)
- Generates readable compatibility reports from JSON dependency manifests

## Usage

```bash
npm install
npm start -- fixtures/dependencies.json
```

## Testing

```bash
npm test
```

Uses the built-in Node.js test runner (`node --test`).
