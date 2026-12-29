# Putting the website live

Everything runs from the Mac. **Never run `next build` on the server**: it has 1 GB of memory,
the build slows the live site, and stopping it halfway breaks the site.

| Command | What it does |
|---|---|
| `npm run build:live` | Builds the last commit with the live settings and tests it. Nothing goes live. |
| `npm run deploy:live` | Uploads that build and switches the live site to it. Puts the old one back by itself if the new one fails. |
| `npm run rollback:live` | Goes back to the version before. |

Usual release: commit, `npm run build:live`, `npm run deploy:live`.

## Settings

| File | Holds | In git |
|---|---|---|
| `.env.local` | Your local settings (localhost:5001) and the public keys | No |
| `deploy/live.env` | The live backend and site address. These win over `.env.local` in a live build. | Yes |
| `.env.deploy` | Server address, SSH key path, folder, pm2 name | No |

To move the website from `/web-api` to `/api`, change one line in `deploy/live.env`, then build and deploy.

## Good to know

- Server-only secrets stay in `.env.local` on the server. The deploy never touches them.
- Code, pictures and packages come with the upload, so `git pull` is not needed on the server.
- If packages changed, the server installs them beside the live site before switching.
- The build runs in `~/Library/Caches/synctrip-web`, so `npm run dev` can stay open.
- To test uncommitted work: `npm run build:live -- --with-uncommitted`. It cannot be deployed.
- `rollback:live` undoes the code only. It does not undo backend or database changes.
