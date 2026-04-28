# Odumsor

A community power-tracker for Ghana. Built with React 19, TypeScript, Vite, Tailwind v4, and shadcn/ui.

## Prerequisites

- [Bun](https://bun.sh) (the project uses `bun.lock`)
- A running backend exposing the API described in `openapi.json`

## Setup

Install dependencies:

```bash
bun install
```

Copy the example env file and adjust as needed:

```bash
cp .env.example .env
```

`VITE_API_BASE_URL` defaults to `http://localhost:8000` if unset.

## Running the app

Start the dev server:

```bash
bun run dev
```

The app will be available at the URL Vite prints (usually http://localhost:5173).

## Other scripts

```bash
bun run build       # type-check and build for production
bun run preview     # preview the production build locally
bun run lint        # run ESLint
bun run typecheck   # type-check without emitting
bun run format      # format with Prettier
```

## Adding shadcn components

```bash
bunx shadcn@latest add button
```

Components land in `src/components/ui`.

## Contributing

Contributions are welcome — bug fixes, new features, copy tweaks, accessibility improvements, all of it.

1. **Fork** the repo and create a branch off `master`:

   ```bash
   git checkout -b feat/your-change
   ```

2. **Install and run** the app locally (see [Setup](#setup) and [Running the app](#running-the-app)).

3. **Make your changes.** Keep them focused — one PR per logical change is easier to review.

4. **Verify before pushing:**

   ```bash
   bun run lint
   bun run typecheck
   bun run build
   ```

5. **Commit** with a short, descriptive message and **open a pull request** against `master`. Describe what changed and why, and include screenshots or a short clip for any UI changes.

### Good first issues

- Improving zone copy or empty states
- Adding tests around report aggregation logic
- Polishing animations and micro-interactions
- Filing or fixing accessibility issues you spot

### Code style

- TypeScript everywhere; prefer explicit types at component boundaries
- Tailwind for styling; reach for `cn()` from `@/lib/utils` when composing classes
- Use `sileo` for toasts (not `sonner`)
- Run `bun run format` before committing

If you're unsure about an idea, open an issue first to discuss the approach.
