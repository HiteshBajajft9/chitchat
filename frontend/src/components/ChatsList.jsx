import { useEffect } from "react";
import { useChatStore } from "../store/useChatStore";
import UsersLoadingSkeleton from "./UsersLoadingSkeleton";
import NoChatsFound from "./NoChatsFound";
import { useAuthStore } from "../store/useAuthStore";

function ChatsList() {
  const { getMyChatPartners, chats, isUsersLoading, setSelectedUser, selectedUser } =
    useChatStore();
  const { onlineUsers } = useAuthStore();

  useEffect(() => {
    getMyChatPartners();
  }, [getMyChatPartners]);

  if (isUsersLoading) return <UsersLoadingSkeleton />;
  if (chats.length === 0) return <NoChatsFound />;

  return (
    <>
      {chats.map((chat) => (
        <div
          key={chat._id}
          className={`cursor-pointer rounded-xl p-3 transition-colors ${
            selectedUser?._id === chat._id
              ? "bg-cyan-500/15 ring-1 ring-cyan-500/30"
              : "hover:bg-slate-700/40"
          }`}
          onClick={() => setSelectedUser(chat)}
        >
          <div className="flex items-center gap-3">
            <div className={`avatar ${onlineUsers.includes(chat._id) ? "online" : "offline"}`}>
              <div className="size-11 rounded-full ring-1 ring-slate-700">
                <img src={chat.profilePicture || "/avatar.png"} alt={chat.username} />
              </div>
            </div>
            <h4 className="truncate font-medium text-slate-200">{chat.username}</h4>
          </div>
        </div>
      ))}
    </>
  );
}
export default ChatsList;
