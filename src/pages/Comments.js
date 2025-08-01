import React, { useEffect, useState } from "react";
import api from "../services/api";
import "./Comments.css";

function Comments() {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchComments();
  }, []);

  const fetchComments = async () => {
    setLoading(true);
    try {
      const response = await api.get("/webhook/comments");
      setComments(response.data);
    } catch (error) {
      console.error("Error fetching comments", error);
    }
    setLoading(false);
  };

  return (
    <div className="comments-container">
      <h2>💬 تتبع التعليقات</h2>
      <table className="comment-table">
        <thead>
          <tr>
            <th>📜 نص التعليق</th>
            <th>👤 المرسل</th>
          </tr>
        </thead>
        <tbody>
          {comments.map((comment) => (
            <tr key={comment.commentId}>
              <td>{comment.text}</td>
              <td>{comment.senderId}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Comments;
