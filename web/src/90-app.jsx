// Main App
const App = () => {
  const initial = pageFromLocation();
  const [currentPage, setCurrentPageState] = useState(initial.page);
  const [sharedSlug, setSharedSlug] = useState(initial.slug || null);
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authModal, setAuthModal] = useState(null); // null | 'login' | 'signup' | 'forgot'
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [selectedPerson, setSelectedPerson] = useState(null);
  // ?auth=signup|login opens the modal (links from server-rendered pages);
  // ?next= is where to go afterwards (an internal path or an outbound URL,
  // which still passes through the leaving-Neuly interstitial).
  const [nextAfterAuth, setNextAfterAuth] = useState(() => new URLSearchParams(window.location.search).get('next'));
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wanted = params.get('auth');
    if (wanted === 'signup' || wanted === 'login') {
      setAuthModal(wanted);
      params.delete('auth'); params.delete('next');
      window.history.replaceState({}, '', `${window.location.pathname}${params.toString() ? `?${params}` : ''}`);
    }
  }, []);
  // Gated page while signed out: prompt for an account once the session check is done
  useEffect(() => {
    if (authChecked && !user && !PUBLIC_PAGES.has(currentPage) && !authModal) setAuthModal('signup');
  }, [authChecked, user, currentPage]);

  // Keep the URL in sync so /pricing, /account, /datasets etc. are
  // linkable and survive refresh; back/forward navigate the app.
  const setCurrentPage = (page) => {
    setCurrentPageState(page);
    const path = PAGE_PATHS[page];
    if (path && window.location.pathname !== path) window.history.pushState({ page }, '', path);
  };
  useEffect(() => {
    const onPop = () => { const next = pageFromLocation(); setCurrentPageState(next.page); setSharedSlug(next.slug || null); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Same titles the server puts in the HTML for a direct visit
  useEffect(() => {
    const page = APP_PAGES[PAGE_PATHS[currentPage]];
    if (page) document.title = page.title;
    else if (currentPage === 'company-profile' && selectedCompany) document.title = `${selectedCompany.name} — Neuly`;
    else if (currentPage === 'person-profile' && selectedPerson) document.title = `${selectedPerson.name} — Neuly`;
    else if (currentPage === 'shared-dataset') document.title = 'Shared Dataset — Neuly';
  }, [currentPage, selectedCompany, selectedPerson]);

  // Restore an existing session cookie on load. Raw fetch: a 401 here
  // just means "not signed in", which isn't an error worth logging.
  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE_URL}/auth/me`, { credentials: 'include' })
      .then(r => (r.ok ? r.json() : null))
      .then(res => { if (!cancelled && res && res.user) setUser(res.user); })
      .catch(() => undefined)
      .finally(() => { if (!cancelled) setAuthChecked(true); });
    return () => { cancelled = true; };
  }, []);

  const openAuth = (mode) => setAuthModal(mode || 'signup');
  const onAuthed = (authedUser) => {
    setUser(authedUser);
    setAuthModal(null);
    window.dispatchEvent(new CustomEvent('neuly:auth', { detail: { user: authedUser } }));
    if (nextAfterAuth) {
      const next = nextAfterAuth;
      setNextAfterAuth(null);
      if (/^https?:\/\//i.test(next)) { openExternal(next); return; }
      if (next.startsWith('/')) { window.location.href = next; return; }
    }
    // Stay where the user was heading; only the marketing page moves to the dashboard
    if (currentPage === 'home') setCurrentPage('dashboard');
    if (currentPage === 'reset-password') setCurrentPage('account');
    window.scrollTo(0, 0);
  };
  const signOut = () => {
    api.post('/auth/logout').catch(() => undefined);
    setUser(null);
    window.dispatchEvent(new CustomEvent('neuly:auth', { detail: { user: null } }));
    setCurrentPage('home');
  };

  const homePage = (
    <>
      <HeroSection setCurrentPage={setCurrentPage} openAuth={openAuth} />
      <LiveHomeSection setCurrentPage={setCurrentPage} />
      <RecruitingSpotlightSection setCurrentPage={setCurrentPage} />
      <SubstancesSection />
      <ResearchHomeSection setCurrentPage={setCurrentPage} />
      <CompaniesHomeSection setCurrentPage={setCurrentPage} />
      <PeopleHomeSection setCurrentPage={setCurrentPage} />
      <EducationHomeSection setCurrentPage={setCurrentPage} />
      <CareHomeSection setCurrentPage={setCurrentPage} />
      <FinalCTA openAuth={openAuth} setCurrentPage={setCurrentPage} />
    </>
  );

  // Signed-in-only pages wait for the session check instead of flashing
  // the marketing page, then prompt for login if there is no session.
  const gated = (element) => {
    if (user) return element;
    if (!authChecked) return <div style={{ minHeight: '100vh' }} />;
    return (
      <div style={{ position: 'relative', zIndex: 1, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '120px 20px' }}>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ fontFamily: '"Fraunces", serif', fontSize: '30px', color: '#fff', marginBottom: '12px' }}>Create a free account to continue</h1>
          <p style={{ color: '#a0a8a4', marginBottom: '24px', maxWidth: '460px' }}>Everything beyond the front page — the live feed, every trial, company, person, study and provider — is for Neuly members. It takes ten seconds.</p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button onClick={() => openAuth('login')} style={sharedStyles.button}>Log in</button>
            <button onClick={() => openAuth('signup')} style={sharedStyles.buttonOutline}>Create account</button>
          </div>
        </div>
      </div>
    );
  };

  const renderPage = () => {
    switch(currentPage) {
      case 'home':
        return homePage;
      case 'dashboard':
        return user ? <DashboardPage user={user} setCurrentPage={setCurrentPage} /> : homePage;
      case 'research':
        return <ResearchAgentPage user={user} />;
      case 'companies':
        return <CompaniesPage user={user} setSelectedCompany={setSelectedCompany} setCurrentPage={setCurrentPage} />;
      case 'company-profile':
        return <CompanyProfilePage company={selectedCompany} setCurrentPage={setCurrentPage} setSelectedPerson={setSelectedPerson} />;
      case 'people':
        return <PeoplePage user={user} setSelectedPerson={setSelectedPerson} setCurrentPage={setCurrentPage} />;
      case 'person-profile':
        return <PersonProfilePage person={selectedPerson} setCurrentPage={setCurrentPage} setSelectedCompany={setSelectedCompany} />;
      case 'education':
        return <EducationPage user={user} />;
      case 'care':
        return <CarePageLive user={user} />;
      case 'partners':
        return <PartnersPage user={user} openAuth={openAuth} setCurrentPage={setCurrentPage} />;
      case 'studies':
        return <StudiesPage user={user} />;
      case 'find-a-trial':
        return <TrialFinderPage user={user} openAuth={openAuth} setCurrentPage={setCurrentPage} />;
      case 'recruiting-console':
        return gated(user && <RecruitingConsolePage user={user} setCurrentPage={setCurrentPage} />);
      case 'jobs':
        return <JobsPage user={user} />;
      case 'events':
        return <EventsPage user={user} />;
      case 'live':
        return <LivePage />;
      case 'pricing':
        return <PricingPage user={user} openAuth={openAuth} setCurrentPage={setCurrentPage} />;
      case 'datasets':
        return <DatasetsPage user={user} openAuth={openAuth} setCurrentPage={setCurrentPage} />;
      case 'shared-dataset':
        return <SharedDatasetPage slug={sharedSlug} openAuth={openAuth} />;
      case 'account':
        return gated(user && <AccountPage user={user} setUser={setUser} setCurrentPage={setCurrentPage} signOut={signOut} />);
      case 'admin':
        return gated(user && <AdminPage user={user} setCurrentPage={setCurrentPage} />);
      case 'reset-password':
        return <ResetPasswordPage onAuthed={onAuthed} openAuth={openAuth} />;
      default:
        return user ? <DashboardPage user={user} setCurrentPage={setCurrentPage} /> : homePage;
    }
  };

  const isMobile = useIsMobile();
  const appMode = Boolean(user) && isMobile;
  // Everything beyond the front pages requires an account
  const pageContent = (!user && !PUBLIC_PAGES.has(currentPage)) ? gated(null) : renderPage();

  return (
    <AuthActionsContext.Provider value={{ user, requireAuth: openAuth, setUser }}>
    <SavesProvider user={user} requireAuth={openAuth}>
    <DatasetsProvider user={user}>
      <div style={{ ...sharedStyles.container, ...(appMode ? { paddingBottom: 'calc(84px + env(safe-area-inset-bottom))' } : {}) }}>
        <a href="#main" className="skip-link">Skip to content</a>
        <AmbientBackground />
        <Navigation user={user} openAuth={openAuth} signOut={signOut} currentPage={currentPage} setCurrentPage={setCurrentPage} />
        <main id="main" tabIndex={-1} style={{ outline: 'none' }}>{pageContent}</main>
        {!appMode && <Footer setCurrentPage={setCurrentPage} />}
        {authModal && <AuthModal mode={authModal} setMode={setAuthModal} onClose={() => { setAuthModal(null); if (!user && !PUBLIC_PAGES.has(currentPage)) setCurrentPage('home'); }} onAuthed={onAuthed} />}
        <ExternalLinkModal />
        <ToastHost />
      </div>
    </DatasetsProvider>
    </SavesProvider>
    </AuthActionsContext.Provider>
  );
};

// API Status Indicator Component
const ApiStatusIndicator = () => {
  const apiData = useApiData();
  const isMobile = useIsMobile();
  useMinuteTick();
  if (!apiData) return null;

  const { usingApi, attempts, lastSync, liveStatus } = apiData;

  // On mobile/tablet the pill would collide with the bottom tab bar
  if (isMobile) return null;

  // Connected → teal "Live Data". While retrying → amber "Connecting…".
  // After several failures the API clearly isn't there (e.g. the frontend is
  // being served without its backend) → red "API offline" instead of
  // pretending a reconnect is imminent. Retries continue in the background.
  const offline = !usingApi && attempts >= 4;
  const color = usingApi ? '#7dd3c0' : offline ? '#e57373' : '#f0b775';
  const label = usingApi
    ? `${liveStatus === 'streaming' ? 'Live' : 'Live Data'}${lastSync ? ` · synced ${liveAgo(lastSync)}` : ''}`
    : offline ? 'API offline' : 'Connecting…';

  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      zIndex: 1000,
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '8px 16px',
      background: `${color}26`,
      border: `1px solid ${color}4d`,
      borderRadius: '20px',
      fontSize: '12px',
      color
    }}>
      <div style={{
        width: '8px',
        height: '8px',
        borderRadius: '50%',
        background: color,
        animation: 'pulse 2s ease-in-out infinite'
      }} />
      {label}
    </div>
  );
};

// Wrapped App with DataProvider
const WrappedApp = () => (
  <DataProvider>
    <App />
    <ApiStatusIndicator />
  </DataProvider>
);

ReactDOM.createRoot(document.getElementById('root')).render(<WrappedApp />);
