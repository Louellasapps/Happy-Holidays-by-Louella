# 🌍 Holiday App — Setup Guide
## Get your app live with a shareable link in ~10 minutes

---

## STEP 1 — Set up Firebase (free database)

1. Go to **https://console.firebase.google.com**
2. Click **"Create a project"** → give it a name (e.g. "our-holiday-2025") → click through the steps
3. Once inside your project, click **"Realtime Database"** in the left sidebar
4. Click **"Create Database"** → choose a location → start in **Test mode** → click Enable
5. Now go to ⚙️ **Project Settings** (gear icon, top left)
6. Scroll down to **"Your apps"** → click the **`</>`** (Web) icon
7. Give it a nickname → click **"Register app"**
8. You'll see a config block like this — **copy all these values**:

```js
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "your-project.firebaseapp.com",
  databaseURL: "https://your-project-default-rtdb.firebaseio.com",
  projectId: "your-project",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456..."
};
```

9. Open **`src/firebase.js`** in this project folder and replace the placeholder values with your real ones ✅

---

## STEP 2 — Deploy to Vercel (free hosting)

1. Go to **https://vercel.com** → sign up for free (use GitHub if you have it, or email)
2. Click **"Add New Project"**
3. Choose **"Upload"** or drag the entire `holiday-app` folder onto the page
4. Vercel will detect it as a React app automatically
5. Click **"Deploy"** — takes about 1 minute
6. 🎉 You'll get a link like: **`https://holiday-app-xyz.vercel.app`**

**Share that link with your group — that's it!**

---

## Notes

- Firebase free tier (Spark plan) is plenty for a group holiday app
- Data updates **instantly** for everyone — no refresh needed
- The app works on mobile too — your friends can add it to their home screen
- To rename your trip, click the title at the top of the app ✏️

---

## Trouble? 

If you get stuck on any step, just ask Claude and share what screen you're seeing!
