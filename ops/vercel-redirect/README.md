# Old address redirect (novapov.vercel.app)

novapov.vercel.app still shows "This deployment is temporarily paused", so every old link that was shared
before the move to novapov.com ends on a blank page. This folder is a tiny site that does nothing but send
every address on novapov.vercel.app to the same page on www.novapov.com, with a permanent (308) redirect,
so readers land on the right story and Google moves its old results across.

It has no build step and no server code, so it uses almost none of Vercel's free allowance.

## How to put it live

1. In Vercel, open the project that owns novapov.vercel.app. As of 29 Dec 2026 that is `novapov-old`
   (the old v1 site), not `novapov`. Never deploy this folder to the `novapov` project: that project still
   lists novapov.com and www.novapov.com, so a production deploy there could send the real site in a loop.
   Deploying here replaces what novapov-old shows; its old builds stay in its history and can be restored.
2. If Vercel still shows the project as paused, resume it first (Settings, then the pause notice).
3. Deploy this folder on its own: drag the `ops/vercel-redirect` folder into the project's Deployments page,
   or run `vercel deploy --prod` from inside this folder.
4. Open https://novapov.vercel.app/news in a browser. It should land on https://www.novapov.com/news.

Don't move the novapov.com domain away from where it is registered while doing this.
