# backend/main.py
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import shutil
import os
import logging
import pandas as pd
import re

# Imports des modules locaux
from config import TEMP_DIR
from pbi_manager import PBIManager
from db_manager import save_to_sqlite, get_existing_schema
from chat_service import ask_text_mode, ask_chart_mode, ask_analysis_mode

# Configuration du logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI()

# Configuration CORS (Pour autoriser le Frontend React)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Stockage en mémoire des métadonnées (schémas des tables)
models_metadata = {}

def sanitize_filename(filename):
    """Nettoie le nom du fichier pour créer un ID propre (ex: 'Mon Rapport.pbix' -> 'Mon_Rapport')"""
    name_without_ext = os.path.splitext(filename)[0]
    # Remplace tout ce qui n'est pas alphanumérique par des underscores
    clean_name = re.sub(r'[^a-zA-Z0-9]', '_', name_without_ext)
    return clean_name

@app.get("/")
def read_root():
    return {"message": "API Power BI Copilot est en ligne 🚀"}

# --- 1. ENDPOINT D'UPLOAD (INTELLIGENT) ---
@app.post("/api/upload")
async def upload_pbix(file: UploadFile = File(...)):
    """
    Reçoit le fichier PBIX.
    - Si la DB existe déjà : on charge le schéma instantanément.
    - Si la DB n'existe pas : on lance Power BI pour extraire les données.
    """
    try:
        # Génération de l'ID basé sur le nom du fichier
        model_id = sanitize_filename(file.filename)
        db_path = os.path.join(TEMP_DIR, f"{model_id}.db")
        
        # CAS 1 : Le fichier a déjà été traité auparavant
        if os.path.exists(db_path):
            logger.info(f"💾 La base de données '{model_id}.db' existe déjà. Chargement depuis le cache.")
            
            # On récupère juste la structure pour l'affichage Frontend
            schema = get_existing_schema(model_id)
            
            models_metadata[model_id] = {
                "id": model_id,
                "name": file.filename,
                "uploaded_at": "Chargé depuis le cache",
                "tables": schema
            }
            return {"id": model_id, "name": file.filename, "status": "loaded_from_cache"}

        # CAS 2 : Nouveau fichier -> Extraction complète
        logger.info(f"📂 Nouveau fichier '{model_id}'. Démarrage de l'extraction Power BI...")
        
        temp_pbix_path = os.path.join(TEMP_DIR, f"{model_id}.pbix")
        
        # Sauvegarde temporaire du .pbix
        with open(temp_pbix_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        manager = None 
        dfs = {}

        try:
            manager = PBIManager(temp_pbix_path)
            manager.start_power_bi()     # Ouvre Power BI
            dfs = manager.extract_data() # Extrait les données
        finally:
            # TRES IMPORTANT : On ferme Power BI avant de faire quoi que ce soit d'autre
            if manager:
                manager.kill_power_bi()
            
        if not dfs:
            raise HTTPException(status_code=400, detail="Aucune donnée extraite du fichier.")

        # Création de la base SQLite
        _, schema = save_to_sqlite(model_id, dfs)
        
        # Suppression du fichier .pbix (maintenant inutile)
        if os.path.exists(temp_pbix_path):
            try:
                os.remove(temp_pbix_path)
            except Exception as e:
                logger.warning(f"Impossible de supprimer le PBIX temporaire : {e}")
        
        # Enregistrement métadonnées
        models_metadata[model_id] = {
            "id": model_id,
            "name": file.filename,
            "uploaded_at": str(pd.Timestamp.now()),
            "tables": schema
        }
            
        return {"id": model_id, "name": file.filename, "status": "extracted_new"}

    except Exception as e:
        logger.error(f"Erreur Upload: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# --- 2. ENDPOINT INFO MODELE ---
@app.get("/api/models/{model_id}")
def get_model(model_id: str):
    # Si le serveur a redémarré, on essaie de recharger le schéma depuis la DB existante
    if model_id not in models_metadata:
        schema = get_existing_schema(model_id)
        if schema:
            models_metadata[model_id] = {
                "id": model_id,
                "name": model_id,
                "uploaded_at": "Rechargé après redémarrage",
                "tables": schema
            }
        else:
            raise HTTPException(status_code=404, detail="Modèle non trouvé")
            
    return models_metadata[model_id]

# --- 3. ENDPOINTS DE CHAT (LES 3 MODES) ---

@app.post("/api/models/{model_id}/chat/text")
def chat_text(model_id: str, payload: dict):
    """Mode 1 : Discussion simple"""
    question = payload.get("question")
    if not question: raise HTTPException(status_code=400, detail="Question vide")
    
    try:
        answer = ask_text_mode(model_id, question)
        return {"answer": answer, "mode": "text"}
    except Exception as e:
        logger.error(f"Erreur Text: {e}")
        return {"answer": f"Erreur système : {str(e)}"}

@app.post("/api/models/{model_id}/chat/chart")
def chat_chart(model_id: str, payload: dict):
    """Mode 2 : Génération de graphiques"""
    question = payload.get("question")
    if not question: raise HTTPException(status_code=400, detail="Question vide")

    try:
        # Retourne {answer, chart_type, chart_data}
        result = ask_chart_mode(model_id, question)
        result["mode"] = "chart"
        return result
    except Exception as e:
        logger.error(f"Erreur Chart: {e}")
        return {"answer": f"Erreur système : {str(e)}"}

@app.post("/api/models/{model_id}/chat/analysis")
def chat_analysis(model_id: str, payload: dict):
    """Mode 3 : Analyse approfondie"""
    question = payload.get("question")
    if not question: raise HTTPException(status_code=400, detail="Question vide")

    try:
        answer = ask_analysis_mode(model_id, question)
        return {"answer": answer, "mode": "analysis"}
    except Exception as e:
        logger.error(f"Erreur Analysis: {e}")
        return {"answer": f"Erreur système : {str(e)}"}

if __name__ == "__main__":
    import uvicorn
    # Lancement : uvicorn main:app --reload
    uvicorn.run(app, host="0.0.0.0", port=8000)