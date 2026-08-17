# Save benchmark

`large-save.ts` builds deterministic 10,000- and 20,000-building worlds and
reports save size, encode/decode cost, adapter cost, round-trip integrity, and
real Chromium localStorage and IndexedDB behavior.

Run from the repository root:

```bash
npm run bench:save
```

The command is decision evidence, not a cross-device performance promise.
Capacity failure is reported without failing the command when the previous
canonical value remains intact. The summary separately reports whether
IndexedDB satisfies both fixed scenarios; data-integrity failure exits
non-zero.
