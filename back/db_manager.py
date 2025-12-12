# backend/db_manager.py
import sqlite3
import os
from sqlalchemy import create_engine, inspect
from config import TEMP_DIR

def save_to_sqlite(model_id, data_frames):
    """Crée la base et insère les données."""
    db_path = os.path.join(TEMP_DIR, f"{model_id}.db")
    engine = create_engine(f"sqlite:///{db_path}")
    
    schema_summary = []

    for table_name, df in data_frames.items():
        # Nettoyage des noms de tables et colonnes pour éviter les soucis SQL
        safe_table_name = table_name.replace(" ", "_").replace(".", "")
        df.columns = [c.replace(" ", "_").replace(".", "") for c in df.columns]
        
        # Sauvegarde
        df.to_sql(safe_table_name, engine, if_exists='replace', index=False)
        
        # Résumé pour le frontend
        cols_info = [{"name": col, "type": str(dtype)} for col, dtype in df.dtypes.items()]
        schema_summary.append({
            "name": safe_table_name,
            "columns": cols_info
        })
        
    return db_path, schema_summary

def get_db_uri(model_id):
    """Retourne l'URI de connexion pour SQLAlchemy."""
    db_path = os.path.abspath(os.path.join(TEMP_DIR, f"{model_id}.db"))
    return f"sqlite:///{db_path}"

def get_existing_schema(model_id):
    """
    NOUVEAU : Lit la structure d'une base SQLite existante.
    Permet de recharger le modèle sans rouvrir Power BI.
    """
    db_path = os.path.join(TEMP_DIR, f"{model_id}.db")
    if not os.path.exists(db_path):
        return None
        
    engine = create_engine(f"sqlite:///{db_path}")
    inspector = inspect(engine)
    
    schema_summary = []
    table_names = inspector.get_table_names()
    
    for table in table_names:
        columns = inspector.get_columns(table)
        cols_info = [{"name": col["name"], "type": str(col["type"])} for col in columns]
        schema_summary.append({
            "name": table,
            "columns": cols_info
        })
        
    return schema_summary