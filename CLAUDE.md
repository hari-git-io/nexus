# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install        # install dependencies
npm run dev        # start dev server at http://localhost:3000
npm run build      # production build
npm run preview    # preview production build
```

There are no tests or linters configured.

## Architecture

NEXUS is a single-page React app (Vite, no TypeScript) that calls the Anthropic API directly from the browser. There is no backend — the user's API key is stored in `localStorage` under the key `nexus_api_key`.

**Two features, two files:**

- `src/App.jsx` — root component. Owns the API key state, tab navigation (`mission` / `meal`), and the full Mission Planner feature (goal input → Claude API call → phased plan rendered as collapsible `PhaseBlock` / `StepCard` components).
- `src/MealPrepWizard.jsx` — self-contained 7-step wizard. Manages its own state (step number, meal type, cuisine, ingredients, prep time, recipes, recipe details). Steps 1–5 collect preferences; step 6 calls Claude for 5 recipe suggestions; step 7 calls Claude again for full recipe details of the selected recipe.

**Claude API usage:**
Both features call `https://api.anthropic.com/v1/messages` directly with `anthropic-dangerous-direct-browser-access: true`. Both use `claude-sonnet-4-20250514` and expect Claude to return **pure JSON** (no markdown fences). Responses are cleaned with `.replace(/```json|```/g, "")` before `JSON.parse`.

- Mission Planner prompt/schema: `{ mission, objective, phases[{id, phase, duration, steps[{id, action, detail, priority}]}], successMetrics, risks }`
- Meal Prep recipe list schema: `[{ name, description, youtubeQuery }]`
- Meal Prep recipe detail schema: `{ title, servings, prepTime, ingredients[{item, quantity}], steps[{step, instruction}], tips }`

**Styling:** All styles are inline objects — there is no CSS file or CSS-in-JS library. Global keyframes (`pulse`, `spin`, `fadeSlideUp`, `flicker`, `scanMove`) and a few class-based hover rules are injected via a `<style>` tag inside `App.jsx`. Fonts (Orbitron, Rajdhani, Share Tech Mono) are loaded from Google Fonts in that same `<style>` tag. The color palette is cyan (`#00f5ff`) on near-black (`#020c14`).
