function PanneauBienvenue() {
    return (
        <>
            <aside className="brand-panel" aria-label="Bienvenue sur Cours-Alygne">
                <a className="brand" href="index.html" aria-label="Cours-Alygne, page de connexion"><span className="brand-symbol"><svg className="" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" ><path d="M4 5.5c3-1 5-.5 8 1.5v13c-3-2-5-2.5-8-1.5z" /><path d="M20 5.5c-3-1-5-.5-8 1.5v13c3-2 5-2.5 8-1.5z" /></svg></span><span>Cours-Alygne<span className="brand-tag">Apprendre, tout simplement.</span></span></a>
                <div className="brand-story">
                    <div className="eyebrow">Votre prochaine étape</div>
                    <h2>
                        Apprenez.<br/>
                        Pratiquez.<br/>
                        <em>Progressez.</em>
                    </h2>
                        <p>Un espace pour explorer, développer vos compétences et avancer à votre rythme.</p>
                 </div>
                <div className="learning-art" aria-hidden="true">
                    <div className="art-orbit"></div>
                    <svg className="art-spark" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" ><path d="m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z" /></svg>
                    <div className="course-card">
                        <div className="course-card-top">
                            <span className="code-tile">&lt;/&gt;</span>
                            <div><span className="course-label">VOTRE PROCHAIN COURS</span><strong>Les bases de JavaScript</strong></div>
                        </div>
                        <div className="lesson"><span className="lesson-icon"><svg className="" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" ><path d="m5 12 4 4L19 6" /></svg></span>Une nouvelle notion, un pas de plus.</div>
                        <div className="art-progress"><span></span></div>
                    </div>
                    <span className="art-chip">JS</span>
                    <div className="achievement"><span className="achievement-icon"><svg className="" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" ><path d="m5 12 4 4L19 6" /></svg></span><div><strong>Chaque étape compte.</strong><small>Votre progression vous accompagne.</small></div></div>
                </div>
                <div className="panel-footer"><span className="footer-motto"><svg className="" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" ><path d="m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z" /></svg>Un peu chaque jour. Plus loin demain.</span><span>© 2026 Cours-Alygne</span></div>
                    
            </aside>
        </>
    );
}

                export default PanneauBienvenue;