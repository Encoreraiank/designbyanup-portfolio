/* ==========================================================================
   Designbyanup — Studio Admin Panel Logic
   ========================================================================== */
document.addEventListener('DOMContentLoaded', async () => {
  const client = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY);
  const bucket = window.SUPABASE_BUCKET || 'portfolio-media';

  const loginSection = document.getElementById('loginSection');
  const dashboardSection = document.getElementById('dashboardSection');
  const loginForm = document.getElementById('loginForm');
  const loginStatus = document.getElementById('loginStatus');
  const logoutBtn = document.getElementById('logoutBtn');

  const statProjectsCount = document.getElementById('statProjectsCount');
  const tabHeading = document.getElementById('tabHeading');
  const tabSub = document.getElementById('tabSub');

  const projectForm = document.getElementById('projectForm');
  const projectCategorySelect = document.getElementById('projectCategory');
  const newCategoryGroup = document.getElementById('newCategoryGroup');
  const newCategoryInput = document.getElementById('newCategoryInput');
  const projectStatus = document.getElementById('projectStatus');
  const addProjectBtn = document.getElementById('addProjectBtn');
  const projectFilesInput = document.getElementById('projectFiles');
  const projectFilesLabel = document.getElementById('projectFilesLabel');
  const selectedFilesGrid = document.getElementById('selectedFilesGrid');
  let queuedFiles = [];

  const heroForm = document.getElementById('heroForm');
  const heroStatus = document.getElementById('heroStatus');
  const saveHeroBtn = document.getElementById('saveHeroBtn');
  const heroBgFile = document.getElementById('heroBgFile');
  const profileImgFile = document.getElementById('profileImgFile');
  const heroPreviewImg = document.getElementById('heroPreviewImg');
  const profilePreviewImg = document.getElementById('profilePreviewImg');
  const heroFileLabel = document.getElementById('heroFileLabel');
  const profileFileLabel = document.getElementById('profileFileLabel');

  const contactSettingsForm = document.getElementById('contactSettingsForm');
  const contactStatus = document.getElementById('contactStatus');
  const saveContactBtn = document.getElementById('saveContactBtn');
  const resumePdfFile = document.getElementById('resumePdfFile');
  const resumeFileLabel = document.getElementById('resumeFileLabel');
  const resumePreviewLink = document.getElementById('resumePreviewLink');

  const adminItemsGrid = document.getElementById('adminItemsGrid');
  const itemsStatus = document.getElementById('itemsStatus');
  const refreshItemsBtn = document.getElementById('refreshItemsBtn');

  const toast = document.getElementById('toast');
  const toastText = document.getElementById('toastText');

  const showToast = (msg, isErr = false) => {
    toastText.textContent = msg;
    toast.className = `toast show ${isErr ? 'err' : ''}`;
    setTimeout(() => toast.classList.remove('show'), 3200);
  };

  const setStatus = (el, msg, isErr = false) => {
    el.textContent = msg;
    el.className = `status-msg ${isErr ? 'status-err' : 'status-ok'}`;
  };

  /* Sidebar Tab Switching */
  const tabMeta = {
    'tab-projects': ['Manage Projects', 'Upload new designs to any category or remove existing dynamic projects.'],
    'tab-hero': ['Hero & Profile', 'Update your hero banner, animated roles, profile photo, and intro bio.'],
    'tab-contact': ['Resume & Contact', 'Upload a new Resume PDF or update your email, phone, and address.']
  };

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-tab');
      document.querySelectorAll('.nav-item').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.add('hidden'));
      document.getElementById(targetId).classList.remove('hidden');
      if (tabMeta[targetId]) {
        tabHeading.textContent = tabMeta[targetId][0];
        tabSub.textContent = tabMeta[targetId][1];
      }
    });
  });

  /* Toggle New Category Input */
  projectCategorySelect.addEventListener('change', () => {
    const isNew = projectCategorySelect.value === '__new__';
    newCategoryGroup.classList.toggle('hidden', !isNew);
    newCategoryInput.required = isNew;
    if (isNew) newCategoryInput.focus();
  });

  const slugifyCategory = (label) =>
    label
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const formatCategoryLabel = (slug) =>
    slug
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

  const renderQueuedFiles = () => {
    selectedFilesGrid.innerHTML = '';
    if (queuedFiles.length === 0) {
      projectFilesLabel.textContent = 'Click to add images or MP4 video (you can add multiple files)';
      return;
    }
    const modeText =
      queuedFiles.length > 1
        ? `${queuedFiles.length} images selected (will open as a Multi-Image Slider)`
        : `1 file selected (${queuedFiles[0].name}) — click again to add more for a slider`;
    projectFilesLabel.textContent = modeText;

    queuedFiles.forEach((file, idx) => {
      const chip = document.createElement('div');
      chip.className = 'selected-file-chip';
      const url = URL.createObjectURL(file);
      const isVid = file.type.startsWith('video/');
      chip.innerHTML = `
        ${isVid ? `<video src="${url}" muted></video>` : `<img src="${url}" alt="${file.name}" />`}
        <button type="button" class="selected-file-remove" aria-label="Remove file">&times;</button>
      `;
      chip.querySelector('.selected-file-remove').addEventListener('click', (e) => {
        e.stopPropagation();
        queuedFiles.splice(idx, 1);
        renderQueuedFiles();
      });
      selectedFilesGrid.appendChild(chip);
    });
  };

  /* Live File Selection Previews (supports adding multiple files in one go OR one by one) */
  projectFilesInput.addEventListener('change', () => {
    const picked = Array.from(projectFilesInput.files);
    if (picked.length) {
      queuedFiles = queuedFiles.concat(picked);
      projectFilesInput.value = '';
      renderQueuedFiles();
    }
  });

  heroBgFile.addEventListener('change', () => {
    const f = heroBgFile.files[0];
    if (f) {
      heroPreviewImg.src = URL.createObjectURL(f);
      heroFileLabel.textContent = `Selected: ${f.name}`;
    }
  });

  profileImgFile.addEventListener('change', () => {
    const f = profileImgFile.files[0];
    if (f) {
      profilePreviewImg.src = URL.createObjectURL(f);
      profileFileLabel.textContent = `Selected: ${f.name}`;
    }
  });

  resumePdfFile.addEventListener('change', () => {
    const f = resumePdfFile.files[0];
    if (f) resumeFileLabel.textContent = `Selected: ${f.name}`;
  });

  const compressImageIfLarge = (file) =>
    new Promise((resolve) => {
      // Only compress static JPG/PNG/WebP images over 2.5 MB; keep GIFs/MP4s untouched
      if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.size <= 2.5 * 1024 * 1024) {
        resolve(file);
        return;
      }
      const img = new Image();
      const objUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        const maxDim = 2200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size) {
              resolve(file);
            } else {
              const newName = file.name.replace(/\.[^.]+$/, '.jpg');
              resolve(new File([blob], newName, { type: 'image/jpeg' }));
            }
          },
          'image/jpeg',
          0.9
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve(file);
      };
      img.src = objUrl;
    });

  const uploadFile = async (rawFile, folder) => {
    const file = await compressImageIfLarge(rawFile);
    if (file.size > 50 * 1024 * 1024) {
      throw new Error(`"${rawFile.name}" is over 50 MB (Supabase Free Plan limit). Please compress the video/GIF under 50 MB.`);
    }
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
      setStatus(heroStatus, `Database permission needed: ${error.message}`, true);
      return;
    }
    if (data) {
      document.getElementById('heroRolesInput').value = data.hero_roles || '';
      document.getElementById('emailInput').value = data.email || '';
      document.getElementById('phoneInput').value = data.phone || '';
      document.getElementById('addressInput').value = data.address || '';
      document.getElementById('bio1Input').value = data.about_bio_1 || '';
      document.getElementById('bio2Input').value = data.about_bio_2 || '';
      if (data.hero_bg_url) {
        heroPreviewImg.src = data.hero_bg_url;
        heroFileLabel.textContent = 'Custom uploaded banner';
      }
      if (data.profile_img_url) {
        profilePreviewImg.src = data.profile_img_url;
        profileFileLabel.textContent = 'Custom uploaded photo';
      }
      if (data.resume_url) {
        resumePreviewLink.href = data.resume_url;
        resumePreviewLink.textContent = 'View Uploaded Resume PDF';
      }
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
      setStatus(itemsStatus, `Database permission needed: ${error.message}`, true);
      return;
    }

    statProjectsCount.textContent = data ? data.length : 0;

    // Add any custom categories from uploaded projects into the dropdown
    if (data && data.length > 0) {
      const addNewOpt = projectCategorySelect.querySelector('option[value="__new__"]');
      data.forEach((item) => {
        if (!projectCategorySelect.querySelector(`option[value="${item.category}"]`)) {
          const opt = document.createElement('option');
          opt.value = item.category;
          opt.textContent = formatCategoryLabel(item.category);
          projectCategorySelect.insertBefore(opt, addNewOpt);
        }
      });
    }

    if (!data || data.length === 0) {
      itemsStatus.textContent = 'No dynamic projects uploaded yet. Use "Add New Project" above.';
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
          showToast(`Delete failed: ${delErr.message}`, true);
        } else {
          showToast(`Deleted "${item.title}"`);
          loadPortfolioItems();
        }
      });

      adminItemsGrid.appendChild(card);
    });
  };

  const showDashboard = async () => {
    loginSection.classList.add('hidden');
    dashboardSection.classList.remove('hidden');
    await Promise.all([loadSettings(), loadPortfolioItems()]);
  };

  const showLogin = () => {
    loginSection.classList.remove('hidden');
    dashboardSection.classList.add('hidden');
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

  heroForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    saveHeroBtn.disabled = true;
    setStatus(heroStatus, 'Saving Hero & Profile...');
    try {
      const payload = {
        id: 1,
        hero_roles: document.getElementById('heroRolesInput').value.trim(),
        about_bio_1: document.getElementById('bio1Input').value.trim(),
        about_bio_2: document.getElementById('bio2Input').value.trim(),
        updated_at: new Date().toISOString()
      };
      if (heroBgFile.files[0]) payload.hero_bg_url = await uploadFile(heroBgFile.files[0], 'hero');
      if (profileImgFile.files[0]) payload.profile_img_url = await uploadFile(profileImgFile.files[0], 'profile');

      const { error } = await client.from('site_settings').upsert(payload, { onConflict: 'id' });
      if (error) throw error;
      setStatus(heroStatus, 'Saved! Live website updated.');
      showToast('Hero & Profile saved!');
      heroBgFile.value = '';
      profileImgFile.value = '';
      await loadSettings();
    } catch (err) {
      setStatus(heroStatus, `Error: ${err.message}`, true);
      showToast(err.message, true);
    } finally {
      saveHeroBtn.disabled = false;
    }
  });

  contactSettingsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    saveContactBtn.disabled = true;
    setStatus(contactStatus, 'Saving Resume & Contact...');
    try {
      const payload = {
        id: 1,
        email: document.getElementById('emailInput').value.trim(),
        phone: document.getElementById('phoneInput').value.trim(),
        address: document.getElementById('addressInput').value.trim(),
        updated_at: new Date().toISOString()
      };
      if (resumePdfFile.files[0]) payload.resume_url = await uploadFile(resumePdfFile.files[0], 'resume');

      const { error } = await client.from('site_settings').upsert(payload, { onConflict: 'id' });
      if (error) throw error;
      setStatus(contactStatus, 'Saved! Live website updated.');
      showToast('Resume & Contact saved!');
      resumePdfFile.value = '';
      resumeFileLabel.textContent = 'Upload New Resume PDF';
      await loadSettings();
    } catch (err) {
      setStatus(contactStatus, `Error: ${err.message}`, true);
      showToast(err.message, true);
    } finally {
      saveContactBtn.disabled = false;
    }
  });

  projectForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!queuedFiles.length) {
      setStatus(projectStatus, 'Please select at least 1 image or video file.', true);
      return;
    }

    addProjectBtn.disabled = true;
    setStatus(projectStatus, 'Uploading media...');
    try {
      const title = document.getElementById('projectTitle').value.trim();
      let category = projectCategorySelect.value;
      if (category === '__new__') {
        const customName = newCategoryInput.value.trim();
        category = slugifyCategory(customName);
        if (!category) throw new Error('Please enter a valid category name.');
      }

      // Auto-detect display mode from files & category
      let mediaType = 'image';
      if (queuedFiles.length > 1) {
        mediaType = 'gallery';
      } else if (queuedFiles[0].type.startsWith('video/')) {
        mediaType = 'video';
      } else if (category === 'emailer') {
        mediaType = 'emailer';
      }

      const showInAll = document.getElementById('showInAll').checked;

      const urls = [];
      for (const file of queuedFiles) {
        const uploadedUrl = await uploadFile(file, `projects/${category}`);
        urls.push({
          url: uploadedUrl,
          type: file.type.startsWith('video/') ? 'video' : 'image'
        });
      }
      const slides =
        mediaType === 'gallery'
          ? urls.map((u, idx) => ({ label: String(idx + 1), src: u.url, type: u.type }))
          : [];

      const { error } = await client.from('portfolio_items').insert({
        title,
        category,
        media_type: mediaType,
        media_url: urls[0].url,
        slides,
        show_in_all: showInAll
      });
      if (error) throw error;

      setStatus(projectStatus, `"${title}" published!`);
      showToast(`Published "${title}"`);
      projectForm.reset();
      queuedFiles = [];
      renderQueuedFiles();
      newCategoryGroup.classList.add('hidden');
      newCategoryInput.required = false;
      document.getElementById('showInAll').checked = true;
      await loadPortfolioItems();
    } catch (err) {
      setStatus(projectStatus, `Upload failed: ${err.message}`, true);
      showToast(err.message, true);
    } finally {
      addProjectBtn.disabled = false;
    }
  });

  refreshItemsBtn.addEventListener('click', loadPortfolioItems);
});
