import { useState } from "react";
import { Send, Upload, FileText, Loader2 } from "lucide-react";
import { askQuestion, uploadPdf } from "./api";
import "./App.css";

export default function App() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim() || loading) return;

    const userMsg = { role: "user", text: question };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion("");
    setLoading(true);

    try {
      const data = await askQuestion(userMsg.text);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: data.answer, citations: data.citations },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Error reaching the backend. Make sure FastAPI is running on port 8000.",
          citations: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!title.trim() || !file || uploading) return;

    setUploading(true);
    setUploadStatus("");
    try {
      const data = await uploadPdf(title, file);
      setUploadStatus(
        `Indexed "${data.title}" (${data.chunks_indexed} chunks from ${data.total_pages} page(s)).`
      );
      setTitle("");
      setFile(null);
    } catch {
      setUploadStatus("Upload failed. Check that the file is a valid text PDF.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="container">
      <header className="header">
        <h1>UniMind AI</h1>
        <p>Ask questions from your university documents with page citations.</p>
      </header>

      <section className="upload-card">
        <h3>
          <Upload size={18} /> Upload PDF
        </h3>
        <form onSubmit={handleUpload} className="upload-form">
          <input
            type="text"
            placeholder="Document title (e.g., Even Sem Fee Receipt)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <input
            type="file"
            accept=".pdf"
            onChange={(e) => setFile(e.target.files[0])}
            required
          />
          <button type="submit" disabled={uploading}>
            {uploading ? "Indexing..." : "Upload"}
          </button>
        </form>
        {uploadStatus && <p className="status">{uploadStatus}</p>}
      </section>

      <main className="chat-box">
        {messages.length === 0 && (
          <p className="empty">Ask a question about your uploaded PDFs to get started.</p>
        )}
        {messages.map((msg, idx) => (
          <div key={idx} className={`message ${msg.role}`}>
            <p>{msg.text}</p>
            {msg.citations && msg.citations.length > 0 && (
              <div className="citations">
                {msg.citations.map((c, i) => (
                  <div key={i} className="citation-chip">
                    <FileText size={14} />
                    <span>
                      {c.doc_title} (p. {c.page}) · score {c.score}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="message assistant">
            <Loader2 className="spin" size={18} /> Thinking...
          </div>
        )}
      </main>

      <form onSubmit={handleAsk} className="chat-input">
        <input
          type="text"
          placeholder="Ask anything about your documents..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button type="submit" disabled={loading}>
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}