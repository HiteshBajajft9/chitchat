import { useChatStore } from "../store/useChatStore";

function ActiveTabSwitch() {
  const { activeTab, setActiveTab } = useChatStore();

  const tabClass = (tab) =>
    `flex-1 rounded-lg py-1.5 text-sm font-medium transition-colors ${
      activeTab === tab
        ? "bg-cyan-500/20 text-cyan-300 shadow-sm"
        : "text-slate-400 hover:text-slate-200"
    }`;

  return (
    <div className="mx-4 mt-4 flex gap-1 rounded-xl bg-slate-900/50 p-1 ring-1 ring-slate-700/50">
      <button onClick={() => setActiveTab("chats")} className={tabClass("chats")}>
        Chats
      </button>

      <button onClick={() => setActiveTab("contacts")} className={tabClass("contacts")}>
        Contacts
      </button>
    </div>
  );
}
export default ActiveTabSwitch;
