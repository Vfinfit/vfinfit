import { ChatScreen } from "../../components/ChatScreen";
import { useRoleColor } from "../../lib/useThemeColors";

export default function KioskChat() {
  const accent = useRoleColor("kiosk");
  return <ChatScreen title="FinBot" accentColor={accent} />;
}
