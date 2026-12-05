# Titled Solar API

Express, MongoDB (Mongoose), Cloudinary. Serves the Titled Solar frontend, which is a separate codebase.

**Not yet verified:** packages could not be installed where this was written. It has not run against real Express, MongoDB or Cloudinary. Follow the checks below before launch.

## Run locally
```bash
npm install
cp .env.example .env     # fill in; use NODE_ENV=development and CLIENT_ORIGIN=http://localhost:3000
npm run seed             # starting categories, products, projects, services
npm run dev
```
In the frontend project, `.env.local`:
```
NEXT_PUBLIC_API_URL=/api
BACKEND_URL=http://localhost:4000
```

## Deploy
1. MongoDB Atlas: create a cluster and database user, and allow your host's IP under Network Access.
2. Cloudinary: copy the cloud name, API key and API secret.
3. API host (Render, Railway or a VPS): deploy this codebase, build `npm install`, start `npm start`, add the variables in `.env.example`, health check `/health`. Run `npm run seed` once.
4. Frontend host (for example Vercel): set `NEXT_PUBLIC_API_URL=/api` and `BACKEND_URL=https://your-api-host`, then redeploy (both are read at build time).
5. Set `CLIENT_ORIGIN` on the API to the exact website address. Add both www and non-www if both are used.
6. After the first sign-in, remove `ADMIN_PASSWORD` from the host. To reset it, set it again and run `npm run reset-admin`.

`/api` is proxied by Next.js, so the login cookie stays first-party (phones often block cross-site cookies).

`TRUST_PROXY` controls how the visitor IP is read for rate limits. Start with 1. Behind the Next.js proxy plus a hosting proxy, all visitors may share one limit; try 2 and confirm the IP seen is the visitor's. Too high a number lets callers fake their IP.

## Checks before launch
Sign in; add a category and product with a photo; upload a video; unpublish a product and confirm visitors cannot see it; send a contact form and find it under Messages; sign out; test on a phone.

## Limits
- One admin role. No password-reset email. No new-message email or SMS alerts.
- Deleting an item does not delete its files from Cloudinary.
- WhatsApp and phone taps are not tracked.
- Lists are not paginated by the server (messages are capped at 1000).
