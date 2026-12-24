// MAIN DASHBOARD PAGE
const DashboardPage = ({ user, setCurrentPage }) => {
  const apiData = useApiData();
  const { items: savedItems } = useSaves();
  const currentHour = new Date().getHours();
  const greeting = currentHour < 12 ? 'Good morning' : currentHour < 18 ? 'Good afternoon' : 'Good evening';

  // Use API stats if available
  const stats = apiData?.stats;

  // Latest database changes from the diff engine (/api/changes) — every
  // entry is a real crawl-detected event, not demo content.
  // Refetched whenever the live stream reports new changes.
  const [changes, setChanges] = useState(null);
  const liveVersion = apiData ? apiData.liveVersion : 0;
  useEffect(() => {
    let cancelled = false;
    api.get('/changes?limit=8').then(res => { if (!cancelled) setChanges((res && res.data) || []); });
    return () => { cancelled = true; };
  }, [liveVersion]);

  const ENTITY_ICONS = { clinical_trials: '🧪', research_papers: '📄', companies: '🏢', people: '👤', jobs: '💼', events: '📅', legislation: '🏛️', funding_events: '💰', grants: '🎯', educational_resources: '🎓', care_providers: '🏥', news: '📰', market_quotes: '📈' };
  const ENTITY_COLORS = { clinical_trials: '#f0b775', research_papers: '#a8c5e2', companies: '#7dd3c0', people: '#d4a5c9', jobs: '#98d4a0', events: '#e8c898', legislation: '#c084fc', funding_events: '#f0b775', grants: '#7dd3c0', educational_resources: '#a8c5e2', care_providers: '#98d4a0', news: '#a8c5e2', market_quotes: '#7dd3c0' };
  const CHANGE_LABELS = { added: 'New', updated: 'Updated', removed: 'Removed' };
  const SAVE_TYPE_COLORS = { company: '#a8c5e2', person: '#d4a5c9', study: '#7dd3c0', trial: '#7dd3c0', course: '#f0b775' };

  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : '—';
  const weekRangeLabel = (() => {
    const fmt = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 6 * 86400000);
    return `${fmt(weekAgo)} - ${fmt(now)}`;
  })();

  const quickActions = [
    { icon: '⚡', label: 'Industry Live', desc: 'News, filings, markets & policy', page: 'live', color: '#7dd3c0', gradient: 'linear-gradient(135deg, rgba(125,211,192,0.15) 0%, rgba(125,211,192,0.05) 100%)' },
    { icon: '🔬', label: 'Research Agent', desc: 'AI-powered literature search', page: 'research', color: '#7dd3c0', gradient: 'linear-gradient(135deg, rgba(125,211,192,0.15) 0%, rgba(125,211,192,0.05) 100%)' },
    { icon: '🏢', label: 'Companies', desc: 'Browse industry companies', page: 'companies', color: '#a8c5e2', gradient: 'linear-gradient(135deg, rgba(168,197,226,0.15) 0%, rgba(168,197,226,0.05) 100%)' },
    { icon: '👥', label: 'People', desc: 'Connect with leaders', page: 'people', color: '#d4a5c9', gradient: 'linear-gradient(135deg, rgba(212,165,201,0.15) 0%, rgba(212,165,201,0.05) 100%)' },
    { icon: '🧪', label: 'Clinical Studies', desc: 'Interventional & observational', page: 'studies', color: '#f0b775', gradient: 'linear-gradient(135deg, rgba(240,183,117,0.15) 0%, rgba(240,183,117,0.05) 100%)' },
    { icon: '🗂️', label: 'My Datasets', desc: 'Build, export & share collections', page: 'datasets', color: '#98d4a0', gradient: 'linear-gradient(135deg, rgba(152,212,160,0.15) 0%, rgba(152,212,160,0.05) 100%)' },
    { icon: '⚙️', label: 'Account & API', desc: user.plan === 'free' ? 'Upgrade for API access & exports' : 'API keys, usage & billing', page: user.plan === 'free' ? 'pricing' : 'account', color: '#a8c5e2', gradient: 'linear-gradient(135deg, rgba(168,197,226,0.15) 0%, rgba(168,197,226,0.05) 100%)' },
  ];

  const weeklyStats = [
    { label: 'Clinical Trials', value: stats?.counts?.clinicalTrials ?? '—', change: 'live', up: true },
    { label: 'Research Papers', value: stats?.counts?.researchPapers ?? '—', change: 'live', up: true },
    { label: 'Companies', value: stats?.counts?.companies ?? '—', change: 'live', up: true },
    { label: 'People', value: stats?.counts?.people ?? '—', change: 'live', up: true },
  ];

  return (
    <div style={{ position: 'relative', zIndex: 1, paddingTop: '100px', minHeight: '100vh' }}>
      <div style={{ padding: '40px', maxWidth: '1280px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '40px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
            <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'linear-gradient(135deg, #7dd3c0 0%, #a8c5e2 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px', fontWeight: 600, color: '#0a0f0d', boxShadow: '0 8px 32px rgba(125,211,192,0.3)' }}>{initialOf(user)}</div>
            <div>
              <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: '36px', fontWeight: 600, color: '#fff', marginBottom: '8px' }}>{greeting}, {displayName(user)}</h1>
              <p style={{ fontSize: '16px', color: '#6b7370' }}>Welcome to your personalized natural medicine research hub</p>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ marginBottom: '8px' }}><PlanBadge plan={user.plan} /></div>
            <div style={{ fontSize: '14px', color: '#6b7370', marginBottom: '4px' }}>Member since</div>
            <div style={{ fontSize: '16px', color: '#a0a8a4', fontWeight: 500 }}>{memberSince}</div>
          </div>
        </div>

        <MatchedTrialsCard setCurrentPage={setCurrentPage} />

        <div style={{ marginBottom: '40px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#fff', marginBottom: '20px' }}>Quick Actions</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
            {quickActions.map((action, i) => (
              <div key={i} {...pressable(() => setCurrentPage(action.page), 'link')} style={{ padding: '28px', background: action.gradient, border: `1px solid ${action.color}30`, borderRadius: '20px', cursor: 'pointer', transition: 'all 0.3s', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '100px', height: '100px', borderRadius: '50%', background: `${action.color}10`, filter: 'blur(30px)' }} />
                <div style={{ position: 'relative' }}>
                  <div style={{ fontSize: '40px', marginBottom: '16px' }}>{action.icon}</div>
                  <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#fff', marginBottom: '6px' }}>{action.label}</h3>
                  <p style={{ fontSize: '14px', color: '#6b7370' }}>{action.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '40px' }}>
          <div style={{ ...sharedStyles.card }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#fff' }}>This Week</h2>
              <span style={{ fontSize: '13px', color: '#6b7370' }}>{weekRangeLabel}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              {weeklyStats.map((stat, i) => (
                <div key={i} style={{ padding: '20px', background: 'rgba(255,255,255,0.02)', borderRadius: '14px' }}>
                  <div style={{ fontSize: '13px', color: '#6b7370', marginBottom: '8px' }}>{stat.label}</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
                    <span style={{ fontFamily: '"Fraunces", serif', fontSize: '32px', fontWeight: 600, color: '#fff' }}>{stat.value}</span>
                    <span style={{ fontSize: '13px', color: stat.up ? '#7dd3c0' : '#e57373', fontWeight: 500 }}>{stat.change}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ ...sharedStyles.card }}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#fff', marginBottom: '24px' }}>Platform Overview</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              {[
                { value: String(stats?.counts?.companies ?? '—'), label: 'Companies', icon: '🏢', color: '#7dd3c0' },
                { value: String(stats?.counts?.people ?? '—'), label: 'People', icon: '👥', color: '#d4a5c9' },
                { value: String(stats?.counts?.clinicalTrials ?? '—'), label: 'Clinical Studies', icon: '🧪', color: '#f0b775' },
                { value: String(stats?.counts?.researchPapers ?? '—'), label: 'Research Papers', icon: '📄', color: '#a8c5e2' },
              ].map((stat, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                  <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: `${stat.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>{stat.icon}</div>
                  <div>
                    <div style={{ fontFamily: '"Fraunces", serif', fontSize: '22px', fontWeight: 600, color: stat.color }}>{stat.value}</div>
                    <div style={{ fontSize: '12px', color: '#6b7370' }}>{stat.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '24px' }}>
          <div style={{ ...sharedStyles.card }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#fff' }}>Latest Database Updates</h2>
              <span style={{ fontSize: '13px', color: '#6b7370' }}>from the crawlers</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {changes === null && (
                <p style={{ fontSize: '14px', color: '#6b7370', padding: '16px' }}>Loading updates…</p>
              )}
              {changes && changes.length === 0 && (
                <p style={{ fontSize: '14px', color: '#6b7370', padding: '16px' }}>No changes detected in the last 7 days. Updates appear here after each crawl.</p>
              )}
              {(changes || []).map((item, i) => (
                <div key={item.id || i} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px', borderRadius: '12px', background: i === 0 ? 'rgba(125,211,192,0.05)' : 'transparent', transition: 'background 0.2s' }}>
                  <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: `${ENTITY_COLORS[item.entityType] || '#7dd3c0'}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', flexShrink: 0 }}>{ENTITY_ICONS[item.entityType] || '🔔'}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '14px', color: ENTITY_COLORS[item.entityType] || '#7dd3c0', fontWeight: 500 }}>{CHANGE_LABELS[item.changeType] || 'Change'} · {(item.entityType || '').replace(/_/g, ' ')}</span>
                    </div>
                    <p style={{ fontSize: '14px', color: '#a0a8a4', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.entityTitle || item.summary}</p>
                  </div>
                  <span style={{ fontSize: '13px', color: '#4a524e', flexShrink: 0 }}>{timeAgo(item.detectedAt)}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ ...sharedStyles.card }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#fff' }}>Saved Items</h2>
              <span style={{ fontSize: '13px', color: '#6b7370' }}>{savedItems.length} item{savedItems.length === 1 ? '' : 's'}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {savedItems.length === 0 && (
                <div style={{ textAlign: 'center', padding: '32px 16px' }}>
                  <div style={{ fontSize: '36px', marginBottom: '12px' }}>🔖</div>
                  <p style={{ fontSize: '14px', color: '#6b7370', marginBottom: '16px' }}>Nothing saved yet. Save companies, people, and studies as you browse and they'll appear here.</p>
                  <button onClick={() => setCurrentPage('companies')} style={{ ...sharedStyles.buttonOutline, padding: '10px 20px', fontSize: '13px' }}>Browse Companies</button>
                </div>
              )}
              {savedItems.slice(0, 6).map((item) => (
                <div key={item.id} style={{ padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', borderLeft: `3px solid ${SAVE_TYPE_COLORS[item.entityType] || '#7dd3c0'}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 600, color: SAVE_TYPE_COLORS[item.entityType] || '#7dd3c0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{item.kind === 'follow' ? `Following · ${item.entityType}` : item.entityType}</span>
                    <span style={{ fontSize: '11px', color: '#4a524e' }}>{timeAgo(item.createdAt)}</span>
                  </div>
                  <h4 style={{ fontSize: '14px', fontWeight: 500, color: '#fff', lineHeight: 1.4 }}>{item.entityTitle}</h4>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// COMPANIES PAGE
const CompaniesPage = ({ user, setSelectedCompany, setCurrentPage }) => {
  const [activeTab, setActiveTab] = useState('browse');
  const [selectedStage, setSelectedStage] = useState('All');
  const [selectedType, setSelectedType] = useState('All');
  const [selectedSubstance, setSelectedSubstance] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const stages = ['All', 'Public', 'Series C+', 'Series A-B', 'Seed', 'Private', 'Non-Profit'];
  const types = ['All', 'Biotech', 'Healthcare', 'Technology', 'Research', 'Media', 'Services'];
  const substances = ['All', 'Psilocybin', 'MDMA', 'Ketamine', 'LSD', 'Ibogaine', 'Multiple'];

  const apiData = useApiData();
  const { items: saves, remove: removeSave } = useSaves();
  const companies = (apiData?.companies || []).map(normalizeCompany);
  const companyById = new Map(companies.map(c => [String(c.id), c]));
  const savedCompanies = saves.filter(s => s.entityType === 'company' && s.kind === 'save');
  const followedCompanies = saves.filter(s => s.entityType === 'company' && s.kind === 'follow');

  const filteredCompanies = companies.filter(c => 
    (selectedStage === 'All' || c.stage === selectedStage) &&
    (selectedType === 'All' || c.type === selectedType) &&
    (selectedSubstance === 'All' || c.substances.includes(selectedSubstance) || (selectedSubstance === 'Multiple' && c.substances.length > 1)) &&
    (searchQuery === '' || c.name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const viewCompanyProfile = (company) => {
    setSelectedCompany(company);
    setCurrentPage('company-profile');
  };

  return (
    <div style={{ position: 'relative', zIndex: 1, paddingTop: '100px', minHeight: '100vh' }}>
      <div style={{ padding: '40px', maxWidth: '1280px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <NeulyLogo height={32} suffix="companies" />
          </div>
          <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: '42px', fontWeight: 600, color: '#fff', marginBottom: '12px' }}>Industry Companies</h1>
          <p style={{ fontSize: '18px', color: '#a0a8a4', maxWidth: '600px', margin: '0 auto' }}>Discover and track companies advancing natural medicine research and therapies.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '40px' }}>
          {[
            { value: String(companies.length), label: 'Total Companies', color: '#7dd3c0' },
            { value: String(companies.filter(c => c.stage === 'Public').length), label: 'Public Companies', color: '#f0b775' },
            { value: String(new Set(companies.flatMap(c => c.substances)).size), label: 'Substances Covered', color: '#a8c5e2' },
            { value: String(companies.reduce((n, c) => n + c.pipeline.filter(p => /Phase 3/i.test(p.phase)).length, 0)), label: 'Phase 3 Programs', color: '#d4a5c9' }
          ].map((stat, i) => (
            <div key={i} style={{ ...sharedStyles.card, textAlign: 'center' }}>
              <div style={{ fontFamily: '"Fraunces", serif', fontSize: '32px', fontWeight: 600, color: stat.color }}>{stat.value}</div>
              <div style={{ fontSize: '14px', color: '#6b7370' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '32px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          {['browse', 'saved', 'following'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: '12px 24px', background: 'transparent', border: 'none', color: activeTab === tab ? '#7dd3c0' : '#6b7370', fontSize: '14px', fontWeight: 500, cursor: 'pointer', borderBottom: activeTab === tab ? '2px solid #7dd3c0' : '2px solid transparent', marginBottom: '-1px', textTransform: 'capitalize' }}>{tab}</button>
          ))}
        </div>

        {activeTab === 'browse' && (
          <>
            <div style={{ display: 'flex', gap: '16px', marginBottom: '32px', flexWrap: 'wrap', alignItems: 'center' }}>
              <input aria-label="Search companies..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search companies..." style={{ padding: '12px 20px', fontSize: '14px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#fff', outline: 'none', width: '250px' }} />
              <select aria-label="Stage" value={selectedStage} onChange={(e) => setSelectedStage(e.target.value)} style={{ padding: '12px 20px', fontSize: '14px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#fff', outline: 'none', cursor: 'pointer' }}>
                {stages.map(s => <option key={s} value={s} style={{ background: '#1a1f1d' }}>{s === 'All' ? 'All Stages' : s}</option>)}
              </select>
              <select aria-label="Type" value={selectedType} onChange={(e) => setSelectedType(e.target.value)} style={{ padding: '12px 20px', fontSize: '14px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#fff', outline: 'none', cursor: 'pointer' }}>
                {types.map(t => <option key={t} value={t} style={{ background: '#1a1f1d' }}>{t === 'All' ? 'All Types' : t}</option>)}
              </select>
              <select aria-label="Substance" value={selectedSubstance} onChange={(e) => setSelectedSubstance(e.target.value)} style={{ padding: '12px 20px', fontSize: '14px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#fff', outline: 'none', cursor: 'pointer' }}>
                {substances.map(s => <option key={s} value={s} style={{ background: '#1a1f1d' }}>{s === 'All' ? 'All Substances' : s}</option>)}
              </select>
              <span style={{ fontSize: '14px', color: '#6b7370', marginLeft: 'auto' }}>{filteredCompanies.length} companies found</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '24px' }}>
              {filteredCompanies.map(company => (
                <div key={company.id} style={{ ...sharedStyles.card }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', marginBottom: '16px' }}>
                    <div style={{ width: '60px', height: '60px', borderRadius: '14px', background: 'linear-gradient(135deg, rgba(125,211,192,0.15), rgba(168,197,226,0.15))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', flexShrink: 0 }}>{company.logo}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#fff' }}>{company.name}</h3>
                        {company.ticker && <span style={{ fontSize: '12px', color: '#7dd3c0', fontWeight: 600 }}>${company.ticker}</span>}
                      </div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <span style={{ fontSize: '13px', color: '#a0a8a4' }}>{company.type}</span>
                        <span style={{ fontSize: '13px', color: '#6b7370' }}>•</span>
                        <span style={{ fontSize: '13px', color: company.stage === 'Public' ? '#7dd3c0' : '#a0a8a4' }}>{company.stage}</span>
                      </div>
                    </div>
                  </div>
                  
                  <p style={{ fontSize: '14px', color: '#a0a8a4', lineHeight: 1.6, marginBottom: '16px' }}>{company.description.substring(0, 120)}...</p>
                  
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '16px' }}>
                    {company.substances.map((sub, i) => (
                      <span key={i} style={{ padding: '4px 10px', fontSize: '11px', fontWeight: 600, background: `${substanceColors[sub]}20`, color: substanceColors[sub], borderRadius: '4px' }}>{sub}</span>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '24px', marginBottom: '16px', fontSize: '13px' }}>
                    <div><span style={{ color: '#6b7370' }}>HQ:</span> <span style={{ color: '#a0a8a4' }}>{company.hq}</span></div>
                    <div><span style={{ color: '#6b7370' }}>Founded:</span> <span style={{ color: '#a0a8a4' }}>{company.founded}</span></div>
                  </div>

                  <div style={{ display: 'flex', gap: '10px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <button onClick={() => viewCompanyProfile(company)} style={{ ...sharedStyles.button, flex: 1, padding: '10px 20px', fontSize: '14px' }}>View Profile</button>
                    <SaveButton entityType="company" entityId={company.id} entityTitle={company.name} style={{ padding: '10px 20px', fontSize: '14px' }} />
                    <AddToDatasetButton entityType="companies" entityId={company.id} entityTitle={company.name} compact style={{ padding: '10px 14px', fontSize: '13px' }} />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {activeTab === 'saved' && (
          savedCompanies.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 40px' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔖</div>
              <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', marginBottom: '8px' }}>No saved companies</h3>
              <p style={{ fontSize: '15px', color: '#6b7370', marginBottom: '24px' }}>Save companies while browsing to find them again here</p>
              <button onClick={() => setActiveTab('browse')} style={sharedStyles.buttonOutline}>Browse Companies</button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '24px' }}>
              {savedCompanies.map(item => {
                const company = companyById.get(String(item.entityId));
                return (
                  <div key={item.id} style={{ ...sharedStyles.card, display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <div style={{ width: '56px', height: '56px', borderRadius: '14px', background: 'linear-gradient(135deg, rgba(125,211,192,0.15), rgba(168,197,226,0.15))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px' }}>{pickEmoji(item.entityTitle, COMPANY_EMOJIS)}</div>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '17px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>{item.entityTitle}</h3>
                      <span style={{ fontSize: '13px', color: '#6b7370' }}>{company ? `${company.type} • ${company.stage}` : `Saved ${timeAgo(item.createdAt)}`}</span>
                    </div>
                    {company && <button onClick={() => viewCompanyProfile(company)} style={{ ...sharedStyles.buttonOutline, padding: '8px 16px', fontSize: '13px' }}>View</button>}
                    <button onClick={() => removeSave(item.id)} style={{ ...sharedStyles.buttonOutline, padding: '8px 16px', fontSize: '13px', color: '#e57373', borderColor: 'rgba(229,115,115,0.3)' }}>Remove</button>
                  </div>
                );
              })}
            </div>
          )
        )}

        {activeTab === 'following' && (
          followedCompanies.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 40px' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔔</div>
              <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', marginBottom: '8px' }}>Not following any companies</h3>
              <p style={{ fontSize: '15px', color: '#6b7370', marginBottom: '24px' }}>Follow companies to get updates on news and announcements</p>
              <button onClick={() => setActiveTab('browse')} style={sharedStyles.buttonOutline}>Browse Companies</button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '24px' }}>
              {followedCompanies.map(item => {
                const company = companyById.get(String(item.entityId));
                return (
                  <div key={item.id} style={{ ...sharedStyles.card, display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <div style={{ width: '56px', height: '56px', borderRadius: '14px', background: 'linear-gradient(135deg, rgba(125,211,192,0.15), rgba(168,197,226,0.15))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px' }}>{pickEmoji(item.entityTitle, COMPANY_EMOJIS)}</div>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '17px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>{item.entityTitle}</h3>
                      <span style={{ fontSize: '13px', color: '#6b7370' }}>{company ? `${company.type} • ${company.stage}` : `Following since ${timeAgo(item.createdAt)}`}</span>
                    </div>
                    {company && <button onClick={() => viewCompanyProfile(company)} style={{ ...sharedStyles.buttonOutline, padding: '8px 16px', fontSize: '13px' }}>View</button>}
                    <button onClick={() => removeSave(item.id)} style={{ ...sharedStyles.buttonOutline, padding: '8px 16px', fontSize: '13px', color: '#e57373', borderColor: 'rgba(229,115,115,0.3)' }}>Unfollow</button>
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>
    </div>
  );
};

// PEOPLE PAGE
const PeoplePage = ({ user, setSelectedPerson, setCurrentPage }) => {
  const [activeTab, setActiveTab] = useState('browse');
  const [selectedRole, setSelectedRole] = useState('All');
  const [selectedOrg, setSelectedOrg] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const roles = ['All', 'Researcher', 'Executive', 'Clinician', 'Investor', 'Advocate', 'Founder'];

  const apiData = useApiData();
  const { items: saves, remove: removeSave } = useSaves();
  const people = (apiData?.people || []).map(normalizePerson);
  const personById = new Map(people.map(p => [String(p.id), p]));
  const savedPeople = saves.filter(s => s.entityType === 'person' && s.kind === 'save');
  const followedPeople = saves.filter(s => s.entityType === 'person' && s.kind === 'follow');
  // Organization filter options come from the live data
  const orgs = ['All', ...Array.from(new Set(people.map(p => p.org).filter(o => o && o !== '—'))).sort()];

  const filteredPeople = people.filter(p => 
    (selectedRole === 'All' || p.role === selectedRole) &&
    (selectedOrg === 'All' || p.org === selectedOrg) &&
    (searchQuery === '' || p.name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const viewPersonProfile = (person) => {
    setSelectedPerson(person);
    setCurrentPage('person-profile');
  };

  return (
    <div style={{ position: 'relative', zIndex: 1, paddingTop: '100px', minHeight: '100vh' }}>
      <div style={{ padding: '40px', maxWidth: '1280px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <NeulyLogo height={32} suffix="people" />
          </div>
          <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: '42px', fontWeight: 600, color: '#fff', marginBottom: '12px' }}>Industry People</h1>
          <p style={{ fontSize: '18px', color: '#a0a8a4', maxWidth: '600px', margin: '0 auto' }}>Connect with researchers, executives, clinicians, and advocates leading the natural medicine industry.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '40px' }}>
          {[
            { value: String(people.length), label: 'Total Professionals', color: '#7dd3c0' },
            { value: String(people.filter(p => p.role === 'Researcher').length), label: 'Researchers', color: '#a8c5e2' },
            { value: String(people.filter(p => p.role === 'Executive').length), label: 'Executives', color: '#f0b775' },
            { value: String(people.filter(p => p.role === 'Clinician').length), label: 'Clinicians', color: '#d4a5c9' }
          ].map((stat, i) => (
            <div key={i} style={{ ...sharedStyles.card, textAlign: 'center' }}>
              <div style={{ fontFamily: '"Fraunces", serif', fontSize: '32px', fontWeight: 600, color: stat.color }}>{stat.value}</div>
              <div style={{ fontSize: '14px', color: '#6b7370' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '32px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          {['browse', 'saved', 'following'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: '12px 24px', background: 'transparent', border: 'none', color: activeTab === tab ? '#7dd3c0' : '#6b7370', fontSize: '14px', fontWeight: 500, cursor: 'pointer', borderBottom: activeTab === tab ? '2px solid #7dd3c0' : '2px solid transparent', marginBottom: '-1px', textTransform: 'capitalize' }}>{tab}</button>
          ))}
        </div>

        {activeTab === 'browse' && (
          <>
            <div style={{ display: 'flex', gap: '16px', marginBottom: '32px', flexWrap: 'wrap', alignItems: 'center' }}>
              <input aria-label="Search people..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search people..." style={{ padding: '12px 20px', fontSize: '14px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#fff', outline: 'none', width: '250px' }} />
              <select aria-label="Role" value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)} style={{ padding: '12px 20px', fontSize: '14px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#fff', outline: 'none', cursor: 'pointer' }}>
                {roles.map(r => <option key={r} value={r} style={{ background: '#1a1f1d' }}>{r === 'All' ? 'All Roles' : r}</option>)}
              </select>
              <select aria-label="Organization" value={selectedOrg} onChange={(e) => setSelectedOrg(e.target.value)} style={{ padding: '12px 20px', fontSize: '14px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#fff', outline: 'none', cursor: 'pointer' }}>
                {orgs.map(o => <option key={o} value={o} style={{ background: '#1a1f1d' }}>{o === 'All' ? 'All Organizations' : o}</option>)}
              </select>
              <span style={{ fontSize: '14px', color: '#6b7370', marginLeft: 'auto' }}>{filteredPeople.length} people found</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '24px' }}>
              {filteredPeople.map(person => (
                <div key={person.id} style={{ ...sharedStyles.card }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', marginBottom: '16px' }}>
                    <Avatar name={person.name} imageUrl={person.imageUrl} size={64} />
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>{person.name}</h3>
                      <p style={{ fontSize: '14px', color: '#7dd3c0', marginBottom: '2px' }}>{person.title}</p>
                      <p style={{ fontSize: '13px', color: '#6b7370' }}>{person.org} • {person.location}</p>
                    </div>
                  </div>
                  
                  <p style={{ fontSize: '14px', color: '#a0a8a4', lineHeight: 1.6, marginBottom: '16px' }}>{person.bio.substring(0, 120)}...</p>
                  
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '16px' }}>
                    {person.expertise.map((exp, i) => (
                      <span key={i} style={{ padding: '4px 10px', fontSize: '11px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', color: '#a0a8a4' }}>{exp}</span>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '24px', marginBottom: '16px', fontSize: '13px' }}>
                    <div><span style={{ color: '#6b7370' }}>Papers:</span> <span style={{ color: '#7dd3c0' }}>{person.papers}</span></div>
                    <div><span style={{ color: '#6b7370' }}>Citations:</span> <span style={{ color: '#a0a8a4' }}>{person.citations}</span></div>
                  </div>

                  <div style={{ display: 'flex', gap: '10px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <button onClick={() => viewPersonProfile(person)} style={{ ...sharedStyles.button, flex: 1, padding: '10px 20px', fontSize: '14px' }}>View Profile</button>
                    <SaveButton entityType="person" entityId={person.id} entityTitle={person.name} kind="follow" style={{ padding: '10px 20px', fontSize: '14px' }} />
                    <AddToDatasetButton entityType="people" entityId={person.id} entityTitle={person.name} compact style={{ padding: '10px 14px', fontSize: '13px' }} />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {activeTab === 'saved' && (
          savedPeople.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 40px' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔖</div>
              <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', marginBottom: '8px' }}>No saved people</h3>
              <p style={{ fontSize: '15px', color: '#6b7370', marginBottom: '24px' }}>Save profiles while browsing to find them again here</p>
              <button onClick={() => setActiveTab('browse')} style={sharedStyles.buttonOutline}>Browse People</button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '24px' }}>
              {savedPeople.map(item => {
                const person = personById.get(String(item.entityId));
                return (
                  <div key={item.id} style={{ ...sharedStyles.card, display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <Avatar name={person ? person.name : item.entityTitle} imageUrl={person ? person.imageUrl : undefined} size={56} />
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '17px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>{item.entityTitle}</h3>
                      <span style={{ fontSize: '13px', color: '#6b7370' }}>{person ? `${person.role} • ${person.org}` : `Saved ${timeAgo(item.createdAt)}`}</span>
                    </div>
                    {person && <button onClick={() => viewPersonProfile(person)} style={{ ...sharedStyles.buttonOutline, padding: '8px 16px', fontSize: '13px' }}>View</button>}
                    <button onClick={() => removeSave(item.id)} style={{ ...sharedStyles.buttonOutline, padding: '8px 16px', fontSize: '13px', color: '#e57373', borderColor: 'rgba(229,115,115,0.3)' }}>Remove</button>
                  </div>
                );
              })}
            </div>
          )
        )}

        {activeTab === 'following' && (
          followedPeople.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 40px' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>👥</div>
              <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', marginBottom: '8px' }}>Not following anyone</h3>
              <p style={{ fontSize: '15px', color: '#6b7370', marginBottom: '24px' }}>Follow people to get updates on their research and activities</p>
              <button onClick={() => setActiveTab('browse')} style={sharedStyles.buttonOutline}>Browse People</button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '24px' }}>
              {followedPeople.map(item => {
                const person = personById.get(String(item.entityId));
                return (
                  <div key={item.id} style={{ ...sharedStyles.card, display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <Avatar name={person ? person.name : item.entityTitle} imageUrl={person ? person.imageUrl : undefined} size={56} />
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '17px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>{item.entityTitle}</h3>
                      <span style={{ fontSize: '13px', color: '#6b7370' }}>{person ? `${person.role} • ${person.org}` : `Following since ${timeAgo(item.createdAt)}`}</span>
                    </div>
                    {person && <button onClick={() => viewPersonProfile(person)} style={{ ...sharedStyles.buttonOutline, padding: '8px 16px', fontSize: '13px' }}>View</button>}
                    <button onClick={() => removeSave(item.id)} style={{ ...sharedStyles.buttonOutline, padding: '8px 16px', fontSize: '13px', color: '#e57373', borderColor: 'rgba(229,115,115,0.3)' }}>Unfollow</button>
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>
    </div>
  );
};

// COMPANY PROFILE PAGE
const CompanyProfilePage = ({ company, setCurrentPage, setSelectedPerson }) => {
  const [activeTab, setActiveTab] = useState('overview');
  useEffect(() => { if (company) trackView('companies', company.id, company.name); }, [company && company.id]);

  if (!company) {
    setCurrentPage('companies');
    return null;
  }

  const phaseOrder = { 'Pre-Clinical': 0, 'Phase 1': 1, 'Phase 2': 2, 'Phase 2b': 2.5, 'Phase 3': 3, 'FDA Review': 4, 'Approved': 5 };
  const phaseColors = { 'Pre-Clinical': '#6b7370', 'Phase 1': '#a8c5e2', 'Phase 2': '#f0b775', 'Phase 2b': '#f0b775', 'Phase 3': '#7dd3c0', 'FDA Review': '#d4a5c9', 'Approved': '#98d4a0' };
  const statusColors = { 'Active': '#7dd3c0', 'Recruiting': '#f0b775', 'Complete': '#98d4a0', 'Planning': '#a8c5e2' };

  return (
    <div style={{ position: 'relative', zIndex: 1, paddingTop: '100px', minHeight: '100vh' }}>
      <div style={{ padding: '40px', maxWidth: '1280px', margin: '0 auto' }}>
        {/* Back Button */}
        <button onClick={() => setCurrentPage('companies')} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'transparent', border: 'none', color: '#6b7370', fontSize: '14px', cursor: 'pointer', marginBottom: '32px' }}>
          <span style={{ fontSize: '18px' }}>←</span> Back to Companies
        </button>

        {/* Company Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '32px', marginBottom: '48px' }}>
          <div style={{ width: '120px', height: '120px', borderRadius: '28px', background: 'linear-gradient(135deg, rgba(125,211,192,0.2), rgba(168,197,226,0.2))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '56px', flexShrink: 0 }}>{company.logo}</div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '12px' }}>
              <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: '42px', fontWeight: 600, color: '#fff' }}>{company.name}</h1>
              {company.ticker && <span style={{ padding: '6px 14px', fontSize: '15px', fontWeight: 600, background: 'rgba(125,211,192,0.15)', color: '#7dd3c0', borderRadius: '8px' }}>${company.ticker}</span>}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
              <span style={{ fontSize: '16px', color: '#a0a8a4' }}>{company.type}</span>
              <span style={{ color: '#4a524e' }}>•</span>
              <span style={{ fontSize: '16px', color: company.stage === 'Public' ? '#7dd3c0' : '#a0a8a4' }}>{company.stage}</span>
              <span style={{ color: '#4a524e' }}>•</span>
              <span style={{ fontSize: '16px', color: '#6b7370' }}>{company.hq}</span>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {company.substances.map((sub, i) => (
                <span key={i} style={{ padding: '6px 14px', fontSize: '13px', fontWeight: 600, background: `${substanceColors[sub]}20`, color: substanceColors[sub], borderRadius: '6px' }}>{sub}</span>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <SaveButton entityType="company" entityId={company.id} entityTitle={company.name} kind="follow" style={{ padding: '14px 28px' }} />
            <SaveButton entityType="company" entityId={company.id} entityTitle={company.name} style={{ padding: '14px 28px' }} />
            <AddToDatasetButton entityType="companies" entityId={company.id} entityTitle={company.name} style={{ padding: '14px 20px' }} />
          </div>
        </div>

        <CompanyLiveStrip company={company} />

        {/* Stats Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '20px', marginBottom: '40px' }}>
          {[
            { label: 'Founded', value: company.founded, color: '#fff' },
            { label: 'Headquarters', value: company.hq, color: '#fff' },
            { label: 'Employees', value: company.employees, color: '#fff' },
            { label: 'Total Funding', value: company.funding, color: '#7dd3c0' },
            { label: 'Focus Area', value: company.focus, color: '#f0b775' }
          ].map((stat, i) => (
            <div key={i} style={{ ...sharedStyles.card, textAlign: 'center' }}>
              <div style={{ fontSize: '12px', color: '#6b7370', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{stat.label}</div>
              <div style={{ fontSize: '18px', fontWeight: 600, color: stat.color }}>{stat.value}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '32px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          {['overview', 'pipeline', 'news', 'team'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: '12px 24px', background: 'transparent', border: 'none', color: activeTab === tab ? '#7dd3c0' : '#6b7370', fontSize: '14px', fontWeight: 500, cursor: 'pointer', borderBottom: activeTab === tab ? '2px solid #7dd3c0' : '2px solid transparent', marginBottom: '-1px', textTransform: 'capitalize' }}>{tab}</button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }}>
            <div>
              <div style={{ ...sharedStyles.card, marginBottom: '24px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#fff', marginBottom: '16px' }}>About</h3>
                <p style={{ fontSize: '15px', color: '#a0a8a4', lineHeight: 1.8 }}>{company.description}</p>
              </div>
              {company.pipeline && company.pipeline.length > 0 && (
                <div style={{ ...sharedStyles.card }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#fff' }}>Pipeline Overview</h3>
                    <button onClick={() => setActiveTab('pipeline')} style={{ background: 'transparent', border: 'none', color: '#7dd3c0', fontSize: '14px', cursor: 'pointer' }}>View All →</button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {company.pipeline.slice(0, 3).map((item, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                            <span style={{ fontSize: '15px', fontWeight: 600, color: '#fff' }}>{item.name}</span>
                            <span style={{ padding: '3px 8px', fontSize: '11px', fontWeight: 600, background: `${phaseColors[item.phase]}20`, color: phaseColors[item.phase], borderRadius: '4px' }}>{item.phase}</span>
                          </div>
                          <span style={{ fontSize: '13px', color: '#6b7370' }}>{item.indication}</span>
                        </div>
                        <span style={{ padding: '4px 10px', fontSize: '11px', fontWeight: 600, background: `${statusColors[item.status]}15`, color: statusColors[item.status], borderRadius: '4px' }}>{item.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div>
              <div style={{ ...sharedStyles.card, marginBottom: '24px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#fff', marginBottom: '16px' }}>Company Info</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {[
                    { label: 'Website', value: company.website, link: true },
                    { label: 'Founded', value: company.founded },
                    { label: 'Employees', value: company.employees },
                    { label: 'Focus', value: company.focus }
                  ].map((item, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: i < 3 ? '16px' : 0, borderBottom: i < 3 ? '1px solid rgba(255,255,255,0.06)' : 'none' }}>
                      <span style={{ fontSize: '14px', color: '#6b7370' }}>{item.label}</span>
                      {item.link && item.value && item.value !== '—'
                        ? <a href={`https://${item.value}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: '14px', color: '#7dd3c0', fontWeight: 500, textDecoration: 'none' }}>{item.value} ↗</a>
                        : <span style={{ fontSize: '14px', color: '#e8ebe9', fontWeight: 500 }}>{item.value}</span>}
                    </div>
                  ))}
                </div>
              </div>
              {company.news && company.news.length > 0 && (
                <div style={{ ...sharedStyles.card }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#fff' }}>Recent News</h3>
                    <button onClick={() => setActiveTab('news')} style={{ background: 'transparent', border: 'none', color: '#7dd3c0', fontSize: '14px', cursor: 'pointer' }}>View All →</button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {company.news.slice(0, 2).map((item, i) => (
                      <div key={i} style={{ padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: '10px' }}>
                        <div style={{ fontSize: '14px', color: '#e8ebe9', marginBottom: '6px', lineHeight: 1.4 }}>{item.title}</div>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <span style={{ fontSize: '12px', color: '#6b7370' }}>{item.date}</span>
                          <span style={{ padding: '2px 6px', fontSize: '10px', fontWeight: 600, background: 'rgba(125,211,192,0.1)', color: '#7dd3c0', borderRadius: '3px' }}>{item.type}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'pipeline' && (
          <div style={{ ...sharedStyles.card }}>
            <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', marginBottom: '24px' }}>Development Pipeline</h3>
            {company.pipeline && company.pipeline.length > 0 ? (
              <>
                {/* Pipeline Progress Visualization */}
                <div style={{ marginBottom: '40px', padding: '24px', background: 'rgba(255,255,255,0.02)', borderRadius: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
                    {['Pre-Clinical', 'Phase 1', 'Phase 2', 'Phase 3', 'FDA Review', 'Approved'].map((phase, i) => (
                      <div key={i} style={{ textAlign: 'center', flex: 1 }}>
                        <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', marginBottom: '8px', position: 'relative' }}>
                          <div style={{ position: 'absolute', top: 0, left: 0, height: '100%', background: `linear-gradient(90deg, ${phaseColors[phase]}, ${phaseColors[phase]}80)`, borderRadius: '4px', width: company.pipeline.some(p => (phaseOrder[p.phase] || 0) >= i) ? '100%' : '0%' }} />
                        </div>
                        <span style={{ fontSize: '11px', color: '#6b7370' }}>{phase}</span>
                      </div>
                    ))}
                  </div>
                </div>
                {/* Pipeline Items */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {company.pipeline.map((item, i) => (
                    <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 120px 120px 100px', gap: '20px', padding: '20px', background: 'rgba(255,255,255,0.02)', borderRadius: '14px', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontSize: '16px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>{item.name}</div>
                        <div style={{ fontSize: '13px', color: '#6b7370' }}>Drug Candidate</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '14px', color: '#e8ebe9', marginBottom: '4px' }}>{item.indication}</div>
                        <div style={{ fontSize: '13px', color: '#6b7370' }}>Indication</div>
                      </div>
                      <span style={{ padding: '6px 12px', fontSize: '12px', fontWeight: 600, background: `${phaseColors[item.phase]}20`, color: phaseColors[item.phase], borderRadius: '6px', textAlign: 'center' }}>{item.phase}</span>
                      <span style={{ padding: '6px 12px', fontSize: '12px', fontWeight: 600, background: `${statusColors[item.status]}15`, color: statusColors[item.status], borderRadius: '6px', textAlign: 'center' }}>{item.status}</span>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '13px', color: '#e8ebe9' }}>{item.expectedCompletion}</div>
                        <div style={{ fontSize: '11px', color: '#6b7370' }}>Expected</div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '60px 40px' }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>🧪</div>
                <h4 style={{ fontSize: '18px', fontWeight: 600, color: '#fff', marginBottom: '8px' }}>No Pipeline Data</h4>
                <p style={{ fontSize: '14px', color: '#6b7370' }}>This company hasn't disclosed their development pipeline.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'news' && (
          <div style={{ ...sharedStyles.card }}>
            <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', marginBottom: '24px' }}>News & Updates</h3>
            {company.news && company.news.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {company.news.map((item, i) => (
                  <div key={i} style={{ display: 'flex', gap: '20px', padding: '20px', background: 'rgba(255,255,255,0.02)', borderRadius: '14px', alignItems: 'flex-start' }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(125,211,192,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', flexShrink: 0 }}>📰</div>
                    <div style={{ flex: 1 }}>
                      <h4 style={{ fontSize: '16px', fontWeight: 600, color: '#fff', marginBottom: '8px', lineHeight: 1.4 }}>{item.title}</h4>
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        <span style={{ fontSize: '13px', color: '#6b7370' }}>{item.date}</span>
                        <span style={{ padding: '3px 8px', fontSize: '11px', fontWeight: 600, background: item.type === 'Clinical' ? 'rgba(125,211,192,0.1)' : item.type === 'Regulatory' ? 'rgba(212,165,201,0.1)' : 'rgba(240,183,117,0.1)', color: item.type === 'Clinical' ? '#7dd3c0' : item.type === 'Regulatory' ? '#d4a5c9' : '#f0b775', borderRadius: '4px' }}>{item.type}</span>
                      </div>
                    </div>
                    {item.url && <button onClick={() => openExternal(item.url)} style={{ background: 'transparent', border: 'none', color: '#7dd3c0', fontSize: '14px', cursor: 'pointer' }}>Read →</button>}
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '60px 40px' }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>📰</div>
                <h4 style={{ fontSize: '18px', fontWeight: 600, color: '#fff', marginBottom: '8px' }}>No News Available</h4>
                <p style={{ fontSize: '14px', color: '#6b7370' }}>No recent news or updates for this company.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'team' && (
          <div style={{ ...sharedStyles.card }}>
            <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', marginBottom: '24px' }}>Leadership Team</h3>
            {company.team && company.team.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                {company.team.map((member, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '20px', background: 'rgba(255,255,255,0.02)', borderRadius: '14px', cursor: 'pointer' }}>
                    <Avatar name={member.name} imageUrl={member.imageUrl} size={56} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '16px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>{member.name}</div>
                      <div style={{ fontSize: '13px', color: '#7dd3c0' }}>{member.role}</div>
                      {member.source && <div style={{ fontSize: '11px', color: '#6b7370', marginTop: '2px' }}>via {member.source}</div>}
                    </div>
                    <span style={{ color: '#6b7370', fontSize: '18px' }}>→</span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '60px 40px' }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>👥</div>
                <h4 style={{ fontSize: '18px', fontWeight: 600, color: '#fff', marginBottom: '8px' }}>No leadership on file yet</h4>
                <p style={{ fontSize: '14px', color: '#6b7370' }}>Officers and directors are sourced from SEC ownership and Form D filings. Private companies without filings show here once we can verify their team.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// PERSON PROFILE PAGE
const PersonProfilePage = ({ person, setCurrentPage, setSelectedCompany }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const apiData = useApiData();
  useEffect(() => { if (person) trackView('people', person.id, person.name); }, [person && person.id]);

  if (!person) {
    setCurrentPage('people');
    return null;
  }

  // Live publications: papers in the database whose author list matches
  // this person's surname. Heuristic, but every result is a real paper.
  const nameParts = person.name.replace(/,.*$/, '').split(/\s+/)
    .filter(w => w.length > 2 && !/^(dr|prof|professor|phd|md|jr|sr)\.?$/i.test(w));
  const lastName = (nameParts[nameParts.length - 1] || '').toLowerCase();
  const publications = lastName
    ? (apiData?.researchPapers || [])
        .filter(p => (p.authors || []).some(a => (a.name || '').toLowerCase().includes(lastName)))
        .sort((a, b) => (b.year || 0) - (a.year || 0))
        .slice(0, 10)
        .map(p => ({ title: p.title, journal: p.journal || (p.isPreprint ? 'Preprint' : '—'), year: p.year || '—', citations: p.citationCount || 0, url: p.url }))
    : [];

  return (
    <div style={{ position: 'relative', zIndex: 1, paddingTop: '100px', minHeight: '100vh' }}>
      <div style={{ padding: '40px', maxWidth: '1280px', margin: '0 auto' }}>
        {/* Back Button */}
        <button onClick={() => setCurrentPage('people')} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'transparent', border: 'none', color: '#6b7370', fontSize: '14px', cursor: 'pointer', marginBottom: '32px' }}>
          <span style={{ fontSize: '18px' }}>←</span> Back to People
        </button>

        {/* Person Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '32px', marginBottom: '48px' }}>
          <Avatar name={person.name} imageUrl={person.imageUrl} size={140} />
          <div style={{ flex: 1 }}>
            <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: '42px', fontWeight: 600, color: '#fff', marginBottom: '8px' }}>{person.name}</h1>
            <div style={{ fontSize: '18px', color: '#7dd3c0', marginBottom: '8px' }}>{person.title}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
              <span style={{ fontSize: '16px', color: '#a0a8a4' }}>{person.org}</span>
              <span style={{ color: '#4a524e' }}>•</span>
              <span style={{ fontSize: '16px', color: '#6b7370' }}>{person.location}</span>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {person.expertise.map((exp, i) => (
                <span key={i} style={{ padding: '6px 14px', fontSize: '13px', fontWeight: 600, background: 'rgba(125,211,192,0.1)', border: '1px solid rgba(125,211,192,0.3)', color: '#7dd3c0', borderRadius: '6px' }}>{exp}</span>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <SaveButton entityType="person" entityId={person.id} entityTitle={person.name} kind="follow" style={{ padding: '14px 28px' }} />
            <SaveButton entityType="person" entityId={person.id} entityTitle={person.name} style={{ padding: '14px 28px' }} />
            <AddToDatasetButton entityType="people" entityId={person.id} entityTitle={person.name} style={{ padding: '14px 20px' }} />
          </div>
        </div>

        {/* Stats Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '40px' }}>
          {[
            { label: 'Publications', value: person.papers, color: '#7dd3c0' },
            { label: 'Citations', value: person.citations, color: '#f0b775' },
            { label: 'Organization', value: person.org, color: '#fff' },
            { label: 'Location', value: person.location, color: '#fff' }
          ].map((stat, i) => (
            <div key={i} style={{ ...sharedStyles.card, textAlign: 'center' }}>
              <div style={{ fontSize: '12px', color: '#6b7370', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{stat.label}</div>
              <div style={{ fontSize: '22px', fontWeight: 600, color: stat.color }}>{stat.value}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '32px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          {['overview', 'publications', 'affiliations'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: '12px 24px', background: 'transparent', border: 'none', color: activeTab === tab ? '#7dd3c0' : '#6b7370', fontSize: '14px', fontWeight: 500, cursor: 'pointer', borderBottom: activeTab === tab ? '2px solid #7dd3c0' : '2px solid transparent', marginBottom: '-1px', textTransform: 'capitalize' }}>{tab}</button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }}>
            <div>
              <div style={{ ...sharedStyles.card, marginBottom: '24px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#fff', marginBottom: '16px' }}>Biography</h3>
                <p style={{ fontSize: '15px', color: '#a0a8a4', lineHeight: 1.8 }}>{person.bio}</p>
              </div>
              <div style={{ ...sharedStyles.card }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#fff' }}>Recent Publications</h3>
                  <button onClick={() => setActiveTab('publications')} style={{ background: 'transparent', border: 'none', color: '#7dd3c0', fontSize: '14px', cursor: 'pointer' }}>View All →</button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {publications.length === 0 && (
                    <p style={{ fontSize: '14px', color: '#6b7370', padding: '8px 0' }}>No publications indexed for this person yet — the PubMed crawler links papers by author name as it runs.</p>
                  )}
                  {publications.slice(0, 2).map((pub, i) => (
                    <div key={i} style={{ padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                      <div style={{ fontSize: '15px', fontWeight: 500, color: '#e8ebe9', marginBottom: '8px', lineHeight: 1.4 }}>{pub.title}</div>
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', fontSize: '13px' }}>
                        <span style={{ color: '#7dd3c0' }}>{pub.journal}</span>
                        <span style={{ color: '#6b7370' }}>{pub.year}</span>
                        {pub.citations > 0 && <span style={{ color: '#f0b775' }}>{pub.citations} citations</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <div style={{ ...sharedStyles.card, marginBottom: '24px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#fff', marginBottom: '16px' }}>Expertise</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {person.expertise.map((exp, i) => (
                    <div key={i} style={{ padding: '12px 16px', background: 'rgba(125,211,192,0.08)', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#7dd3c0' }} />
                      <span style={{ fontSize: '14px', color: '#e8ebe9' }}>{exp}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ ...sharedStyles.card }}>
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#fff', marginBottom: '16px' }}>Current Affiliation</h3>
                <div style={{ padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                  <div style={{ fontSize: '16px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>{person.org}</div>
                  <div style={{ fontSize: '14px', color: '#7dd3c0', marginBottom: '8px' }}>{person.title}</div>
                  <div style={{ fontSize: '13px', color: '#6b7370' }}>{person.location}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'publications' && (
          <div style={{ ...sharedStyles.card }}>
            <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', marginBottom: '24px' }}>Publications in the Neuly Database</h3>
            {publications.length === 0 && (
              <p style={{ fontSize: '14px', color: '#6b7370' }}>No publications indexed for this person yet — the PubMed crawler links papers by author name as it runs.</p>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {publications.map((pub, i) => (
                <div key={i} style={{ display: 'flex', gap: '20px', padding: '20px', background: 'rgba(255,255,255,0.02)', borderRadius: '14px', alignItems: 'flex-start' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(125,211,192,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', flexShrink: 0 }}>📄</div>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ fontSize: '16px', fontWeight: 600, color: '#fff', marginBottom: '8px', lineHeight: 1.4 }}>{pub.title}</h4>
                    <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                      <span style={{ fontSize: '14px', color: '#7dd3c0' }}>{pub.journal}</span>
                      <span style={{ fontSize: '13px', color: '#6b7370' }}>{pub.year}</span>
                      {pub.citations > 0 && <span style={{ padding: '3px 8px', fontSize: '11px', fontWeight: 600, background: 'rgba(240,183,117,0.1)', color: '#f0b775', borderRadius: '4px' }}>{pub.citations} citations</span>}
                    </div>
                  </div>
                  {pub.url && <button onClick={() => openExternal(pub.url)} style={{ background: 'transparent', border: 'none', color: '#7dd3c0', fontSize: '14px', cursor: 'pointer' }}>View →</button>}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'affiliations' && (
          <div style={{ ...sharedStyles.card }}>
            <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', marginBottom: '24px' }}>Affiliations & Experience</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', gap: '20px', padding: '20px', background: 'rgba(125,211,192,0.05)', borderRadius: '14px', alignItems: 'flex-start', borderLeft: '3px solid #7dd3c0' }}>
                <div style={{ width: '56px', height: '56px', borderRadius: '14px', background: 'linear-gradient(135deg, rgba(125,211,192,0.2), rgba(168,197,226,0.2))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', flexShrink: 0 }}>🏛️</div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                    <span style={{ fontSize: '16px', fontWeight: 600, color: '#fff' }}>{person.org}</span>
                    <span style={{ padding: '3px 8px', fontSize: '11px', fontWeight: 600, background: 'rgba(125,211,192,0.15)', color: '#7dd3c0', borderRadius: '4px' }}>Current</span>
                  </div>
                  <div style={{ fontSize: '14px', color: '#7dd3c0', marginBottom: '4px' }}>{person.title}</div>
                  <div style={{ fontSize: '13px', color: '#6b7370' }}>{person.location}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// RESEARCH AGENT PAGE — keyword search over the live papers and
// clinical trials already loaded from the API. Every answer is built
// from real records; agents and query history persist in localStorage.
const AGENTS_STORAGE_KEY = 'neuly_research_agents';
const HISTORY_STORAGE_KEY = 'neuly_research_history';
const loadLocal = (key) => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } };
const saveLocal = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ } };

const SEARCH_STOPWORDS = new Set(['the', 'a', 'an', 'of', 'for', 'on', 'in', 'and', 'or', 'to', 'with', 'what', 'are', 'is', 'was', 'were', 'about', 'latest', 'findings', 'finding', 'does', 'say', 'says', 'how', 'can', 'you', 'tell', 'show', 'compare', 'between', 'effect', 'effects', 'research', 'study', 'studies', 'paper', 'papers']);
const searchTokens = (text) => (text || '').toLowerCase().split(/[^a-z0-9-]+/).filter(w => w.length > 2 && !SEARCH_STOPWORDS.has(w));

const rankRecords = (query, records, fields) => {
  const terms = searchTokens(query);
  if (terms.length === 0) return [];
  return records
    .map(record => {
      const haystack = fields
        .map(f => { const v = record[f]; return Array.isArray(v) ? v.join(' ') : (v || ''); })
        .join(' ').toLowerCase();
      const score = terms.reduce((s, t) => s + (haystack.includes(t) ? 1 : 0), 0);
      return { record, score };
    })
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score || (b.record.citationCount || 0) - (a.record.citationCount || 0))
    .map(x => x.record);
};

const ResearchAgentPage = ({ user }) => {
  const apiData = useApiData();
  const papers = apiData?.researchPapers || [];
  const trials = apiData?.clinicalTrials || [];
  const paperCount = apiData?.stats?.counts?.researchPapers ?? papers.length;
  const studyCount = apiData?.stats?.counts?.clinicalTrials ?? trials.length;
  const journalCount = new Set(papers.map(p => p.journal).filter(Boolean)).size;
  const citationTotal = papers.reduce((sum, p) => sum + (p.citationCount || 0), 0);
  const fmtK = (n) => n >= 1000 ? `${Math.round(n / 1000)}K` : String(n);
  const [activeTab, setActiveTab] = useState('chat');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showCreateAgent, setShowCreateAgent] = useState(false);
  const [agentConfig, setAgentConfig] = useState({ name: 'Research Agent', focus: 'All Research', style: 'detailed', includeCitations: true, includeAbstracts: true });
  const [myAgents, setMyAgents] = useState(() => loadLocal(AGENTS_STORAGE_KEY));
  const [queryHistory, setQueryHistory] = useState(() => loadLocal(HISTORY_STORAGE_KEY));
  const messagesEndRef = useRef(null);

  const suggestedQuestions = [
    'Psilocybin for treatment-resistant depression',
    'MDMA-assisted therapy for PTSD',
    'Ketamine and rapid-acting antidepressants',
    'Psychedelics and neuroplasticity',
    'Microdosing outcomes',
    'Ayahuasca clinical research'
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const generateResponse = (query) => {
    const focus = agentConfig.focus;
    const scopedPapers = focus === 'All Research' ? papers : papers.filter(p => (p.substances || []).includes(focus));
    const scopedTrials = focus === 'All Research' ? trials : trials.filter(t => (t.substances || []).includes(focus));

    const paperHits = rankRecords(query, scopedPapers, ['title', 'abstract', 'journal', 'substances']);
    const trialHits = rankRecords(query, scopedTrials, ['title', 'briefSummary', 'substances']);

    const topN = agentConfig.style === 'concise' ? 3 : 5;
    const sources = paperHits.slice(0, topN).map(p => ({
      title: p.title,
      authors: (p.authors || []).slice(0, 3).map(a => a.name).join(', ') + ((p.authors || []).length > 3 ? ' et al.' : ''),
      journal: p.journal || (p.isPreprint ? 'Preprint' : 'Journal not listed'),
      year: p.year || '—',
      citations: p.citationCount || 0,
      substance: (p.substances || [])[0] || 'Multiple',
      abstract: p.abstract,
      url: p.url
    }));

    const scopeNote = focus === 'All Research' ? '' : ` (focus: ${focus})`;
    const lines = [];
    if (paperHits.length === 0 && trialHits.length === 0) {
      lines.push(`I searched the live Neuly database${scopeNote} — ${scopedPapers.length.toLocaleString()} papers and ${scopedTrials.length.toLocaleString()} clinical studies — and didn't find records matching “${query}”.`);
      lines.push('');
      lines.push('Try different keywords (substance names, conditions, or authors), or broaden the agent focus in the sidebar.');
    } else {
      lines.push(`I searched the live Neuly database${scopeNote} for “${query}” and found ${paperHits.length.toLocaleString()} matching paper${paperHits.length === 1 ? '' : 's'} and ${trialHits.length.toLocaleString()} matching clinical stud${trialHits.length === 1 ? 'y' : 'ies'}.`);
      if (sources.length > 0) {
        lines.push('');
        lines.push(`**Top papers:**`);
        sources.forEach(s => {
          lines.push(`• ${s.title} — ${s.journal}, ${s.year}${agentConfig.includeCitations && s.citations ? ` (${s.citations} citations)` : ''}`);
          if (agentConfig.includeAbstracts && agentConfig.style !== 'concise' && s.abstract) {
            lines.push(`  ${s.abstract.slice(0, 220)}${s.abstract.length > 220 ? '…' : ''}`);
          }
        });
      }
      if (trialHits.length > 0) {
        lines.push('');
        lines.push('**Related clinical studies:**');
        trialHits.slice(0, 3).forEach(t => {
          lines.push(`• ${t.title}${t.phase ? ` — ${t.phase}` : ''}${t.status ? `, ${t.status}` : ''}`);
        });
      }
      lines.push('');
      lines.push('Full source details below — open any paper to read the original.');
    }

    return { text: lines.join('\n'), sources: agentConfig.includeCitations ? sources : [], results: paperHits.length + trialHits.length };
  };

  const handleSend = () => {
    if (!input.trim() || isTyping) return;

    const query = input.trim();
    setMessages(prev => [...prev, { role: 'user', content: query }]);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const response = generateResponse(query);
      setMessages(prev => [...prev, { role: 'agent', content: response.text, sources: response.sources }]);
      setIsTyping(false);
      setQueryHistory(prev => {
        const next = [{ query, time: new Date().toISOString(), results: response.results }, ...prev].slice(0, 25);
        saveLocal(HISTORY_STORAGE_KEY, next);
        return next;
      });
    }, 600);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Create Agent Modal
  const CreateAgentModal = () => (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: '40px' }}>
      <div style={{ background: 'linear-gradient(180deg, #1a1f1d 0%, #141918 100%)', borderRadius: '24px', padding: '32px', width: '500px', maxWidth: '100%', animation: 'slideUp 0.3s' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
          <h2 style={{ fontFamily: '"Fraunces", serif', fontSize: '24px', fontWeight: 600, color: '#fff' }}>Create Research Agent</h2>
          <button onClick={() => setShowCreateAgent(false)} style={{ background: 'transparent', border: 'none', color: '#6b7370', fontSize: '24px', cursor: 'pointer' }}>×</button>
        </div>
        
        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', fontSize: '14px', color: '#a0a8a4', marginBottom: '8px' }}>Agent Name</label>
          <input aria-label="e.g., Depression Research" 
            type="text" 
            value={agentConfig.name} 
            onChange={(e) => setAgentConfig(prev => ({ ...prev, name: e.target.value }))}
            placeholder="e.g., Depression Research"
            style={{ width: '100%', padding: '14px 18px', fontSize: '15px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff', outline: 'none' }}
          />
        </div>

        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', fontSize: '14px', color: '#a0a8a4', marginBottom: '8px' }}>Research Focus</label>
          <select 
            aria-label="Research focus"
            value={agentConfig.focus} 
            onChange={(e) => setAgentConfig(prev => ({ ...prev, focus: e.target.value }))}
            style={{ width: '100%', padding: '14px 18px', fontSize: '15px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff', outline: 'none', cursor: 'pointer' }}
          >
            {['All Research', 'Psilocybin', 'MDMA', 'Ketamine', 'LSD', 'Ayahuasca', 'Cannabis'].map(opt => (
              <option key={opt} value={opt} style={{ background: '#1a1f1d' }}>{opt}</option>
            ))}
          </select>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', fontSize: '14px', color: '#a0a8a4', marginBottom: '8px' }}>Response Style</label>
          <div style={{ display: 'flex', gap: '12px' }}>
            {['concise', 'detailed', 'academic'].map(style => (
              <button 
                key={style}
                onClick={() => setAgentConfig(prev => ({ ...prev, style }))}
                style={{ 
                  flex: 1, padding: '12px', fontSize: '14px', fontWeight: 500, textTransform: 'capitalize',
                  background: agentConfig.style === style ? 'rgba(125,211,192,0.15)' : 'rgba(255,255,255,0.05)',
                  border: `1px solid ${agentConfig.style === style ? 'rgba(125,211,192,0.4)' : 'rgba(255,255,255,0.1)'}`,
                  borderRadius: '10px', color: agentConfig.style === style ? '#7dd3c0' : '#a0a8a4', cursor: 'pointer'
                }}
              >{style}</button>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: '32px' }}>
          <label style={{ display: 'block', fontSize: '14px', color: '#a0a8a4', marginBottom: '12px' }}>Options</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[
              { key: 'includeCitations', label: 'Include source citations' },
              { key: 'includeAbstracts', label: 'Show paper abstracts' }
            ].map(opt => (
              <label key={opt.key} style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                <input type="checkbox" checked={agentConfig[opt.key]} onChange={() => setAgentConfig(prev => ({ ...prev, [opt.key]: !prev[opt.key] }))} style={{ width: '20px', height: '20px', accentColor: '#7dd3c0' }} />
                <span style={{ fontSize: '14px', color: '#e8ebe9' }}>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button onClick={() => setShowCreateAgent(false)} style={{ ...sharedStyles.buttonOutline, flex: 1 }}>Cancel</button>
          <button onClick={() => {
            const agent = { id: String(Date.now()), name: agentConfig.name || 'Research Agent', focus: agentConfig.focus, style: agentConfig.style, includeCitations: agentConfig.includeCitations, includeAbstracts: agentConfig.includeAbstracts, createdAt: new Date().toISOString() };
            setMyAgents(prev => { const next = [agent, ...prev].slice(0, 20); saveLocal(AGENTS_STORAGE_KEY, next); return next; });
            setShowCreateAgent(false);
          }} style={{ ...sharedStyles.button, flex: 1 }}>Create Agent</button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ position: 'relative', zIndex: 1, paddingTop: '100px', minHeight: '100vh', display: 'flex' }}>
      {/* Sidebar */}
      <div style={{ width: '280px', borderRight: '1px solid rgba(255,255,255,0.06)', padding: '32px 24px', flexShrink: 0, height: 'calc(100vh - 100px)', overflowY: 'auto', position: 'sticky', top: '100px' }}>
        {/* Agent Info */}
        <div style={{ marginBottom: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'rgba(125,211,192,0.15)', border: '1px solid rgba(125,211,192,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px' }}>🧠</div>
            <div>
              <div style={{ fontSize: '16px', fontWeight: 600, color: '#fff' }}>{agentConfig.name}</div>
              <div style={{ fontSize: '12px', color: '#7dd3c0', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#7dd3c0' }} />
                Online
              </div>
            </div>
          </div>
          <div style={{ fontSize: '13px', color: '#6b7370', marginBottom: '8px' }}>
            Focus: <span style={{ color: '#a0a8a4' }}>{agentConfig.focus}</span>
          </div>
          <div style={{ fontSize: '13px', color: '#6b7370' }}>
            Style: <span style={{ color: '#a0a8a4', textTransform: 'capitalize' }}>{agentConfig.style}</span>
          </div>
          <button onClick={() => setShowCreateAgent(true)} style={{ width: '100%', marginTop: '16px', padding: '10px', fontSize: '13px', fontWeight: 500, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#7dd3c0', cursor: 'pointer' }}>
            ⚙️ Configure Agent
          </button>
        </div>

        {/* Database Stats */}
        <div style={{ marginBottom: '32px' }}>
          <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7370', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '16px' }}>Database Stats</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {[
              { value: paperCount.toLocaleString(), label: 'Papers' },
              { value: String(journalCount), label: 'Journals' },
              { value: studyCount.toLocaleString(), label: 'Studies' },
              { value: fmtK(citationTotal), label: 'Citations' }
            ].map((stat, i) => (
              <div key={i} style={{ padding: '14px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', textAlign: 'center' }}>
                <div style={{ fontSize: '18px', fontWeight: 600, color: '#7dd3c0' }}>{stat.value}</div>
                <div style={{ fontSize: '11px', color: '#6b7370' }}>{stat.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Filters */}
        <div>
          <div style={{ fontSize: '11px', fontWeight: 600, color: '#6b7370', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '16px' }}>Quick Filters</div>
          {['Psilocybin', 'MDMA', 'Ketamine', 'LSD', 'Ayahuasca'].map(substance => (
            <div key={substance} {...pressable(() => { setActiveTab('chat'); setInput(`${substance} clinical research`); })} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: substanceColors[substance] || '#7dd3c0' }} />
              <span style={{ fontSize: '13px', color: '#a0a8a4' }}>{substance}</span>
              <span style={{ fontSize: '11px', color: '#6b7370', marginLeft: 'auto' }}>{papers.filter(p => (p.substances || []).includes(substance)).length}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: 'calc(100vh - 100px)' }}>
        {/* Tabs */}
        <div style={{ display: 'flex', gap: '8px', padding: '20px 40px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          {['chat', 'my agents', 'history'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: '10px 20px', background: activeTab === tab ? 'rgba(125,211,192,0.15)' : 'transparent', border: activeTab === tab ? '1px solid rgba(125,211,192,0.3)' : '1px solid transparent', borderRadius: '10px', color: activeTab === tab ? '#7dd3c0' : '#6b7370', fontSize: '14px', fontWeight: 500, cursor: 'pointer', textTransform: 'capitalize' }}>{tab}</button>
          ))}
          <button onClick={() => setShowCreateAgent(true)} style={{ marginLeft: 'auto', padding: '10px 20px', background: '#7dd3c0', border: 'none', borderRadius: '10px', color: '#0a0f0d', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}>+ New Agent</button>
        </div>

        {activeTab === 'chat' && (
          <>
            {/* Chat Area */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '32px 40px' }}>
              {messages.length === 0 ? (
                <div style={{ maxWidth: '700px', margin: '0 auto', textAlign: 'center' }}>
                  <div style={{ width: '80px', height: '80px', borderRadius: '24px', background: 'rgba(125,211,192,0.15)', border: '1px solid rgba(125,211,192,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '36px', margin: '0 auto 24px' }}>🧠</div>
                  <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: '32px', fontWeight: 600, color: '#fff', marginBottom: '12px' }}>Research Agent</h1>
                  <p style={{ fontSize: '16px', color: '#6b7370', maxWidth: '500px', margin: '0 auto 40px' }}>
                    Ask me anything about natural medicine research. I have access to {paperCount.toLocaleString()} papers and {studyCount.toLocaleString()} clinical studies.
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center' }}>
                    {suggestedQuestions.map((q, i) => (
                      <button key={i} onClick={() => setInput(q)} style={{ padding: '12px 18px', fontSize: '13px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '20px', color: '#a0a8a4', cursor: 'pointer', transition: 'all 0.2s' }}>{q}</button>
                    ))}
                  </div>
                </div>
              ) : (
                <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                  {messages.map((msg, i) => (
                    <div key={i} style={{ marginBottom: '32px', display: 'flex', gap: '16px', flexDirection: msg.role === 'user' ? 'row-reverse' : 'row' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: msg.role === 'user' ? 'linear-gradient(135deg, #7dd3c0, #a8c5e2)' : 'rgba(125,211,192,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: msg.role === 'user' ? '16px' : '20px', flexShrink: 0 }}>
                        {msg.role === 'user' ? (user?.name?.charAt(0) || 'U') : '🧠'}
                      </div>
                      <div style={{ flex: 1, maxWidth: msg.role === 'user' ? '70%' : '100%' }}>
                        <div style={{ padding: '16px 20px', background: msg.role === 'user' ? 'rgba(125,211,192,0.15)' : 'rgba(255,255,255,0.03)', borderRadius: msg.role === 'user' ? '20px 20px 4px 20px' : '20px 20px 20px 4px', border: `1px solid ${msg.role === 'user' ? 'rgba(125,211,192,0.3)' : 'rgba(255,255,255,0.06)'}` }}>
                          <div style={{ fontSize: '15px', color: '#e8ebe9', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                        </div>
                        {msg.sources && msg.sources.length > 0 && (
                          <div style={{ marginTop: '16px' }}>
                            <div style={{ fontSize: '12px', color: '#6b7370', marginBottom: '10px', fontWeight: 500 }}>Sources ({msg.sources.length})</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              {msg.sources.map((source, j) => (
                                <div key={j} style={{ padding: '14px 16px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', borderLeft: `3px solid ${substanceColors[source.substance] || '#7dd3c0'}` }}>
                                  {source.url
                                    ? <a href={source.url} target="_blank" rel="noopener noreferrer" style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#e8ebe9', marginBottom: '6px', lineHeight: 1.4, textDecoration: 'none' }}>{source.title} ↗</a>
                                    : <div style={{ fontSize: '14px', fontWeight: 500, color: '#e8ebe9', marginBottom: '6px', lineHeight: 1.4 }}>{source.title}</div>}
                                  <div style={{ fontSize: '12px', color: '#6b7370' }}>{source.authors} • {source.journal} • {source.year}</div>
                                  <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                                    <span style={{ padding: '3px 8px', fontSize: '10px', fontWeight: 600, background: `${substanceColors[source.substance]}20`, color: substanceColors[source.substance], borderRadius: '4px' }}>{source.substance}</span>
                                    <span style={{ padding: '3px 8px', fontSize: '10px', background: 'rgba(240,183,117,0.1)', color: '#f0b775', borderRadius: '4px' }}>{source.citations} citations</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {isTyping && (
                    <div style={{ display: 'flex', gap: '16px' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'rgba(125,211,192,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>🧠</div>
                      <div style={{ padding: '16px 20px', background: 'rgba(255,255,255,0.03)', borderRadius: '20px 20px 20px 4px', border: '1px solid rgba(255,255,255,0.06)' }}>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#7dd3c0', animation: 'pulse 1s infinite' }} />
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#7dd3c0', animation: 'pulse 1s infinite 0.2s' }} />
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#7dd3c0', animation: 'pulse 1s infinite 0.4s' }} />
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* Input Area */}
            <div style={{ padding: '24px 40px', borderTop: '1px solid rgba(255,255,255,0.06)', background: 'rgba(10,15,13,0.8)', backdropFilter: 'blur(20px)' }}>
              <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
                  <div style={{ flex: 1 }}>
                    <textarea aria-label="Ask about research, compare substances, find papers..."
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Ask about research, compare substances, find papers..."
                      rows={1}
                      style={{ width: '100%', padding: '16px 20px', fontSize: '15px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', color: '#fff', outline: 'none', resize: 'none', lineHeight: 1.5, fontFamily: '"DM Sans", sans-serif' }}
                    />
                  </div>
                  <button onClick={handleSend} disabled={!input.trim() || isTyping} style={{ ...sharedStyles.button, padding: '16px 28px', opacity: (!input.trim() || isTyping) ? 0.5 : 1, cursor: (!input.trim() || isTyping) ? 'not-allowed' : 'pointer' }}>Send</button>
                </div>
                <div style={{ fontSize: '12px', color: '#4a524e', marginTop: '12px', textAlign: 'center' }}>
                  Research Agent searches the live Neuly database — {paperCount.toLocaleString()} papers and {studyCount.toLocaleString()} clinical studies crawled from PubMed, bioRxiv/medRxiv, and ClinicalTrials.gov. Always verify findings with primary sources.
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'my agents' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: '32px 40px' }}>
            <div style={{ maxWidth: '900px', margin: '0 auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <div>
                  <h2 style={{ fontFamily: '"Fraunces", serif', fontSize: '28px', fontWeight: 600, color: '#fff', marginBottom: '8px' }}>My Research Agents</h2>
                  <p style={{ fontSize: '15px', color: '#6b7370' }}>Create specialized agents for different research areas</p>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                {myAgents.map(agent => (
                  <div key={agent.id} style={{ ...sharedStyles.card, cursor: 'pointer' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px' }}>
                      <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: `${substanceColors[agent.focus] || '#7dd3c0'}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px' }}>🧠</div>
                      <div>
                        <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#fff' }}>{agent.name}</h3>
                        <span style={{ fontSize: '12px', color: substanceColors[agent.focus] || '#7dd3c0' }}>{agent.focus}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', fontSize: '13px' }}>
                      <span style={{ color: '#6b7370' }}>Focus: <span style={{ color: '#a0a8a4' }}>{agent.focus}</span></span>
                      <span style={{ color: '#6b7370' }}>Style: <span style={{ color: '#a0a8a4', textTransform: 'capitalize' }}>{agent.style}</span></span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                      <span style={{ fontSize: '12px', color: '#4a524e' }}>Created {timeAgo(agent.createdAt)}</span>
                      <button onClick={() => { setAgentConfig({ name: agent.name, focus: agent.focus, style: agent.style, includeCitations: agent.includeCitations !== false, includeAbstracts: agent.includeAbstracts !== false }); setActiveTab('chat'); }} style={{ padding: '8px 16px', fontSize: '13px', background: 'rgba(125,211,192,0.15)', border: 'none', borderRadius: '8px', color: '#7dd3c0', cursor: 'pointer' }}>Use Agent</button>
                    </div>
                  </div>
                ))}
                <div {...pressable(() => setShowCreateAgent(true))} style={{ ...sharedStyles.card, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: '2px dashed rgba(255,255,255,0.1)', minHeight: '200px' }}>
                  <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(125,211,192,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', marginBottom: '16px' }}>+</div>
                  <span style={{ fontSize: '16px', fontWeight: 500, color: '#7dd3c0' }}>Create New Agent</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: '32px 40px' }}>
            <div style={{ maxWidth: '800px', margin: '0 auto' }}>
              <h2 style={{ fontFamily: '"Fraunces", serif', fontSize: '28px', fontWeight: 600, color: '#fff', marginBottom: '8px' }}>Query History</h2>
              <p style={{ fontSize: '15px', color: '#6b7370', marginBottom: '32px' }}>Your recent research queries on this device</p>
              {queryHistory.length === 0 && (
                <div style={{ textAlign: 'center', padding: '60px 40px' }}>
                  <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔍</div>
                  <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', marginBottom: '8px' }}>No queries yet</h3>
                  <p style={{ fontSize: '15px', color: '#6b7370', marginBottom: '24px' }}>Your research queries will appear here after you ask the agent something</p>
                  <button onClick={() => setActiveTab('chat')} style={sharedStyles.buttonOutline}>Start Researching</button>
                </div>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {queryHistory.map((item, i) => (
                  <div key={i} style={{ ...sharedStyles.card, display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(125,211,192,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>🔍</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '15px', color: '#e8ebe9', marginBottom: '6px' }}>{item.query}</div>
                      <div style={{ display: 'flex', gap: '16px', fontSize: '13px', color: '#6b7370' }}>
                        <span>{timeAgo(item.time)}</span>
                        <span>{item.results} result{item.results === 1 ? '' : 's'}</span>
                      </div>
                    </div>
                    <button onClick={() => { setInput(item.query); setActiveTab('chat'); }} style={{ padding: '8px 16px', fontSize: '13px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#a0a8a4', cursor: 'pointer' }}>Run Again</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {showCreateAgent && <CreateAgentModal />}
    </div>
  );
};

const EducationPage = ({ user }) => {
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const apiData = useApiData();
  const courses = (apiData?.education || []).map(c => ({ ...c, url: c.url || '#' }));
  const levels = ['All', 'Beginner', 'Intermediate', 'Advanced'];
  const categories = ['All', 'Therapy', 'Academic', 'Safety'];
  const filtered = courses.filter(c => (selectedLevel === 'All' || c.level === selectedLevel) && (selectedCategory === 'All' || c.category === selectedCategory));
  const levelColors = { Beginner: '#7dd3c0', Intermediate: '#5c6ac4', Advanced: '#f0b775' };
  return (
    <div style={{ position: 'relative', zIndex: 1, paddingTop: '100px', minHeight: '100vh' }}>
      <div style={{ padding: '40px', maxWidth: '1280px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '48px' }}><div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}><NeulyLogo height={32} suffix="edu" /></div><h1 style={{ fontFamily: '"Fraunces", serif', fontSize: '42px', fontWeight: 600, color: '#fff', marginBottom: '12px' }}>Education</h1><p style={{ fontSize: '16px', color: '#6b7370', maxWidth: '600px', margin: '0 auto' }}>Professional training and courses in psychedelic-assisted therapy, research, and harm reduction</p></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '32px' }}>
          {[{ label: 'Total Courses', value: courses.length, icon: '📚' }, { label: 'Providers', value: new Set(courses.map(c => c.provider)).size, icon: '🏫' }, { label: 'Free Courses', value: courses.filter(c => c.price === 'Free').length, icon: '🎓' }, { label: 'Categories', value: new Set(courses.map(c => c.category)).size, icon: '🏷️' }].map((stat, i) => (<div key={i} style={{ ...sharedStyles.card, textAlign: 'center', padding: '20px' }}><span style={{ fontSize: '24px' }}>{stat.icon}</span><div style={{ fontSize: '28px', fontWeight: 700, color: '#fff', margin: '8px 0 4px' }}>{stat.value}</div><div style={{ fontSize: '12px', color: '#6b7370', textTransform: 'uppercase', letterSpacing: '1px' }}>{stat.label}</div></div>))}
        </div>
        <div style={{ display: 'flex', gap: '12px', marginBottom: '32px', flexWrap: 'wrap' }}>
          {levels.map(l => (<button key={l} onClick={() => setSelectedLevel(l)} style={{ padding: '8px 20px', borderRadius: '20px', border: selectedLevel === l ? 'none' : '1px solid rgba(255,255,255,0.1)', background: selectedLevel === l ? '#5c6ac4' : 'transparent', color: selectedLevel === l ? '#fff' : '#6b7370', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}>{l}</button>))}
          <div style={{ width: '1px', background: 'rgba(255,255,255,0.1)', margin: '0 8px' }} />
          {categories.map(c => (<button key={c} onClick={() => setSelectedCategory(c)} style={{ padding: '8px 20px', borderRadius: '20px', border: selectedCategory === c ? 'none' : '1px solid rgba(255,255,255,0.1)', background: selectedCategory === c ? '#7dd3c0' : 'transparent', color: selectedCategory === c ? '#0a0f0d' : '#6b7370', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}>{c}</button>))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px' }}>{filtered.map(course => (<div key={course.id} style={{ ...sharedStyles.card, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}><span style={{ fontSize: '14px', fontWeight: 600, color: '#5c6ac4' }}>{course.provider}</span><span style={{ fontSize: '11px', padding: '4px 10px', borderRadius: '12px', background: `${levelColors[course.level]}22`, color: levelColors[course.level], fontWeight: 600 }}>{course.level}</span></div>
          <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#fff', marginBottom: '8px', lineHeight: 1.3 }}>{course.title}</h3>
          <p style={{ fontSize: '13px', color: '#6b7370', marginBottom: '16px', lineHeight: 1.5, flex: 1 }}>{course.description}</p>
          <div style={{ display: 'flex', gap: '16px', marginBottom: '16px', fontSize: '12px', color: '#6b7370' }}><span>🕐 {course.duration}</span><span>🏷️ {course.category}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '16px' }}><span style={{ fontSize: '22px', fontWeight: 700, color: course.price === 'Free' ? '#7dd3c0' : '#fff' }}>{course.price}</span><button onClick={() => course.url && course.url !== '#' && openExternal(course.url)} style={{ ...sharedStyles.button, padding: '10px 24px', fontSize: '14px' }}>View Program</button></div>
        </div>))}</div>
        {filtered.length === 0 && <div style={{ textAlign: 'center', padding: '60px', color: '#6b7370' }}><p style={{ fontSize: '18px' }}>No courses match your filters</p></div>}
      </div>
    </div>
  );
};

const CarePage = ({ user }) => {
  const [selectedType, setSelectedType] = useState('All');
  const [selectedRegion, setSelectedRegion] = useState('All');
  // Curated directory of real providers. No ratings shown — Neuly does
  // not collect reviews yet, so none are displayed.
  const providers = [
    { id: 1, name: 'Mindbloom', type: 'Ketamine Clinic', location: 'New York, USA', region: 'North America', substances: ['Ketamine'], accepting: true, insurance: true, description: 'At-home ketamine therapy with psychiatric evaluation, guided sessions, and integration coaching.', website: 'mindbloom.com' },
    { id: 2, name: 'Beckley Retreats', type: 'Psilocybin Retreat', location: 'Montego Bay, Jamaica', region: 'Caribbean', substances: ['Psilocybin'], accepting: true, insurance: false, description: 'Evidence-based psilocybin retreat programs combining science and ceremony in a luxury setting.', website: 'beckleyretreats.com' },
    { id: 3, name: 'Field Trip Health', type: 'Ketamine Clinic', location: 'Toronto, Canada', region: 'North America', substances: ['Ketamine'], accepting: true, insurance: false, description: 'Ketamine-enhanced psychotherapy in modern clinic settings with experienced therapists.', website: 'fieldtriphealth.com' },
    { id: 4, name: 'Nushama', type: 'Ketamine Clinic', location: 'Manhattan, USA', region: 'North America', substances: ['Ketamine'], accepting: true, insurance: false, description: 'Premium ketamine wellness center offering IV infusions and psychedelic-assisted therapy in NYC.', website: 'nushama.com' },
    { id: 5, name: 'Synthesis Institute', type: 'Psilocybin Retreat', location: 'Amsterdam, Netherlands', region: 'Europe', substances: ['Psilocybin (Truffles)'], accepting: true, insurance: false, description: 'Legal psilocybin truffle ceremonies in a research-informed, group retreat format in the Netherlands.', website: 'synthesisretreat.com' },
    { id: 6, name: 'Numinus Wellness', type: 'Integrative Clinic', location: 'Vancouver, Canada', region: 'North America', substances: ['Ketamine', 'MDMA (trial)'], accepting: true, insurance: true, description: 'Integrative mental health clinic offering ketamine therapy and participating in MDMA clinical trials.', website: 'numinus.com' },
    { id: 7, name: 'MyDelica', type: 'Psilocybin Retreat', location: 'Cascais, Portugal', region: 'Europe', substances: ['Psilocybin (Truffles)'], accepting: true, insurance: false, description: 'Personalized psilocybin retreat experiences with clinical preparation and integration support in Portugal.', website: 'mydelica.com' },
    { id: 8, name: 'Klarisana', type: 'Ketamine Clinic', location: 'Austin, USA', region: 'North America', substances: ['Ketamine'], accepting: true, insurance: true, description: 'Multi-location ketamine clinic specializing in treatment-resistant depression, PTSD, and chronic pain.', website: 'klarisana.com' },
    { id: 9, name: 'Silo Wellness', type: 'Psilocybin Retreat', location: 'Oaxaca, Mexico', region: 'Latin America', substances: ['Psilocybin'], accepting: true, insurance: false, description: 'Culturally respectful psilocybin retreats integrating indigenous Mazatec traditions with modern therapy.', website: 'silowellness.com' },
    { id: 10, name: 'Innerwell', type: 'Ketamine Clinic', location: 'Los Angeles, USA', region: 'North America', substances: ['Ketamine'], accepting: true, insurance: false, description: 'Telehealth ketamine therapy combining at-home sublingual ketamine with virtual therapist sessions.', website: 'innerwell.com' },
    { id: 11, name: 'Tandava Retreats', type: 'Ayahuasca Retreat', location: 'Iquitos, Peru', region: 'Latin America', substances: ['Ayahuasca'], accepting: true, insurance: false, description: 'Traditional ayahuasca ceremonies with Shipibo healers in the Peruvian Amazon with medical screening.', website: 'tandavaretreats.com' },
    { id: 12, name: 'Novamind', type: 'Integrative Clinic', location: 'Salt Lake City, USA', region: 'North America', substances: ['Ketamine', 'Spravato'], accepting: true, insurance: true, description: 'Network of mental health clinics offering ketamine, Spravato, and psychedelic-assisted therapy research.', website: 'novamind.ca' }
  ];
  const types = ['All', 'Ketamine Clinic', 'Psilocybin Retreat', 'Integrative Clinic', 'Ayahuasca Retreat'];
  const regions = ['All', 'North America', 'Europe', 'Caribbean', 'Latin America'];
  const filtered = providers.filter(p => (selectedType === 'All' || p.type === selectedType) && (selectedRegion === 'All' || p.region === selectedRegion));
  const typeColors = { 'Ketamine Clinic': '#5c6ac4', 'Psilocybin Retreat': '#7dd3c0', 'Integrative Clinic': '#f0b775', 'Ayahuasca Retreat': '#c084fc' };
  return (
    <div style={{ position: 'relative', zIndex: 1, paddingTop: '100px', minHeight: '100vh' }}>
      <div style={{ padding: '40px', maxWidth: '1280px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '48px' }}><div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}><NeulyLogo height={32} suffix="care" /></div><h1 style={{ fontFamily: '"Fraunces", serif', fontSize: '42px', fontWeight: 600, color: '#fff', marginBottom: '12px' }}>Care Directory</h1><p style={{ fontSize: '16px', color: '#6b7370', maxWidth: '600px', margin: '0 auto' }}>Find trusted psychedelic therapy clinics, retreat centers, and integrative care providers worldwide</p></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '32px' }}>
          {[{ label: 'Providers', value: providers.length, icon: '🏥' }, { label: 'Countries', value: new Set(providers.map(p => p.location.split(', ').pop())).size, icon: '🌍' }, { label: 'Care Types', value: new Set(providers.map(p => p.type)).size, icon: '🧭' }, { label: 'Accept Insurance', value: providers.filter(p => p.insurance).length, icon: '🛡️' }].map((stat, i) => (<div key={i} style={{ ...sharedStyles.card, textAlign: 'center', padding: '20px' }}><span style={{ fontSize: '24px' }}>{stat.icon}</span><div style={{ fontSize: '28px', fontWeight: 700, color: '#fff', margin: '8px 0 4px' }}>{stat.value}</div><div style={{ fontSize: '12px', color: '#6b7370', textTransform: 'uppercase', letterSpacing: '1px' }}>{stat.label}</div></div>))}
        </div>
        <div style={{ display: 'flex', gap: '12px', marginBottom: '32px', flexWrap: 'wrap' }}>
          {types.map(t => (<button key={t} onClick={() => setSelectedType(t)} style={{ padding: '8px 20px', borderRadius: '20px', border: selectedType === t ? 'none' : '1px solid rgba(255,255,255,0.1)', background: selectedType === t ? '#5c6ac4' : 'transparent', color: selectedType === t ? '#fff' : '#6b7370', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}>{t}</button>))}
          <div style={{ width: '1px', background: 'rgba(255,255,255,0.1)', margin: '0 8px' }} />
          {regions.map(r => (<button key={r} onClick={() => setSelectedRegion(r)} style={{ padding: '8px 20px', borderRadius: '20px', border: selectedRegion === r ? 'none' : '1px solid rgba(255,255,255,0.1)', background: selectedRegion === r ? '#7dd3c0' : 'transparent', color: selectedRegion === r ? '#0a0f0d' : '#6b7370', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}>{r}</button>))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '24px' }}>{filtered.map(p => (<div key={p.id} style={{ ...sharedStyles.card }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <div><h3 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', marginBottom: '6px' }}>{p.name}</h3><span style={{ fontSize: '12px', padding: '4px 10px', borderRadius: '12px', background: `${typeColors[p.type] || '#5c6ac4'}22`, color: typeColors[p.type] || '#5c6ac4', fontWeight: 600 }}>{p.type}</span></div>
            <a href={`https://${p.website}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: '13px', color: '#7dd3c0', textDecoration: 'none', fontWeight: 500 }}>{p.website} ↗</a>
          </div>
          <p style={{ fontSize: '13px', color: '#6b7370', marginBottom: '16px', lineHeight: 1.5 }}>{p.description}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>{p.substances.map(s => (<span key={s} style={{ fontSize: '11px', padding: '3px 8px', borderRadius: '8px', background: 'rgba(125,211,192,0.1)', color: '#7dd3c0' }}>{s}</span>))}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '16px' }}>
            <div style={{ display: 'flex', gap: '16px', fontSize: '12px', color: '#6b7370' }}><span>📍 {p.location}</span>{p.insurance && <span style={{ color: '#7dd3c0' }}>✓ Insurance</span>}</div>
            <div style={{ display: 'flex', gap: '8px' }}>{p.accepting && <span style={{ fontSize: '11px', padding: '4px 10px', borderRadius: '12px', background: 'rgba(125,211,192,0.15)', color: '#7dd3c0', fontWeight: 500 }}>Accepting Patients</span>}<button onClick={() => window.open(`https://${p.website}`, '_blank')} style={{ ...sharedStyles.button, padding: '8px 20px', fontSize: '13px' }}>Visit Site</button></div>
          </div>
        </div>))}</div>
        {filtered.length === 0 && <div style={{ textAlign: 'center', padding: '60px', color: '#6b7370' }}><p style={{ fontSize: '18px' }}>No providers match your filters</p></div>}
      </div>
    </div>
  );
};

const StudiesPage = ({ user }) => {
  const [selectedSubstance, setSelectedSubstance] = useState('All');
  const [selectedPhase, setSelectedPhase] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedType, setSelectedType] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const apiData = useApiData();

  const substanceFilters = ['All', 'Psilocybin', 'MDMA', 'Ketamine', 'LSD', 'DMT', 'Ibogaine'];
  const phaseFilters = ['All', 'Phase 1', 'Phase 2', 'Phase 3'];
  const statusFilters = ['All', 'Recruiting', 'Active', 'Completed'];
  const typeFilters = ['All', 'Interventional', 'Observational', 'Expanded Access'];

  const studies = (apiData?.clinicalTrials || []).map(normalizeStudy);

  const filteredStudies = studies.filter(s =>
    (selectedSubstance === 'All' || s.substance === selectedSubstance) &&
    (selectedPhase === 'All' || s.phase.includes(selectedPhase.replace('Phase ', ''))) &&
    (selectedStatus === 'All' || s.status === selectedStatus) &&
    (selectedType === 'All' || s.studyType === selectedType) &&
    (searchQuery === '' || s.title.toLowerCase().includes(searchQuery.toLowerCase()) || s.sponsor.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div style={{ position: 'relative', zIndex: 1, paddingTop: '100px', minHeight: '100vh' }}>
      <div style={{ padding: '40px', maxWidth: '1280px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <NeulyLogo height={32} suffix="studies" />
          </div>
          <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: '42px', fontWeight: 600, color: '#fff', marginBottom: '12px' }}>Clinical Studies</h1>
          <p style={{ fontSize: '18px', color: '#a0a8a4', maxWidth: '600px', margin: '0 auto' }}>Every interventional trial, observational study and expanded-access program in psychedelic medicine, synced from ClinicalTrials.gov every hour</p>
          <button onClick={() => { window.history.pushState({}, '', '/find-a-trial'); window.dispatchEvent(new PopStateEvent('popstate')); window.scrollTo(0, 0); }} style={{ ...sharedStyles.buttonOutline, padding: '12px 22px', fontSize: '14px', marginTop: '20px' }}>Looking to take part? Find a study you could join →</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '40px' }}>
          {[{ value: studies.length, label: 'Studies Tracked', color: '#7dd3c0' }, { value: studies.filter(s => s.status === 'Recruiting').length, label: 'Recruiting', color: '#f0b775' }, { value: studies.filter(s => s.studyType === 'Observational').length, label: 'Observational', color: '#a8c5e2' }, { value: studies.filter(s => s.hasResults).length, label: 'Results Posted', color: '#d4a5c9' }].map((stat, i) => (
            <div key={i} style={{ ...sharedStyles.card, textAlign: 'center' }}>
              <div style={{ fontFamily: '"Fraunces", serif', fontSize: '32px', fontWeight: 600, color: stat.color }}>{stat.value}</div>
              <div style={{ fontSize: '14px', color: '#6b7370' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '16px', marginBottom: '32px', flexWrap: 'wrap' }}>
          <input aria-label="Search studies or sponsors..." type="text" placeholder="Search studies or sponsors..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} style={{ flex: 1, minWidth: '250px', padding: '14px 18px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff', fontSize: '14px', outline: 'none' }} />
          <select aria-label="Substance" value={selectedSubstance} onChange={(e) => setSelectedSubstance(e.target.value)} style={{ padding: '14px 18px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#a0a8a4', fontSize: '14px', minWidth: '140px' }}>
            {substanceFilters.map(s => <option key={s} value={s}>{s === 'All' ? 'All Substances' : s}</option>)}
          </select>
          <select aria-label="Phase" value={selectedPhase} onChange={(e) => setSelectedPhase(e.target.value)} style={{ padding: '14px 18px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#a0a8a4', fontSize: '14px', minWidth: '120px' }}>
            {phaseFilters.map(p => <option key={p} value={p}>{p === 'All' ? 'All Phases' : p}</option>)}
          </select>
          <select aria-label="Status" value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} style={{ padding: '14px 18px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#a0a8a4', fontSize: '14px', minWidth: '130px' }}>
            {statusFilters.map(st => <option key={st} value={st}>{st === 'All' ? 'All Statuses' : st}</option>)}
          </select>
          <select aria-label="Type" value={selectedType} onChange={(e) => setSelectedType(e.target.value)} style={{ padding: '14px 18px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#a0a8a4', fontSize: '14px', minWidth: '150px' }}>
            {typeFilters.map(t => <option key={t} value={t}>{t === 'All' ? 'All Study Types' : t}</option>)}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {filteredStudies.map(study => (
            <div key={study.id} style={{ ...sharedStyles.card, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
                  <span style={{ padding: '4px 10px', fontSize: '11px', fontWeight: 600, background: `${study.color}20`, color: study.color, borderRadius: '4px' }}>{study.substance}</span>
                  <span style={{ padding: '4px 10px', fontSize: '11px', background: 'rgba(255,255,255,0.05)', color: '#a0a8a4', borderRadius: '4px' }}>{study.phase}</span>
                  <span style={{ padding: '4px 10px', fontSize: '11px', background: study.status === 'Recruiting' ? 'rgba(125,211,192,0.15)' : study.status === 'Completed' ? 'rgba(168,197,226,0.15)' : 'rgba(240,183,117,0.15)', color: study.status === 'Recruiting' ? '#7dd3c0' : study.status === 'Completed' ? '#a8c5e2' : '#f0b775', borderRadius: '4px' }}>{study.status}</span>
                  {study.enrollment != null && <span style={{ padding: '4px 10px', fontSize: '11px', background: 'rgba(255,255,255,0.03)', color: '#6b7370', borderRadius: '4px' }}>n={study.enrollment}</span>}
                  {study.studyType !== 'Interventional' && <span style={{ padding: '4px 10px', fontSize: '11px', background: 'rgba(168,197,226,0.15)', color: '#a8c5e2', borderRadius: '4px' }}>{study.studyType}</span>}
                  {study.hasResults && <span style={{ padding: '4px 10px', fontSize: '11px', background: 'rgba(212,165,201,0.15)', color: '#d4a5c9', borderRadius: '4px' }}>Results posted</span>}
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#fff', marginBottom: '6px' }}>{study.title}</h3>
                <p style={{ fontSize: '14px', color: '#6b7370' }}>{study.sponsor} &bull; {study.location}</p>
              </div>
              <div style={{ display: 'flex', gap: '10px', flexShrink: 0, marginLeft: '20px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <AddToDatasetButton entityType="clinical_trials" entityId={study.id} entityTitle={study.title} compact style={{ padding: '12px 16px', fontSize: '13px' }} />
                {['Recruiting', 'Not Yet Recruiting', 'Enrolling by Invitation'].includes(study.rawStatus) && <LeadButton kind="study_interest" entityType="clinical_trials" entityId={study.id} entityTitle={`${study.nctId} — ${study.title}`} label="I'm interested" style={{ padding: '12px 20px' }} />}
                <button onClick={() => { trackView('clinical_trials', study.id, study.title); window.location.href = entityPath('clinical_trials', study); }} style={{ ...sharedStyles.buttonOutline, padding: '12px 20px' }}>Details</button>
              </div>
            </div>
          ))}
        </div>

        {filteredStudies.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 40px' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔍</div>
            <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', marginBottom: '8px' }}>No studies found</h3>
            <p style={{ fontSize: '15px', color: '#6b7370' }}>Try adjusting your search or filters</p>
          </div>
        )}
      </div>
    </div>
  );
};

// JOBS PAGE
const JobsPage = ({ user }) => {
  const [selectedType, setSelectedType] = useState('All');
  const [selectedLocation, setSelectedLocation] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const jobTypes = ['All', 'Research', 'Clinical', 'Business', 'Engineering', 'Policy', 'Marketing'];
  const locations = ['All', 'Remote', 'United States', 'United Kingdom', 'Canada', 'Germany', 'Australia'];

  const apiData = useApiData();
  const jobs = (apiData?.jobs || []).map(normalizeJob);

  const filteredJobs = jobs.filter(j => 
    (selectedType === 'All' || j.type === selectedType) &&
    (selectedLocation === 'All' || j.location.includes(selectedLocation)) &&
    (searchQuery === '' || j.title.toLowerCase().includes(searchQuery.toLowerCase()) || j.company.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div style={{ position: 'relative', zIndex: 1, paddingTop: '100px', minHeight: '100vh' }}>
      <div style={{ padding: '40px', maxWidth: '1280px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <NeulyLogo height={32} suffix="jobs" />
          </div>
          <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: '42px', fontWeight: 600, color: '#fff', marginBottom: '12px' }}>Industry Jobs</h1>
          <p style={{ fontSize: '18px', color: '#a0a8a4', maxWidth: '600px', margin: '0 auto' }}>Find your next role in the natural medicine and psychedelic industry.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '40px' }}>
          {[
            { value: String(jobs.length), label: 'Open Positions', color: '#7dd3c0' },
            { value: String(new Set(jobs.map(j => j.company)).size), label: 'Companies Hiring', color: '#f0b775' },
            { value: String(jobs.filter(j => /remote/i.test(j.location)).length), label: 'Remote Jobs', color: '#a8c5e2' },
            { value: String(jobs.filter(j => /director|head|chief|vp|vice president/i.test(j.title)).length), label: 'Executive Roles', color: '#d4a5c9' }
          ].map((stat, i) => (
            <div key={i} style={{ ...sharedStyles.card, textAlign: 'center' }}>
              <div style={{ fontFamily: '"Fraunces", serif', fontSize: '32px', fontWeight: 600, color: stat.color }}>{stat.value}</div>
              <div style={{ fontSize: '14px', color: '#6b7370' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '16px', marginBottom: '32px', flexWrap: 'wrap' }}>
          <input aria-label="Search jobs or companies..." type="text" placeholder="Search jobs or companies..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} style={{ flex: 1, minWidth: '250px', padding: '14px 18px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff', fontSize: '14px', outline: 'none' }} />
          <select aria-label="Type" value={selectedType} onChange={(e) => setSelectedType(e.target.value)} style={{ padding: '14px 18px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#a0a8a4', fontSize: '14px', minWidth: '150px' }}>
            {jobTypes.map(t => <option key={t} value={t}>{t === 'All' ? 'All Types' : t}</option>)}
          </select>
          <select aria-label="Location" value={selectedLocation} onChange={(e) => setSelectedLocation(e.target.value)} style={{ padding: '14px 18px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#a0a8a4', fontSize: '14px', minWidth: '150px' }}>
            {locations.map(l => <option key={l} value={l}>{l === 'All' ? 'All Locations' : l}</option>)}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {filteredJobs.map(job => (
            <div key={job.id} style={{ ...sharedStyles.card, display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'rgba(125,211,192,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', flexShrink: 0 }}>{job.companyLogo}</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>{job.title}</h3>
                    <p style={{ fontSize: '14px', color: '#7dd3c0' }}>{job.company}</p>
                  </div>
                  <span style={{ fontSize: '12px', color: '#6b7370' }}>{job.posted}</span>
                </div>
                <p style={{ fontSize: '14px', color: '#a0a8a4', marginBottom: '12px' }}>{job.description}</p>
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{ padding: '6px 12px', fontSize: '12px', background: 'rgba(125,211,192,0.15)', color: '#7dd3c0', borderRadius: '6px' }}>{job.type}</span>
                  <span style={{ padding: '6px 12px', fontSize: '12px', background: 'rgba(255,255,255,0.05)', color: '#a0a8a4', borderRadius: '6px' }}>📍 {job.location}</span>
                  <span style={{ padding: '6px 12px', fontSize: '12px', background: 'rgba(240,183,117,0.15)', color: '#f0b775', borderRadius: '6px' }}>💰 {job.salary}</span>
                </div>
              </div>
              <button onClick={() => job.url && openExternal(job.url)} disabled={!job.url} style={{ ...sharedStyles.button, padding: '12px 24px', flexShrink: 0, opacity: job.url ? 1 : 0.5, cursor: job.url ? 'pointer' : 'not-allowed' }}>Apply</button>
            </div>
          ))}
        </div>

        {filteredJobs.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 40px' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔍</div>
            <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', marginBottom: '8px' }}>No jobs found</h3>
            <p style={{ fontSize: '15px', color: '#6b7370' }}>Try adjusting your search or filters</p>
          </div>
        )}
      </div>
    </div>
  );
};

// EVENTS PAGE
const EventsPage = ({ user }) => {
  const [selectedType, setSelectedType] = useState('All');
  const [selectedFormat, setSelectedFormat] = useState('All');

  const eventTypes = ['All', 'Conference', 'Webinar', 'Workshop', 'Summit', 'Meetup'];
  const formats = ['All', 'In-Person', 'Virtual', 'Hybrid'];

  const apiData = useApiData();
  const events = (apiData?.events || []).map(normalizeEvent);

  const filteredEvents = events.filter(e => 
    (selectedType === 'All' || e.type === selectedType) &&
    (selectedFormat === 'All' || e.format === selectedFormat)
  );

  const featuredEvents = filteredEvents.filter(e => e.featured);
  const upcomingEvents = filteredEvents.filter(e => !e.featured);

  return (
    <div style={{ position: 'relative', zIndex: 1, paddingTop: '100px', minHeight: '100vh' }}>
      <div style={{ padding: '40px', maxWidth: '1280px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <NeulyLogo height={32} suffix="events" />
          </div>
          <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: '42px', fontWeight: 600, color: '#fff', marginBottom: '12px' }}>Industry Events</h1>
          <p style={{ fontSize: '18px', color: '#a0a8a4', maxWidth: '600px', margin: '0 auto' }}>Connect with the community at conferences, webinars, and workshops.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '40px' }}>
          {[
            { value: String(events.length), label: 'Upcoming Events', color: '#7dd3c0' },
            { value: String(events.filter(e => e.type === 'Conference').length), label: 'Conferences', color: '#f0b775' },
            { value: String(events.filter(e => e.type === 'Webinar').length), label: 'Webinars', color: '#a8c5e2' },
            { value: String(events.filter(e => e.type === 'Workshop').length), label: 'Workshops', color: '#d4a5c9' }
          ].map((stat, i) => (
            <div key={i} style={{ ...sharedStyles.card, textAlign: 'center' }}>
              <div style={{ fontFamily: '"Fraunces", serif', fontSize: '32px', fontWeight: 600, color: stat.color }}>{stat.value}</div>
              <div style={{ fontSize: '14px', color: '#6b7370' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '16px', marginBottom: '32px' }}>
          <select aria-label="Type" value={selectedType} onChange={(e) => setSelectedType(e.target.value)} style={{ padding: '14px 18px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#a0a8a4', fontSize: '14px', minWidth: '150px' }}>
            {eventTypes.map(t => <option key={t} value={t}>{t === 'All' ? 'All Types' : t}</option>)}
          </select>
          <select aria-label="Format" value={selectedFormat} onChange={(e) => setSelectedFormat(e.target.value)} style={{ padding: '14px 18px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#a0a8a4', fontSize: '14px', minWidth: '150px' }}>
            {formats.map(f => <option key={f} value={f}>{f === 'All' ? 'All Formats' : f}</option>)}
          </select>
        </div>

        {featuredEvents.length > 0 && (
          <>
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', marginBottom: '20px' }}>🌟 Featured Events</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '24px', marginBottom: '48px' }}>
              {featuredEvents.map(event => (
                <div key={event.id} style={{ ...sharedStyles.card, background: 'linear-gradient(135deg, rgba(125,211,192,0.1) 0%, rgba(168,197,226,0.05) 100%)', border: '1px solid rgba(125,211,192,0.2)' }}>
                  <div style={{ display: 'flex', gap: '20px' }}>
                    <div style={{ width: '80px', height: '80px', borderRadius: '20px', background: 'rgba(125,211,192,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '40px', flexShrink: 0 }}>{event.image}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                        <span style={{ padding: '4px 10px', fontSize: '11px', fontWeight: 600, background: 'rgba(125,211,192,0.2)', color: '#7dd3c0', borderRadius: '4px' }}>{event.type}</span>
                        <span style={{ padding: '4px 10px', fontSize: '11px', background: 'rgba(240,183,117,0.15)', color: '#f0b775', borderRadius: '4px' }}>{event.format}</span>
                      </div>
                      <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', marginBottom: '8px' }}>{event.title}</h3>
                      <p style={{ fontSize: '14px', color: '#a0a8a4', marginBottom: '12px', lineHeight: 1.5 }}>{event.description}</p>
                      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '16px' }}>
                        <span style={{ fontSize: '13px', color: '#6b7370' }}>📅 {event.date}</span>
                        <span style={{ fontSize: '13px', color: '#6b7370' }}>📍 {event.location}</span>
                        <span style={{ fontSize: '13px', color: '#6b7370' }}>👥 {event.attendees}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '16px', fontWeight: 600, color: '#7dd3c0' }}>{event.price}</span>
                        <button onClick={() => event.website && openExternal(event.website)} disabled={!event.website} style={{ ...sharedStyles.button, padding: '10px 20px', opacity: event.website ? 1 : 0.5, cursor: event.website ? 'pointer' : 'not-allowed' }}>Register</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#fff', marginBottom: '20px' }}>📅 All Events</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
          {upcomingEvents.map(event => (
            <div key={event.id} style={{ ...sharedStyles.card }}>
              <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
                <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'rgba(125,211,192,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', flexShrink: 0 }}>{event.image}</div>
                <div>
                  <div style={{ display: 'flex', gap: '6px', marginBottom: '6px' }}>
                    <span style={{ padding: '3px 8px', fontSize: '10px', fontWeight: 600, background: 'rgba(125,211,192,0.15)', color: '#7dd3c0', borderRadius: '4px' }}>{event.type}</span>
                    <span style={{ padding: '3px 8px', fontSize: '10px', background: 'rgba(255,255,255,0.05)', color: '#a0a8a4', borderRadius: '4px' }}>{event.format}</span>
                  </div>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#fff' }}>{event.title}</h3>
                </div>
              </div>
              <p style={{ fontSize: '13px', color: '#6b7370', marginBottom: '12px' }}>{event.host}</p>
              <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', fontSize: '12px', color: '#6b7370' }}>
                <span>📅 {event.date}</span>
                <span>📍 {event.location}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '14px', fontWeight: 600, color: '#7dd3c0' }}>{event.price}</span>
                <button onClick={() => event.website && openExternal(event.website)} disabled={!event.website} style={{ ...sharedStyles.buttonOutline, padding: '8px 16px', fontSize: '13px', opacity: event.website ? 1 : 0.5, cursor: event.website ? 'pointer' : 'not-allowed' }}>Details</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================
// LIVE INDUSTRY LAYER — news, filings, markets, policy, capital,
// readouts and the real-time change feed, all streamed from /api/live
// ============================================================
const liveAgo = (iso) => {
  if (!iso) return 'never';
  const secs = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (secs < 45) return 'just now';
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 36) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days < 60 ? `${days}d ago` : new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};
const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—');
const fmtMoney = (n) => {
  if (n == null || isNaN(n)) return '—';
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `$${Math.round(n / 1e3)}K`;
  return `$${Math.round(n)}`;
};
const fmtPct = (n) => (n == null ? '—' : `${n > 0 ? '+' : ''}${n.toFixed(2)}%`);
const moveColor = (n) => (n == null || n === 0 ? '#a0a8a4' : n > 0 ? '#7dd3c0' : '#e57373');

const LIVE_ENTITY_META = {
  clinical_trials: { icon: '🧪', label: 'Trial', color: '#f0b775' },
  research_papers: { icon: '📄', label: 'Paper', color: '#a8c5e2' },
  companies: { icon: '🏢', label: 'Company', color: '#7dd3c0' },
  people: { icon: '👤', label: 'Person', color: '#d4a5c9' },
  jobs: { icon: '💼', label: 'Job', color: '#98d4a0' },
  events: { icon: '📅', label: 'Event', color: '#e8c898' },
  educational_resources: { icon: '🎓', label: 'Course', color: '#a8c5e2' },
  legislation: { icon: '🏛️', label: 'Policy', color: '#c084fc' },
  funding_events: { icon: '💰', label: 'Funding', color: '#f0b775' },
  grants: { icon: '🎯', label: 'Grant', color: '#7dd3c0' },
  care_providers: { icon: '🏥', label: 'Care', color: '#98d4a0' },
  news: { icon: '📰', label: 'News', color: '#a8c5e2' },
  market_quotes: { icon: '📈', label: 'Market', color: '#7dd3c0' }
};
const DATASET_LABELS = {
  clinical_trials: 'Clinical trials', research_papers: 'Papers & preprints', companies: 'Companies', people: 'People',
  jobs: 'Jobs', events: 'Events', educational_resources: 'Education', legislation: 'Legislation & regulation',
  funding_events: 'Funding (Form D)', grants: 'NIH grants', care_providers: 'Care providers', news: 'News & SEC filings',
  market_quotes: 'Stock quotes'
};

/**
 * Fetch an endpoint and refetch it whenever the live stream reports
 * changes to one of `watchTypes` (or any change when omitted).
 */
const useLiveEndpoint = (endpoint, watchTypes) => {
  const apiData = useApiData();
  const [state, setState] = useState({ data: null, loading: true });
  const liveVersion = apiData ? apiData.liveVersion : 0;
  const liveTypes = (apiData && apiData.liveTypes) || [];
  const relevant = !watchTypes || liveTypes.some(t => watchTypes.includes(t));
  const trigger = relevant ? liveVersion : 0;
  useEffect(() => {
    if (!endpoint) return undefined;
    let cancelled = false;
    api.get(endpoint).then(res => { if (!cancelled) setState({ data: res, loading: false }); });
    return () => { cancelled = true; };
  }, [endpoint, trigger]);
  return state;
};

// Re-render once a minute so "5m ago" labels stay honest
const useMinuteTick = () => {
  const [, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick(x => x + 1), 30000); return () => clearInterval(t); }, []);
};
