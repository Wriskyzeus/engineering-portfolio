# engineering-portfolio
Personal engineering portfolio of Toufic Haddad, Electrical Engineering and Computer Technology student at the University of Ottawa.

## Run locally

Use Node.js 24 with npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Edit `src/App.tsx` to change the page and `src/index.css` for global styles. Vite reloads changes automatically.

## Check a production build

```sh
npm run build
npm run preview
```

The build checks TypeScript and writes static files to `dist/`. To check types alone, run `npm run typecheck`.

## Before launch

Replace the placeholder and remove the temporary `noindex` tag from `index.html`. Choose a domain and configure hosting separately. No deployment runs on push.
