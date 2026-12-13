# Anant Singhal Portfolio

The 3D portfolio uses HTML, CSS, JavaScript, and a vendored Three.js build. The
portfolio opens at `/`. The separate Relay pages are available at `/relay` and
`/relay/privacy`.

## Local development

```sh
npm ci
npm run dev
```

## Check and preview the production build

```sh
npm run lint
node scripts/check-relay-pages.mjs
npm run build
npm run preview -- --host 127.0.0.1
```
