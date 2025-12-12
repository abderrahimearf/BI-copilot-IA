# backend/chat_service.py
from langchain_community.utilities import SQLDatabase
from langchain_openai import ChatOpenAI
from langchain.chains import create_sql_query_chain
from sqlalchemy import text
import os

from db_manager import get_db_uri
from config import OPENAI_API_KEY

def _get_db_and_llm(model_id):
    """Helper pour initialiser la connexion DB et LLM"""
    db_uri = get_db_uri(model_id)
    if not os.path.exists(db_uri.replace("sqlite:///", "")):
        raise Exception("Base de données introuvable.")
    
    db = SQLDatabase.from_uri(db_uri)
    llm = ChatOpenAI(temperature=0, model="gpt-3.5-turbo", api_key=OPENAI_API_KEY)
    return db, llm

def ask_text_mode(model_id, question):
    """Mode 1 : Discussion Normale (Réponse textuelle simple)"""
    db, llm = _get_db_and_llm(model_id)
    
    generate_query = create_sql_query_chain(llm, db)
    sql_query = generate_query.invoke({"question": question})
    sql_query = sql_query.replace("```sql", "").replace("```", "").strip()

    # Exécution
    try:
        with db._engine.connect() as connection:
            result = connection.execute(text(sql_query)).fetchall()
    except Exception as e:
        return f"Erreur SQL : {e}"

    # Prompt spécial "Discussion"
    prompt = f"""
    Question : {question}
    Résultat SQL : {str(result)}
    
    Agis comme un assistant conversationnel. Réponds à la question de manière fluide et naturelle en français.
    Ne donne pas de détails techniques, juste la réponse.
    """
    return llm.invoke(prompt).content

def ask_chart_mode(model_id, question):
    """Mode 2 : Graphiques (Retourne JSON + Type de graph)"""
    db, llm = _get_db_and_llm(model_id)
    
    generate_query = create_sql_query_chain(llm, db)
    sql_query = generate_query.invoke({"question": question})
    sql_query = sql_query.replace("```sql", "").replace("```", "").strip()

    try:
        with db._engine.connect() as connection:
            result_proxy = connection.execute(text(sql_query))
            keys = result_proxy.keys()
            raw_data = [dict(zip(keys, row)) for row in result_proxy.fetchall()]
    except Exception as e:
        return {"answer": f"Erreur SQL : {str(e)}", "chart_type": None}

    # Prompt spécial "Détection de Graphique"
    system_prompt = f"""
    Données : {str(raw_data[:3])}
    Question : {question}
    
    Choisis le meilleur graphique : "bar", "line", "pie" ou "null" si impossible.
    Réponds juste le mot.
    """
    chart_type = llm.invoke(system_prompt).content.strip().replace('"', '').lower()
    
    # Prompt explication courte
    explain_prompt = f"""
    Données : {str(raw_data[:10])}
    Question : {question}
    Présente le graphique ci-dessous en une phrase simple en français.
    """
    answer = llm.invoke(explain_prompt).content

    return {
        "answer": answer,
        "chart_type": chart_type if chart_type in ["bar", "line", "pie"] else None,
        "chart_data": raw_data
    }

def ask_analysis_mode(model_id, question):
    """Mode 3 : Analyse Avancée (Business Intelligence)"""
    db, llm = _get_db_and_llm(model_id)
    
    generate_query = create_sql_query_chain(llm, db)
    sql_query = generate_query.invoke({"question": question})
    sql_query = sql_query.replace("```sql", "").replace("```", "").strip()

    try:
        with db._engine.connect() as connection:
            result = connection.execute(text(sql_query)).fetchall()
    except Exception as e:
        return f"Erreur lors de l'analyse : {e}"

    # Prompt spécial "Data Analyst Senior"
    prompt = f"""
    Tu es un Data Scientist Senior expert en Business Intelligence.
    Question : {question}
    Données brutes : {str(result)}
    
    Fais une analyse détaillée en français :
    1. Donne la réponse directe.
    2. Identifie des tendances ou des anomalies si possible.
    3. Donne des conseils business basés sur ces chiffres.
    4. Utilise des listes à puces pour la clarté.
    """
    return llm.invoke(prompt).content