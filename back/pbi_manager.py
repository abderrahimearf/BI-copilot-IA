# backend/pbi_manager.py
import os
import time
import subprocess
import psutil
import pandas as pd
import sys
from config import POWER_BI_EXE

# --- 1. CONFIGURATION DLL ADOMD.NET ---
ADOMD_DIR = r"C:\Program Files\Microsoft.NET\ADOMD.NET\160"
sys.path.append(ADOMD_DIR)

try:
    import clr
    clr.AddReference("Microsoft.AnalysisServices.AdomdClient")
    from pyadomd import Pyadomd
    print("✅ DLL ADOMD chargée avec succès via Pythonnet.")
except ImportError:
    print("❌ ERREUR CRITIQUE : 'pythonnet' n'est pas installé.")
    raise
except Exception as e:
    print(f"⚠️ Erreur chargement DLL : {e}")
    raise e

class PBIManager:
    def __init__(self, file_path):
        self.file_path = file_path
        self.process = None
        self.port = None

    def start_power_bi(self):
        if not os.path.exists(self.file_path):
            raise FileNotFoundError(f"Fichier absent : {self.file_path}")

        print(f"🚀 Lancement de Power BI : {self.file_path}")
        self.process = subprocess.Popen([POWER_BI_EXE, self.file_path])
        
        print("⏳ Attente moteur (45s)...")
        time.sleep(45) 
        
        self.port = self._find_port()
        if not self.port:
            self.kill_power_bi()
            raise Exception("Port introuvable.")
        print(f"✅ Port trouvé : {self.port}")

    def _find_port(self):
        local_app_data = os.environ.get('LOCALAPPDATA')
        base_dir = os.path.join(local_app_data, 'Microsoft', 'Power BI Desktop', 'AnalysisServicesWorkspaces')
        if not os.path.exists(base_dir): return None

        for i in range(20):
            try:
                workspaces = [os.path.join(base_dir, d) for d in os.listdir(base_dir) if os.path.isdir(os.path.join(base_dir, d))]
                if not workspaces: time.sleep(1); continue
                
                latest_ws = max(workspaces, key=os.path.getmtime)
                port_file = os.path.join(latest_ws, 'Data', 'msmdsrv.port.txt')
                
                if os.path.exists(port_file) and os.path.getsize(port_file) > 0:
                    with open(port_file, 'rb') as f:
                        raw = f.read()
                    try: content = raw.decode('utf-16-le')
                    except: content = raw.decode('utf-8', errors='ignore')
                    
                    clean = content.replace('\x00', '').strip()
                    if clean.isdigit(): return int(clean)
                time.sleep(1)
            except: time.sleep(1)
        return None

    def extract_data(self):
        """Logique corrigée : 1. Lister les tables -> 2. Extraire les données."""
        if not self.port: raise Exception("Port manquant.")
        conn_str = f'Provider=MSOLAP;Data Source=localhost:{self.port};'
        data_frames = {}
        
        target_tables = []

        try:
            with Pyadomd(conn_str) as conn:
                
                # --- ÉTAPE 1 : RÉCUPÉRER LA LISTE DES TABLES SEULEMENT ---
                print("📋 Récupération de la liste des tables...")
                with conn.cursor() as cur:
                    cur.execute("SELECT * FROM $SYSTEM.TMSCHEMA_TABLES")
                    tables_info = cur.fetchall()
                    
                    for row in tables_info:
                        table_name = row[2] # Nom de la table
                        # Filtrage
                        if table_name.startswith("Date") or "Template" in table_name or "LocalDateTable" in table_name or table_name.startswith("Aggregations") or "@" in table_name:
                            continue
                        target_tables.append(table_name)
                
                # Ici le curseur est fermé. La connexion est libre pour l'étape 2.
                print(f"📊 {len(target_tables)} tables valides trouvées : {target_tables}")

                # --- ÉTAPE 2 : EXTRAIRE LES DONNÉES UNE PAR UNE ---
                for table_name in target_tables:
                    print(f"📥 Extraction : {table_name}...")
                    try:
                        # On ouvre un NOUVEAU curseur pour chaque table
                        with conn.cursor() as cur_data:
                            dax_query = f"EVALUATE '{table_name}'"
                            cur_data.execute(dax_query)
                            result = cur_data.fetchall()
                            
                            if not result:
                                print(f"   ⚠️ Vide.")
                                continue

                            columns = [desc[0] for desc in cur_data.description]
                            df = pd.DataFrame(result, columns=columns)
                            data_frames[table_name] = df
                            print(f"   ✅ OK ({len(df)} lignes)")
                            
                    except Exception as e:
                        print(f"   ⚠️ Erreur sur {table_name}: {e}")
                        # On continue vers la table suivante même si celle-ci plante

        except Exception as e:
            print(f"❌ Erreur connexion globale : {e}")
            raise e
            
        return data_frames

    def kill_power_bi(self):
        if self.process:
            self.process.terminate()
            try:
                for proc in psutil.process_iter():
                    if "PBIDesktop" in proc.name(): proc.kill()
            except: pass
            print("💀 PBI Fermé.")