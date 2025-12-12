import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { API_URL } from "../config.js";

function UploadPage() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      alert("Choisis d’abord un fichier .pbix");
      return;
    }

    // Petite sécurité frontend
    if (!file.name.endsWith(".pbix")) {
      alert("Le fichier doit avoir l'extension .pbix");
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      // Note: FastAPI n'a pas besoin du "/" à la fin de l'URL par défaut
      const response = await axios.post(
        `${API_URL}/api/upload`, 
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      // On s'attend à recevoir { "id": "...", "name": "..." } du backend FastAPI
      const { id, name } = response.data;

      alert("Fichier analysé avec succès !");

      navigate(`/model/${id}`, {
        state: { modelName: name },
      });
    } catch (error) {
      console.error(error);
      alert("Erreur lors de l’upload. Vérifie que le backend tourne et que le fichier n'est pas corrompu.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <h1> FOUZI Copilot Power BI </h1>
      <p>
        Uploade ton fichier <b>.pbix</b> local. Le serveur va l'ouvrir et extraire le schéma.
      </p>

      <div style={styles.card}>
        <label style={{ marginBottom: "8px", fontWeight: "bold" }}>
          Fichier sélectionné :
        </label>
        <div style={{ marginBottom: "12px", color: "#555" }}>
           {file ? file.name : "Aucun fichier..."}
        </div>

        <input
          type="file"
          accept=".pbix"
          onChange={handleFileChange}
          style={{ marginBottom: "20px" }}
        />

        <button
          onClick={handleUpload}
          disabled={loading}
          style={{
            ...styles.button,
            backgroundColor: loading ? "#93c5fd" : "#2563eb",
            cursor: loading ? "wait" : "pointer"
          }}
        >
          {loading ? "Analyse en cours (Patientez ~30s)..." : "Envoyer & Analyser"}
        </button>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    padding: "2rem",
    backgroundColor: "#f3f4f6", // Gris très clair moderne
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    fontFamily: "Segoe UI, sans-serif",
  },
  card: {
    marginTop: "2rem",
    padding: "2rem",
    backgroundColor: "#fff",
    borderRadius: "12px",
    maxWidth: "500px",
    width: "100%",
    boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
    display: "flex",
    flexDirection: "column",
  },
  button: {
    padding: "0.75rem 1rem",
    borderRadius: "8px",
    border: "none",
    color: "#fff",
    fontSize: "1rem",
    fontWeight: "600",
    transition: "background-color 0.2s",
  },
};

export default UploadPage;