# Hex Cup site

The store website: welcome page, 3D cup builder, cart, and checkout (up to the payment step).
Built with Expo (React Native), so the same code can later become a phone app.

## Run it

    npm run web

Or double-click `Start Hex Cup Site.bat` in the folder above this one.

## Where things are

| What | File |
| --- | --- |
| Prices (placeholders for now) | `src/lib/prices.ts` |
| Brand name, cup colors, cup measurements | `src/lib/build.ts` |
| The four looks (Clean, Pop, Night, Beach) | `src/lib/themes.ts` |
| Welcome page | `src/app/index.tsx` |
| Builder | `src/app/build.tsx` |
| Cart | `src/app/cart.tsx` |
| Checkout | `src/app/checkout.tsx` |
| The 3D cup | `src/three/cupScene.ts` |

## After changing the SCAD file

Export `cup.stl`, `zyn_bottom.stl`, `snack.stl` and `hex_plug.stl` from OpenSCAD into one folder, then:

    node tools/build-models.mjs "<that folder>"

If measurements changed, also update the `CUP` numbers in `src/lib/build.ts`.

## Build the files to put online

    npx expo export -p web

The finished site is written to `dist`.

## Not done yet

- Payment (planned: Stripe Checkout). See the note in `src/app/checkout.tsx`.
- The live 3D preview in a phone app. The website has it; the app shows a stand-in.
