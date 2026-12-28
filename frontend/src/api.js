import axios from "axios";

const API = axios.create({
  baseURL: "http://127.0.0.1:8000/api",
});

export const askQuestion = async (question, topK = 5) => {
  const res = await API.post("/chat", { question, top_k: topK });
  return res.data;
};

export const uploadPdf = async (title, file) => {
  const formData = new FormData();
  formData.append("title", title);
  formData.append("file", file);
  const res = await API.post("/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};