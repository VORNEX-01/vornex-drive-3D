# VORNEX - Digital Playground

An interactive, front-end-only 3D portfolio playground. Explore a stylized world, drive between areas, discover selected VORNEX projects, and uncover small interactions and challenges.

## Experience

- Real-time 3D world built with Three.js and TSL.
- WebGPU renderer with automatic WebGL2 fallback.
- Vehicle physics powered by Rapier.
- Keyboard, mouse, gamepad and touch controls.
- Project gallery featuring VORNEX Atelier, VORNEX Pulse, Arqovera and OUT OF ORDER.
- Experiment area, interactive capability timeline, collectible tokens and local achievements.
- Share action using the Web Share API with clipboard fallback.
- No application server or API is required.

## Stack

- JavaScript, Vite and Stylus
- Three.js / TSL
- Rapier 3D
- GSAP
- Howler.js

## Requirements

- Node.js 22 or newer
- npm

## Local development

1. Install dependencies:

   ```bash
   npm ci --force
   ```

2. Copy the example environment file:

   ```bash
   cp .env.example .env
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Create a production build:

   ```bash
   npm run build
   ```

5. Preview the production build:

   ```bash
   npm run preview
   ```

The build output is generated in `sources/dist` according to the Vite configuration.

## Environment

The default configuration is intentionally front-end-only:

| Variable | Purpose | Default |
|---|---|---|
| `VITE_COMPRESSED` | Load compressed GLB and KTX2 assets | `1` |
| `VITE_SERVER_URL` | Optional multiplayer / shared features server | Empty |
| `VITE_WHISPERS_COUNT` | Local visual capacity for visitor-note effects | `30` |
| `VITE_MUSIC` | Enable the original music system | `1` |
| `VITE_PLAYER_SPAWN` | Initial player spawn point | `landing` |

Shared leaderboards and visitor messages remain disabled when no server URL is configured.

## Performance work

- Automatic quality adaptation based on measured frame time.
- Device-aware pixel-ratio caps for mobile and compact viewports.
- Post-processing levels: depth-of-field and bloom on high quality, reduced bloom on balanced, no bloom on low-power mode.
- Shadow maps are disabled on the lowest quality tier.
- Rendering pauses while the browser tab is hidden and resets frame timing on resume.
- Local fonts replace the external Google Fonts dependency.
- Project and experiment thumbnails are local JPEGs rather than GPU-compressed KTX textures.
- Large, unused source thumbnails and original career-label textures are excluded from the runtime asset set.

## Controls

- Desktop: WASD or arrow keys to drive; mouse to interact.
- Mobile: on-screen touch controls.
- Gamepad: supported through the built-in input system.
- Use the in-game menu for options, controls, achievements and project information.

## Licensing and third-party notices

Third-party components and assets remain subject to their respective license terms. See [CREDITS.md](./CREDITS.md) and [license.md](./license.md) for the applicable notices.
