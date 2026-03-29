# YouTube Magic Portal Web Component 🌌

This is a standalone, fully encapsulated Web Component (`<magic-portal>`) that wraps any YouTube video in a magical, procedurally generated and fully configurable 3D portal.

The portal uses **Three.js** and customized **WebGL Shaders** with FBM (Fractal Brownian Motion) to create the organic plasma flow and realistic lightning effects.

## 🔥 Key Features

* **Full Encapsulation**: The component uses `Shadow DOM`, meaning that its CSS and logic will never collide with the host application's styles (e.g. React, Vue, or bare HTML).
* **Organic FBM Shaders**: Instead of static animations, it uses mathematical noise to generate unpredictable flares and plasma.
* **Lightning Generator**: Real, localized lightning arcs.
* **Multi-ring System**: Supports an unlimited number of portal rings – each with its own speed, direction, thickness, and colors.
* **3D Perspective (CSS 3D Transforms)**: You can instantly rotate the video (iframe) and the portal to any 3D angle (Pitch, Yaw, Roll) while maintaining a perfect perspective.
* **YouTube IFrame Player API**: Playback is driven by the official API (`iframe_api`), so the host app can control volume, play/pause/stop, seek, and start/end bounds **without** reaching into Shadow DOM.

## 🚀 Installation in your project

Install directly from the GitHub repository via NPM:
```bash
npm install tautiz/youtube-magic-portal
```

Once installed, simply import the component in your code (`import 'youtube-magic-portal';` or use HTML `<script>` tags).

---

## 🛠️ Local Development

1. Clone the repository and install the dependencies:
   ```bash
   npm install
   ```
2. Start the development server for the demo:
   ```bash
   npm run dev
   ```
3. Build the ready-to-use library:
   ```bash
   npm run build
   ```
   *After building, you will get `dist/magic-portal.es.js` (and the `umd` variant) which you can import into any project.* The component uses standard Vanilla JavaScript, so it works out of the box.

## 📖 Usage Instructions

### HTML Integration

If you use Vanilla JS / HTML, simply load the script directly from the `node_modules` or `dist` folder and use the `<magic-portal>` tag.

```html
<script type="module" src="node_modules/youtube-magic-portal/dist/magic-portal.es.js"></script>

<!-- Usage with 3D CSS attributes and video-id -->
<magic-portal 
    video-id="xxYJONmXE8w" 
    pitch="15" 
    yaw="-20" 
    roll="0" 
    scale="1.0"
    width="800px"
    height="450px">
</magic-portal>
```

### Configurable HTML Attributes

You can freely set and modify these HTML attributes even while the component is running:
* `video-id`: The ID of the YouTube video (e.g. `xxYJONmXE8w`).
* `pitch`, `yaw`, `roll`: 3D rotation angles in degrees.
* `scale`: Scale factor (e.g. `1.2`).
* `width`, `height`: Portal dimensions (can be specified in pixels, percentages, or other CSS units).
* `no-interaction`: Standard boolean HTML attribute. When added (e.g. `<magic-portal no-interaction>`), it disables the ability to click or control the video via mouse, visually turning it into a transparent spatial "window".
* `volume`: **0–100** (integer). Reflected on the element and applied via `setVolume` after the player is ready. If omitted, the YouTube default is used until you set volume from JS.
* `start-seconds`: Optional start offset in seconds (integer or decimal string). Changing it recreates the internal player with the new bounds.
* `end-seconds`: Optional end time in seconds. When set, playback stops at that point and `portal-end-reached` may fire. **Loop is automatically disabled** while `end-seconds` is set (YouTube segment + loop would be ambiguous).
* `loop`: Boolean-style attribute. **Default is on** (matches the old embed `loop=1`). Set `loop="false"` (or `0` / `off` / `no`) to disable looping.

### Player API (JavaScript on the element)

All of these run from the host page on the `<magic-portal>` node only (no Shadow DOM access):

| Method / property | Description |
|-------------------|-------------|
| `play()` | Start or resume playback (queues until the player is ready). |
| `pause()` | Pause. |
| `stop()` | **Pause and seek to 0** (documented “stop” semantics). |
| `setVolume(n)` / `volume` | Volume **0–100**. |
| `seekTo(seconds)` | Seek; `seconds` ≥ 0. |
| `getCurrentTime()` | Current time in seconds, or `0` if the player is not ready. |
| `startSeconds` / `endSeconds` | Getters/setters synced with `start-seconds` / `end-seconds` attributes. |

Example:

```html
<magic-portal id="p" video-id="dQw4w9WgXcQ" volume="40" start-seconds="10"></magic-portal>
<script type="module">
  import 'youtube-magic-portal';

  const p = document.getElementById('p');
  p.addEventListener('portal-player-ready', () => {
    p.setVolume(60);
    p.play();
  });
  p.addEventListener('portal-end-reached', (e) => {
    console.log('End bound reached', e.detail);
  });
</script>
```

### Custom events (`bubbles` + `composed`)

Listen on the portal or any ancestor:

* `portal-player-ready` — `detail`: `{ videoId: string | null }`
* `portal-state-change` — `detail`: `{ state: number }` (YouTube `PlayerState` values: `-1` unstarted, `0` ended, `1` playing, `2` paused, `3` buffering, `5` cued)
* `portal-end-reached` — fired when the configured `end-seconds` bound is reached; `detail` includes `currentTime` and `endSeconds` when available.

### Framework note (e.g. React)

Use a ref to the custom element and call methods or set properties. For boolean attributes like `loop` or `no-interaction`, prefer `element.setAttribute('loop', 'false')` / `removeAttribute('loop')` because React’s prop handling for custom elements can differ.

### Dynamic Javascript Configuration (Ring Creation)

You can add as many visual rings dynamically as you want using the component's class API:

```javascript
const portal = document.querySelector('magic-portal');

// Get the existing configuration
const config = portal.portalConfig;

// Add a new ring!
config.rings.push({
    colorBase: 0xffd700,    // Base color (Hex format)
    colorGlow: 0xffa500,    // Outer glow
    speed: 2.0,             // Rotation speed (negative value rotates the other way)
    thickness: 0.005,       // Ring thickness (line)
    radiusOffset: 0.04,     // Distance from the base center (0.0 is exact middle)
    intensity: 1.5,         // Glow strength
    organicComplexity: 0.3  // How much the ring "distorts" thanks to FBM (chaos)
});

// Setting the configuration makes the component reload and update the WebGL shaders code in real time!
portal.portalConfig = config;
```
