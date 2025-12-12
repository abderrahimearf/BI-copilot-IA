// src/App.jsx
import React from "react";
import { Routes, Route } from "react-router-dom";

import HomePage from "./pages/HomePage.jsx";
import UploadPage from "./pages/UploadPage.jsx";
import ModelPage from "./pages/ModelPage.jsx";

function App() {
  return (
    <>
      {/* Routes principales de l'application */}
      <Routes>
        {/* Page d'accueil : présentation du projet FOUZI et de la team */}
        <Route path="/" element={<HomePage />} />

        {/* Page d'upload d'un fichier PBIX */}
        <Route path="/upload" element={<UploadPage />} />

        {/* Page principale Copilot (schéma + chat IA) pour un modèle donné */}
        <Route path="/model/:modelId" element={<ModelPage />} />
      </Routes>
    </>
  );
}

export default App;
