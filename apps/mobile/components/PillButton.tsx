import { Pressable, Text, ActivityIndicator, View } from "react-native";
import { useThemeColors } from "../lib/useThemeColors";

type Variant = "primary" | "secondary" | "danger";

export function PillButton({
  label,
  onPress,
  variant = "primary",
  busy = false,
  disabled = false,
  icon,
  accentColor,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  busy?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  accentColor?: string;
}) {
  const { accent, surface2, border, danger, text, mode } = useThemeColors();
  const fill = accentColor || accent;
  const isDisabled = disabled || busy;

  const bg = variant === "primary" ? fill : variant === "danger" ? danger : surface2;
  const labelColor = variant === "secondary" ? text : mode === "light" ? "#FFFFFF" : "#0A0A0A";
  const borderColor = variant === "secondary" ? border : "transparent";

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={{
        backgroundColor: bg,
        borderColor,
        borderWidth: variant === "secondary" ? 1 : 0,
        opacity: isDisabled ? 0.6 : 1,
      }}
      className="rounded-full py-4 items-center justify-center flex-row gap-2"
    >
      {busy ? (
        <ActivityIndicator color={labelColor} size="small" />
      ) : (
        <>
          {icon ? <View>{icon}</View> : null}
          <Text style={{ color: labelColor }} className="text-sm font-bold">
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}
