import { useChatStore } from "../store/useChatStore";

import Sidebar from "../components/Sidebar";
import NoChatSelected from "../components/NoChatSelected";
import ChatContainer from "../components/ChatContainer";

/** Main authenticated workspace rendering the contacts sidebar and active chat panel. */
const HomePage = () => {
  const selectedUser = useChatStore((s) => s.selectedUser);

  return (
    <div aria-label="Chat workspace" className="min-h-screen bg-base-200 pt-16 flex flex-col">
      <div className="flex-1 flex items-center justify-center p-2 sm:p-4">
        <div className="bg-base-100 rounded-lg shadow-xl w-full max-w-6xl h-[calc(100dvh-5rem)] sm:h-[calc(100dvh-6rem)]">
          <div className="flex h-full rounded-lg overflow-hidden">
            <Sidebar />

            {!selectedUser ? <NoChatSelected /> : <ChatContainer />}
          </div>
        </div>
      </div>
    </div>
  );
};
export default HomePage;
