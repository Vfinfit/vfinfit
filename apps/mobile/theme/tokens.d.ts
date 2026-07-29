type Palette = {
  bg: string;
  surface: string;
  surface2: string;
  surface3: string;
  border: string;
  text: string;
  subtle: string;
  muted: string;
  accent: string;
  accentStrong: string;
  accentSoft: string;
  success: string;
  successText: string;
  danger: string;
  warning: string;
  gradientFrom: string;
  gradientTo: string;
};

type RoleColor = { dark: string; light: string };

declare const tokens: {
  light: Palette;
  dark: Palette;
  roles: {
    admin: RoleColor;
    kiosk: RoleColor;
    customer: RoleColor;
  };
};

export = tokens;
