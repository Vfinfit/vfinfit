import { ChatScreen } from "../../components/ChatScreen";
import { useRoleColor } from "../../lib/useThemeColors";

export default function AdminChat() {
  const accent = useRoleColor("admin");
  return <ChatScreen title="FinBot" accentColor={accent} />;
}
