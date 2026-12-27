<p align="center"><img src="assets/icon.png" width="96" alt=""></p>

# Golden Ears

How high can you hear? Golden Ears is a hearing test for iOS and Android that climbs from 8 kHz to 22 kHz and finds the highest tone you can hear. Most adults can't hear above 15 to 17 kHz.

[![CI](https://github.com/aminnoura/golden-ears/actions/workflows/ci.yml/badge.svg)](https://github.com/aminnoura/golden-ears/actions/workflows/ci.yml)

> [!WARNING]
> **This is not a medical test.** Start with the volume low, never turn it up to "find" a tone, and stop if anything feels uncomfortable. If you're worried about your hearing, see an audiologist.

<p align="center">
  <img src="docs/1-home.png" width="24%" alt="Start screen explaining the test and how to protect your ears">
  <img src="docs/2-test.png" width="24%" alt="A test round at 8 kHz with two intervals, A and B">
  <img src="docs/3-result.png" width="24%" alt="Example result: 18 kHz, compared with the typical limit for the age">
  <img src="docs/4-history.png" width="24%" alt="Example history with a personal best of 18 kHz">
</p>

<p align="center"><sub>The results shown are examples.</sub></p>

## How the test works

- **You can't pass by guessing.** Each round has two intervals, A and B. One has a tone, the other is silent, and you pick the one with the tone. You need 3 out of 3 to move up, with one retry per level.
- **Tones are made on your phone** as 48 kHz audio with soft 100 ms fades. A sudden start would make a click that anyone could hear.
- **Nothing gives the answer away.** Both intervals are in one file, so loading time can't be a clue.
- **Results stay on your phone.** You can compare them with rough typical limits for your age. There is no account or tracking.

### Getting a fair result

Use wired headphones in a quiet room. Many phone speakers and Bluetooth headphones can't play very high tones, so a low result may come from your equipment and not from your ears. The age limits are approximate, and people vary a lot.

## Run it yourself

You need [Node.js](https://nodejs.org) 22 or newer. The app uses [Expo](https://expo.dev) SDK 58, React Native and TypeScript.

```bash
git clone https://github.com/aminnoura/golden-ears.git
cd golden-ears
npm ci
```

| Platform | Start | You also need |
| --- | --- | --- |
| **iOS** | `npm run ios` | A Mac with Xcode |
| **Android** | `npm run android` | Android Studio with an emulator or a connected device |

### Check your changes

```bash
npm run typecheck
npm test
```

## Project structure

| Path | Contents |
| --- | --- |
| `src/app/` | Screens: start, volume, test, result, history |
| `src/test/engine.ts` | Levels, rounds and scoring |
| `src/test/norms.ts` | Typical limits by age, and result titles |
| `src/audio/` | Tone generation (`wav.ts`) and playback |
| `tests/` | Tests for the scoring and the generated audio |

`package.json` pins `react-dom` to the React version that Expo SDK 58 uses. Without it, `npm install` fails.

## Licence

[MIT](LICENSE)
