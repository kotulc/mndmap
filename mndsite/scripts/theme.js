/**
 * Theme preset tables for the mndsite CLI.
 * Maps named color palettes to Nextra primaryHue/primarySaturation values and named
 * typesets to system font stacks, resolving a mndsite.yaml theme block for site.config.js.
 */


const DEFAULT_THEME = 'light'
const THEME_MODES = ['dark', DEFAULT_THEME, 'modern', 'neo']


// Palette name -> { hue, saturation }; hues follow Tailwind 600-level colors
const COLOR_PRESETS = {
  default: { hue: { light: 212, dark: 204 }, saturation: 100 },
  slate:   { hue: 215, saturation: 19 },
  gray:    { hue: 220, saturation: 9 },
  blue:    { hue: 221, saturation: 83 },
  indigo:  { hue: 243, saturation: 75 },
  violet:  { hue: 262, saturation: 83 },
  rose:    { hue: 347, saturation: 77 },
  orange:  { hue: 21,  saturation: 90 },
  amber:   { hue: 38,  saturation: 92 },
  emerald: { hue: 161, saturation: 94 },
  teal:    { hue: 175, saturation: 84 },
  cyan:    { hue: 192, saturation: 91 },
}


// Typeset name -> body font stack; '' keeps Nextra's default sans stack
const TYPESETS = {
  sans:      '',
  serif:     "Charter, 'Bitstream Charter', 'Sitka Text', Cambria, Georgia, serif",
  humanist:  "Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', source-sans-pro, sans-serif",
  geometric: "Avenir, Montserrat, Corbel, 'URW Gothic', source-sans-pro, 'Segoe UI', sans-serif",
  mono:      "ui-monospace, 'Cascadia Code', 'Source Code Pro', Menlo, Consolas, 'DejaVu Sans Mono', monospace",
}


function resolve_theme(theme) {
  /** Validate a theme block and return resolved values for site.config.js.
   *  navbar/footer are background overrides the loader has already resolved:
   *  '' for the 'none' default, 'primary' for a theme tint, or any CSS color. */
  const { default: mode = DEFAULT_THEME, color, typeset, navbar = '', footer = '' } = theme

  if (!THEME_MODES.includes(mode)) {
    throw new Error(`mndsite.yaml: unknown theme.default '${mode}' (valid: ${THEME_MODES.join(', ')})`)
  }
  if (!(color in COLOR_PRESETS)) {
    throw new Error(`mndsite.yaml: unknown theme.color '${color}' (valid: ${Object.keys(COLOR_PRESETS).join(', ')})`)
  }
  if (!(typeset in TYPESETS)) {
    throw new Error(`mndsite.yaml: unknown theme.typeset '${typeset}' (valid: ${Object.keys(TYPESETS).join(', ')})`)
  }

  const { hue, saturation } = COLOR_PRESETS[color]
  return { default: mode, color, typeset, navbar, footer, hue, saturation, font_stack: TYPESETS[typeset] }
}


module.exports = { DEFAULT_THEME, THEME_MODES, COLOR_PRESETS, TYPESETS, resolve_theme }
