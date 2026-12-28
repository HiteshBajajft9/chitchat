import { XIcon } from "lucide-react";
import { useChatStore } from "../store/useChatStore";
import { useEffect } from "react";
import { useAuthStore } from "../store/useAuthStore";

function ChatHeader() {
  const { selectedUser, setSelectedUser } = useChatStore();
  const { onlineUsers } = useAuthStore();
  const isOnline = onlineUsers.includes(selectedUser._id);

  useEffect(() => {
    const handleEscKey = (event) => {
      if (event.key === "Escape") setSelectedUser(null);
    };

    window.addEventListener("keydown", handleEscKey);

    // cleanup function
    return () => window.removeEventListener("keydown", handleEscKey);
  }, [setSelectedUser]);

  return (
    <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-slate-700/50 bg-slate-800/40 px-6">
      <div className="flex items-center gap-3">
        <div className={`avatar ${isOnline ? "online" : "offline"}`}>
          <div className="w-11 rounded-full ring-1 ring-slate-700">
            {/* the user field is profilePicture (profilePic never existed, so this was always the default) */}
            <img src={selectedUser.profilePicture || "/avatar.png"} alt={selectedUser.username} />
          </div>
        </div>

        <div>
          <h3 className="font-medium text-slate-100">{selectedUser.username}</h3>
          <p className={`text-xs ${isOnline ? "text-emerald-400" : "text-slate-500"}`}>
            {isOnline ? "Online" : "Offline"}
          </p>
        </div>
      </div>

      <button
        onClick={() => setSelectedUser(null)}
        aria-label="Close chat"
        className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-700/50 hover:text-slate-200"
      >
        <XIcon className="size-5" />
      </button>
    </div>
  );
}
export default ChatHeader;
