import React, { useState } from "react";

export default function App() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [responseData, setResponseData] = useState(null);
  const [error, setError] = useState("");

  const handleUpload = async () => {
    try {
      setError("");
      setResponseData(null);

      if (!file) {
        setError("Please select a PDF file.");
        return;
      }

      if (file.type !== "application/pdf") {
        setError("Only PDF files are allowed.");
        return;
      }

      const formData = new FormData();
      formData.append("pdf", file);

      setLoading(true);

      const res = await fetch("http://localhost:5000/upload-pdf", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to upload PDF.");
      }

      setResponseData(data);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 900, margin: "40px auto", fontFamily: "Arial, sans-serif" }}>
      <h1>PDF Upload → Gemini → Firebase</h1>
      <p>Upload a PDF, extract text using Gemini AI, and save it to Firestore.</p>

      <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} />

      <div style={{ marginTop: 16 }}>
        <button onClick={handleUpload} disabled={loading}>
          {loading ? "Processing..." : "Upload PDF"}
        </button>
      </div>

      {error && (
        <div style={{ marginTop: 20, color: "red" }}>
          <strong>Error:</strong> {error}
        </div>
      )}

      {responseData && (
        <div style={{ marginTop: 24 }}>
          <p>
            <strong>Message:</strong> {responseData.message}
          </p>
          <p>
            <strong>Firestore Document ID:</strong> {responseData.documentId}
          </p>
          {responseData.storagePath && (
            <p>
              <strong>Storage Path:</strong> {responseData.storagePath}
            </p>
          )}

          <h3>Extracted Text</h3>
          <textarea readOnly value={responseData.extractedText || ""} rows={20} style={{ width: "100%", padding: 12 }} />
        </div>
      )}
    </div>
  );
}
