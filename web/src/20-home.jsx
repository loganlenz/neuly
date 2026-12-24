// Hero Section
const HeroSection = ({ setCurrentPage, openAuth }) => (
  <section style={{ position: 'relative', zIndex: 1, minHeight: '100vh', display: 'flex', alignItems: 'center', padding: '120px 40px 80px', maxWidth: '1280px', margin: '0 auto' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '80px', width: '100%' }}>
      <div style={{ flex: 1, maxWidth: '600px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 500, color: '#7dd3c0', marginBottom: '24px', padding: '8px 16px', background: 'rgba(125, 211, 192, 0.1)', borderRadius: '20px', border: '1px solid rgba(125, 211, 192, 0.2)' }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#7dd3c0', animation: 'pulse 2s ease-in-out infinite' }} />
          The Future of <strong style={{ color: '#7dd3c0' }}>Natural Medicine</strong>
        </div>
        <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: '64px', fontWeight: 600, lineHeight: 1.08, marginBottom: '24px', color: '#fff' }}>
          Participate in{' '}
          <span style={{ background: 'linear-gradient(135deg, #7dd3c0 0%, #98d4a0 50%, #a8c5e2 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontWeight: 700 }}>natural medicine</span>{' '}
          research.
        </h1>
        <p style={{ fontSize: '19px', lineHeight: 1.7, color: '#a0a8a4', marginBottom: '40px' }}>
          Clinical studies, peer-reviewed research, companies, policy and care providers in plant and psychedelic medicine — gathered from public sources and updated around the clock.
        </p>
        <div style={{ display: 'flex', gap: '16px', marginBottom: '56px', flexWrap: 'wrap' }}>
          <button onClick={() => openAuth('signup')} style={sharedStyles.button}>Get Started Free</button>
          <button onClick={() => { setCurrentPage('find-a-trial'); window.scrollTo(0, 0); }} style={sharedStyles.buttonOutline}>Find a study to join</button>
        </div>
        <HeroStats />
      </div>
      <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
        <PlatformScreenshot />
      </div>
    </div>
  </section>
);

// Substances Section — live per-substance study counts from /api/dashboard
const SubstancesSection = () => {
  const apiData = useApiData();
  const substanceStats = apiData?.stats?.substanceStats || {};
  const SUBSTANCE_DESCRIPTIONS = {
    'Psilocybin': 'Mushroom-derived compound',
    'Ketamine': 'Esketamine is FDA-approved',
    'MDMA': 'Studied for PTSD',
    'LSD': 'Classic psychedelic research',
    'Ayahuasca': 'Traditional plant brew',
    'Ibogaine': 'Studied for addiction',
    'Cannabis': 'Cannabinoid research',
    'DMT': 'Short-acting psychedelic',
    '5-MeO-DMT': 'Fast-acting tryptamine',
    'Mescaline': 'Cactus-derived compound'
  };
  const substances = Object.entries(substanceStats)
    .filter(([name, count]) => count > 0 && SUBSTANCE_DESCRIPTIONS[name])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, count, color: subColor(name), desc: SUBSTANCE_DESCRIPTIONS[name] }));
  if (substances.length === 0) return null;
  return (
    <section style={{ ...sectionTextures.substances, padding: '80px 0 100px' }}>
      <div style={{ ...sharedStyles.section, padding: '0 40px', maxWidth: '1280px', margin: '0 auto' }}>
      <h2 style={sharedStyles.sectionTitle}>Explore by Substance</h2>
      <p style={sharedStyles.sectionSubtitle}>See the studies, papers and companies behind each medicine.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        {substances.map((sub, i) => (
          <a key={sub.name} href={`/substances/${slugifyJs(sub.name)}`} style={{ ...sharedStyles.card, display: 'flex', alignItems: 'center', gap: '20px', textDecoration: 'none' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '16px', backgroundColor: `${sub.color}12`, border: `1px solid ${sub.color}40`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ width: '16px', height: '16px', borderRadius: '50%', backgroundColor: sub.color }} />
            </div>
            <div style={{ flex: 1 }}>
              <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>{sub.name}</h3>
              <p style={{ fontSize: '14px', color: '#6b7370' }}>{sub.desc}</p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '20px', fontWeight: 600, color: sub.color }}>{sub.count}</div>
              <div style={{ fontSize: '12px', color: '#6b7370' }}>studies</div>
            </div>
          </a>
        ))}
      </div>
      </div>
    </section>
  );
};

// Homepage sections
const ResearchHomeSection = ({ setCurrentPage }) => (
  <section style={{ ...sectionTextures.research, padding: '100px 0' }}>
    <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 40px', textAlign: 'center' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
        <NeulyLogo height={28} suffix="research" />
      </div>
      <h2 style={sharedStyles.sectionTitle}>Explore the Latest Research</h2>
      <p style={sharedStyles.sectionSubtitle}>Access peer-reviewed studies from leading journals worldwide.</p>
      <button onClick={() => setCurrentPage('research')} style={{ ...sharedStyles.buttonDark, background: '#5c6ac4', padding: '18px 40px' }}>Browse Research Data</button>
    </div>
  </section>
);

// NEW: Companies Homepage Section
const CompaniesHomeSection = ({ setCurrentPage }) => {
  const apiData = useApiData();
  const featuredCompanies = (apiData?.companies || []).slice(0, 6).map(normalizeCompany);
  const companyCount = apiData?.stats?.counts?.companies;
  return (
    <section style={{ background: '#f5f5f5', padding: '100px 0' }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 40px' }}>
        <div style={{ textAlign: 'center', marginBottom: '16px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <NeulyLogo height={28} suffix="companies" color="#1a1f1d" />
          </span>
        </div>
        <h2 style={{ ...sharedStyles.sectionTitle, color: '#1a1f1d' }}>Discover Industry Leaders</h2>
        <p style={{ ...sharedStyles.sectionSubtitle, color: '#6b7370' }}>Explore {companyCount != null ? companyCount.toLocaleString() : 'the'} companies advancing natural medicine research, from biotech pioneers to clinical service providers.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', marginBottom: '48px' }}>
          {featuredCompanies.map((company, i) => (
            <a key={company.id} href={entityPath('companies', company)} style={{ display: 'block', background: '#fff', borderRadius: '16px', padding: '28px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', textDecoration: 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
                <div style={{ width: '56px', height: '56px', borderRadius: '14px', background: 'linear-gradient(135deg, rgba(125,211,192,0.15), rgba(168,197,226,0.15))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px' }}>{company.logo}</div>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#1a1f1d', marginBottom: '4px' }}>{company.name}</h3>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <span style={{ fontSize: '12px', color: '#6b7370' }}>{company.type}</span>
                    <span style={{ fontSize: '12px', color: '#7dd3c0', fontWeight: 500 }}>{company.stage}</span>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {company.substances.map((sub, j) => (
                  <span key={j} style={{ padding: '4px 10px', fontSize: '11px', fontWeight: 600, background: `${substanceColors[sub]}15`, color: substanceColors[sub], borderRadius: '4px' }}>{sub}</span>
                ))}
              </div>
            </a>
          ))}
        </div>
        <div style={{ textAlign: 'center' }}>
          <button onClick={() => setCurrentPage('companies')} style={sharedStyles.buttonDark}>Browse All Companies</button>
        </div>
      </div>
    </section>
  );
};

// NEW: People Homepage Section
const PeopleHomeSection = ({ setCurrentPage }) => {
  const apiData = useApiData();
  const featuredPeople = (apiData?.people || []).slice(0, 6).map(p => {
    const n = normalizePerson(p);
    return { name: n.name, role: n.title || n.role, org: n.org, imageUrl: p.imageUrl };
  });
  const peopleCount = apiData?.stats?.counts?.people;
  return (
    <section style={{ position: 'relative', padding: '100px 40px', ...sectionTextures.people }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '16px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <NeulyLogo height={28} suffix="people" />
          </span>
        </div>
        <h2 style={sharedStyles.sectionTitle}>People Shaping the Field</h2>
        <p style={sharedStyles.sectionSubtitle}>Follow {peopleCount != null ? peopleCount.toLocaleString() : 'the'} researchers, executives, clinicians, and advocates shaping the future of natural medicine.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', marginBottom: '48px' }}>
          {featuredPeople.map((person, i) => (
            <div key={i} style={{ ...sharedStyles.card, textAlign: 'center' }}>
              <Avatar name={person.name} imageUrl={person.imageUrl} size={80} style={{ margin: '0 auto 16px' }} />
              <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>{person.name}</h3>
              <p style={{ fontSize: '14px', color: '#7dd3c0', marginBottom: '4px' }}>{person.role}</p>
              <p style={{ fontSize: '13px', color: '#6b7370' }}>{person.org}</p>
            </div>
          ))}
        </div>
        <div style={{ textAlign: 'center' }}>
          <button onClick={() => setCurrentPage('people')} style={{ ...sharedStyles.buttonDark, background: '#5c6ac4', padding: '18px 40px' }}>Browse All People</button>
        </div>
      </div>
    </section>
  );
};

const EducationHomeSection = ({ setCurrentPage }) => (
  <section style={{ background: '#f5f5f5', padding: '100px 0' }}>
    <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 40px', textAlign: 'center' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
        <NeulyLogo height={28} suffix="edu" color="#1a1f1d" />
      </div>
      <h2 style={{ ...sharedStyles.sectionTitle, color: '#1a1f1d' }}>Find Courses That Can Launch Your Career</h2>
      <p style={{ ...sharedStyles.sectionSubtitle, color: '#6b7370' }}>Therapists and practitioners are needed to lead the growth of plant medicine therapy.</p>
      <button onClick={() => setCurrentPage('education')} style={sharedStyles.buttonDark}>Browse All Courses</button>
    </div>
  </section>
);

const CareHomeSection = ({ setCurrentPage }) => (
  <section style={{ position: 'relative', padding: '140px 40px', textAlign: 'center', ...sectionTextures.care }}>
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
        <NeulyLogo height={36} suffix="care" />
      </div>
      <h2 style={{ fontFamily: '"Fraunces", serif', fontSize: '52px', fontWeight: 600, color: '#fff', marginBottom: '24px', lineHeight: 1.15 }}>Find Legal Plant Medicine Therapy</h2>
      <button onClick={() => setCurrentPage('care')} style={{ ...sharedStyles.buttonDark, background: '#5c6ac4', padding: '18px 40px' }}>Use Neuly Care</button>
    </div>
  </section>
);

const FinalCTA = ({ openAuth, setCurrentPage }) => (
  <section style={{ padding: '120px 40px', textAlign: 'center', position: 'relative', zIndex: 1, ...sectionTextures.finalCta }}>
    <div style={{ maxWidth: '700px', margin: '0 auto' }}>
      <h2 style={{ fontFamily: '"Fraunces", serif', fontSize: '48px', fontWeight: 600, color: '#fff', marginBottom: '16px' }}>Ready to explore?</h2>
      <p style={{ fontSize: '18px', color: '#a0a8a4', marginBottom: '40px' }}>Free to explore. Pro and Enterprise plans add full history, datasets, exports and the REST API.</p>
      <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
        <button onClick={() => openAuth('signup')} style={{ ...sharedStyles.button, padding: '20px 48px', fontSize: '16px' }}>Get Started Free</button>
        <button onClick={() => { setCurrentPage && setCurrentPage('pricing'); window.scrollTo(0, 0); }} style={{ ...sharedStyles.buttonOutline, padding: '20px 40px', fontSize: '16px' }}>See plans & API</button>
        <button onClick={() => { setCurrentPage && setCurrentPage('partners'); window.scrollTo(0, 0); }} style={{ ...sharedStyles.buttonOutline, padding: '20px 40px', fontSize: '16px' }}>For clinics & study teams</button>
      </div>
    </div>
  </section>
);
