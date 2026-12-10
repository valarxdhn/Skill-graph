# InPulse color reference and SkillGraph mapping

This document records the earlier InPulse reference pass. The current student interface uses a warm cream and apricot animated background, chocolate text, and turmeric primary actions. The interactive landing page at `/welcome` uses its own apricot action treatment. Measurements below refer to the reference pass.

Measured with Chrome computed styles and root CSS custom properties on the public [InPulse sign-in page](https://app.inpulse.education/). The public app redirected to sign-in. Authenticated charts, navigation, and state examples were unavailable. Switching the browser between light and dark preferences returned the same public InPulse theme.

| Role | Observed reference | SkillGraph use |
|---|---|---|
| Page and secondary background | Body #F7F8FA; muted/accent #F1F5F9 | Canvas and hover surface |
| Surface and elevation | Card/popover #FFFFFF; sign-in form panel white at 80% opacity | Solid white cards, menus and dialogs |
| Primary and selected tint | #786CF9; #EEF2FF and #F3F1FE | Brand, progress marks, selection and hero |
| Secondary accent | Tab dot #33A7FF, tab tint #EBF6FF | Informational accents |
| Heading, labels and body | #020817, #1C2A3B, #364153 | Titles, high-emphasis controls and secondary copy |
| Muted | #64748B; password icon #777F89 | Muted scale; small supporting copy #606F85 for canvas contrast |
| Border | #8F969E input border; #D6D9DB published input-border variant | Strong field and subtle surface border tokens |
| Button | White on #786CF9; hover #6E61E0 | White on derived #6558D5 for normal-size text; exact reference hover |
| Pressed and focus | Published active #494096, intermediate sampled pressed frame #6A5DD8; ring #7C3BED | Published active and focus colors |
| Success | #1EC075, shade #E8F5E9 | Success markers and shaded panels |
| Warning | #FECD0B, shade #FFF5CC | Warning markers and shaded panels |
| Error | #DB143C, shade #FCE8EC | Error markers, validation and recovery panels |

Status values came from published reference tokens. Their authenticated component appearances were not observed. Tailwind neutral, violet, informational and status scales use matching reference stops and intermediate contrast variants. SkillGraph now keeps this light appearance under either OS preference, matching the reference. Previous system-triggered navy overrides were removed from the root palette and Tailwind dark variants no longer follow the OS.

Color definitions are centralized in src/app/palette.css. The global stylesheet consumes them for navigation, reading surfaces, fields, heroes, focus and controls. Profile and canvas-based illustrations consume the same tokens. Existing spacing, page structure and data flows were retained.

Rendered primary Home action contrast (normal/hover/pressed) measured 5.37/4.72/8.55 to 1 under either OS preference. White on InPulse's unmodified primary measures 3.95 to 1, which motivated the darker text-button fill. These are measured samples, not an exhaustive accessibility certification.

## Painted background

The sign-in screen paints a diagonal layer over its #F7F8FA body. Chrome reports three OKLCH stops, approximately #EFF6FF, #EEF2FF and #FAF5FF in sRGB. SkillGraph uses the measured OKLCH values directly and white panels at 80% opacity on its welcome and tutor surfaces. The focus ring is #7C3BED; the disabled fill is #E4E1FE. Graph paper dots in the visual player remain functional drawing guides.
