# Presentation Tool

A Vite presentation player with the **Shopify Demo Night - Dictation** deck.

## Run locally

Use Node.js 22.12 or newer.

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Open [the library](http://127.0.0.1:5174/) or [the Shopify deck](http://127.0.0.1:5174/#/problem/1). Use the arrow keys to advance and Escape to return to the library.

The presentation player is in `src/engine/` and the Shopify deck is in `src/presentations/problem/`. The deck includes the recorded cursor trail. Press Q on slide 49 to start or finish a new recording for your browser.

Run `npm run build` to compile the player and deck.
