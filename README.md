# YouTube Magic Portal Web Component 🌌

This is a standalone, fully encapsulated Web Component (`<magic-portal>`) that wraps any YouTube video in a magical, procedurally generated and fully configurable 3D portal.

The portal uses **Three.js** and customized **WebGL Shaders** with FBM (Fractal Brownian Motion) to create the organic plasma flow and realistic lightning effects.

## 🔥 Key Features

* **Full Encapsulation**: The component uses `Shadow DOM`, meaning that its CSS and logic will never collide with the host application's styles (e.g. React, Vue, or bare HTML).
* **Organic FBM Shaders**: Instead of static animations, it uses mathematical noise to generate unpredictable flares and plasma.
* **Lightning Generator**: Real, localized lightning arcs.
* **Multi-ring System**: Supports an unlimited number of portal rings – each with its own speed, direction, thickness, and colors.
* **3D Perspective (CSS 3D Transforms)**: You can instantly rotate the video (iframe) and the portal to any 3D angle (Pitch, Yaw, Roll) while maintaining a perfect perspective.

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
