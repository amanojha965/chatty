import { useChatStore } from "../store/useChatStore";

import Sidebar from "../components/Sidebar";
import NoChatSelected from "../components/NoChatSelected";
import ChatContainer from "../components/ChatContainer";

/** Main authenticated workspace rendering the contacts sidebar and active chat panel. */
const HomePage = () => {
  const selectedUser = useChatStore((s) => s.selectedUser);

  return (
    <div
      aria-label="Chat workspace"
      className="flex-1 min-h-0 bg-base-200 flex items-stretch md:items-center justify-center p-0 md:p-4"
    >
      <div className="bg-base-100 w-full max-w-6xl h-[calc(100dvh-4rem)] md:h-[calc(100dvh-6rem)] md:rounded-xl md:shadow-xl flex min-w-0 overflow-hidden md:border md:border-base-300">
        <Sidebar />

        {!selectedUser ? <NoChatSelected /> : <ChatContainer />}
      </div>
    </div>
  );
};
export default HomePage;
