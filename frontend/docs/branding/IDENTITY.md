# NexSignVault brand identity

## Selected direction

NexSignVault uses a continuous geometric **N**: two document-like uprights
joined by one decisive diagonal. The shared Nex visual language is restrained,
modular geometry and strong negative space; this product mark remains a single
continuous shape, distinct from Nex UI's assembled module mark.

The mark identifies a product prototype. It does not certify a document,
signature, identity, security control, or legal status.

## Concept review

Scores are a comparative design review from 1 (weak) to 5 (strong), not a
trademark or market-availability search.

| Concept                 | Simplicity | Originality | Recall | Balance | 16 px | Monochrome | Light/dark | System fit | Nex relation | Decision                                                       |
| ----------------------- | ---------: | ----------: | -----: | ------: | ----: | ---------: | ---------: | ---------: | -----------: | -------------------------------------------------------------- |
| Continuous document-N   |          5 |           4 |      4 |       5 |     5 |          5 |          5 |          5 |            4 | Selected: compact, stable silhouette with a clear name initial |
| Vault aperture          |          3 |           2 |      3 |       3 |     2 |          4 |          4 |          4 |            3 | Rejected: resembles generic shield and lock imagery            |
| Interlocked NS ligature |          2 |           4 |      3 |       3 |     2 |          5 |          5 |          4 |            4 | Rejected: too intricate at favicon and sidebar sizes           |

## Usage rules

- Use the exact wordmark **NexSignVault**; do not lowercase, split, or respell it.
- Keep the logo monochrome using the approved asset colors: `#101012` on light
  surfaces and `#ffffff` on dark surfaces. The application uses its existing
  purple as the primary action accent; ordinary text and surfaces remain
  neutral. Use the `accent` token for selected/hover states, and reserve
  semantic status colors for real statuses and informational notices. Do not
  recolor the logo with the action accent.
- Use the light or dark asset that matches the actual surface theme. Do not
  infer the application's theme only from the operating-system preference.
- Keep at least 4 px of clear space around the 24 px symbol. Do not stretch,
  rotate, crop, outline, add a shadow, or combine it with a shield/checkmark.
- The square icon is designed for 16–256 px. Prefer the horizontal logo at
  120 px or wider; preserve the SVG aspect ratio and do not create a cropped or
  stacked variant without design approval.
- The logo uses system font fallbacks only; do not load a remote font.

## Assets

All production SVGs are in
[`frontend/public/branding/`](../../public/branding/):

| Asset                                                        | Intended use                                                  |
| ------------------------------------------------------------ | ------------------------------------------------------------- |
| `nexsignvault-icon-light.svg` / `nexsignvault-icon-dark.svg` | Favicon, prebootstrap identity, and splash screen square icon |
| `nexsignvault-logo-light.svg` / `nexsignvault-logo-dark.svg` | README and application sidebar horizontal logo                |

The application sidebar uses the theme-specific horizontal logo asset. Its
favicon, prebootstrap identity, and SplashScreen use the square icon variant for
the resolved theme.

## Product truth

The current NexSignVault interface is a mock-data prototype. Do not use the
identity to imply production APIs, authentication, real electronic signatures,
or legally binding evidence. See the [project README](../../../README.md) for the
current scope.
