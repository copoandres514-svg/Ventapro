/**
 * Semantic design tokens for the mobile app.
 *
 * These tokens mirror the naming conventions used in web artifacts (index.css)
 * so that multi-artifact projects share a cohesive visual identity.
 *
 * Replace the placeholder values below with values that match the project's
 * brand. If a sibling web artifact exists, read its index.css and convert the
 * HSL values to hex so both artifacts use the same palette.
 *
 * To add dark mode, add a `dark` key with the same token names.
 * The useColors() hook will automatically pick it up.
 */

const colors = {
  light: {
    // Legacy aliases (kept for backward compatibility)
    text: '#102A2A',
    tint: '#0F766E',

    // Core surfaces
    background: '#F7F8F5',
    foreground: '#102A2A',

    // Cards / elevated surfaces
    card: '#FFFFFF',
    cardForeground: '#102A2A',

    // Primary action color (buttons, links, active states)
    primary: '#0F766E',
    primaryForeground: '#ffffff',

    // Secondary / less-emphasis interactive surfaces
    secondary: '#E5F2EF',
    secondaryForeground: '#14514C',

    // Muted / subdued elements (dividers, timestamps, placeholders)
    muted: '#EEF1EE',
    mutedForeground: '#617171',

    // Accent highlights (badges, selected items, focus rings)
    accent: '#FFF0EB',
    accentForeground: '#B94E39',

    // Destructive actions (delete, error states)
    destructive: '#C94B46',
    destructiveForeground: '#ffffff',

    // Borders and input outlines
    border: '#D9E3DF',
    input: '#C9D8D3',
  },

  // Border radius (in px). Sync from the sibling web artifact's --radius
  // CSS variable. This value applies to cards, buttons, inputs, and modals.
  radius: 14,
};

export default colors;
