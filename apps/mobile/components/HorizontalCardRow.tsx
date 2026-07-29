import { ScrollView } from "react-native";

export function HorizontalCardRow({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 12, paddingRight: 16 }}
    >
      {children}
    </ScrollView>
  );
}
