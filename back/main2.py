# backend/main.py
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import shutil
import os
import logging
import pandas as pd
import re

from config import TEMP_DIR
from pbi_manager import PBIManager
from db_manager import save_to_sqlite, get_existing_schema
from chat_service import ask_question_to_model

# Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Stockage en mémoire des métadonnées (reconstruit au démarrage si besoin)
models_metadata = {}

def sanitize_filename(filename):
    """Transforme 'Mon Fichier Power BI.pbix' en 'Mon_Fichier_Power_BI'"""
    name_without_ext = os.path.splitext(filename)[0]
    # Remplace tout ce qui n'est pas alphanumérique par des underscores
    clean_name = re.sub(r'[^a-zA-Z0-9]', '_', name_without_ext)
    return clean_name

@app.get("/")
def read_root():
    return {"message": "API Power BI Copilot est en ligne 🚀"}

@app.post("/api/upload")
async def upload_pbix(file: UploadFile = File(...)):
    """
    Gestion intelligente :
    1. Vérifie si le fichier.db existe déjà.
    2. Si OUI -> Charge directement (Instantanné).
    3. Si NON -> Lance l'extraction Power BI (Lent).
    """
    try:
        # 1. Générer un ID propre basé sur le nom du fichier
        model_id = sanitize_filename(file.filename)
        db_path = os.path.join(TEMP_DIR, f"{model_id}.db")
        
        # --- LOGIQUE D'EXISTENCE ---
        if os.path.exists(db_path):
            logger.info(f"💾 La base de données '{model_id}.db' existe déjà. Chargement immédiat.")
            
            # On récupère juste la structure pour l'affichage Frontend
            schema = get_existing_schema(model_id)
            
            # Mise à jour des métadonnées en mémoire
            models_metadata[model_id] = {
                "id": model_id,
                "name": file.filename,
                "uploaded_at": "Déjà existant",
                "tables": schema
            }
            
            return {"id": model_id, "name": file.filename, "status": "loaded_from_cache"}

        # --- LOGIQUE D'EXTRACTION (Si pas de DB) ---
        logger.info(f"📂 Nouveau fichier '{model_id}'. Démarrage de l'extraction Power BI...")
        
        temp_pbix_path = os.path.join(TEMP_DIR, f"{model_id}.pbix")
        
        # Sauvegarde PBIX temporaire
        with open(temp_pbix_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        manager = None 
        dfs = {}

        try:
            manager = PBIManager(temp_pbix_path)
            manager.start_power_bi()     
            dfs = manager.extract_data() 
        finally:
            if manager:
                manager.kill_power_bi() # Fermeture PBI
            
        if not dfs:
            raise HTTPException(status_code=400, detail="Aucune donnée extraite.")

        # Sauvegarde SQLite permanente
        _, schema = save_to_sqlite(model_id, dfs)
        
        # Suppression du PBIX (on ne garde que le .db)
        if os.path.exists(temp_pbix_path):
            os.remove(temp_pbix_path)
        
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
        # Nettoyage en cas de crash
        if 'temp_pbix_path' in locals() and os.path.exists(temp_pbix_path):
            try: os.remove(temp_pbix_path)
            except: pass
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/models/{model_id}")
def get_model(model_id: str):
    # Si le serveur a redémarré, models_metadata est vide.
    # On essaie de recharger depuis le fichier DB s'il existe.
    if model_id not in models_metadata:
        schema = get_existing_schema(model_id)
        if schema:
            models_metadata[model_id] = {
                "id": model_id,
                "name": model_id, # On a perdu le nom original exact, on utilise l'ID
                "uploaded_at": "Rechargé",
                "tables": schema
            }
        else:
            raise HTTPException(status_code=404, detail="Modèle non trouvé")
            
    return models_metadata[model_id]

@app.post("/api/models/{model_id}/chat")
def chat_with_model(model_id: str, payload: dict):
    question = payload.get("question")
    
    # Vérification que la DB existe
    db_path = os.path.join(TEMP_DIR, f"{model_id}.db")
    if not os.path.exists(db_path):
         raise HTTPException(status_code=404, detail="Base de données introuvable pour ce modèle.")

    if not question:
        raise HTTPException(status_code=400, detail="Question vide")
        
    try:
        answer = ask_question_to_model(model_id, question)
        return {"answer": answer}
    except Exception as e:
        logger.error(f"Erreur Chat: {e}")
        return {"answer": f"Erreur lors de l'analyse : {str(e)}"}