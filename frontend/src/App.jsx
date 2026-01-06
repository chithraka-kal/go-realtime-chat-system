import { useEffect, useState } from "react";

function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [socket, setSocket] = useState(null);
  const [status, setStatus] = useState("Disconnected 🔴");

  useEffect(() => {
    // 1. Connect to the Go Backend
    const newSocket = new WebSocket("ws://localhost:8080/ws");

    // 2. Listen for connection open
    newSocket.onopen = () => {
      setStatus("Connected 🟢");
      console.log("Connected to Go Server!");
    };

    // 3. Listen for incoming messages
    newSocket.onmessage = (event) => {
      const msg = event.data; // The server sends raw text
      // We add a timestamp for realism
      const timestamp = new Date().toLocaleTimeString();
      setMessages((prev) => [...prev, { text: msg, time: timestamp }]);
    };

    newSocket.onclose = () => setStatus("Disconnected 🔴");

    setSocket(newSocket);

    // Cleanup when the page closes
    return () => newSocket.close();
  }, []);

  const sendMessage = () => {
    if (socket && input) {
      socket.send(input); // Send text to Go
      setInput(""); // Clear input box
    }
  };

  // Allow sending by pressing "Enter" key
  const handleKeyPress = (e) => {
    if (e.key === 'Enter') sendMessage();
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white font-sans">
      <div className="w-full max-w-md bg-gray-800 rounded-lg shadow-2xl overflow-hidden border border-gray-700">
        
        {/* Header */}
        <div className="bg-gray-700 p-4 flex justify-between items-center shadow-md">
          <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
            Go-Realtime Chat 🚀
          </h1>
          <span className="text-xs font-mono opacity-80">{status}</span>
        </div>

        {/* Chat Box */}
        <div className="h-96 overflow-y-auto p-4 space-y-3 bg-gray-900">
          {messages.length === 0 ? (
            <p className="text-gray-500 text-center mt-20 text-sm">No messages yet...</p>
          ) : (
            messages.map((msg, index) => (
              <div key={index} className="animate-fade-in-up">
                <div className="bg-gray-700 p-3 rounded-lg rounded-tl-none inline-block max-w-[85%]">
                  <p className="text-sm text-gray-200">{msg.text}</p>
                </div>
                <p className="text-[10px] text-gray-500 mt-1 ml-1">{msg.time}</p>
              </div>
            ))
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 bg-gray-800 border-t border-gray-700 flex gap-2">
          <input
            className="flex-1 bg-gray-700 text-white p-2 rounded-lg border border-gray-600 focus:outline-none focus:border-blue-500 transition-colors"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Type a message..."
          />
          <button
            onClick={sendMessage}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-transform active:scale-95"
          >
            Send
          </button>
        </div>
      </div>
      
      <p className="mt-4 text-xs text-gray-500">
        Powered by <span className="text-blue-400">Golang</span> & <span className="text-cyan-400">React</span>
      </p>
    </div>
  );
}

export default App;