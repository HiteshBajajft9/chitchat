import { useEffect } from "react";
import { useChatStore } from "../store/useChatStore";
import UsersLoadingSkeleton from "./UsersLoadingSkeleton";
import { useAuthStore } from "../store/useAuthStore";

function ContactList() {
  const { getAllContacts, allContacts, setSelectedUser, isUsersLoading, selectedUser } =
    useChatStore();
  const { onlineUsers } = useAuthStore();

  useEffect(() => {
    getAllContacts();
  }, [getAllContacts]);

  if (isUsersLoading) return <UsersLoadingSkeleton />;

  return (
    <>
      {allContacts.map((contact) => (
        <div
          key={contact._id}
          className={`cursor-pointer rounded-xl p-3 transition-colors ${
            selectedUser?._id === contact._id
              ? "bg-cyan-500/15 ring-1 ring-cyan-500/30"
              : "hover:bg-slate-700/40"
          }`}
          onClick={() => setSelectedUser(contact)}
        >
          <div className="flex items-center gap-3">
            <div className={`avatar ${onlineUsers.includes(contact._id) ? "online" : "offline"}`}>
              <div className="size-11 rounded-full ring-1 ring-slate-700">
                <img src={contact.profilePicture || "/avatar.png"} alt={contact.username} />
              </div>
            </div>
            <h4 className="truncate font-medium text-slate-200">{contact.username}</h4>
          </div>
        </div>
      ))}
    </>
  );
}
export default ContactList;
