/* Routemark accounts (optional). On when SUPABASE_URL and SUPABASE_ANON_KEY are filled in.
   The publishable key is meant to be public; Row Level Security (quest/setup/schema.sql) keeps each
   person's rows private. Uses Supabase email magic links: no passwords are stored. */
window.RA = (function () {
  const SUPABASE_URL = 'https://lhhcizwyskfyzlzwcgqy.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_br4MxNHet4_80MUa3sww4A_cXEnmVKQ'; // publishable key (public by design)
  const SDK = '/quest/vendor/supabase-js-2.121.0.js'; // self-hosted copy of @supabase/supabase-js (MIT), no third-party CDN

  let client = null, loading = null;
  const enabled = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY);

  function load() {
    if (!enabled()) return Promise.resolve(null);
    if (client) return Promise.resolve(client);
    if (!loading) loading = new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = SDK; s.async = true;
      s.onload = () => { client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY); ok(client); };
      s.onerror = () => fail(new Error('Could not load the sign-in service'));
      document.head.appendChild(s);
    });
    return loading;
  }
  async function user() {
    const c = await load(); if (!c) return null;
    const { data } = await c.auth.getSession();
    return data.session ? data.session.user : null;
  }
  async function signIn(email, redirect) {
    const c = await load();
    const { error } = await c.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect } });
    if (error) throw error;
  }
  async function signOut() { const c = await load(); if (c) await c.auth.signOut(); }

  // Copy this phone's stamps and finished quests into the account. Demo stamps are skipped.
  async function sync(courses, readLocal) {
    const c = await load(), u = await user(); if (!c || !u) return;
    const visits = [], done = [];
    for (const id of Object.keys(courses)) {
      const s = readLocal(id);
      for (const [step, p] of Object.entries(s.p || {})) if (!p.sim) visits.push({ user_id: u.id, area: courses[id].area, course_id: id, step_id: step, stamped_at: new Date(p.t).toISOString() });
      if (s.r && !s.r.sim) done.push({ user_id: u.id, area: courses[id].area, course_id: id, serial: s.r.serial, home_country: s.r.home || null, finished_at: new Date(s.r.t).toISOString() });
    }
    if (visits.length) { const { error } = await c.from('quest_visits').upsert(visits, { onConflict: 'user_id,course_id,step_id', ignoreDuplicates: true }); if (error) throw error; }
    if (done.length) { const { error } = await c.from('quest_finishes').upsert(done, { onConflict: 'user_id,course_id', ignoreDuplicates: true }); if (error) throw error; }
  }
  async function mine() {
    const c = await load(), u = await user(); if (!c || !u) return null;
    const [v, f] = await Promise.all([
      c.from('quest_visits').select('course_id,step_id,stamped_at'),
      c.from('quest_finishes').select('course_id,serial,finished_at')
    ]);
    if (v.error) throw v.error; if (f.error) throw f.error;
    return { visits: v.data, finishes: f.data };
  }
  async function deleteMe() {
    const c = await load(); if (!c) return;
    const { error } = await c.rpc('delete_my_account'); if (error) throw error;
    await c.auth.signOut();
  }
  return { enabled, client: load, user, signIn, signOut, sync, mine, deleteMe, onChange: async f => { const c = await load(); if (c) c.auth.onAuthStateChange(() => f()); } };
})();
