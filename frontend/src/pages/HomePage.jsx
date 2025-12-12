// src/pages/HomePage.jsx
import React from "react";
import { useNavigate } from "react-router-dom";
import "./HomePage.css";

// ⬇⬇⬇ IMPORT DU LOGO
import logo from "../assets/logo.jpeg";

function HomePage() {
  const navigate = useNavigate();

  // Tu peux modifier ce tableau pour ajouter les membres de ta team
  const teamMembers = [
    {
      name: "ARFAOUI Abderrahim",
      role: "Data Analyst / LLM Integration",
      linkedin:
        "https://www.linkedin.com/in/ARFAOUI-ABDERAHIM", // mets ton vrai profil
      photoUrl:
        "https://media.licdn.com/dms/image/v2/D4D03AQGxksOKbYc--Q/profile-displayphoto-scale_400_400/B4DZnctpayH4Ag-/0/1760344585852?e=1767225600&v=beta&t=fT0P5wD9hLm8srjFdYRHw_zmdwOYaT-Fe3a8O4hdwyo",
    },
    {
      name: "BZIZ Imad",
      role: "Data Analyst / LLM Integration",
      linkedin: "https://www.linkedin.com/in/ton-membre-2",
      photoUrl:
        "https://media.licdn.com/dms/image/v2/D4E03AQGmHZpvNIUQKA/profile-displayphoto-shrink_400_400/profile-displayphoto-shrink_400_400/0/1730496080899?e=1767225600&v=beta&t=hdxg8KGJQFcoHfJlbLf8ziRgioHPYBZbHVvov9VlQkg",
    },
    {
      name: "ARAGOU Wassef",
      role: "Data Analyst / LLM Integration",
      linkedin: "https://www.linkedin.com/in/ton-membre-3",
      photoUrl:
        "https://media.licdn.com/dms/image/v2/D4E03AQHOLUIEhjuqJg/profile-displayphoto-shrink_400_400/profile-displayphoto-shrink_400_400/0/1710950995372?e=1767225600&v=beta&t=cF-FgdEvAayyDdFGlrVJhUqeRJuEgl3ST89S9N9VsP8",
    },
    {
      name: "AABBAD Youssef",
      role: "Data Analyst / LLM Integration",
      linkedin: "https://www.linkedin.com/in/ton-membre-4",
      photoUrl:
        "https://media.licdn.com/dms/image/v2/D4E03AQEdoAA6grMfSQ/profile-displayphoto-shrink_400_400/profile-displayphoto-shrink_400_400/0/1710952532720?e=1767225600&v=beta&t=02HkJTH4EXdi56jci1zg-kf8pf3bFQ1YMXwL-mKBD_c",
    },
  ];

  return (
    <div className="home-page">
      {/* HEADER LIGHT */}
      <header className="home-header">
        <div className="home-logo">
          {/* ⬇⬇⬇ ICI ON MET TON IMAGE AU LIEU DE FZ */}
          <img src={logo} alt="FOUZI logo" className="home-logo-img" />
          <span className="home-logo-text">Copilot Power BI</span>
        </div>

        <nav className="home-nav">
          <button
            className="home-nav-btn"
            onClick={() => {
              const about = document.getElementById("about-fouzi");
              if (about) about.scrollIntoView({ behavior: "smooth" });
            }}
          >
            Le projet
          </button>
          <button
            className="home-nav-btn"
            onClick={() => {
              const team = document.getElementById("team-section");
              if (team) team.scrollIntoView({ behavior: "smooth" });
            }}
          >
            L'équipe
          </button>
          <button className="home-nav-cta" onClick={() => navigate("/upload")}>
            Commencer
          </button>
        </nav>
      </header>

      {/* HERO PRINCIPAL */}
      <main className="home-main">
        <section className="home-hero">
          <div className="home-hero-left">
            <h1 className="home-hero-title">
              BI capilot&nbsp;: votre copilot IA pour explorer les rapports
              Power&nbsp;BI
            </h1>
            <p className="home-hero-subtitle">
              BI capilot transforme un simple fichier <b>.pbix</b> en un assistant
              intelligent capable de comprendre votre modèle de données,
              répondre en langage naturel et générer des visualisations
              interactives.
            </p>

            <div className="home-hero-actions">
              <button
                className="home-hero-cta"
                onClick={() => navigate("/upload")}
              >
                 Uploader un fichier PBIX
              </button>
              <button
                className="home-hero-secondary"
                onClick={() => {
                  const about = document.getElementById("about-fouzi");
                  if (about) about.scrollIntoView({ behavior: "smooth" });
                }}
              >
                En savoir plus sur BI capilot
              </button>
            </div>

            <div className="home-hero-tags">
              <span>LLM</span>
              <span>Power BI</span>
              <span>Copilot maison</span>
              <span>Analyse augmentée</span>
            </div>
          </div>

          <div className="home-hero-right">
            <div className="home-hero-mock">
              <div className="home-hero-mock-header">
                <span className="dot red" />
                <span className="dot yellow" />
                <span className="dot green" />
              </div>
              <div className="home-hero-mock-body">
                <div className="home-hero-mock-schema">
                  <div className="home-mock-table">
                    <div className="home-mock-table-title">📄 Sales</div>
                    <div className="home-mock-chip">Date</div>
                    <div className="home-mock-chip">Product</div>
                    <div className="home-mock-chip">Amount</div>
                  </div>
                  <div className="home-mock-table">
                    <div className="home-mock-table-title">👥 Customers</div>
                    <div className="home-mock-chip">CustomerId</div>
                    <div className="home-mock-chip">Name</div>
                    <div className="home-mock-chip">Segment</div>
                  </div>
                </div>
                <div className="home-hero-mock-chat">
                  <div className="home-mock-badge">MODE GRAPHIQUE</div>
                  <div className="home-mock-question">
                    "Montre-moi l'évolution des ventes par mois et par
                    segment."
                  </div>
                  <div className="home-mock-chart-placeholder">
                    <div className="bar" />
                    <div className="bar" />
                    <div className="bar" />
                    <div className="bar" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION PROJET */}
        <section className="home-section" id="about-fouzi">
          <h2 className="home-section-title">BI capilot en quelques mots</h2>
          <p className="home-section-text">
            BI capilot  est un copilot développé pour rendre les rapports Power BI
            plus accessibles et interactifs. L'utilisateur uploade son fichier{" "}
            <b>.pbix</b>, l'application extrait le modèle de données et met à
            disposition une interface de chat avec plusieurs modes d'IA :
          </p>

          <div className="home-features">
            <div className="home-feature-card">
              <h3>💬 Mode Discussion</h3>
              <p>
                Poser des questions en langage naturel sur les tables, mesures
                ou relations, et obtenir des explications textuelles claires.
              </p>
            </div>
            <div className="home-feature-card">
              <h3>📊 Mode Graphiques</h3>
              <p>
                Générer automatiquement des graphiques (barres, lignes,
                camembert) à partir des données du modèle extrait.
              </p>
            </div>
            <div className="home-feature-card">
              <h3>🧠 Mode Analyse</h3>
              <p>
                Laisser l’IA proposer des analyses plus poussées : tendances,
                segments clés, alertes sur des indicateurs, etc.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION ÉQUIPE */}
        <section className="home-section" id="team-section">
          <h2 className="home-section-title">L'équipe derrière BI capilot</h2>
          <p className="home-section-text">
            Une équipe d’ingénieurs passionnés par la data, l’IA et les outils
            décisionnels. Cliquez sur les profils pour ouvrir leurs LinkedIn.
          </p>

          <div className="home-team-grid">
            {teamMembers.map((member, idx) => (
              <a
                key={idx}
                className="home-team-card"
                href={member.linkedin}
                target="_blank"
                rel="noreferrer"
              >
                <div className="home-team-avatar">
                  {member.photoUrl ? (
                    <img src={member.photoUrl} alt={member.name} />
                  ) : (
                    <div className="home-team-avatar-fallback">
                      {member.name[0]}
                    </div>
                  )}
                </div>
                <div className="home-team-info">
                  <div className="home-team-name">{member.name}</div>
                  <div className="home-team-role">{member.role}</div>
                  <div className="home-team-link">Voir sur LinkedIn ↗</div>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* CALL TO ACTION FINAL */}
        <section className="home-section home-section-cta">
          <div className="home-section-cta-card">
            <h2>Prêt à tester bi capilot ?</h2>
            <p>
              Uploade un fichier <b>.pbix</b> et discute immédiatement avec ton
              modèle Power BI grâce à l’IA.
            </p>
            <button
              className="home-hero-cta"
              onClick={() => navigate("/upload")}
            >
               Commencer avec un fichier PBIX
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

export default HomePage;
