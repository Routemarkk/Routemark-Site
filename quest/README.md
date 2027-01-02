# Routemark Quest web app (pilot)

- Visitor app: `https://routemark.kr/quest/` (installable PWA, works offline on the route)
- Desk screen for the tourist information center: `https://routemark.kr/quest/desk.html#gokseong`
  (rotating 6-digit code + QR every 30 s; visitors scan it with the phone camera)

## Flow
1. Visitor picks a route and checks in at each stop: GPS within 300 m, or a live camera photo.
2. At the tourist information center the visitor scans the desk QR (or types the code).
3. The phone shows a pass with a live clock. The visitor picks their country of residence (statistics only); staff confirm the visitor in person (no passport or ID), tick the box, enter the staff PIN, and the app shows a verification number.

Demo mode (footer checkbox) lets people try the whole flow away from the site; those stamps are labeled "demo".

## Files
- `courses.js`: routes and shared helpers. Add a region by adding one entry to `COURSES`.
- `index.html`: visitor app. `Store` at the top is the only place that saves data.
- `desk.html`: desk screen. `qrcode.min.js` is qrcode-generator 1.4.4 (MIT, Kazuhiko Arase).
- `sw.js`: offline cache. Bump `VERSION` after changing cached files.

## Photo-spot mission
A course can set `pick: 1`: its steps are photo spots within walking distance of the desk, and taking a live photo at any one of them is enough. Staff look at that photo on the visitor's pass screen; no social media post is needed (the card is paid for with public money, so it is not given in return for a post). Sharing is an optional button with no reward. `greet` is an optional bonus: staff say the Korean greeting, the visitor repeats it, staff tick it (saved as `greet`) and give a sticker if they have one. The mission is also shown on `card.html`, the page the card's QR opens. Photo-point signs at the spots are not installed; nothing on the site says they are.

## Local spending (optional)
After the desk code, a visitor may also show same-day local receipts (`spend: true` in `courses.js`; any same-day local receipt counts, and the local government sets any condition for its benefit). It has no effect on the card. Staff enter the receipt count and total, mark the receipts and enter the PIN; only `{n, krw}` is kept (`s.spend`), meant for the town's visitor-spending statistics once a server stores it. The benefit (e.g. 지역사랑상품권) is shown as planned until a local government agrees.

## Limits of the pilot (before a real launch)
- Stamps live on the visitor's phone only, so there are no visitor counts for the local government yet.
- The desk code seed and staff PIN are in the browser code, so a determined person could copy them.
- Both are fixed by a small server (for example Supabase): store stamps and redemptions, issue desk codes
  and check staff PINs server-side, and give each local government a dashboard. That needs an account owned by the operator.
- Store apps (App Store / Google Play) can wrap this later; they need the owner's developer accounts.

## Accounts (prepared, off)
- `account.js` + `me.html` ("My Korea": regions visited). On: Supabase project URL and publishable key are set in `account.js` (Auth redirect: https://routemark.kr/quest/me.html).
- `setup/schema.sql`: tables + Row Level Security (each person sees only their own rows) + `delete_my_account()`.
- Finishes are written by the visitor's own browser, so they are self-reported until the desk step moves to the server.
- Before turning it on, update `/privacy/` (accounts are currently described as not offered).
