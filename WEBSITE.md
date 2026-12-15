# VertiBand website

[www.vertiband.us](https://www.vertiband.us/) and [vertiband.us](https://vertiband.us/) point to the [Vercel project](https://vercel.com/tankthesigmas-projects/vertiband). Its production Git branch is [Tankthesigma/vertiband on main](https://github.com/Tankthesigma/vertiband/tree/main).

This repository contains the public site and older project archives. The current prototype app and firmware are maintained separately. The Swift app in `ios/` and the April handoff refer to the older hardware.

## Preview locally

For a quick look, open the built [dist/index.html](dist/index.html) in a browser. The build embeds both fonts so a local copy works offline. To serve the public build on a loopback address, run the following from this repository with Node.js 22+ and Python 3.

```sh
node build.mjs
python3 -m http.server 4574 --bind 127.0.0.1 --directory dist
```

Open [the local preview](http://127.0.0.1:4574/). Rebuild after editing. Vercel uses the same build command and serves only `dist/`. The build needs no dependency installation. Publishing to the production branch changes the live site.

## Site colors

Tidal Blue is fixed across all three pages. Only the [iPhone walkthrough](https://www.vertiband.us/#app) uses a glacial blue background with cobalt controls and a blue waveform. The app screenshots retain their original colors. Edit the site colors under `:root` and the walkthrough colors under `#app` in [tokens.css](tokens.css). The cobalt founder section opens with the question behind the project. Both portraits link to LinkedIn. The homepage labels the transmission test and simulated sequences. The clinician brief explains what remains untested.

## Where to edit

- [index.html](index.html) contains the homepage, study summary, FAQs, bios and contact destination.
- [site.js](site.js) handles the band, audio, model, app screens and navigation. [tokens.css](tokens.css) styles all three pages.
- [for-clinicians.html](for-clinicians.html) describes measurement limits and cites the research. The founders’ meta-analysis concerns the Epley maneuver itself.
- [live-gyro.html](live-gyro.html) and [motion.js](motion.js) contain a handheld browser example. Phone tilt requires a supported secure context. The slider works without permissions.
- [assets/current](assets/current/) contains exported presentation assets only. The fallback views use the app’s enclosure geometry with an illustrated strap at 5° intervals. The heavier headset is from the previous site. The earliest design is excluded. The rendered head derives from Blender Studio’s CC0 Human Base Meshes. The app images use simulated readings from the 0.9.1 build 19 in Light mode. The audio samples come from that build's voice library. The fonts include their licenses.
- [build.mjs](build.mjs) limits the output to public files. Keep device code, private settings and archived conversations outside the output. Review the generated folder before deploying.

## Motion and media

[studio.js](studio.js) draws a simplified exterior in WebGL from rounded profiles, a curved textile loop and studio reflections. It approximates the prototype for presentation. The product model and woven strap are illustrative. No private CAD files are included. The comparison uses independent framing for each device and does not establish dimensions or weights.

The same camera path in [site.js](site.js) powers the guided film and native vertical scroll. Drag sideways to turn the band, drag vertically with a mouse to change the elevation or use the arrow keys with a rotation control focused. Select the center button to reset the view. Escape exits playback or a close-up. The page releases the camera on exit and stops rendering once it settles.

The [standalone film](assets/current/VertiBand-intro-tide.mp4) is a silent 1600 × 900 export at 30 fps with the website controls hidden. The live WebGL film has a pause button and a seek bar. If motion is reduced or the viewport is very short, the comparison appears below the interactive band and the film opens only on request. Browsers without WebGL use the image sequence and the standalone film. When changing the story or model, refresh the Tidal Blue film and the Tidal Blue social sharing image.

[What is BPPV?](index.html#bppv) introduces the sensation of spinning after a change in head position. The bedroom image in `assets/current/morning.webp` is an AI-generated illustration. [Why VertiBand](index.html#benefits) connects the maneuver to the prototype’s offline voice cues. The example reuses the existing spoken correction. Affordability is a goal. No retail price, savings, or reduction in clinical visits has been established.

[How it works](index.html#device) opens with a left-ear illustration of the Epley maneuver. Scroll in either direction or select any of six stages. Reduced motion and short viewports use manual steps. The magnified view follows one possible path of displaced crystals based on [simulation 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC11922715/). The motion is illustrative. The device measures head movement and cannot detect crystals.

[epley.js](epley.js) moves from a full portrait to the projected left ear, follows the gold particles in the posterior canal, then returns to the portrait. The two smaller views show head orientation and the crystals’ location inside the ear. The calcium crystal label follows the projected canvas position of the cluster. The ear image uses a 600-unit coordinate system. Keep the path aligned with that image and the entry point aligned with the portrait when changing assets.

[canal.js](canal.js) renders the interior flight in WebGL. Scroll position drives the camera, crystal rotation and suspended particles so that reversing the scroll retraces the shot. The camera follows a simplified curved tube. During entry and exit the overview uses the projected positions of the nine stones to keep them aligned. Keep the grain order in both scripts consistent. Reduced motion, unsupported WebGL and context loss use the exterior illustration. The interior geometry, colors, lighting and camera speed are artistic choices.

In `assets/current/epley/`, `0.webp` contains six still poses in three columns for the initial load, reduced motion and constrained connections. Each motion sheet holds eight frames in four columns. Sheets 1–4 show the full portrait turning to profile. Sheets 5–20 show the smaller orientation view at 32 frames per transition. The renderer infers cell sizes from each sheet’s width and caches adjacent frames separately for the two views.

[How VertiBand helps](index.html#tracking) uses 101 portrait views at one-degree intervals. Scroll to rotate the head between −45° and +45° while reading about calibration, tracking and timing. Select Setup, Tracking or Timing to jump between explanations. Drag the model or use the slider to explore up to ±50°. This rotation shows the product from different angles. With reduced motion all three explanations appear together and only manual rotation is enabled.

The [app walkthrough](http://127.0.0.1:4574/#app) pairs each simulated screen with its matching voice cue. Scrolling down fans the phones apart and advances through Setup, Turn, Hold and Review. Scroll up to reverse the sequence. The stage stays in view while the phones move horizontally. Reduced motion and short viewports keep manual controls without the extended scroll. Select a tab, swipe on mobile, or choose Play all. Click the active phone to enlarge it and use the arrow keys to browse. The build derives the audio waveform and duration from each mono 16-bit WAV.

[Our story](http://127.0.0.1:4574/#team) introduces the question word by word. The divider draws its shape from the same recorded correction heard in Turn. The portraits reveal outward from the center. Reduced motion shows the finished layout immediately.

The research graphic shows 38 columns of 11 matched readings. The 313 battery-powered readings were a separate run. Keep these totals distinct when updating the graphic or text.

## Verification

On desktop and mobile, rotate the band, move the head model and play each sample. Check the app walkthrough, menu, disclosures, and links with a keyboard. In the motion demo, verify that leaving the highlighted range resets the timer, that staying in range completes it, and that a rejected sensor request restores the slider.

The former signup saved visitor details on their own devices. There is no central signup service wired into this build. Each portrait links directly to the corresponding LinkedIn profile as listed by the founders. There is no sign-up or launch commitment.
