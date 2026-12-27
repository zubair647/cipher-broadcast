# CipherSchools Broadcast — Install & Build Guide

## Important: this is a desktop app, not a website

The tool works by **automating WhatsApp Web** through a real, hidden browser running
on your computer (via `whatsapp-web.js`). That requires Node.js and a controllable
browser on the machine — things a normal website running in a browser tab **cannot
do**. So there is no "pure web app" version that would run from a URL; it has to be a
desktop app you install. The good news: one codebase builds installers for **both macOS
and Windows**, so you only maintain one app.

> The app does **not** bundle a browser. It drives your installed **Google Chrome**
> (headless, in its own isolated profile — it never touches your normal Chrome). Chrome
> must be installed on the machine. (On Windows it will also fall back to Microsoft Edge.)

---

## macOS — install the built app

1. Open the `dist/` folder in the project.
2. Double-click the `.dmg` and drag **CipherSchools Broadcast** into Applications.
3. First launch: because the app is unsigned, macOS shows a warning. **Right-click the
   app → Open → Open** (only needed the first time).
4. Link WhatsApp once by scanning the QR. After that it stays linked across restarts
   (see "Staying logged in" below).

Quit with **Cmd + Q** (or the menu). A clean quit is what lets the session persist — the
app saves the WhatsApp session on the way out.

---

## Windows — getting the installer

A Windows `.exe` installer **cannot be built on a Mac** (it needs Wine or a Windows
machine). Two ways to get it:

### Option A — GitHub Actions (recommended, no Windows PC needed)

A workflow is included at `.github/workflows/build.yml` that builds **both** the macOS
and Windows installers on GitHub's own Mac and Windows runners.

1. Push the project to GitHub (the repo is `zubair647/cipher-broadcast`).
2. Go to the repo on GitHub → **Actions** tab → **Build installers** → **Run workflow**.
3. When it finishes (~5–10 min), open the run and download the artifacts:
   - `windows-installer` → the `.exe` setup file
   - `mac-installer` → the `.dmg` / `.zip`
4. Share the `.exe` with Windows users; they run it to install (it creates a desktop and
   Start-menu shortcut).

### Option B — build on a Windows PC

On a Windows machine with Node.js 20+ installed:

```bash
npm ci
npm run dist:win
```

The installer lands in `dist\`.

---

## Building locally (for whoever maintains the app)

```bash
npm install          # first time
npm run dev          # run in development
npm run dist:mac     # build the macOS .dmg + .zip  (run on a Mac)
npm run dist:win     # build the Windows installer   (run on Windows)
npm run dist:all     # both (only works on Windows with the right tooling)
```

Built files appear in `dist/`.

---

## Staying logged in (session persistence)

- Link once by scanning the QR. The login is saved on disk, so **you should not need to
  scan again** on later launches.
- If WhatsApp Web drops the connection (idle for hours, brief network loss), the app now
  **reconnects on its own** using the saved login instead of asking for a new QR.
- Always quit cleanly (**Cmd + Q** on Mac, or close the window on Windows). Force-quitting
  while it is mid-write can corrupt the saved session and force a re-link.
- Logging out from inside the app (or unlinking from your phone) intentionally clears the
  saved data for that account.

---

## Scheduling broadcasts

- On the **Send Broadcast** screen, compose your message and pick a list, then use
  **Schedule for later**: choose a date/time and press **Schedule**.
- Scheduled items appear under the **Scheduled** tab, where you can cancel any that
  haven't run yet.
- A scheduled broadcast only sends if **the app is open and that account is linked** at
  the chosen time (it runs on your computer — there is no server). If the machine is
  asleep/off or the app is closed, it will send when the app is next open and the time has
  passed, or be marked failed if the account wasn't linked.

---

## Stopping a broadcast

- **While it's sending:** the live progress popup now has a **Stop sending** button.
  Pressing it halts after the group currently in flight — every group already messaged
  stays sent, and the rest are skipped. The popup then shows how many were delivered and
  how many were "not sent".
- **A scheduled broadcast that hasn't started:** on the **Scheduled** tab, press
  **Cancel**.
- **A scheduled broadcast that is mid-send:** the same item shows **Stop now** while it's
  running — press it to halt the remaining groups.

## Send speed

Messages now go out with a short, randomized gap between groups (roughly 2–7 seconds,
never more than ~15s) instead of the old 25–45s pauses. A list of ~70 groups now
completes in a few minutes. The small random gap is deliberate — a perfectly fixed
interval is easier for WhatsApp to flag as automation.
