# Contributing to FocusCat

Thank you for helping improve FocusCat!

## Local Setup

```bash
npm install
npx expo start --android
```

## Quality Gates Before Opening a PR

All changes must pass the same checks run by our `Quality Gate (Types, Tests & Bundle)` workflow:

```bash
npx tsc --noEmit
npm test
```

## Guidelines

1. **Keep domain logic pure:** Put business rules in `src/domain/` with unit tests under `tests/`.
2. **Respect offline-first storage:** Keep state migrations backwards-compatible (`src/domain/storage.ts` and `src/store/LifeContext.tsx`).
3. **Honor themes & Day/Night:** Use semantic color tokens from `useTheme()` — avoid hardcoded light-only text colors.
4. **Conventional Commits:** Prefix commit messages with `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, or `chore:`.
5. **No secrets or binaries:** Never commit `.apk`, `.aab`, keystores, or `.env` files.
