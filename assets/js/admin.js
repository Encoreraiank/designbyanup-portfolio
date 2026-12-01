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
  const adminSearchInput = document.getElementById('adminSearchInput');
  const adminFilterCategory = document.getElementById('adminFilterCategory');

  const editModal = document.getElementById('editModal');
  const closeEditModal = document.getElementById('closeEditModal');
  const editProjectForm = document.getElementById('editProjectForm');
  const editTitle = document.getElementById('editTitle');
  const editCategory = document.getElementById('editCategory');
  const editFiles = document.getElementById('editFiles');
  const editFilesLabel = document.getElementById('editFilesLabel');
  const editShowInAll = document.getElementById('editShowInAll');
  const saveEditBtn = document.getElementById('saveEditBtn');
  const editStatus = document.getElementById('editStatus');

  let allCombinedItems = [];
  let editingItem = null;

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
    'tab-contact': ['Resume & Contact', 'Upload a new Resume PDF or update your email, phone, and address.'],
    'tab-messages': ['Messages', 'View inquiries submitted through the Let\'s Connect form on your website.']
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

  const DEFAULT_BIO_1 =
    'I am a creative graphic designer with 3+ years of experience in branding, packaging, e-commerce creatives, and motion graphics. I help brands build strong visual identities and engaging designs that connect with customers and drive results.';
  const DEFAULT_BIO_2 =
    'My goal is to design visuals that not only look good but also communicate brand value and boost engagement.';
  const DEFAULT_SKILLS =
    'Branding & Visual Identity, Packaging & Label Design, Motion Graphics & E-Commerce Design, AI Creative Designer';

  const loadSettings = async () => {
    const [{ data, error }, { data: skillsRow }] = await Promise.all([
      client.from('site_settings').select('*').eq('id', 1).maybeSingle(),
      client.from('portfolio_items').select('id, media_url').eq('media_type', 'site_skills').maybeSingle()
    ]);

    if (error) {
      setStatus(heroStatus, `Database permission needed: ${error.message}`, true);
      return;
    }

    document.getElementById('skillsInput').value =
      (skillsRow && skillsRow.media_url) || DEFAULT_SKILLS;

    if (data) {
      document.getElementById('heroRolesInput').value = data.hero_roles || '';
      document.getElementById('emailInput').value = data.email || '';
      document.getElementById('phoneInput').value = data.phone || '';
      document.getElementById('addressInput').value = data.address || '';
      document.getElementById('bio1Input').value = data.about_bio_1 || DEFAULT_BIO_1;
      document.getElementById('bio2Input').value = data.about_bio_2 || DEFAULT_BIO_2;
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

  const fetchBuiltInProjects = async () => {
    try {
      const resp = await fetch('index.html');
      const htmlText = await resp.text();
      const doc = new DOMParser().parseFromString(htmlText, 'text/html');
      const nodes = doc.querySelectorAll('#portfolioGrid .portfolio-item');
      return Array.from(nodes).map((node) => {
        const cat = node.getAttribute('data-category') || 'ads';
        const showInAll = node.getAttribute('data-all') !== 'false';
        const btn = node.querySelector('.preview-trigger');
        const title = btn ? btn.getAttribute('data-title') || 'Untitled' : 'Untitled';
        const mediaType = btn ? btn.getAttribute('data-type') || 'image' : 'image';
        const imgEl = node.querySelector('img');
        const vidEl = node.querySelector('video');
        const mediaUrl = (btn && btn.getAttribute('data-src')) || (imgEl && imgEl.getAttribute('src')) || (vidEl && vidEl.getAttribute('src')) || '';
        let slides = [];
        if (mediaType === 'gallery' && btn) {
          try { slides = JSON.parse(btn.getAttribute('data-slides') || '[]'); } catch {}
        }
        return {
          isStatic: true,
          staticId: title,
          title,
          category: cat,
          media_type: mediaType,
          media_url: mediaUrl,
          slides,
          show_in_all: showInAll
        };
      });
    } catch {
      return [];
    }
  };

  const renderAdminItems = () => {
    adminItemsGrid.innerHTML = '';
    const q = (adminSearchInput.value || '').trim().toLowerCase();
    const cat = adminFilterCategory.value;

    const filtered = allCombinedItems.filter((item) => {
      const matchCat = cat === 'all' || item.category === cat;
      const matchSearch = !q || item.title.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });

    if (filtered.length === 0) {
      itemsStatus.textContent = 'No matching projects found.';
      itemsStatus.className = 'status-msg';
      return;
    }

    itemsStatus.textContent = '';
    filtered.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'item-card';
      const isVid = item.media_type === 'video';
      const mediaHtml = isVid
        ? `<video src="${item.media_url}" muted playsinline></video>`
        : `<img src="${item.media_url}" alt="${item.title}" loading="lazy" />`;
      const badgeText = item.isStatic ? 'Built-in' : 'Uploaded';

      card.innerHTML = `
        <div class="item-thumb">${mediaHtml}</div>
        <div class="item-body">
          <span class="item-cat">${formatCategoryLabel(item.category)} <span class="item-badge">${badgeText}</span></span>
          <div class="item-title">${item.title}</div>
          <div class="item-actions">
            <a href="${item.media_url}" target="_blank" rel="noopener noreferrer" class="btn"><i class="fa-solid fa-eye"></i> View</a>
            <button type="button" class="btn btn-edit"><i class="fa-solid fa-pen"></i> Edit</button>
            <button type="button" class="btn btn-danger btn-delete"><i class="fa-solid fa-trash"></i> Delete</button>
          </div>
        </div>
      `;

      card.querySelector('.btn-edit').addEventListener('click', () => {
        editingItem = item;
        editTitle.value = item.title;
        if (!editCategory.querySelector(`option[value="${item.category}"]`)) {
          const opt = document.createElement('option');
          opt.value = item.category;
          opt.textContent = formatCategoryLabel(item.category);
          editCategory.appendChild(opt);
        }
        editCategory.value = item.category;
        editShowInAll.checked = !!item.show_in_all;
        editFiles.value = '';
        editFilesLabel.textContent = 'Click to choose new image(s) or video';
        editStatus.textContent = '';
        editModal.classList.remove('hidden');
      });

      card.querySelector('.btn-delete').addEventListener('click', async () => {
        if (!confirm(`Remove "${item.title}" from the live portfolio?`)) return;
        if (item.isStatic) {
          const { error: hideErr } = await client.from('portfolio_items').insert({
            title: item.staticId,
            category: item.category,
            media_type: 'hidden_static',
            media_url: item.staticId,
            show_in_all: false
          });
          if (hideErr) {
            showToast(`Remove failed: ${hideErr.message}`, true);
          } else {
            showToast(`Removed "${item.title}"`);
            loadPortfolioItems();
          }
        } else {
          const { error: delErr } = await client.from('portfolio_items').delete().eq('id', item.id);
          if (delErr) {
            showToast(`Delete failed: ${delErr.message}`, true);
          } else {
            showToast(`Deleted "${item.title}"`);
            loadPortfolioItems();
          }
        }
      });

      adminItemsGrid.appendChild(card);
    });
  };

  adminSearchInput.addEventListener('input', renderAdminItems);
  adminFilterCategory.addEventListener('change', renderAdminItems);
  closeEditModal.addEventListener('click', () => editModal.classList.add('hidden'));
  editFiles.addEventListener('change', () => {
    const c = editFiles.files.length;
    editFilesLabel.textContent = c > 0 ? `${c} replacement file(s) selected` : 'Click to choose new image(s) or video';
  });

  editProjectForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    saveEditBtn.disabled = true;
    setStatus(editStatus, 'Saving changes...');

    try {
      const newTitle = editTitle.value.trim();
      const newCat = editCategory.value;
      const newShowInAll = editShowInAll.checked;
      const picked = Array.from(editFiles.files);

      let newMediaType = editingItem.media_type;
      let newMediaUrl = editingItem.media_url;
      let newSlides = editingItem.slides || [];

      if (picked.length > 0) {
        const urls = [];
        for (const f of picked) {
          const u = await uploadFile(f, `projects/${newCat}`);
          urls.push({ url: u, type: f.type.startsWith('video/') ? 'video' : 'image' });
        }
        newMediaUrl = urls[0].url;
        if (urls.length > 1) {
          newMediaType = 'gallery';
          newSlides = urls.map((u, idx) => ({ label: String(idx + 1), src: u.url, type: u.type }));
        } else if (picked[0].type.startsWith('video/')) {
          newMediaType = 'video';
          newSlides = [];
        } else {
          newMediaType = newCat === 'emailer' ? 'emailer' : 'image';
          newSlides = [];
        }
      }

      if (editingItem.isStatic) {
        // Hide old static item and insert replacement dynamic item
        const { error: hideErr } = await client.from('portfolio_items').insert({
          title: editingItem.staticId,
          category: editingItem.category,
          media_type: 'hidden_static',
          media_url: editingItem.staticId,
          show_in_all: false
        });
        if (hideErr) throw hideErr;

        const { error: insErr } = await client.from('portfolio_items').insert({
          title: newTitle,
          category: newCat,
          media_type: newMediaType,
          media_url: newMediaUrl,
          slides: newSlides,
          show_in_all: newShowInAll
        });
        if (insErr) throw insErr;
      } else {
        const { error: updErr } = await client
          .from('portfolio_items')
          .update({
            title: newTitle,
            category: newCat,
            media_type: newMediaType,
            media_url: newMediaUrl,
            slides: newSlides,
            show_in_all: newShowInAll
          })
          .eq('id', editingItem.id);
        if (updErr) throw updErr;
      }

      showToast(`Updated "${newTitle}"`);
      editModal.classList.add('hidden');
      await loadPortfolioItems();
    } catch (err) {
      setStatus(editStatus, `Save failed: ${err.message}`, true);
    } finally {
      saveEditBtn.disabled = false;
    }
  });

  const loadPortfolioItems = async () => {
    adminItemsGrid.innerHTML = '';
    itemsStatus.textContent = 'Loading all projects...';

    const [{ data, error }, staticItems] = await Promise.all([
      client.from('portfolio_items').select('*').order('created_at', { ascending: false }),
      fetchBuiltInProjects()
    ]);

    if (error) {
      setStatus(itemsStatus, `Database permission needed: ${error.message}`, true);
      return;
    }

    const dbRows = data || [];
    const hiddenStaticIds = new Set(
      dbRows.filter((r) => r.media_type === 'hidden_static').map((r) => r.media_url)
    );
    const dynamicItems = dbRows
      .filter((r) => r.media_type !== 'hidden_static' && r.media_type !== 'site_skills' && r.media_type !== 'contact_message')
      .map((r) => ({ ...r, isStatic: false }));
    const visibleStatic = staticItems.filter((s) => !hiddenStaticIds.has(s.staticId));

    // Render Contact Form Messages in Messages tab
    const messagesList = document.getElementById('messagesList');
    const messagesStatus = document.getElementById('messagesStatus');
    if (messagesList) {
      const msgs = dbRows.filter((r) => r.media_type === 'contact_message');
      messagesList.innerHTML = '';
      if (!msgs.length) {
        messagesStatus.textContent = 'No messages yet.';
      } else {
        messagesStatus.textContent = '';
        msgs.forEach((m) => {
          const bodyText = Array.isArray(m.slides) && m.slides[0] ? m.slides[0].src : '';
          const div = document.createElement('div');
          div.style.cssText = 'background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:16px;';
          div.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px;">
              <strong style="color:#fff;">${m.title}</strong>
              <button type="button" class="btn btn-danger" style="padding:4px 10px;font-size:11px;">Delete</button>
            </div>
            <div style="font-size:12px;color:var(--gold);margin-bottom:8px;">From: ${m.media_url}</div>
            <p style="font-size:13px;color:var(--muted);white-space:pre-wrap;">${bodyText}</p>
          `;
          div.querySelector('button').addEventListener('click', async () => {
            await client.from('portfolio_items').delete().eq('id', m.id);
            loadPortfolioItems();
          });
          messagesList.appendChild(div);
        });
      }
    }

    allCombinedItems = [...dynamicItems, ...visibleStatic];
    statProjectsCount.textContent = allCombinedItems.length;

    // Add any custom categories from uploaded projects into dropdowns
    const addNewOpt = projectCategorySelect.querySelector('option[value="__new__"]');
    allCombinedItems.forEach((item) => {
      if (!projectCategorySelect.querySelector(`option[value="${item.category}"]`)) {
        const opt = document.createElement('option');
        opt.value = item.category;
        opt.textContent = formatCategoryLabel(item.category);
        projectCategorySelect.insertBefore(opt, addNewOpt);
      }
      if (!adminFilterCategory.querySelector(`option[value="${item.category}"]`)) {
        const fOpt = document.createElement('option');
        fOpt.value = item.category;
        fOpt.textContent = formatCategoryLabel(item.category);
        adminFilterCategory.appendChild(fOpt);
      }
    });

    renderAdminItems();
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

      // Save skills list cleanly without altering site_settings schema
      const skillsVal = document.getElementById('skillsInput').value.trim();
      const { data: existingSkills } = await client
        .from('portfolio_items')
        .select('id')
        .eq('media_type', 'site_skills')
        .maybeSingle();
      if (existingSkills) {
        await client.from('portfolio_items').update({ media_url: skillsVal }).eq('id', existingSkills.id);
      } else {
        await client.from('portfolio_items').insert({
          title: 'site_skills',
          category: 'settings',
          media_type: 'site_skills',
          media_url: skillsVal,
          show_in_all: false
        });
      }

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
