import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import {
  Send,
  Upload,
  FileText,
  Loader2,
  Sparkles,
  Bot,
  User,
  Trash2,
  Copy,
  Check,
  BookOpen,
  Menu,
  X,
} from "lucide-react";
import { askQuestion, uploadPdf } from "./api";
import "./App.css";

const STARTER_PROMPTS = [
  "Explain the tools and technologies used in the project",
  "Summarize the key highlights from my uploaded documents",
  "What is the total fee amount paid and receipt number?",
];

export default function App() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);

  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [recentDocs, setRecentDocs] = useState([]);
  const [logoError, setLogoError] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (text) => {
    const cleanText = text.trim();
    if (!cleanText || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: cleanText }]);
    setQuestion("");
    setLoading(true);

    try {
      const data = await askQuestion(cleanText);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: data.answer, citations: data.citations },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Could not reach the backend API. Please verify the server is running and try again.",
          citations: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleAsk = (e) => {
    e.preventDefault();
    sendMessage(question);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!title.trim() || !file || uploading) return;

    setUploading(true);
    setUploadStatus(null);
    try {
      const data = await uploadPdf(title.trim(), file);
      setUploadStatus({
        type: "success",
        text: `Indexed "${data.title}" (${data.chunks_indexed} chunks, ${data.total_pages}p).`,
      });
      setRecentDocs((prev) => [
        {
          title: data.title,
          pages: data.total_pages,
          chunks: data.chunks_indexed,
        },
        ...prev,
      ]);
      setTitle("");
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch {
      setUploadStatus({
        type: "error",
        text: "Upload failed. Please upload a valid text-based PDF.",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleCopy = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  return (
    <div className="app-shell">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-logo-wide">
            {!logoError ? (
              <img
                src="/logo.png"
                alt="UniMind AI"
                onError={() => setLogoError(true)}
              />
            ) : (
              <div className="brand-fallback">
                <Sparkles size={20} />
                <span>UniMind AI</span>
              </div>
            )}
          </div>
          <button
            className="mobile-close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <button
          className="new-chat-btn"
          onClick={() => {
            setMessages([]);
            setSidebarOpen(false);
          }}
          disabled={messages.length === 0}
        >
          <Trash2 size={15} /> Clear Conversation
        </button>

        <section className="sidebar-card">
          <h3>
            <Upload size={16} /> Add Document
          </h3>
          <form onSubmit={handleUpload} className="upload-form">
            <input
              type="text"
              placeholder="Document title (e.g., Sem 6 Result)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <label className={`file-dropzone ${file ? "has-file" : ""}`}>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                onChange={(e) => setFile(e.target.files[0] || null)}
                required
                hidden
              />
              {file ? (
                <>
                  <FileText size={20} className="dropzone-icon selected" />
                  <span className="dropzone-title">{file.name}</span>
                  <span className="dropzone-hint">Click to change PDF</span>
                </>
              ) : (
                <>
                  <Upload size={20} className="dropzone-icon" />
                  <span className="dropzone-title">Choose a PDF file</span>
                  <span className="dropzone-hint">Text-based PDFs only</span>
                </>
              )}
            </label>

            <button type="submit" disabled={uploading || !file || !title.trim()}>
              {uploading ? (
                <>
                  <Loader2 className="spin" size={15} /> Indexing...
                </>
              ) : (
                "Upload & Index PDF"
              )}
            </button>
          </form>
          {uploadStatus && (
            <p className={`status ${uploadStatus.type}`}>{uploadStatus.text}</p>
          )}
        </section>

        <section className="docs-list">
          <h4>
            <BookOpen size={14} /> Session Uploads
          </h4>
          {recentDocs.length === 0 ? (
            <p className="docs-empty">
              PDFs you upload in this session will appear here.
            </p>
          ) : (
            <ul>
              {recentDocs.map((doc, i) => (
                <li key={i} className="doc-item">
                  <FileText size={15} className="doc-icon" />
                  <div>
                    <div className="doc-title">{doc.title}</div>
                    <div className="doc-meta">
                      {doc.pages}p · {doc.chunks} chunks
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <footer className="sidebar-footer">
          Powered by FastAPI · Supabase pgvector · Gemini
        </footer>
      </aside>

      {/* Main Chat Panel */}
      <main className="chat-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div>
              <h2>Document Assistant</h2>
              <p>
                Answers grounded strictly in your uploaded PDFs with page
                citations.
              </p>
            </div>
          </div>
          <span className="status-pill">● Ready</span>
        </header>

        <div className="messages-area">
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="welcome-badge">
                {!logoError ? (
                  <img
                    src="/logo1.png"
                    alt="UniMind AI"
                    onError={() => setLogoError(true)}
                  />
                ) : (
                  <Sparkles size={22} />
                )}
              </div>
              <h3>Ask anything about your university PDFs</h3>
              <p>
                Upload lecture notes, project reports, syllabi, or fee receipts
                on the left, then ask questions below.
              </p>
              <div className="starter-grid">
                {STARTER_PROMPTS.map((prompt, i) => (
                  <button
                    key={i}
                    className="starter-card"
                    onClick={() => sendMessage(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div key={idx} className={`msg-row ${msg.role}`}>
                <div className={`avatar ${msg.role}`}>
                  {msg.role === "user" ? <User size={16} /> : <Bot size={16} />}
                </div>
                <div className={`bubble ${msg.role}`}>
                  <div className="bubble-header">
                    <span>{msg.role === "user" ? "You" : "UniMind AI"}</span>
                    {msg.role === "assistant" && (
                      <button
                        className="copy-btn"
                        onClick={() => handleCopy(msg.text, idx)}
                        title="Copy answer"
                      >
                        {copiedIdx === idx ? (
                          <Check size={13} />
                        ) : (
                          <Copy size={13} />
                        )}
                      </button>
                    )}
                  </div>
                  <div className="markdown-body">
                    <ReactMarkdown>{msg.text}</ReactMarkdown>
                  </div>
                  {msg.citations && msg.citations.length > 0 && (
                    <div className="citations">
                      {msg.citations.map((c, i) => (
                        <div
                          key={i}
                          className="citation-chip"
                          title={c.snippet}
                        >
                          <FileText size={13} />
                          <span>
                            {c.doc_title} · p.{c.page} ({c.score})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          {loading && (
            <div className="msg-row assistant">
              <div className="avatar assistant">
                <Bot size={16} />
              </div>
              <div className="bubble assistant thinking">
                <Loader2 className="spin" size={16} /> Searching documents and
                generating answer...
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <form onSubmit={handleAsk} className="composer">
          <div className="composer-logo">
            {!logoError ? (
              <img
                src="/logo1.png"
                alt="UniMind AI"
                onError={() => setLogoError(true)}
              />
            ) : (
              <Sparkles size={18} />
            )}
          </div>
          <input
            type="text"
            placeholder="Ask a question about your uploaded documents..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={loading}
          />
          <button type="submit" disabled={loading || !question.trim()}>
            <Send size={17} />
          </button>
        </form>
      </main>
    </div>
  );
}