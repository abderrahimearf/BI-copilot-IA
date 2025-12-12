import React, { useState, useRef, useEffect } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { API_URL } from "../config.js";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

function ChatPage() {
  const { modelId } = useParams();
  const bottomRef = useRef(null);

  // Etat pour le mode : 'text', 'chart', 'analysis'
  const [mode, setMode] = useState("text"); 
  
  const [messages, setMessages] = useState([
    { id: "intro", sender: "bot", text: "Bonjour ! Choisissez un mode ci-dessus et posez votre question." }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim()) return;
    
    const userMsg = { id: Date.now(), sender: "user", text: input, modeUsed: mode };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      // On choisit l'endpoint selon le mode actif
      let endpoint = `/api/models/${modelId}/chat/text`;
      if (mode === "chart") endpoint = `/api/models/${modelId}/chat/chart`;
      if (mode === "analysis") endpoint = `/api/models/${modelId}/chat/analysis`;

      const res = await axios.post(`${API_URL}${endpoint}`, { question: userMsg.text });
      
      const botMsg = { 
        id: Date.now() + 1, 
        sender: "bot", 
        text: res.data.answer,
        modeUsed: mode,
        chartType: res.data.chart_type, // Seul le mode chart aura ça
        chartData: res.data.chart_data
      };
      setMessages(prev => [...prev, botMsg]);

    } catch (error) {
      setMessages(prev => [...prev, { id: Date.now(), sender: "bot", text: "❌ Erreur serveur." }]);
    } finally {
      setLoading(false);
    }
  };

  // Rendu des graphiques (Uniquement si mode Chart)
  const renderChart = (msg) => {
    if (msg.modeUsed !== "chart" || !msg.chartType || !msg.chartData) return null;
    
    const keys = Object.keys(msg.chartData[0]);
    let keyX = keys.find(k => typeof msg.chartData[0][k] === 'string') || keys[0];
    let keyY = keys.find(k => typeof msg.chartData[0][k] === 'number') || keys[1];

    if (msg.chartType === "bar") {
      return (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={msg.chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey={keyX} />
            <YAxis />
            <Tooltip />
            <Bar dataKey={keyY} fill="#2563eb" />
          </BarChart>
        </ResponsiveContainer>
      );
    }
    if (msg.chartType === "line") {
      return (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={msg.chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey={keyX} />
            <YAxis />
            <Tooltip />
            <Line type="monotone" dataKey={keyY} stroke="#16a34a" />
          </LineChart>
        </ResponsiveContainer>
      );
    }
    if (msg.chartType === "pie") {
      return (
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie data={msg.chartData} dataKey={keyY} nameKey={keyX} cx="50%" cy="50%" outerRadius={100} fill="#8884d8" label>
              {msg.chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      );
    }
  };

  return (
    <div style={styles.container}>
      {/* --- BARRE DE NAVIGATION DES MODES --- */}
      <div style={styles.modeBar}>
        <button 
          style={{...styles.modeBtn, backgroundColor: mode === "text" ? "#2563eb" : "#e5e7eb", color: mode === "text" ? "white" : "black"}}
          onClick={() => setMode("text")}
        >
          💬 Discussion
        </button>
        <button 
          style={{...styles.modeBtn, backgroundColor: mode === "chart" ? "#2563eb" : "#e5e7eb", color: mode === "chart" ? "white" : "black"}}
          onClick={() => setMode("chart")}
        >
          📊 Graphiques
        </button>
        <button 
          style={{...styles.modeBtn, backgroundColor: mode === "analysis" ? "#2563eb" : "#e5e7eb", color: mode === "analysis" ? "white" : "black"}}
          onClick={() => setMode("analysis")}
        >
          🧠 Analyse Expert
        </button>
      </div>

      <div style={styles.chatBox}>
        {messages.map((m) => (
          <div key={m.id} style={{...styles.msgRow, justifyContent: m.sender === "user" ? "flex-end" : "flex-start"}}>
            <div style={m.sender === "user" ? styles.userBubble : styles.botBubble}>
              {/* Badge pour savoir quel mode a généré la réponse */}
              {m.sender === "bot" && (
                <div style={styles.modeBadge}>
                  {m.modeUsed === 'text' ? 'Discussion' : m.modeUsed === 'chart' ? 'Graphique' : 'Expert'}
                </div>
              )}
              
              <div style={{whiteSpace: "pre-wrap"}}>{m.text}</div>
              {/* Graphique si disponible */}
              <div style={{marginTop: 10}}>
                {renderChart(m)}
              </div>
            </div>
          </div>
        ))}
        {loading && <div style={styles.loading}>L'IA réfléchit en mode {mode}...</div>}
        <div ref={bottomRef} />
      </div>

      <div style={styles.inputArea}>
        <input 
          style={styles.input} 
          value={input} 
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && sendMessage()}
          placeholder={`Posez une question en mode ${mode}...`}
        />
        <button style={styles.sendBtn} onClick={sendMessage} disabled={loading}>Envoyer</button>
      </div>
    </div>
  );
}

const styles = {
  container: { height: "100vh", display: "flex", flexDirection: "column", backgroundColor: "#f3f4f6", fontFamily: "Segoe UI, sans-serif" },
  modeBar: { padding: "15px", display: "flex", justifyContent: "center", gap: "10px", backgroundColor: "white", boxShadow: "0 1px 3px rgba(0,0,0,0.1)" },
  modeBtn: { padding: "8px 16px", borderRadius: "20px", border: "none", cursor: "pointer", fontWeight: "bold", transition: "0.2s" },
  chatBox: { flex: 1, padding: "20px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "15px" },
  msgRow: { display: "flex", width: "100%" },
  userBubble: { backgroundColor: "#2563eb", color: "white", padding: "12px 18px", borderRadius: "18px 18px 0 18px", maxWidth: "75%", boxShadow: "0 1px 2px rgba(0,0,0,0.1)" },
  botBubble: { backgroundColor: "white", color: "#1f2937", padding: "15px 20px", borderRadius: "18px 18px 18px 0", maxWidth: "85%", border: "1px solid #e5e7eb", boxShadow: "0 1px 2px rgba(0,0,0,0.05)", position: "relative" },
  modeBadge: { fontSize: "0.7rem", textTransform: "uppercase", color: "#9ca3af", marginBottom: "5px", fontWeight: "bold" },
  loading: { alignSelf: "flex-start", color: "#6b7280", fontStyle: "italic", marginLeft: "10px" },
  inputArea: { padding: "20px", backgroundColor: "white", display: "flex", gap: "10px", borderTop: "1px solid #e5e7eb" },
  input: { flex: 1, padding: "12px", borderRadius: "8px", border: "1px solid #d1d5db", outline: "none", fontSize: "1rem" },
  sendBtn: { padding: "0 20px", backgroundColor: "#2563eb", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "600" }
};

export default ChatPage;