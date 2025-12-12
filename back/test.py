import sys
import os

# Le chemin que vous m'avez confirmé
dll_dir = r"C:\Program Files\Microsoft.NET\ADOMD.NET\160"

print(f"1. Vérification du dossier : {dll_dir}")
if os.path.exists(dll_dir):
    print("   -> Le dossier existe ✅")
else:
    print("   -> ❌ LE DOSSIER N'EXISTE PAS !")

dll_path = os.path.join(dll_dir, "Microsoft.AnalysisServices.AdomdClient.dll")
print(f"2. Vérification du fichier DLL : {dll_path}")
if os.path.exists(dll_path):
    print("   -> Le fichier DLL est bien là ✅")
else:
    print("   -> ❌ LE FICHIER DLL EST ABSENT DANS CE DOSSIER !")

print("3. Tentative de chargement avec Pythonnet...")
try:
    import clr
    sys.path.append(dll_dir)
    # On essaie de charger la référence
    clr.AddReference("Microsoft.AnalysisServices.AdomdClient")
    print("   -> Chargement réussi ! 🎉")
    
    from pyadomd import Pyadomd
    print("   -> Import Pyadomd réussi ! 🚀")
except Exception as e:
    print(f"   -> ❌ ECHEC : {e}")