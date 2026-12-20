# Prep tracker (Firebase version)

A daily study and work tracker that anyone can sign up for with an email and password (no verification email). Each user's tasks and logged time are private to their account.

## What's in this folder

| File | What it does |
|---|---|
| `public/index.html` | The whole app (screens, timers, sign-in) |
| `public/manifest.json`, `public/icon-*.png` | Lets Android install it as an app |
| `public/sw.js` | Lets the app open without internet |
| `firestore.rules` | Security: each user can only read and write their own data |
| `firebase.json` | Hosting and database settings |

## One-time setup in the Firebase console (about 5 minutes)

Open https://console.firebase.google.com and pick your **TrackingApp** project.

1. **Register a web app.** Click the gear icon, then **Project settings**. Under **Your apps**, click the **</>** (Web) icon. Name it `Prep tracker` and click **Register app**. You don't need to copy the code it shows.
2. **Turn on email sign-in.** Go to **Build**, then **Authentication**, then **Get started**. Open the **Sign-in method** tab and choose **Email/Password**. Switch on the first toggle only (leave "Email link" off) and click **Save**.
3. **Create the database.** Go to **Build**, then **Firestore Database**, then **Create database**. Pick the location **asia-south1 (Mumbai)**, choose **Start in production mode** and click **Create**.

## Deploy from your laptop (about 10 minutes)

1. Install **Node.js** (the LTS version) from https://nodejs.org.
2. Unzip this folder. Open a terminal (Command Prompt on Windows) inside the `tracking-app` folder.
3. Run these commands one by one:

```
npm install -g firebase-tools
firebase login
firebase deploy
```

- `firebase login` opens your browser. Sign in with the Google account that owns the project.
- The project is already set to `trackingapp-12ab1` in `.firebaserc`.
- `firebase deploy` uploads the app and the security rules. At the end it prints your link: `https://trackingapp-12ab1.web.app`.

That link is your live app. Anyone can open it, tap **Create account** and use it.

## Install it on an Android phone

1. Open the link in **Chrome**.
2. Tap **⋮**, then **Install app** (or **Add to Home screen**).
3. Open it from the home screen, tap **Create account** (or **Sign in**), then **Load my plan**.

It opens full screen like a normal app, takes almost no space, and works offline. Changes sync when you're back online.

## Updating the app later

Change the files, then run `firebase deploy` again. Phones pick up the new version the next time the app is opened with internet.

## Cost

Everything here fits Firebase's free **Spark** plan: hosting, email sign-in, and Firestore up to 50,000 reads and 20,000 writes a day. That's enough for a few hundred daily users. You don't need to add a card.

## If something goes wrong

- **"Firebase is not connected yet"**: you opened the file directly instead of the `web.app` link, or step 1 (register a web app) was skipped. Do step 1, then run `firebase deploy` again.
- **"Email sign-in is not turned on"**: enable Email/Password in Authentication (step 2).
- **Forgot password**: there's no reset email. Delete the user under Authentication, then **Users**, and they can sign up again (their old data stays under the old account).
- **"Something went wrong loading your data"**: check that the Firestore database exists (step 3) and that `firebase deploy` finished without errors (it uploads the rules).
- **Using a custom domain**: add it under Authentication, then **Settings**, then **Authorized domains**.
