# backend/config.py
import os
from dotenv import load_dotenv

# On force le chargement du .env situé dans le même dossier que ce fichier
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
env_path = os.path.join(BASE_DIR, ".env")
load_dotenv(env_path)

# Récupération de la clé
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

# Vérification immédiate (pour le debug dans la console)
if not OPENAI_API_KEY:
    print("❌ ERREUR : La clé OPENAI_API_KEY est vide ou introuvable !")
elif OPENAI_API_KEY == "s":
    print("❌ ERREUR : La clé semble invalide (valeur = 's').")
else:
    # On affiche juste le début pour vérifier sans tout montrer
    print(f"✅ Clé API chargée : {OPENAI_API_KEY[:8]}...")

POWER_BI_EXE = os.getenv("POWER_BI_PATH", r"C:\Program Files\Microsoft Power BI Desktop\bin\PBIDesktop.exe")
TEMP_DIR = os.path.join(BASE_DIR, "temp_data")

if not os.path.exists(TEMP_DIR):
    os.makedirs(TEMP_DIR)