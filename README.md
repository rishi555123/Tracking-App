# Prep tracker

A daily study and work tracker. People sign up with email and password, plan their tasks in hours per day, run timers, tick tasks off and see weekly stats. An admin account sees who uses the app and answers their messages.

Live at **https://trackingapp-12ab1.web.app** (Firebase project `trackingapp-12ab1`).

## Project structure

```
tracking-app/
├── firebase.json            Hosting settings (no-cache so updates show at once)
├── firestore.rules          Database security: who can read/write what
├── .firebaserc              Which Firebase project to deploy to
└── public/                  Everything the browser loads
    ├── index.html           All screens' HTML (sign-in, admin, tracker, pop-up sheets)
    ├── manifest.json        Makes it installable as an Android app
    ├── sw.js                Offline support (list new files in SHELL when you add them)
    ├── icon-192.png, icon-512.png
    ├── css/
    │   ├── base.css         Colours, buttons, cards, inputs, pop-up sheets, message cards
    │   ├── auth.css         Sign-in screen
    │   ├── app.css          Tracker: header ring, timer bar, week view, bottom nav
    │   └── admin.css        Admin: user list, message tabs and actions
    └── js/
        ├── main.js          Entry point: starts every feature, handles sign-in/sign-out
        ├── config.js        ⚙ Settings: admin email, owner email, task areas, default plan
        ├── core/
        │   ├── firebase.js  Connects to Firebase (the only file that imports the SDK)
        │   ├── store.js     Database paths + safe write queue
        │   ├── state.js     In-memory app state (S) and re-render hook
        │   └── utils.js     Dates, formatting, escaping, toast
        ├── ui/
        │   ├── sheets.js    Open/close pop-up panels
        │   └── icons.js     SVG icons
        └── features/
            ├── tasks.js     Task rules: schedule, logged minutes, done, stats, streak, default plan
            ├── timer.js     Start/stop timer (saved so it survives closing the app)
            ├── task-form.js New/edit task sheet (per-day minutes, copy to weekdays/weekend, date ranges)
            ├── log-sheet.js "Log time" sheet
            ├── views.js     Today / Week / Tasks screens and navigation
            ├── auth.js      Sign in, create account, forgot password, sign out, user profile
            ├── help.js      Help & feedback for users: send messages, see replies
            └── admin.js     Admin screen: users list, messages (acknowledge, reply, resolve, delete)
```

### Where to change things

| I want to… | Edit |
|---|---|
| Change the admin email | `public/js/config.js` (`ADMIN`) **and** `firestore.rules` (`isAdmin`) |
| Change the default plan or add a task area | `public/js/config.js` (`PLAN`, `CATS`) |
| Change the acknowledge message text | `public/js/config.js` (`ACK_TEXT`) |
| Change colours or fonts | `public/css/base.css` (top of the file) |
| Change how a task card looks | `public/js/features/views.js` (`card`) + `public/css/base.css` |
| Change the week stats | `public/js/features/views.js` (`renderWeek`) |
| Change streak or daily % rules | `public/js/features/tasks.js` (`dayStats`, `streak`) |
| Add a new screen | HTML in `index.html`, code in a new file under `js/features/`, start it from `main.js` |
| Change who can read/write data | `firestore.rules` |

## Database (Firestore)

| Path | What | Who can read | Who can write |
|---|---|---|---|
| `users/{uid}` | running timer, "plan loaded" flag | that user | that user |
| `users/{uid}/tasks/{id}` | a task | that user | that user |
| `users/{uid}/logs/{YYYY-MM-DD}` | minutes and done ticks for that day | that user | that user |
| `profiles/{uid}` | name, email, joined, last active | admin + that user | that user |
| `feedback/{id}` | a help message + admin reply and status | admin + the sender | sender creates; admin acknowledges/replies/resolves; sender marks reply as read |

The admin can't see anyone's tasks or hours. Only names, emails and messages.

## Messages flow

1. A user taps **Help & feedback**, writes a message and taps **Send**. The status is **Open**.
2. The admin sees it under **Messages → Open** and can:
   - **Acknowledge**: sends a standard "we got it" reply and moves it to **Acknowledged**
   - **Reply / Edit reply**: writes their own answer
   - **Mark resolved / Reopen**
   - **Delete**
3. The user sees a red dot on **Help & feedback** when there's a new reply. Opening it shows all their past messages with replies and status (Sent, Seen by team, Resolved).

## Deploy

From this folder, in Command Prompt:

```
firebase deploy
```

That uploads the app (`public/`) and the security rules. To upload only one of them, use `firebase deploy --only hosting` or `firebase deploy --only firestore:rules`.

If it says you're not logged in, or shows a 401 error, run `firebase login --reauth` first.

### First-time setup (already done for this project)

1. Firebase console: register a Web app, turn on **Authentication → Email/Password**, and create a **Firestore** database (asia-south1, production mode).
2. Click **Hosting → Get started** once.
3. `npm install -g firebase-tools` and `firebase login`.

## Git (private repo)

```
git add .
git commit -m "what changed"
git push
firebase deploy
```

`.gitignore` keeps Firebase's cache folder out of Git. There are no secret keys in this code: Firebase settings are loaded from the hosting site at runtime, and the data is protected by `firestore.rules`.

## Running it locally

```
firebase emulators:start --only hosting
```

Then open the printed localhost link. It uses the real database, so test with a spare account.

## Free plan limits (Spark)

About 50,000 database reads and 20,000 writes a day. That's roughly 200 to 250 people using it daily. Nothing is ever charged. If the limit is hit, saving pauses until it resets at about 1:30 PM IST.
