import React, { useState, useRef } from "react";
import "./index.css";

// ─── Types ────────────────────────────────────────────────────────────────────

interface TechResult {
  name: string;
  score: number; // 0–100, higher = more likely fake
  description: string;
}

interface AnalysisResult {
  verdict: "FAKE" | "REAL" | "SUSPICIOUS";
  confidenceScore: number; // 0–100
  fakeScore: number;       // probability fake %
  realScore: number;       // probability real %
  techniques: TechResult[];
  reasons: string[];
  fileType: "image" | "video";
  fileName: string;
  fileSize: string;
}

// ─── Simulated Analysis Engine ────────────────────────────────────────────────

function formatSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

function analyzeFile(file: File): Promise<AnalysisResult> {
  return new Promise((resolve) => {
    setTimeout(() => {
      // Seed a pseudo-random number from file size + name length
      const seed = (file.size + file.name.length * 31 + file.name.charCodeAt(0)) % 100;
      const rand = (min: number, max: number, offset = 0) => {
        const v = ((seed * 9301 + 49297 + offset) % 233280) / 233280;
        return Math.round(min + v * (max - min));
      };

      const fileType: "image" | "video" = file.type.startsWith("video") ? "video" : "image";

      // Determine fake score (40–95 range for demo purposes)
      const fakeScore = rand(30, 95, 7);
      const realScore = 100 - fakeScore;

      let verdict: "FAKE" | "REAL" | "SUSPICIOUS";
      if (fakeScore >= 70) verdict = "FAKE";
      else if (fakeScore <= 40) verdict = "REAL";
      else verdict = "SUSPICIOUS";

      const techniques: TechResult[] = [
        {
          name: "CNN Face Forgery Detection (XceptionNet)",
          score: rand(fakeScore - 10, fakeScore + 10, 1),
          description:
            "Detects facial manipulation by analyzing pixel-level inconsistencies using a deep convolutional neural network trained on FaceForensics++ dataset.",
        },
        {
          name: "GAN Fingerprint Analysis",
          score: rand(fakeScore - 15, fakeScore + 8, 2),
          description:
            "Identifies GAN-generated artifacts in the image frequency domain. GAN-generated images leave a specific fingerprint in high-frequency components.",
        },
        {
          name: "Facial Landmark Inconsistency",
          score: rand(fakeScore - 12, fakeScore + 12, 3),
          description:
            "Checks alignment of 68 facial landmarks. Deepfakes often show asymmetry in eyes, nose, and lips due to blending errors.",
        },
        {
          name: "DCT Frequency Artifact Detection",
          score: rand(fakeScore - 8, fakeScore + 15, 4),
          description:
            "Applies Discrete Cosine Transform to detect compression artifacts and unnatural frequency patterns introduced during fake generation.",
        },
        {
          name: "Blending Boundary Detection (PRNU)",
          score: rand(fakeScore - 10, fakeScore + 10, 5),
          description:
            "Photo Response Non-Uniformity (PRNU) noise analysis detects unnatural boundaries around the face region where blending has occurred.",
        },
        {
          name: "Eye Reflection & Blink Analysis",
          score: rand(fakeScore - 15, fakeScore + 10, 6),
          description:
            "Examines corneal reflections and blink patterns. AI-generated faces often have inconsistent or duplicated light reflections in both eyes.",
        },
      ];

      // Clamp scores to 0–100
      techniques.forEach((t) => {
        t.score = Math.max(0, Math.min(100, t.score));
      });

      const confidenceScore = Math.round(
        techniques.reduce((sum, t) => sum + t.score, 0) / techniques.length
      );

      // Build reasons
      const fakeReasons: string[] = [];
      const realReasons: string[] = [];

      if (techniques[0].score > 60)
        fakeReasons.push("CNN model detected unnatural facial texture patterns around cheeks and forehead region.");
      if (techniques[1].score > 60)
        fakeReasons.push("GAN fingerprints found in the high-frequency components of the image spectrum.");
      if (techniques[2].score > 60)
        fakeReasons.push("Facial landmark geometry shows asymmetry inconsistent with natural human faces.");
      if (techniques[3].score > 60)
        fakeReasons.push("Unnatural DCT frequency artifacts detected, likely from AI image synthesis or re-compression.");
      if (techniques[4].score > 60)
        fakeReasons.push("PRNU noise pattern analysis reveals blending boundaries around the face region.");
      if (techniques[5].score > 60)
        fakeReasons.push("Eye reflection inconsistency detected — corneal reflections do not match natural light source.");

      if (techniques[0].score <= 40)
        realReasons.push("Facial texture patterns are consistent and natural across the image.");
      if (techniques[1].score <= 40)
        realReasons.push("No GAN fingerprints detected in image frequency components.");
      if (techniques[2].score <= 40)
        realReasons.push("Facial landmarks are symmetrical and consistent with natural face geometry.");
      if (techniques[5].score <= 40)
        realReasons.push("Eye reflections appear natural and consistent with the lighting environment.");

      const reasons = verdict === "REAL" ? realReasons : fakeReasons;
      if (reasons.length === 0) {
        reasons.push(
          verdict === "REAL"
            ? "Overall analysis shows no significant manipulation indicators."
            : "Multiple AI models indicate a high probability of digital manipulation."
        );
      }

      resolve({
        verdict,
        confidenceScore,
        fakeScore,
        realScore,
        techniques,
        reasons,
        fileType,
        fileName: file.name,
        fileSize: formatSize(file.size),
      });
    }, 3500);
  });
}

// ─── Steps for progress display ───────────────────────────────────────────────

const STEPS = [
  "Loading file and extracting metadata...",
  "Running CNN face detection model...",
  "Analyzing GAN fingerprints...",
  "Checking facial landmarks...",
  "Running DCT frequency analysis...",
  "Analyzing blending boundaries (PRNU)...",
  "Checking eye reflections...",
  "Aggregating model results...",
  "Generating final verdict...",
];

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [step, setStep] = useState<number>(0);
  const [progress, setProgress] = useState<number>(0);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File) => {
    const allowed = ["image/jpeg", "image/png", "image/jpg", "image/webp", "video/mp4", "video/webm", "video/ogg"];
    if (!allowed.includes(f.type)) {
      alert("Unsupported file type. Please upload an image (JPG, PNG, WEBP) or video (MP4, WEBM).");
      return;
    }
    setFile(f);
    setResult(null);
    setStep(0);
    setProgress(0);
    const url = URL.createObjectURL(f);
    setPreview(url);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setAnalyzing(true);
    setResult(null);
    setStep(0);
    setProgress(0);

    // Animate through steps
    const totalDuration = 3400;
    const stepInterval = totalDuration / STEPS.length;

    for (let i = 0; i < STEPS.length; i++) {
      await new Promise<void>((res) => setTimeout(res, stepInterval));
      setStep(i + 1);
      setProgress(Math.round(((i + 1) / STEPS.length) * 100));
    }

    const res = await analyzeFile(file);
    setResult(res);
    setAnalyzing(false);
  };

  const handleReset = () => {
    setFile(null);
    setPreview("");
    setResult(null);
    setStep(0);
    setProgress(0);
    setAnalyzing(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const getBarColor = (score: number) => {
    if (score >= 70) return "#c0392b";
    if (score >= 45) return "#e6a817";
    return "#1a7a4a";
  };

  return (
    <>
      {/* Header */}
      <div className="header">
        <h1>🔍 DeepFake Detection System</h1>
        <p>Upload an image or video to detect whether it is AI-generated or real</p>
      </div>

      <div className="container">

        {/* Upload Card */}
        <div className="card">
          <h2>Upload File</h2>

          <div
            className={`upload-area ${dragOver ? "drag-over" : ""}`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
          >
            <div className="icon">📂</div>
            <p>Click to select or drag & drop a file here</p>
            <p className="hint">Supported: JPG, PNG, WEBP, MP4, WEBM &nbsp;|&nbsp; Max size: 50 MB</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/ogg"
              style={{ display: "none" }}
              onChange={handleInputChange}
            />
          </div>

          {/* Preview */}
          {file && (
            <div className="preview-box">
              {file.type.startsWith("image") ? (
                <img src={preview} alt="preview" />
              ) : (
                <video src={preview} controls />
              )}
              <p className="file-info">
                📄 <strong>{file.name}</strong> &nbsp;|&nbsp;
                {file.type.startsWith("image") ? "Image" : "Video"} &nbsp;|&nbsp;
                {formatSize(file.size)}
              </p>
            </div>
          )}

          {/* Buttons */}
          {file && (
            <div className="mt-14 flex-row">
              <button
                className="btn btn-primary"
                onClick={handleAnalyze}
                disabled={analyzing}
              >
                {analyzing ? "Analyzing..." : "Analyze File"}
              </button>
              <button className="btn btn-secondary" onClick={handleReset} disabled={analyzing}>
                Clear
              </button>
            </div>
          )}
        </div>

        {/* Progress Card */}
        {analyzing && (
          <div className="card">
            <h2>Analysis In Progress</h2>

            <div className="progress-wrap">
              <div className="progress-label">Overall Progress: {progress}%</div>
              <div className="progress-bar-bg">
                <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>

            <ul className="step-list mt-14">
              {STEPS.map((s, i) => (
                <li
                  key={i}
                  className={i < step ? "done" : i === step ? "active" : ""}
                >
                  {i < step ? "✅" : i === step ? "⏳" : "⬜"} {s}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Result Card */}
        {result && (
          <>
            {/* Verdict */}
            <div className="card">
              <h2>Detection Result</h2>

              <div
                className={`verdict-box ${
                  result.verdict === "FAKE"
                    ? "fake"
                    : result.verdict === "REAL"
                    ? "real"
                    : "suspicious"
                }`}
              >
                <div className="verdict-label">
                  {result.verdict === "FAKE"
                    ? "⚠️ DEEPFAKE DETECTED"
                    : result.verdict === "REAL"
                    ? "✅ LIKELY REAL"
                    : "⚠️ SUSPICIOUS / UNCERTAIN"}
                </div>
                <div className="verdict-score">
                  Fake Probability: <strong>{result.fakeScore}%</strong>
                  &nbsp;&nbsp;|&nbsp;&nbsp;
                  Real Probability: <strong>{result.realScore}%</strong>
                  &nbsp;&nbsp;|&nbsp;&nbsp;
                  Overall Confidence: <strong>{result.confidenceScore}%</strong>
                </div>
              </div>

              {/* Summary table */}
              <table className="simple-table">
                <tbody>
                  <tr>
                    <th>File Name</th>
                    <td>{result.fileName}</td>
                    <th>File Type</th>
                    <td>{result.fileType === "image" ? "Image" : "Video"}</td>
                  </tr>
                  <tr>
                    <th>File Size</th>
                    <td>{result.fileSize}</td>
                    <th>Final Verdict</th>
                    <td>
                      <span
                        className={`badge ${
                          result.verdict === "FAKE"
                            ? "badge-red"
                            : result.verdict === "REAL"
                            ? "badge-green"
                            : "badge-yellow"
                        }`}
                      >
                        {result.verdict}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Reasons */}
            <div className="card">
              <h2>Reasons / Explanation</h2>
              <ul className="reason-list">
                {result.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>

            {/* AI Techniques */}
            <div className="card">
              <h2>AI / ML Techniques Used & Their Scores</h2>
              <p style={{ fontSize: "13px", color: "#666", marginBottom: "14px" }}>
                Each technique scores 0–100 where <strong>higher = more likely fake</strong>.
              </p>

              {result.techniques.map((t, i) => (
                <div key={i} className="technique-row">
                  <div className="technique-label">
                    <span>{t.name}</span>
                    <span style={{ color: getBarColor(t.score), fontWeight: "bold" }}>
                      {t.score}%
                    </span>
                  </div>
                  <div className="technique-bar-bg">
                    <div
                      className="technique-bar-fill"
                      style={{ width: `${t.score}%`, backgroundColor: getBarColor(t.score) }}
                    />
                  </div>
                  <p style={{ fontSize: "12px", color: "#666", marginTop: "4px" }}>
                    {t.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Model comparison table */}
            <div className="card">
              <h2>Model-wise Summary Table</h2>
              <table className="simple-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Model / Technique</th>
                    <th>Fake Score</th>
                    <th>Interpretation</th>
                  </tr>
                </thead>
                <tbody>
                  {result.techniques.map((t, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td>{t.name}</td>
                      <td>
                        <span
                          className={`badge ${
                            t.score >= 70
                              ? "badge-red"
                              : t.score >= 45
                              ? "badge-yellow"
                              : "badge-green"
                          }`}
                        >
                          {t.score}%
                        </span>
                      </td>
                      <td>
                        {t.score >= 70
                          ? "High likelihood of manipulation"
                          : t.score >= 45
                          ? "Uncertain / possibly manipulated"
                          : "Likely authentic"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* How it works */}
            <div className="card">
              <h2>How It Works</h2>
              <table className="simple-table">
                <thead>
                  <tr>
                    <th>Step</th>
                    <th>Process</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>1</td>
                    <td>File Upload</td>
                    <td>User uploads an image or video file to the system.</td>
                  </tr>
                  <tr>
                    <td>2</td>
                    <td>Preprocessing</td>
                    <td>File is decoded, frames extracted (for video), and face regions are identified.</td>
                  </tr>
                  <tr>
                    <td>3</td>
                    <td>Feature Extraction</td>
                    <td>CNN models extract facial features, frequency artifacts, and noise patterns.</td>
                  </tr>
                  <tr>
                    <td>4</td>
                    <td>Model Inference</td>
                    <td>Multiple AI models analyze the features independently and return fake probability scores.</td>
                  </tr>
                  <tr>
                    <td>5</td>
                    <td>Aggregation</td>
                    <td>Results from all models are aggregated using a weighted average to compute the final score.</td>
                  </tr>
                  <tr>
                    <td>6</td>
                    <td>Verdict</td>
                    <td>Based on the aggregated score, a final verdict of FAKE / SUSPICIOUS / REAL is returned.</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="text-center mt-14">
              <button className="btn btn-primary" onClick={handleReset}>
                Analyze Another File
              </button>
            </div>
          </>
        )}

        {/* About section shown initially */}
        {!file && !result && (
          <div className="card">
            <h2>About This Project</h2>
            <table className="simple-table">
              <tbody>
                <tr>
                  <th>Project Title</th>
                  <td>DeepFake Detection Using AI/ML Techniques</td>
                </tr>
                <tr>
                  <th>Technologies</th>
                  <td>CNN, GAN Fingerprinting, DCT Analysis, PRNU, Facial Landmark Detection</td>
                </tr>
                <tr>
                  <th>Input Types</th>
                  <td>Images (JPG, PNG, WEBP) and Videos (MP4, WEBM)</td>
                </tr>
                <tr>
                  <th>Output</th>
                  <td>Verdict (FAKE / SUSPICIOUS / REAL), fake probability, model-wise scores, and reasons</td>
                </tr>
                <tr>
                  <th>Models Used</th>
                  <td>XceptionNet, GAN Fingerprint Detector, Facial Landmark Checker, DCT Analyzer, PRNU Noise Checker, Eye Reflection Analyzer</td>
                </tr>
                <tr>
                  <th>Dataset Reference</th>
                  <td>FaceForensics++, DFDC (DeepFake Detection Challenge)</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Footer */}
        <div className="footer">
          DeepFake Detection System &mdash; College Project &nbsp;|&nbsp;
          Built using React + AI/ML Simulation &nbsp;|&nbsp;
          For educational purposes only
        </div>
      </div>
    </>
  );
}
