/* ==========================================================================
   Designbyanup — Admin Panel Logic (Supabase Auth, Storage & DB)
   ========================================================================== */
document.addEventListener('DOMContentLoaded', async () => {
  const client = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY);
  const bucket = window.SUPABASE_BUCKET || 'portfolio-media';

  const loginSection = document.getElementById('loginSection');
  const dashboardSection = document.getElementById('dashboardSection');
  const logoutBtn = document.getElementById('logoutBtn');

  const loginForm = document.getElementById('loginForm');
  const loginStatus = document.getElementById('loginStatus');

  const settingsForm = document.getElementById('settingsForm');
  const settingsStatus = document.getElementById('settingsStatus');
  const saveSettingsBtn = document.getElementById('saveSettingsBtn');

  const projectForm = document.getElementById('projectForm');
  const projectStatus = document.getElementById('projectStatus');
  const addProjectBtn = document.getElementById('addProjectBtn');

  const adminItemsGrid = document.getElementById('adminItemsGrid');
  const itemsStatus = document.getElementById('itemsStatus');
  const refreshItemsBtn = document.getElementById('refreshItemsBtn');

  const setStatus = (el, msg, isErr = false) => {
    el.textContent = msg;
    el.className = `status-msg ${isErr ? 'status-err' : 'status-ok'}`;
  };

  const uploadFile = async (file, folder) => {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${folder}/${Date.now()}_${safeName}`;
    const { error } = await client.storage.from(bucket).upload(path, file, { upsert: true });
    if (error) throw error;
    const { data } = client.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  };

  const loadSettings = async () => {
    const { data, error } = await client.from('site_settings').select('*').eq('id', 1).maybeSingle();
    if (error) {
      setStatus(settingsStatus, `Could not load settings: ${error.message}`, true);
      return;
    }
    if (data) {
      document.getElementById('heroRolesInput').value = data.hero_roles || '';
      document.getElementById('emailInput').value = data.email || '';
      document.getElementById('phoneInput').value = data.phone || '';
      document.getElementById('addressInput').value = data.address || '';
      document.getElementById('bio1Input').value = data.about_bio_1 || '';
      document.getElementById('bio2Input').value = data.about_bio_2 || '';
    }
  };

  const loadPortfolioItems = async () => {
    adminItemsGrid.innerHTML = '';
    itemsStatus.textContent = 'Loading...';
    const { data, error } = await client
      .from('portfolio_items')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      setStatus(itemsStatus, `Error loading items: ${error.message}`, true);
      return;
    }

    if (!data || data.length === 0) {
      itemsStatus.textContent = 'No dynamic projects uploaded yet. Use the form above to add new projects.';
      itemsStatus.className = 'status-msg';
      return;
    }

    itemsStatus.textContent = '';
    data.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'item-card';
      const mediaHtml =
        item.media_type === 'video'
          ? `<video src="${item.media_url}" muted playsinline></video>`
          : `<img src="${item.media_url}" alt="${item.title}" />`;

      card.innerHTML = `
        <div class="item-thumb">${mediaHtml}</div>
        <div class="item-body">
          <span class="item-cat">${item.category} &bull; ${item.media_type}</span>
          <div class="item-title">${item.title}</div>
          <div class="item-actions">
            <button type="button" class="btn btn-danger btn-delete" data-id="${item.id}">
              <i class="fa-solid fa-trash"></i> Delete
            </button>
          </div>
        </div>
      `;

      card.querySelector('.btn-delete').addEventListener('click', async () => {
        if (!confirm(`Delete "${item.title}"?`)) return;
        const { error: delErr } = await client.from('portfolio_items').delete().eq('id', item.id);
        if (delErr) {
          setStatus(itemsStatus, `Delete failed: ${delErr.message}`, true);
        } else {
          loadPortfolioItems();
        }
      });

      adminItemsGrid.appendChild(card);
    });
  };

  const showDashboard = async () => {
    loginSection.classList.add('hidden');
    dashboardSection.classList.remove('hidden');
    logoutBtn.classList.remove('hidden');
    await Promise.all([loadSettings(), loadPortfolioItems()]);
  };

  const showLogin = () => {
    loginSection.classList.remove('hidden');
    dashboardSection.classList.add('hidden');
    logoutBtn.classList.add('hidden');
  };

  const { data: sessionData } = await client.auth.getSession();
  if (sessionData?.session) {
    showDashboard();
  } else {
    showLogin();
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    loginStatus.textContent = 'Signing in...';

    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) {
      setStatus(loginStatus, error.message, true);
    } else {
      loginStatus.textContent = '';
      showDashboard();
    }
  });

  logoutBtn.addEventListener('click', async () => {
    await client.auth.signOut();
    showLogin();
  });

  settingsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    saveSettingsBtn.disabled = true;
    setStatus(settingsStatus, 'Saving settings...');

    try {
      const payload = {
        id: 1,
        hero_roles: document.getElementById('heroRolesInput').value.trim(),
        email: document.getElementById('emailInput').value.trim(),
        phone: document.getElementById('phoneInput').value.trim(),
        address: document.getElementById('addressInput').value.trim(),
        about_bio_1: document.getElementById('bio1Input').value.trim(),
        about_bio_2: document.getElementById('bio2Input').value.trim(),
        updated_at: new Date().toISOString()
      };

      const heroFile = document.getElementById('heroBgFile').files[0];
      if (heroFile) payload.hero_bg_url = await uploadFile(heroFile, 'hero');

      const profileFile = document.getElementById('profileImgFile').files[0];
      if (profileFile) payload.profile_img_url = await uploadFile(profileFile, 'profile');

      const resumeFile = document.getElementById('resumePdfFile').files[0];
      if (resumeFile) payload.resume_url = await uploadFile(resumeFile, 'resume');

      const { error } = await client.from('site_settings').upsert(payload, { onConflict: 'id' });
      if (error) throw error;

      setStatus(settingsStatus, 'Site settings saved! Refresh live site to view changes.');
      settingsForm.reset();
      await loadSettings();
    } catch (err) {
      setStatus(settingsStatus, `Error: ${err.message}`, true);
    } finally {
      saveSettingsBtn.disabled = false;
    }
  });

  projectForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const files = Array.from(document.getElementById('projectFiles').files);
    if (!files.length) return;

    addProjectBtn.disabled = true;
    setStatus(projectStatus, 'Uploading media...');

    try {
      const title = document.getElementById('projectTitle').value.trim();
      const category = document.getElementById('projectCategory').value;
      const mediaType = document.getElementById('projectType').value;
      const showInAll = document.getElementById('showInAll').checked;

      const urls = [];
      for (const file of files) {
        urls.push(await uploadFile(file, `projects/${category}`));
      }

      const slides =
        mediaType === 'gallery'
          ? urls.map((u, idx) => ({ label: String(idx + 1), src: u }))
          : [];

      const { error } = await client.from('portfolio_items').insert({
        title,
        category,
        media_type: mediaType,
        media_url: urls[0],
        slides,
        show_in_all: showInAll
      });

      if (error) throw error;

      setStatus(projectStatus, `"${title}" published successfully!`);
      projectForm.reset();
      document.getElementById('showInAll').checked = true;
      await loadPortfolioItems();
    } catch (err) {
      setStatus(projectStatus, `Upload failed: ${err.message}`, true);
    } finally {
      addProjectBtn.disabled = false;
    }
  });

  refreshItemsBtn.addEventListener('click', loadPortfolioItems);
});
