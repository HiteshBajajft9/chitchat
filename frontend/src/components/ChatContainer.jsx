import { useEffect, useLayoutEffect, useRef } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";
import ChatHeader from "./ChatHeader";
import NoChatHistoryPlaceholder from "./NoChatHistoryPlaceholder";
import MessageInput from "./MessageInput";
import MessagesLoadingSkeleton from "./MessagesLoadingSkeleton";

const LOAD_MORE_THRESHOLD_PX = 80; // start loading when this close to the top

function ChatContainer() {
  const {
    selectedUser,
    getMessagesByUserId,
    messages,
    isMessagesLoading,
    subscribeToMessages,
    unsubscribeFromMessages,
    loadOlderMessages,
    hasMoreMessages,
    isLoadingOlder,
  } = useChatStore();
  const { authUser } = useAuthStore();

  const containerRef = useRef(null); // the scrollable chat area
  const prevScrollHeightRef = useRef(null); // height before older messages were added
  const prevScrollTopRef = useRef(0); // scroll position before older messages were added
  const lastMessageIdRef = useRef(null); // id of the newest message we've scrolled to
  const stickToBottomRef = useRef(true); // true while the user is at (or near) the bottom

  // Scroll ONLY the chat area. (scrollIntoView also scrolls the page and every
  // other scrollable parent, which pushed the whole layout up and left it stuck.)
  const scrollToBottom = (behavior = "auto") => {
    const container = containerRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior });
  };

  useEffect(() => {
    lastMessageIdRef.current = null; // new chat: jump straight to the bottom once loaded
    getMessagesByUserId(selectedUser._id);
    subscribeToMessages();

    // clean up
    return () => unsubscribeFromMessages();
  }, [selectedUser, getMessagesByUserId, subscribeToMessages, unsubscribeFromMessages]);

  // Runs after messages change, before the browser paints (so there's no visible jump)
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Case 1: older messages were added at the top -> keep the user's view in place
    if (prevScrollHeightRef.current !== null) {
      container.scrollTop =
        container.scrollHeight - prevScrollHeightRef.current + prevScrollTopRef.current;
      prevScrollHeightRef.current = null;
      return;
    }

    // Case 2: a new message arrived at the bottom (or the chat just opened) -> scroll down
    const lastMessage = messages[messages.length - 1];
    const lastId = lastMessage?._id;
    if (lastId && lastId !== lastMessageIdRef.current) {
      const isFirstLoad = lastMessageIdRef.current === null;
      // you just sent it: always show it, even if you were scrolled up reading old messages
      const isMine = lastMessage.senderId === authUser._id;
      if (isMine) stickToBottomRef.current = true; // so a late-loading image also keeps us at the bottom

      if (isFirstLoad || isMine || stickToBottomRef.current) {
        scrollToBottom(isFirstLoad ? "auto" : "smooth");
      }
      lastMessageIdRef.current = lastId;
    }
  }, [messages, authUser._id]);

  // Load older messages when the user scrolls near the top
  const handleScroll = async () => {
    const container = containerRef.current;
    if (!container) return;

    // remember whether the user is reading the latest messages
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    stickToBottomRef.current = distanceFromBottom < 100;

    if (container.scrollTop > LOAD_MORE_THRESHOLD_PX) return;
    if (!hasMoreMessages || isLoadingOlder || isMessagesLoading) return;

    // remember the current position so it can be restored after loading
    prevScrollHeightRef.current = container.scrollHeight;
    prevScrollTopRef.current = container.scrollTop;

    const added = await loadOlderMessages();
    if (!added) prevScrollHeightRef.current = null; // nothing added: nothing to restore
  };

  return (
    <>
      <ChatHeader />
      <div ref={containerRef} onScroll={handleScroll} className="flex-1 px-6 overflow-y-auto py-8">
        {messages.length > 0 && !isMessagesLoading ? (
          <div className="max-w-3xl mx-auto space-y-3">
            {/* top of chat: loading indicator, or start-of-conversation marker */}
            {isLoadingOlder && (
              <p className="text-center text-xs text-slate-400">Loading older messages...</p>
            )}
            {!hasMoreMessages && (
              <p className="mx-auto mb-2 w-fit rounded-full bg-slate-800/60 px-3 py-1 text-[11px] text-slate-400">
                Start of conversation
              </p>
            )}

            {messages.map((msg) => (
              <div
                key={msg._id}
                className={`chat ${msg.senderId === authUser._id ? "chat-end" : "chat-start"}`}
              >
                <div
                  className={`chat-bubble relative max-w-[75%] px-4 py-2.5 leading-relaxed ${
                    msg.senderId === authUser._id
                      ? "bg-cyan-600 bg-gradient-to-br from-cyan-500 to-cyan-600 text-white shadow-md shadow-cyan-950/40"
                      : "bg-slate-800/90 text-slate-100 ring-1 ring-slate-700/60"
                  }`}
                >
                  {/* images finish loading after the scroll, which left the chat short of the
                      bottom: re-scroll on load if the user was at the bottom */}
                  {msg.image && (
                    <img
                      src={msg.image}
                      alt="Shared"
                      className="rounded-lg max-h-60 object-cover"
                      onLoad={() => stickToBottomRef.current && scrollToBottom()}
                    />
                  )}
                  {msg.text && (
                    <p className={`whitespace-pre-wrap break-words ${msg.image ? "mt-2" : ""}`}>
                      {msg.text}
                    </p>
                  )}
                  <p className="mt-1 text-right text-[11px] opacity-70">
                    {new Date(msg.createdAt).toLocaleTimeString(undefined, {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : isMessagesLoading ? (
          <MessagesLoadingSkeleton />
        ) : (
          <NoChatHistoryPlaceholder name={selectedUser.username} />
        )}
      </div>

      <MessageInput />
    </>
  );
}

export default ChatContainer;
