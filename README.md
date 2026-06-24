# R&Bingo

A browser-only R&B music bingo generator for DJs. It includes a persistent local-storage set list manager, repeatable sheet randomization, print preview, and multi-page letter-size PDF export.

## Run Locally

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Notes

- Starter songs are loaded only on first launch. After that, the DJ's edits are stored in local storage.
- Use **Restore Seed** in the set list manager to replace the local set list with the included starter data.
- Bulk import accepts grouped headings (`JAMZ:`, `FEELZ:`, `DANCE:`, `SEXY:`) with `"Song Title" - Artist`, or CSV with `Title,Artist,Category`.
- Each generated PDF page uses the included template background and fills all four category boards in a 2x2 layout: JAMZ, FEELZ, DANCE, and SEXY.
- The optional repeat code recreates the same shuffled batch later when the same set list is used.
