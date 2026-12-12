# StudyPal AI

A little space for big ideas. StudyPal is a cozy, responsive study dashboard with a focus timer, a session journal, seven mini-games, and an optional AI study buddy.

**Website:** https://japjotsingh18.github.io/studypal-ai/

## Features

- **Focus space:** independent focus, short break, and long break timers from 1 to 1,440 whole minutes, pause/resume, and a task intention.
- **Session journal:** study history, a seven-day chart, daily statistics, streaks, and CSV export. Sessions and scores are saved in this browser’s local storage. Clearing site data removes them; data does not sync between devices. Timer progress survives refreshes and uses elapsed wall time when the tab is backgrounded.
- **Break room:** Word Ladder, Spot the Difference, Word Scramble, Memory Match, Brain Flash, Palindrome Play, and Emoji Echo. Completing a full focus countdown unlocks all seven in this browser. A running short or long break also grants temporary access to all seven games. The break timer keeps counting down during play.
- **AI study buddy:** connect a personal OpenRouter API key and a model ID, then chat directly within StudyPal. No app server or shared API key is required. Model availability, account credit, provider restrictions, and rates apply.
- **Accessible UI:** keyboard controls, labeled inputs, native dialogs, visible focus states, responsive layouts, and reduced-motion support.

## Run locally

The frontend has no build step or package dependencies. With Python 3 installed:

```sh
python3 -m http.server 5500 --directory frontend/docs
```

Open http://localhost:5500. The timer, history, and games do not need an API or backend. AI requires internet access and your own OpenRouter key.

## Connect your AI

1. Open **AI study buddy → Connect your AI**.
2. Create a key at https://openrouter.ai/settings/keys, preferably with a spending limit.
3. Enter the key and a model ID from https://openrouter.ai/models. The default `openrouter/auto` lets OpenRouter select the model; review pricing before use.
4. Send your message. Credentials are checked by OpenRouter on the first request.

The key and conversation live only in the current tab’s memory. The key is never written to local storage, a cookie, or the repository, and the input is cleared after connecting or closing settings. Refreshing or disconnecting removes the key. Messages go directly from the browser to OpenRouter and its chosen model providers, under their policies. Chat is sent with up to the last 20 conversation messages; responses are limited to 1,200 tokens. AI usage is billed to the user’s OpenRouter account. StudyPal does not include a ChatGPT subscription or paid API credits.

## Publishing with GitHub Pages

The existing `.github/workflows/deploy.yml` workflow publishes `frontend/docs` after a push to `main`. In repository **Settings → Pages**, choose **GitHub Actions** as the source. Check the deployment in the repository’s Actions tab.

Only the static frontend is published. The `backend/` Flask app and `setup.py` are retained from the earlier version for reference and are not required or called by this frontend. Do not deploy the legacy backend publicly without reviewing its authentication and data isolation.

## Structure

```text
frontend/docs/
  index.html    Dashboard and dialogs
  style.css     Cozy theme and responsive layouts
  script.js     Timer, local persistence, games, and AI chat
  favicon.svg   StudyPal mark
backend/app.py  Legacy Flask implementation
```

Built with HTML, CSS, and JavaScript by [Japjot Singh](https://github.com/japjotsingh18).
