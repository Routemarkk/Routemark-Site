# Routemark backup and recovery

The site (routemark.kr) is static files in this repository, served by GitHub Pages. There is no database and no user accounts, so a full copy of this repository is a full copy of the site.

## Three copies

1. **GitHub** – this repository. `main` is protected against force-push and deletion.
2. **GitHub Actions artifact** – `.github/workflows/backup.yml` saves a full-history bundle and a zip on every change to `main` and every Monday (kept 90 days). Actions tab → "Weekly backup" → latest run → `routemark-site-backup`.
3. **Off-GitHub copy** – once a month, download the latest artifact (or Code → Download ZIP) and save it to Google Drive or your computer. A copy is also kept in the Claude project files under `routemark-backup/`.

## If something breaks

- **A bad change went live:** on GitHub, open the merged pull request and press "Revert", then merge the revert PR. The site updates in about a minute.
- **Repository deleted or account locked:** create a new repository, then on any computer:
  `git clone routemark-site-YYYYMMDD.bundle routemark-site && cd routemark-site && git remote set-url origin https://github.com/<owner>/<new-repo> && git push -u origin --all`
  Then in the new repo: Settings → Pages → deploy from `main`, custom domain `routemark.kr`, Enforce HTTPS.
- **Domain stops working:** check Gabia: domain not expired (auto-renew on), DNS still points to GitHub Pages
  (A records 185.199.108.153 / 109.153 / 110.153 / 111.153, or CNAME `www` → `<owner>.github.io`).

## Account safety (owner)

- Two-factor authentication on GitHub, Gabia, Google (GA4/GTM), Stripe and the info@chaeumllc.com mailbox. Store recovery codes offline.
- Gabia: domain auto-renew + registrar lock on.
- GitHub: Settings → Pages → custom domain verified (prevents domain takeover).
- Never put passwords, API keys or Stripe secret keys in this repository. Only public IDs (GA4 `G-…`, GTM `GTM-…`, affiliate IDs, Stripe payment links) belong here.
