// Single source of truth for theme colors — consumed by tailwind.config.js
// (build-time require) and lib/useThemeColors.ts (runtime, for inline-hex
// props NativeWind classNames can't reach: icons, ActivityIndicator, etc).
//
// Palette follows the FinFit Business CRM design system: blue #6DA4F8 primary,
// #00B774 success, #FB8222 warning, #A78BFA purple, on a #0A0A0A app background
// with a #111113 / #171719 / #1E1E20 surface ramp.
module.exports = {
  light: {
    bg: "#F4F7FD",
    surface: "#FFFFFF",
    surface2: "#EDF2FB",
    surface3: "#DDE7F8",
    border: "rgba(15,23,41,0.08)",
    text: "#0F1729",
    subtle: "#5A6478",
    muted: "#8B93A5",
    accent: "#3D7AEF",
    accentStrong: "#2258D6",
    accentSoft: "rgba(61,122,239,0.12)",
    onAccent: "#FFFFFF",
    success: "#0E9E63",
    successText: "#0B7F50",
    danger: "#C93636",
    warning: "#DB6A12",
    purple: "#7C5CFC",
    purpleSoft: "rgba(124,92,252,0.12)",
    gradientFrom: "#6DA4F8",
    gradientTo: "#2258D6",
  },
  dark: {
    bg: "#0A0A0A",
    surface: "#111113",
    surface2: "#171719",
    surface3: "#1E1E20",
    border: "rgba(255,255,255,0.06)",
    text: "#FFFFFF",
    subtle: "#A8A8AD",
    muted: "#6B6B70",
    accent: "#6DA4F8",
    accentStrong: "#3D7AEF",
    accentSoft: "rgba(109,164,248,0.16)",
    onAccent: "#FFFFFF",
    success: "#00B774",
    successText: "#4BB279",
    danger: "#DE4645",
    warning: "#FB8222",
    purple: "#A78BFA",
    purpleSoft: "rgba(167,139,250,0.16)",
    gradientFrom: "#3D7AEF",
    gradientTo: "#132C63",
  },
  roles: {
    admin: { dark: "#6DA4F8", light: "#3D7AEF" },
    kiosk: { dark: "#00B774", light: "#0E9E63" },
    customer: { dark: "#FB8222", light: "#DB6A12" },
  },
};
