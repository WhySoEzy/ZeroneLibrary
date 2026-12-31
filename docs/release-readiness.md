# Release checks

Run both workflows on the same main commit. Verify the asset inventory,
licenses, skill ZIP and CLI package. Keep the repository manifest private.
Publish only the scoped archive produced by npm run pack:cli.

```sh
npm run pack:cli
npm run test:registry
npm run test:registry -- pnpm
```

The first release requires an untagged root commit. For subsequent releases,
prepare matching package metadata before pushing. Never move permanent tags.
Manual verification skips publishing unless the exact main SHA is supplied.
Verify the release ZIP and npm integrity before syncing documentation.
If publication is interrupted, retry only on unchanged main. Stop if published
bytes differ. Use a new version for corrections.
