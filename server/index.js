const express = require("express");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");
const { GoogleGenAI } = require("@google/genai");
const { admin, db, bucket } = require("./firebaseAdmin");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({
  dest: path.join(__dirname, "uploads"),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

app.get("/", (req, res) => {
  res.json({ message: "Server is running" });
});

app.get("/test-firestore", async (req, res) => {
  try {
    const docRef = await db.collection("test").add({
      message: "Firebase connected successfully",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.json({
      success: true,
      id: docRef.id,
    });
  } catch (error) {
    console.error("Firestore test error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.post("/upload-pdf", upload.single("pdf"), async (req, res) => {
  let localFilePath = null;

  try {
    if (!req.file) {
      return res.status(400).json({ error: "No PDF file uploaded." });
    }

    if (req.file.mimetype !== "application/pdf") {
      return res.status(400).json({ error: "Only PDF files are allowed." });
    }

    localFilePath = req.file.path;
    const originalName = req.file.originalname;
    const timestamp = Date.now();
    const storageFileName = `pdfs/${timestamp}-${originalName}`;

    // Optional: upload original PDF to Firebase Storage
    await bucket.upload(localFilePath, {
      destination: storageFileName,
      metadata: {
        contentType: "application/pdf",
      },
    });

    // Upload PDF to Gemini Files API
    const uploadedGeminiFile = await ai.files.upload({
      file: localFilePath,
      config: {
        mimeType: "application/pdf",
        displayName: originalName,
      },
    });

    // Extract text using Gemini
    const geminiResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              fileData: {
                mimeType: uploadedGeminiFile.mimeType,
                fileUri: uploadedGeminiFile.uri,
              },
            },
            {
              text: "Extract all readable text from this PDF. Return plain text only. Do not summarize.",
            },
          ],
        },
      ],
    });

    const extractedText = geminiResponse.text || "";

    // Save metadata + extracted text in Firestore
    const docRef = await db.collection("pdf_extractions").add({
      fileName: originalName,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      storagePath: storageFileName,
      extractedText,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return res.status(200).json({
      message: "PDF uploaded, text extracted, and stored in Firebase successfully.",
      documentId: docRef.id,
      storagePath: storageFileName,
      extractedText,
    });
  } catch (error) {
    console.error("Upload PDF error:", error);
    return res.status(500).json({
      error: error.message || "Internal server error",
    });
  } finally {
    if (localFilePath && fs.existsSync(localFilePath)) {
      fs.unlinkSync(localFilePath);
    }
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
