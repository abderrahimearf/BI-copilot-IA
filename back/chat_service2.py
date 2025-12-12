# backend/chat_service.py
from langchain_community.utilities import SQLDatabase
from langchain_openai import ChatOpenAI
from langchain.chains import create_sql_query_chain
from langchain_community.tools.sql_database.tool import QuerySQLDataBaseTool
from langchain_core.prompts import PromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnablePassthrough
from operator import itemgetter
import os

from db_manager import get_db_uri
from config import OPENAI_API_KEY

def ask_question_to_model(model_id, question):
    """
    Pipeline RAG (Text-to-SQL) :
    1. Question -> Génération SQL
    2. SQL -> Exécution sur SQLite
    3. Résultat -> Réponse en langage naturel (Français)
    """
    
    # 1. Connexion à la base de données SQLite du modèle
    db_uri = get_db_uri(model_id)
    if not os.path.exists(db_uri.replace("sqlite:///", "")):
        return "Erreur : La base de données pour ce modèle n'existe pas."

    db = SQLDatabase.from_uri(db_uri)

    # 2. Configuration du LLM (GPT-3.5-turbo est suffisant et rapide)
    # Si vous avez accès à GPT-4o, mettez "gpt-4o" pour de meilleurs résultats SQL
    llm = ChatOpenAI(
        temperature=0, 
        model="gpt-3.5-turbo", 
        api_key=OPENAI_API_KEY
    )

    # 3. Étape A : Génération de la requête SQL
    # On force le prompt à bien comprendre le SQLite
    generate_query = create_sql_query_chain(llm, db)

    # 4. Étape B : Exécution de la requête
    execute_query = QuerySQLDataBaseTool(db=db)

    # 5. Étape C : Réponse finale en Français
    answer_prompt = PromptTemplate.from_template(
        """Tu es un analyste de données expert parlant français.
        Voici la question de l'utilisateur : {question}
        Voici la requête SQL générée : {query}
        Voici le résultat de la base de données : {result}

        Instructions :
        1. Utilise le résultat pour répondre à la question.
        2. Si le résultat est vide, dis simplement "Je n'ai trouvé aucune donnée correspondante".
        3. Réponds en français, de manière professionnelle et concise.
        4. Ne mentionne pas "SQL" ou "base de données" dans ta réponse finale, donne juste l'info.

        Réponse :"""
    )

    # 6. Construction de la Chaîne (Pipeline)
    chain = (
        RunnablePassthrough.assign(query=generate_query)  # Génère le SQL
        .assign(
            # Nettoyage du SQL (parfois le LLM ajoute ```sql ... ```)
            query=lambda x: x["query"].replace("```sql", "").replace("```", "").strip()
        )
        .assign(
            result=itemgetter("query") | execute_query    # Exécute le SQL
        )
        | answer_prompt                                   # Prépare la réponse
        | llm                                             # Génère le texte final
        | StrOutputParser()                               # Extrait le texte
    )

    # 7. Lancement
    try:
        response = chain.invoke({"question": question})
        return response
    except Exception as e:
        print(f"❌ Erreur LangChain : {e}")
        return "Désolé, je n'ai pas réussi à comprendre la structure des données ou à générer une requête valide."