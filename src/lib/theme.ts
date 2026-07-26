/**
 * Design System Theme Colors
 * Unified source of truth for 2D UI elements and 3D WebGL materials.
 */
export const theme = {
  colors: {
    // Dark Premium Base Background
    background: "#0B0D12",
    backgroundRGB: "11, 13, 18",

    // Financial Health Status Colors
    danger: {
      from: "#FF4D5E",
      to: "#C81E3A",
      mid: "#E6364D", // Interpolated midpoint for single-color usage (e.g. 3D objects)
    },
    caution: {
      from: "#FFB020",
      to: "#FF7A00",
      mid: "#FFA310",
    },
    guiltFree: {
      from: "#22E5A0",
      to: "#0FBF7F",
      mid: "#19D28F",
    },

    // Neutral UI Accent (use sparingly)
    neutralAccent: {
      from: "#6C5CE7",
      to: "#4834D4",
      mid: "#5D4BDD",
    },
  },
  typography: {
    fontDisplay: '"Playfair Display", serif',
    fontGrotesk: '"Outfit", sans-serif',
  },
};

export default theme;
