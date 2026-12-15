# VertiBand website

[www.vertiband.us](https://www.vertiband.us/) and [vertiband.us](https://vertiband.us/) point to the [Vercel project](https://vercel.com/tankthesigmas-projects/vertiband). Its production Git branch is [Tankthesigma/vertiband on main](https://github.com/Tankthesigma/vertiband/tree/main). On December 15, 2026, Vercel reported production revision [6443f4a](https://github.com/Tankthesigma/vertiband/commit/6443f4a1c373e11eabba882031891b0045413d56). The live page and the homepage in that revision had the same SHA-256 digest.

This repository contains the public site and older project archives. The current prototype app and firmware are maintained separately. The Swift app in `ios/` and the April handoff refer to the older hardware.

## Preview locally

For a quick look, open the built [dist/index.html](dist/index.html) in a browser. The build embeds both fonts so a local copy works offline. To serve the public build on a loopback address, run the following from this repository with Node.js 22+ and Python 3.

```sh
node build.mjs
python3 -m http.server 4574 --bind 127.0.0.1 --directory dist
```

Open [the local preview](http://127.0.0.1:4574/). Rebuild after editing. Vercel uses the same build command and serves only `dist/`. The build needs no dependency installation. Publishing to the production branch changes the live site.

## Compare colors locally

Use the color circle in the header on any page. [Tidal Blue](http://127.0.0.1:4574/?palette=tide) is the default. [Cobalt](http://127.0.0.1:4574/?palette=cobalt), [Midnight](http://127.0.0.1:4574/?palette=midnight), [Ocean Breeze](http://127.0.0.1:4574/?palette=breeze), [Summer Sky](http://127.0.0.1:4574/?palette=sky), [Blush](http://127.0.0.1:4574/?palette=blush) and [Peach](http://127.0.0.1:4574/?palette=peach) can also be opened directly. A palette link overrides the saved choice on this browser. [palette.js](palette.js) manages the menu, preference and film link. The color definitions are at the top of [tokens.css](tokens.css).

Run `node build.mjs --compare` to include the [local comparison page](http://127.0.0.1:4574/compare.html) when serving the preview. Use the top right menu to compare [Cobalt and Tidal Blue in the app section](http://127.0.0.1:4574/compare.html?pair=mix#app) or another pair, or choose a color inside either preview. Scroll either side, select a section or click a name for a full-width view. Comparison choices leave the stored site preference unchanged. The default build leaves this page out.

Tidal Blue keeps the lit product background. The app walkthrough uses a light surface around unmodified app screenshots. The cobalt founder section opens with the question behind the project. Both portraits link to LinkedIn. The homepage labels the transmission test and simulated sequences. The clinician brief explains what remains untested.

## Where to edit

- [index.html](index.html) contains the homepage, study summary, FAQs, bios and contact destination.
- [site.js](site.js) handles the band, audio, model, app screens and navigation. [tokens.css](tokens.css) styles all three pages.
- [for-clinicians.html](for-clinicians.html) describes measurement limits and cites the research. The founders’ meta-analysis concerns the Epley maneuver itself.
- [live-gyro.html](live-gyro.html) and [motion.js](motion.js) contain a handheld browser example. Phone tilt requires a supported secure context. The slider works without permissions.
- [assets/current](assets/current/) contains exported presentation assets only. The fallback views use the app’s enclosure geometry with an illustrated strap at 5° intervals. The heavier headset is from the previous site. The earliest design is excluded. The rendered head derives from Blender Studio’s CC0 Human Base Meshes. The app images use simulated readings from the 0.8.6 build. The audio samples come from that build's voice library. The fonts include their licenses.
- [build.mjs](build.mjs) limits the output to public files. Keep device code, private settings and archived conversations outside the output. Review the generated folder before deploying.

## Motion and media

[studio.js](studio.js) draws a simplified exterior in WebGL from rounded profiles, a curved textile loop and studio reflections. It approximates the prototype for presentation. The product model and woven strap are illustrative. No private CAD files are included. The comparison uses independent framing for each device and does not establish dimensions or weights.

The same camera path in [site.js](site.js) powers the guided film and native vertical scroll. Drag sideways to turn the band, drag vertically with a mouse to change the elevation or use the arrow keys with a rotation control focused. Select the center button to reset the view. Escape exits playback or a close-up. The page releases the camera on exit and stops rendering once it settles.

The [standalone film](assets/current/VertiBand-intro-tide.mp4) is a silent 1600 × 900 export at 30 fps with the website controls hidden. The live WebGL film has a pause button and a seek bar. If motion is reduced or the viewport is very short, the comparison appears below the interactive band and the film opens only on request. Browsers without WebGL use the image sequence and the standalone film. When changing the story or model, refresh all seven exports and the Tidal Blue social sharing image.

The How it works section uses 101 portrait views at one-degree intervals. Scroll down or up to rotate the head between −45° and +45° as the calibration, tracking and hold timing explanations change. Select Setup, Tracking or Timing to jump between explanations. Drag the model or use the slider to explore up to ±50°. The rotation is a view of the product, not an exercise. With reduced motion the three explanations appear together and only manual rotation is enabled.

The [app walkthrough](http://127.0.0.1:4574/#app) opens on an overshoot so the first example demonstrates a spoken correction. Setup, Turn, Hold and Review each pair a simulated app screen with the corresponding recording. The four screens fan out as you scroll. Select a moment to hear its cue, swipe between phones on small screens, or choose Play all for the full sequence. Click the active phone to inspect full screens and navigate with the arrow keys. The build derives the waveform and duration from each mono 16-bit WAV. The background animation follows playback and scrolling, with a static background for reduced motion.

The research graphic shows 38 columns of 11 matched readings. The 313 battery-powered readings were a separate run. Keep these totals distinct when updating the graphic or text.

## Verification

On desktop and mobile, rotate the band, move the head model and play each sample. Check the app walkthrough, menu, disclosures, and links with a keyboard. In the motion demo, verify that leaving the highlighted range resets the timer, that staying in range completes it, and that a rejected sensor request restores the slider.

The former signup saved visitor details on their own devices. There is no central signup service wired into this build. Each portrait links directly to the corresponding LinkedIn profile as listed by the founders. There is no sign-up or launch commitment.
