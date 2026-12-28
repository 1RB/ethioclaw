# The worker

Vercel ends every function after 5 minutes, so a run there gets 4. The worker is the same app on a server of your own, where a run may take an hour (`RUN_TIME_LIMIT_SECONDS`), and where the assistant has a browser.

```
phone or Telegram -> Vercel: stores the message and claims the conversation
                       |  POST /api/worker/run
                       v
                     worker: does the run, streams it back, writes to the same database
                       |  ws, on a network without internet
                       v
                     browser (Chromium, no keys) -> egress (public addresses only) -> websites
```

If the worker doesn't answer within 5 seconds, Vercel does the run itself, with the old limit and without the browser. A message is never answered twice: whoever does the run needs the id that is stored in the database, and taking a run back changes it. That happens only if the worker hasn't begun. A worker from before an update that changed how runs are handed over refuses them, so for a while after such a deploy there is no browser.

| Service | What it does |
|---|---|
| `worker` | The app. It has no Claude key: its model calls and embeddings go through `/api/worker/claude` and `/api/worker/embed` on Vercel, which add it. The keys for files (R2) and for Workers AI stay there too: `/api/worker/files` gives it an address for each file, listens to recordings and draws. nginx passes on three addresses only, and all of them ask for `CRON_SECRET` |
| `tick` | Looks for due tasks every minute, so reminders come on time |
| `browser` | Chromium in its sandbox. It also prints the PDFs that the assistant makes. Each conversation or scheduled run gets a profile of its own that is thrown away after 20 minutes without use. Its sign-ins are stored encrypted in the database and put into the next one. It may use 2 GB of memory, and downloads pass through 512 MB of that |
| `egress` | The browser's only way out. It refuses private addresses and this server's own |

## Setting it up

You need Docker with the compose plugin, nginx, about 4 GB of free memory and 8 GB of disk.

1. **Address:** add an A record such as `worker.claw.et` that points to the server.
2. **nginx:** copy `nginx.conf.example` to `/etc/nginx/sites-available/ethioclaw-worker.conf`, link it into `sites-enabled`, run `sudo nginx -t && sudo systemctl reload nginx`, then `sudo certbot --nginx -d worker.claw.et`.
3. **Files:** on the server, `git clone https://github.com/1RB/ethioclaw.git ~/ethioclaw-worker`. It has to be that folder. For a copy of your own, put its address there and in `ETHIOCLAW_REPOSITORY` for step 6 and in cron.
4. **Keys:** on the server, `cd ~/ethioclaw-worker/worker && cp worker.env.example worker.env && chmod 600 worker.env`, and fill it in. `CRON_SECRET`, `DATABASE_URL` and `BETTER_AUTH_SECRET` (saved logins are encrypted with it) must be the same as on Vercel. The Claude API key stays on Vercel, so don't add it.
5. **Firewall:** if the server's nftables rules drop forwarded traffic (`grep -A5 'chain forward' /etc/nftables.conf`), containers can't reach anything. `sudo worker/firewall.sh show` prints what is missing and `sudo worker/firewall.sh apply` adds it, for EthioClaw's two networks alone. It also keeps the browser away from the server's own ports, so run it in any case where nftables has an `inet filter` table.
6. **Start:** `~/ethioclaw-worker/worker/update.sh --install`. It builds and starts everything, and adds itself to cron.
7. **Vercel:** set `WORKER_URL=https://worker.claw.et` and redeploy. To go back, remove it and redeploy.

## Keeping it up to date

There is nothing to do. Every minute `update.sh` asks the app which commit it runs (`/api/worker/status`). Once a deploy on Vercel is live, it fetches that commit from `main`, builds it, waits until no run is under way (for 65 minutes at most) and switches over. If the build fails, nothing changes. If the new version doesn't start, the one before runs again. Either is tried again after an hour, or with the next deploy.

What it did is in `~/ethioclaw-worker.log`. To stop it, take its line out of `crontab -e`.

When an update can't wait any longer, runs end after the step they are at, and the replies say that they stopped. A step that takes over 2 minutes is cut off. A scheduled task that was cut off isn't started again before its next time, since it may have sent something already.

A change to `nginx.conf.example`, `firewall.sh` or the settings in `worker.env` is not taken over by itself.

The version in `browser/Dockerfile` has to be the same as `playwright-core` in `package.json`.

## Looking into it

```bash
cd ~/ethioclaw-worker/worker
docker compose --env-file worker.env ps
docker compose --env-file worker.env logs -f --tail 100 worker browser egress tick
```

`node --test worker/egress/proxy.test.mjs` checks which addresses the browser may reach.
