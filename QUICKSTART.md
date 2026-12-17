# CNC Route Studio

[Try the fixture demo](https://cy-flow-labs.github.io/cnc-route-studio/?demo=fixture) · [繁體中文](README.md)

Can a rapid traverse hit a clamp even if both endpoints are clear?

1. Start with the synthetic program. Look at the warning for line 5.
2. Change the Z height on line 4. Compare the path at 5 mm and 20 mm.
3. Open the same example in the 3D simulator to inspect the tool, clamp and stock.

These heights apply only to the example. A clear simulation does not certify a real setup. Verify the machine, controller, work offsets, tools and fixtures independently.

## Run locally

Use Node.js 22.12 or later in the 22.x series and a WebGL browser. From the repository root run `npm ci`, then `npm run dev`. Run `npm test` for regression tests or `npm run build` for a production build.

For bug reports, include the version, expected behavior and a minimal synthetic example. Keep production programs and machine settings private.
