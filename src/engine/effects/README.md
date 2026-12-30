# Iridescence

Open the [local preview](http://127.0.0.1:5174/?effect=glass) with the Vite server running. Pick a shape, adjust the swatches and use **Copy effect** to copy a configured layer. Each instance has its own palette and clock.

Add the `iridescent` class to an existing host, give it a corner radius and insert the layer alongside its content. The host sets the size. The layer ignores pointer events and stays behind text and controls.

```tsx
import { Iridescence } from '../../engine/effects/Iridescence'

<button className="iridescent" style={{ borderRadius: 24, padding: '16px 32px' }}>
  <Iridescence colors={['#6541ec', '#f36deb', '#62bdf7', '#ff9752']} />
  Thinking…
</button>
```

Use `mode="overlay"` on an existing colored surface. For an image or video, make its wrapper the host and set `foreground` to draw above the media.

```tsx
<div className="iridescent" style={{ borderRadius: 24 }}>
  <img src={photo} alt="" style={{ display: 'block', width: '100%', borderRadius: 'inherit' }} />
  <Iridescence mode="overlay" foreground colors={['#087d67', '#86daeb']} />
</div>
```

- Supply one to four three- or six-digit hex colors in accent, bloom, cool light, warm light order. Short palettes repeat.
- `speed`, `intensity` and `glow` default to 1. The preview covers up to 2. Set `paused` to freeze the current frame.
- The layer follows the host's rectangular box and round corners. Use `radius` in CSS pixels to override the inherited radius. For a clipped element, put the layer on an unclipped wrapper so the outer glow can extend beyond the edge.
- The host needs positioning and an isolated stacking context, both supplied by `iridescent`. On a host that already provides both, the class is optional.
- Reduced motion holds a still frame. Without WebGL 2 the layer uses a static CSS approximation.
