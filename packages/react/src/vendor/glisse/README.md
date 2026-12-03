# Glisse optics

Source: [0kzh/glisse at `91ea5e9`](https://github.com/0kzh/glisse/tree/91ea5e93786588b57c952ba28add1a4192caecc0)
(`1.0.2`, MIT). The six files in `src/internal/` preserve the upstream layout.
The npm tarball distributes the upstream notice as `dist/LICENSE.glisse`.

This snapshot includes the refraction and rim algorithms, SVG filters, and the
renderers for marked backdrops. It does not import Glisse's controls, press
effects, React lifecycle, or global CSS. UI Kit integrates the material on the
existing component element:

- `refraction.ts` replaces `useRefraction` with `attachRefraction` for an
  existing host, recognizes UI Kit glass ancestors and overlays, and exposes
  refitting and cleanup to the adapter.
- `lens.ts` gives cached live-backdrop SVG filters UI Kit IDs and releases them
  when the last glass element no longer uses them.
- Both marked-backdrop renderers and the rim use the same canvas color parser,
  so theme colors expressed as `color-mix()` are resolved consistently.
- `../../glass-optics.ts` bridges changes in the UI Kit scope to the renderer;
  `../../glass.css` supplies the scoped theme, backdrop and accessibility styles.

Keep the layout and upstream formatting when updating the snapshot so the
local changes can be compared directly against the upstream commit.
