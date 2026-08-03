/** @type {import('tailwindcss').Config} */
const tokens = require("./theme/tokens");

module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}", "./lib/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        bg: tokens.light.bg,
        bgDark: tokens.dark.bg,
        surface: tokens.light.surface,
        surfaceDark: tokens.dark.surface,
        surface2: tokens.light.surface2,
        surface2Dark: tokens.dark.surface2,
        surface3: tokens.light.surface3,
        surface3Dark: tokens.dark.surface3,
        border: tokens.light.border,
        borderDark: tokens.dark.border,
        text: tokens.light.text,
        textDark: tokens.dark.text,
        subtle: tokens.light.subtle,
        subtleDark: tokens.dark.subtle,
        muted: tokens.light.muted,
        mutedDark: tokens.dark.muted,
        accent: tokens.light.accent,
        accentDark: tokens.dark.accent,
        accentStrong: tokens.light.accentStrong,
        accentStrongDark: tokens.dark.accentStrong,
        accentSoft: tokens.light.accentSoft,
        accentSoftDark: tokens.dark.accentSoft,
        success: tokens.light.success,
        successDark: tokens.dark.success,
        successText: tokens.light.successText,
        successTextDark: tokens.dark.successText,
        danger: tokens.light.danger,
        dangerDark: tokens.dark.danger,
        warning: tokens.light.warning,
        warningDark: tokens.dark.warning,
        purple: tokens.light.purple,
        purpleDark: tokens.dark.purple,
        purpleSoft: tokens.light.purpleSoft,
        purpleSoftDark: tokens.dark.purpleSoft,
      },
      // Design-system type scale. Each entry is [size, { lineHeight, fontWeight }]
      // so `text-h1` carries its own weight — no separate `font-bold` needed.
      fontSize: {
        h1: ["28px", { lineHeight: "34px", fontWeight: "700" }],
        h2: ["24px", { lineHeight: "30px", fontWeight: "600" }],
        h3: ["20px", { lineHeight: "26px", fontWeight: "600" }],
        "body-lg": ["16px", { lineHeight: "22px", fontWeight: "500" }],
        body: ["14px", { lineHeight: "20px", fontWeight: "400" }],
        caption: ["12px", { lineHeight: "16px", fontWeight: "500" }],
      },
      borderRadius: {
        card: "20px",
        tile: "14px",
        cell: "10px",
      },
    },
  },
  plugins: [],
};
