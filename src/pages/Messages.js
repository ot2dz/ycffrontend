import React, { useEffect, useState } from "react";
import api from "../services/api";

function Messages() {
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    async function fetchMessages() {
      try {
        const response = await api.get("/facebook/messages");
        setMessages(response.data);
      } catch (error) {
        console.error("❌ خطأ في جلب الرسائل:", error);
      }
    }
    fetchMessages();
  }, []);

  return (
    <div>
      <h2>📩 تتبع الرسائل</h2>
      <ul>
        {messages.map((msg) => (
          <li key={msg.id}>
            <strong>إلى:</strong> {msg.recipientId} <br />
            <strong>الرسالة:</strong> {msg.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default Messages;
