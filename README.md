# Financial Advisor Web

The web interface of a bachelor's thesis project on client reporting for
financial advisors. It is built with React, TypeScript and Vite and works on
top of the Financial Advisor API: client records, portfolio overviews, the
report editor with saved reports and templates, product weights and the
portfolio outlook.

## Local setup

Requires Node.js 22.12 or newer and a running API.

```sh
npm ci
npm run dev
```

The app runs at http://127.0.0.1:5173. Requests to `/api` are forwarded to
http://127.0.0.1:8000. To use another address, copy `.env.example` to `.env`
and set `API_TARGET`.

A demo workspace with fictional data is available from the sign-in page. It
stores its data in the browser only.

## Build

```sh
npm run build
```

The output in `dist` contains static files only. For a frontend hosted
separately from the API, set `VITE_API_URL` to the API address before the
build. The API must allow that origin in `CORS_ORIGINS`.

## Tests

```sh
npm test
```

With the API source in a sibling folder `../dbAPI`, the tests also check that
the forms match the API schemas. Without it, those checks are skipped.
