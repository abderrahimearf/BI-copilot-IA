import React, { useState, useRef, useEffect } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { API_URL } from "../config.js";
// Import des composants graphiques
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

function ChatPage() {
  const { modelId } = useParams();
  const bottomRef = useRef(null);

  // --- 1. ETAT DU MODE ACTIF (Par défaut : text) ---
  const [activeMode, setActiveMode] = useState("text"); 

  const [messages, setMessages] = useState([
    { id: "intro", sender: "bot", text: "Bonjour ! Sélectionnez un mode ci-dessus (Discussion, Graphique ou Analyse) et posez votre question." }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // Scroll automatique vers le bas
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim()) return;
    
    // On garde en mémoire quel mode était utilisé pour ce message
    const currentMode = activeMode; 
    
    const userMsg = { id: Date.now(), sender: "user", text: input, mode: currentMode };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      // --- 2. CHOIX DE L'ENDPOINT SELON LE MODE ---
      let endpoint = "";
      if (currentMode === "text") endpoint = `/api/models/${modelId}/chat/text`;
      else if (currentMode === "chart") endpoint = `/api/models/${modelId}/chat/chart`;
      else if (currentMode === "analysis") endpoint = `/api/models/${modelId}/chat/analysis`;

      const res = await axios.post(`${API_URL}${endpoint}`, { question: userMsg.text });
      
      const botMsg = { 
        id: Date.now() + 1, 
        sender: "bot", 
        text: res.data.answer,
        mode: currentMode, // On stocke le mode pour afficher le badge
        chartType: res.data.chart_type, 
        chartData: res.data.chart_data
      };
      setMessages(prev => [...prev, botMsg]);

    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { id: Date.now(), sender: "bot", text: "❌ Erreur serveur ou clé API invalide." }]);
    } finally {
      setLoading(false);
    }
  };

  // Fonction d'affichage des graphiques (Recharts)
  const renderChart = (msg) => {
    if (msg.mode !== "chart" || !msg.chartType || !msg.chartData) return null;
    
    const keys = Object.keys(msg.chartData[0]);
    let keyX = keys.find(k => typeof msg.chartData[0][k] === 'string') || keys[0];
    let keyY = keys.find(k => typeof msg.chartData[0][k] === 'number') || keys[1];

    if (msg.chartType === "bar") {
      return (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={msg.chartData} margin={{top: 20, right: 30, left: 0, bottom: 5}}>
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
          <LineChart data={msg.chartData} margin={{top: 20, right: 30, left: 0, bottom: 5}}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey={keyX} />
            <YAxis />
            <Tooltip />
            <Line type="monotone" dataKey={keyY} stroke="#16a34a" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      );
    }
    if (msg.chartType === "pie") {
      return (
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie data={msg.chartData} dataKey={keyY} nameKey={keyX} cx="50%" cy="50%" outerRadius={80} fill="#8884d8" label>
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
      
      {/* --- 3. BARRE DE BOUTONS (NAVIGATION) --- */}
      <div style={styles.navBar}>
        <button 
          onClick={() => setActiveMode("text")}
          style={{...styles.navButton, ...(activeMode === "text" ? styles.activeButton : {})}}
        >
          💬 Discussion
        </button>

        <button 
          onClick={() => setActiveMode("chart")}
          style={{...styles.navButton, ...(activeMode === "chart" ? styles.activeButton : {})}}
        >
          📊 Graphiques
        </button>

        <button 
          onClick={() => setActiveMode("analysis")}
          style={{...styles.navButton, ...(activeMode === "analysis" ? styles.activeButton : {})}}
        >
          🧠 Expert Analyste
        </button>
      </div>

      {/* ZONE DE CHAT */}
      <div style={styles.chatBox}>
        {messages.map((m) => (
          <div key={m.id} style={{...styles.msgRow, justifyContent: m.sender === "user" ? "flex-end" : "flex-start"}}>
            <div style={m.sender === "user" ? styles.userBubble : styles.botBubble}>
              
              {/* Petit badge pour savoir quel mode a répondu */}
              {m.sender === "bot" && (
                <div style={styles.badge}>
                  {m.mode === "text" ? "MODE DISCUSSION" : m.mode === "chart" ? "MODE GRAPHIQUE" : "MODE ANALYSE"}
                </div>
              )}

              <div style={{whiteSpace: "pre-wrap"}}>{m.text}</div>
              
              {/* Affichage du graphique si présent */}
              <div style={{marginTop: "10px"}}>
                {renderChart(m)}
              </div>
            </div>
          </div>
        ))}
        {loading && <div style={styles.loading}>L'IA est en train de réfléchir ({activeMode})...</div>}
        <div ref={bottomRef} />
      </div>

      {/* ZONE DE SAISIE */}
      <div style={styles.inputArea}>
        <input 
          style={styles.input} 
          value={input} 
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && sendMessage()}
          placeholder={`Posez votre question en mode ${activeMode === 'text' ? 'Discussion' : activeMode === 'chart' ? 'Graphique' : 'Analyse'}...`}
        />
        <button style={styles.sendBtn} onClick={sendMessage} disabled={loading}>Envoyer</button>
      </div>
    </div>
  );
}

// --- STYLES CSS ---
const styles = {
  container: { height: "100vh", display: "flex", flexDirection: "column", backgroundColor: "#f3f4f6", fontFamily: "Segoe UI, sans-serif" },
  
  // Styles de la barre de navigation
  navBar: {
    display: "flex",
    justifyContent: "center",
    gap: "15px",
    padding: "15px",
    backgroundColor: "#ffffff",
    boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
    borderBottom: "1px solid #e5e7eb"
  },
  navButton: {
    padding: "10px 20px",
    borderRadius: "30px",
    border: "1px solid #e5e7eb",
    backgroundColor: "#f9fafb",
    cursor: "pointer",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#4b5563",
    transition: "all 0.2s ease"
  },
  activeButton: {
    backgroundColor: "#2563eb", // Bleu actif
    color: "#ffffff",
    borderColor: "#2563eb",
    boxShadow: "0 2px 5px rgba(37, 99, 235, 0.3)"
  },

  chatBox: { flex: 1, padding: "20px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "20px" },
  msgRow: { display: "flex", width: "100%" },
  userBubble: { backgroundColor: "#2563eb", color: "white", padding: "12px 18px", borderRadius: "18px 18px 0 18px", maxWidth: "70%", boxShadow: "0 1px 2px rgba(0,0,0,0.1)" },
  botBubble: { backgroundColor: "white", color: "#1f2937", padding: "15px 20px", borderRadius: "18px 18px 18px 0", maxWidth: "85%", border: "1px solid #e5e7eb", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" },
  
  badge: {
    fontSize: "0.7rem",
    fontWeight: "bold",
    color: "#9ca3af",
    marginBottom: "5px",
    letterSpacing: "0.5px"
  },
  
  loading: { alignSelf: "flex-start", color: "#6b7280", fontStyle: "italic", marginLeft: "10px" },
  inputArea: { padding: "20px", backgroundColor: "white", display: "flex", gap: "10px", borderTop: "1px solid #e5e7eb" },
  input: { flex: 1, padding: "12px", borderRadius: "10px", border: "1px solid #d1d5db", outline: "none", fontSize: "1rem" },
  sendBtn: { padding: "0 25px", backgroundColor: "#2563eb", color: "white", border: "none", borderRadius: "10px", cursor: "pointer", fontWeight: "bold" }
};

export default ChatPage;