# NEUROSPACE

NEUROSPACE is a learning app for school and college students. You pick a subject
world, poke at a 3D model of whatever you're studying, ask the mentor questions, and
work through the misconceptions that usually trip people up. It's a React +
TypeScript app with a small Firebase backend for the AI mentor.

Live version: https://candid-paletas-a848fd.netlify.app/

That build is running in demo mode at the moment (no Firebase config attached to it),
so hit "Explore without an account" to get in. Demo data stays in your browser and
the mentor answers from a local fallback instead of Gemini. Everything else works
normally.

## What's in it

- Landing page with a 3D knowledge core. Six subject nodes, drag to rotate, or just
  press 1 to 6. Falls back to a plain button list if WebGL isn't available.
- Three-step onboarding (school or college, study stage, which subjects you care
  about first).
- Dashboard with what you've actually done, plus a few suggested next steps.
- Learning Universe: the six worlds and their module lists.
- 3D Lab with four models: atomic structure, animal cell, inner solar system and a
  pendulum. Each one has sliders you can move while it runs, a pause button, and a
  short knowledge check. The pendulum solves the real equation of motion.
- AI Mentor in three modes (Socratic, plain explanation, exam practice). Uses Gemini
  through a Cloud Function when it's deployed, otherwise a local mentor that says
  it's running offline.
- Concept Echo, six hand-written scenarios: a question, the misconception behind it,
  a step-by-step rebuild, then a transfer question.
- Analytics: counts of interactions, active days, streak, and a 14-day chart.

## Running it

```bash
npm install
npm run dev
```

Then open http://localhost:5173. You don't need any config to look around.

To turn on real accounts, copy the env template and fill in your Firebase web app
values:

```bash
cp .env.example .env.local
```

You only need `apiKey`, `authDomain`, `projectId` and `appId`. Restart Vite after
editing. If those aren't set the app quietly stays in demo mode instead of failing.

Other scripts:

```bash
npm run typecheck
npm run build
npm run preview
```

## Firebase setup

1. Create a project in the Firebase console.
2. Add a web app and copy its config into `.env.local`.
3. Enable the Email/Password and Google sign-in methods.
4. Add `localhost` and your deployed domain under Authentication > Settings >
   Authorized domains. Miss this and sign-in fails with
   `auth/unauthorized-domain`.
5. Create a Firestore database (production mode).
6. Deploy the rules. Without them, writes are denied:
   ```bash
   firebase deploy --only firestore:rules
   ```
7. Deploy the mentor function. This needs the Blaze plan because it makes an
   outbound network call:
   ```bash
   cd functions && npm install && cd ..
   firebase functions:secrets:set GEMINI_API_KEY
   firebase deploy --only functions
   ```

The Gemini key only ever lives in the Functions secret store. Don't put it in
`.env.local` or anywhere in the frontend.

Two optional settings in `functions/.env`:

- `GEMINI_MODEL` defaults to `gemini-2.5-flash`. Change it if your project has
  access to a different model.
- `REQUIRE_VERIFIED_EMAIL` defaults to `false`. Set it to `true` once your sign-up
  flow actually sends verification emails.

If you skip the function entirely, the mentor keeps working and tells you it's
offline. It won't pretend it called Gemini.

## Deploying

Netlify is set up already. `netlify.toml` has the build command, the publish
directory and the SPA redirect, so a Git-connected site needs no manual settings.
For a manual deploy, build first and upload the output, not the source:

```bash
npm run build
```

Then drag the `dist` folder onto https://app.netlify.com/drop. The `_redirects`
file inside it keeps deep links like `/app/lab` working.

Firebase Hosting works too:

```bash
npm run build
firebase use --add
firebase deploy --only hosting,firestore:rules,functions
```

Wherever the frontend ends up, the Firestore rules and the mentor function still
have to be deployed to Firebase separately. Netlify can only serve static files.

## How the code is laid out

```text
src/
  auth/          auth state, plus the local demo identity
  components/    brand, header, scroll reveal, error boundary, activity feed
  data/          subjects, Concept Echo scenarios, lab model definitions
  features/      app shell, profile provider, route guards, activity hook
  features/scene/  the three.js host and the landing scene
  features/models/ atom, cell, solar system, pendulum
  lib/           firebase setup, types, formatting
  pages/         landing, auth, onboarding, 404
  pages/app/     dashboard, universe, lab, mentor, echo, analytics
  services/      profiles, events/analytics, mentor client, offline mentor
  styles/        one stylesheet, no CSS framework
functions/src/   the Gemini callable and its rate limiting
tests/           browser smoke test
firestore.rules
netlify.toml
```

A few things worth knowing before you change something:

The three.js host in `features/scene/SceneHost.tsx` owns one WebGL context for its
lifetime and disposes it properly. If you mount a renderer per page instead, you'll
run out of contexts after a few navigations and the canvas goes black.

Profiles and events each have two backends behind one API. Real accounts go to
Firestore, the demo identity goes to localStorage. Records carry a `localOnly` flag
so the UI can say which is which.

Events store epoch milliseconds rather than Firestore server timestamps. That means
the same reducer works for both backends and the feeds never show an invalid date.

The mentor client always returns something, and every reply carries a `source` of
either `gemini` or `local-demo`. The badge in the UI renders from that field, so a
local answer can't be passed off as a model answer.

## Caveats

The models are teaching schematics, not scientific instruments. The atom is a
Bohr-style shell diagram and not a probability cloud. The solar system is not to
scale, and neither are planet sizes. The pendulum deliberately doesn't use the
small-angle approximation, so big swings disagree with the textbook period formula.

Concept Echo covers common misconceptions. It doesn't diagnose anyone or claim to
know what you were thinking, and a wrong answer just means a particular
misconception is worth checking.

Activity counts are interactions, not study time and not mastery. One right answer
on a knowledge check is one attempt.

Gemini gets things wrong. Check anything high-stakes somewhere else.

## More detail

`docs/AUDIT.md` has the findings from the code review, what got fixed and why, and
the things that still need a real Firebase project or a physical device to confirm.
`docs/DEPLOY_NETLIFY.md` has the Netlify steps and a troubleshooting table.
