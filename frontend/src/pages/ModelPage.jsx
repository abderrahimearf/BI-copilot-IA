// src/pages/ModelPage.jsx
import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { API_URL } from "../config.js";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";

// On importe le CSS Premier League
import "./ModelPage.css";

// PALETTE DE COULEURS GRAPHIQUES "PREMIER LEAGUE"
const COLORS = [
  "#37003c", // Violet PL (Principal)
  "#00ff85", // Vert Fluo (Accent)
  "#ff2882", // Rose (Accent 2)
  "#3b82f6", // Bleu (Secondaire)
  "#f59e0b"  // Jaune/Or (Détails)
];

function ModelPage() {
  const { modelId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [modelInfo, setModelInfo] = useState(null);
  const [loadingModel, setLoadingModel] = useState(true);

  const modelNameFromState = location.state?.modelName || "";

  // === CHAT STATE ===
  const [activeMode, setActiveMode] = useState("text");
  const [messages, setMessages] = useState([
    {
      id: "intro",
      sender: "bot",
      text: "⚽ Salut Coach ! Je suis prêt pour l'analyse.\n\nChoisis ton mode (Discussion, Stats, ou Expert) et pose une question sur les performances.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loadingChat, setLoadingChat] = useState(false);
  const bottomRef = useRef(null);

  // === PANEL MODÈLE ===
  const [showSchema, setShowSchema] = useState(true);
  const [uploadLoading, setUploadLoading] = useState(false);
  const fileInputRef = useRef(null);

  // Scroll auto
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loadingChat]);

  // Récupérer les infos du modèle
  useEffect(() => {
    const fetchModel = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/models/${modelId}`);
        setModelInfo(res.data);
      } catch (error) {
        console.error("Erreur fetch model:", error);
        alert("Impossible de récupérer les infos du modèle.");
      } finally {
        setLoadingModel(false);
      }
    };

    fetchModel();
  }, [modelId]);

  // === CHAT LOGIC ===
  const sendMessage = async () => {
    if (!input.trim()) return;

    const currentMode = activeMode;

    const userMsg = {
      id: Date.now(),
      sender: "user",
      text: input,
      mode: currentMode,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoadingChat(true);

    try {
      let endpoint = "";
      if (currentMode === "text") endpoint = `/api/models/${modelId}/chat/text`;
      else if (currentMode === "chart")
        endpoint = `/api/models/${modelId}/chat/chart`;
      else if (currentMode === "analysis")
        endpoint = `/api/models/${modelId}/chat/analysis`;

      const res = await axios.post(`${API_URL}${endpoint}`, {
        question: userMsg.text,
      });

      const botMsg = {
        id: Date.now() + 1,
        sender: "bot",
        text: res.data.answer,
        mode: currentMode,
        chartType: res.data.chart_type,
        chartData: res.data.chart_data,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (error) {
      console.error(error);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          sender: "bot",
          text: "🟥 Carton rouge : Erreur serveur.",
        },
      ]);
    } finally {
      setLoadingChat(false);
    }
  };

  const renderChart = (msg) => {
    if (msg.mode !== "chart" || !msg.chartType || !msg.chartData) return null;
    if (!Array.isArray(msg.chartData) || msg.chartData.length === 0) return null;

    const keys = Object.keys(msg.chartData[0]);
    const keyX =
      keys.find((k) => typeof msg.chartData[0][k] === "string") || keys[0];
    const keyY =
      keys.find((k) => typeof msg.chartData[0][k] === "number") || keys[1];

    if (!keyX || !keyY) return null;

    // Wrapper pour donner le fond blanc aux graphs
    const ChartWrapper = ({ children }) => (
      <div style={{ marginTop: '15px', background: 'white', borderRadius: '8px', padding: '10px', border: '1px solid #e5e7eb' }}>
        <ResponsiveContainer width="100%" height={260}>
          {children}
        </ResponsiveContainer>
      </div>
    );

    if (msg.chartType === "bar") {
      return (
        <ChartWrapper>
          <BarChart
            data={msg.chartData}
            margin={{ top: 20, right: 20, left: 0, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey={keyX} tick={{fontSize: 11, fontWeight: 600}} />
            <YAxis tick={{fontSize: 11}} />
            <Tooltip cursor={{fill: '#f3f4f6'}} />
            {/* Barre Violet PL */}
            <Bar dataKey={keyY} fill="#37003c" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartWrapper>
      );
    }

    if (msg.chartType === "line") {
      return (
        <ChartWrapper>
          <LineChart
            data={msg.chartData}
            margin={{ top: 20, right: 20, left: 0, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey={keyX} tick={{fontSize: 11, fontWeight: 600}} />
            <YAxis tick={{fontSize: 11}} />
            <Tooltip />
            {/* Ligne Rose */}
            <Line type="monotone" dataKey={keyY} stroke="#ff2882" strokeWidth={3} dot={{r:4, fill: '#37003c'}} />
          </LineChart>
        </ChartWrapper>
      );
    }

    if (msg.chartType === "pie") {
      return (
        <ChartWrapper>
          <PieChart>
            <Pie
              data={msg.chartData}
              dataKey={keyY}
              nameKey={keyX}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={80}
              paddingAngle={2}
            >
              {msg.chartData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[index % COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip />
            <Legend verticalAlign="bottom" iconType="circle" />
          </PieChart>
        </ChartWrapper>
      );
    }

    return null;
  };

  const handleHeaderFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".pbix")) {
      alert("Le fichier doit avoir l'extension .pbix");
      e.target.value = "";
      return;
    }

    setUploadLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await axios.post(`${API_URL}/api/upload`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const { id, name } = response.data;
      alert("Match lancé ! Nouveau fichier analysé.");
      navigate(`/model/${id}`, { state: { modelName: name } });
    } catch (error) {
      console.error(error);
      alert("Faute technique : Erreur upload.");
    } finally {
      setUploadLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (loadingModel) {
    return (
      <div className="model-center">
        <div style={{fontSize: '2rem'}}>⚽</div>
        <p>Échauffement en cours...</p>
      </div>
    );
  }

  if (!modelInfo) {
    return (
      <div className="model-center">
        <p>Match annulé (Modèle introuvable).</p>
        <button className="btn-primary" onClick={() => navigate("/")}>Retour aux vestiaires</button>
      </div>
    );
  }

  const displayName =
    modelInfo.name || modelNameFromState || `Match #${modelInfo.id}`;

  return (
    <div className="model-page">
      {/* HEADER */}
      <header className="model-header">
        <div>
          <h1 className="model-title">FOUZI IA</h1>
          <p className="model-subtitle">
            Source : <strong>{displayName}</strong>
          </p>
        </div>

        <div className="model-header-actions">
          <button
            className="btn-outline"
            onClick={() => navigate("/")}
            type="button"
          >
            ⬅️ Accueil
          </button>

          <button
            className="btn-primary"
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadLoading}
          >
            {uploadLoading ? "..." : "📂 Charger PBIX"}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pbix"
            style={{ display: "none" }}
            onChange={handleHeaderFileChange}
          />
        </div>
      </header>

      {/* MAIN */}
      <div
        className={`model-main ${showSchema ? "with-schema" : "chat-only"}`}
      >
        {/* PANEL GAUCHE */}
        {showSchema && (
          <>
            <section className="model-left-pane">
              <h3 className="section-title">Feuille de Match</h3>
              <p className="section-help">
                Données disponibles pour l'analyse :
              </p>

              <div className="tables-grid">
                {modelInfo.tables && modelInfo.tables.length > 0 ? (
                  modelInfo.tables.map((table, index) => (
                    <div key={index} className="table-card">
                      <h4 className="table-title">📊 {table.name}</h4>
                      <div className="columns-list">
                        {table.columns.map((col, idx) => (
                          <div key={idx} className="column-item">
                            <span className="column-name" title={col.name}>
                                {col.name.length > 22 ? col.name.substring(0,22)+'...' : col.name}
                            </span>
                            <span className="column-type">{col.type}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <p>Aucune donnée.</p>
                )}
              </div>
            </section>

            <div
              className="schema-divider"
              title="Masquer"
              onClick={() => setShowSchema(false)}
            >
              <div className="schema-divider-grip" />
            </div>
          </>
        )}

        {/* PANEL CHAT */}
        <section className="model-right-pane">
          {!showSchema && (
            <div
              className="schema-handle"
              title="Afficher Stats"
              onClick={() => setShowSchema(true)}
            >
              <span>➜</span>
            </div>
          )}

          {/* ONGLETS FULL WIDTH */}
          <div className="chat-modes">
            <button
              className={
                activeMode === "text"
                  ? "chat-mode-btn chat-mode-btn-active"
                  : "chat-mode-btn"
              }
              onClick={() => setActiveMode("text")}
            >
              💬 Discussion
            </button>
            <button
              className={
                activeMode === "chart"
                  ? "chat-mode-btn chat-mode-btn-active"
                  : "chat-mode-btn"
              }
              onClick={() => setActiveMode("chart")}
            >
              📈 Graphiques
            </button>
            <button
              className={
                activeMode === "analysis"
                  ? "chat-mode-btn chat-mode-btn-active"
                  : "chat-mode-btn"
              }
              onClick={() => setActiveMode("analysis")}
            >
              🧠 Expert
            </button>
          </div>

          <div className="chat-box">
            {messages.map((m) => (
              <div
                key={m.id}
                className={
                  m.sender === "user" ? "chat-row chat-row-user" : "chat-row"
                }
              >
                <div
                  className={
                    m.sender === "user"
                      ? "bubble bubble-user"
                      : "bubble bubble-bot"
                  }
                >
                  {m.sender === "bot" && m.mode && (
                    <div className="bubble-badge" style={{color: activeMode==='chart'?'#00ff85': '#37003c'}}>
                      {m.mode === "text" ? "ASSISTANT" : m.mode === "chart" ? "STATS" : "ANALYSE"}
                    </div>
                  )}

                  <div className="bubble-text" style={{whiteSpace: "pre-wrap"}}>{m.text}</div>
                  <div className="bubble-chart">{renderChart(m)}</div>
                </div>
              </div>
            ))}

            {loadingChat && (
              <div className="chat-loading">
                L'analyste réfléchit...
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <div className="chat-input-area">
            <input
              className="chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Pose ta question tactique..."
            />
            <button
              className="chat-send-btn"
              onClick={sendMessage}
              disabled={loadingChat}
            >
              Tirer
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default ModelPage;