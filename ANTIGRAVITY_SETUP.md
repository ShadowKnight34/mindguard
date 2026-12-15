# MindGuard — Antigravity setup

This package contains the complete React + Vite source project.

## Import and run

1. Extract `MindGuard-Antigravity.zip`.
2. Open or import the extracted `MindGuard` folder in Antigravity.
3. Use Node.js 20 or newer and pnpm.
4. Install dependencies:

   ```bash
   pnpm install
   ```

5. Run the app locally:

   ```bash
   pnpm dev
   ```

6. Create a production build:

   ```bash
   pnpm build
   ```

The production files are generated in `dist/`. For static hosting, use `pnpm build` as the build command and `dist` as the publish/output directory.

## Authentication and data

The current app needs no environment variables. Authentication, user accounts, sessions, and check-in data are stored in the browser's `localStorage`.

This is suitable for a prototype/demo, but it is not secure production authentication: data does not sync across devices, clearing browser data removes it, and accounts are only available in the browser where they were created. Before handling real users or sensitive mental-health data, replace local authentication/storage with a secure backend and review Malaysian privacy requirements.
