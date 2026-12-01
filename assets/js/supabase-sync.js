/* ==========================================================================
   Designbyanup — Live Supabase Sync for index.html
   ========================================================================== */
(async function syncPortfolioFromSupabase() {
  if (!window.supabase || !window.SUPABASE_URL || !window.SUPABASE_KEY) return;

  try {
    const client = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY);

    /* 1. Sync Site Settings (Hero, Profile, Resume, Bio, Contact) */
    const { data: settings, error: settingsErr } = await client
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (!settingsErr && settings) {
      if (settings.hero_bg_url) {
        const heroImg = document.querySelector('.hero-bg-img');
        if (heroImg) heroImg.src = settings.hero_bg_url;
      }

      if (settings.profile_img_url) {
        const profileImg = document.querySelector('.about-profile-img');
        if (profileImg) profileImg.src = settings.profile_img_url;
      }

      if (settings.resume_url) {
        const resumeLink = document.querySelector('a.nav-link[href$=".pdf"]');
        if (resumeLink) resumeLink.href = settings.resume_url;
      }

      if (settings.hero_roles && window.PortfolioApp?.setHeroRoles) {
        const rolesArr = settings.hero_roles
          .split(',')
          .map((r) => r.trim())
          .filter(Boolean);
        if (rolesArr.length) window.PortfolioApp.setHeroRoles(rolesArr);
      }

      if (settings.about_bio_1 || settings.about_bio_2) {
        const bios = document.querySelectorAll('.about-content .about-text');
        if (settings.about_bio_1 && bios[0]) bios[0].textContent = settings.about_bio_1;
        if (settings.about_bio_2 && bios[1]) bios[1].textContent = settings.about_bio_2;
      }

      const contactItems = document.querySelectorAll('.hero-contact-item p span');
      if (settings.email && contactItems[0]) {
        contactItems[0].innerHTML = `<a href="mailto:${settings.email}">${settings.email}</a>`;
      }
      if (settings.phone && contactItems[1]) {
        contactItems[1].innerHTML = `<a href="tel:${settings.phone}">${settings.phone}</a>`;
      }
      if (settings.address && contactItems[2]) {
        contactItems[2].textContent = settings.address;
      }
    }

    /* 2. Sync Dynamic Portfolio Items */
    const { data: items, error: itemsErr } = await client
      .from('portfolio_items')
      .select('*')
      .order('created_at', { ascending: false });

    if (!itemsErr && Array.isArray(items) && items.length > 0) {
      const grid = document.getElementById('portfolioGrid');
      if (!grid) return;

      // 2a. Sync Profile Skills if customized in admin
      const skillsRow = items.find((i) => i.media_type === 'site_skills');
      if (skillsRow && skillsRow.media_url) {
        const skillsListEl = document.querySelector('.skills-list');
        const skillNames = skillsRow.media_url
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        if (skillsListEl && skillNames.length) {
          skillsListEl.innerHTML = skillNames
            .map((name) => `<li><span class="skill-dot"></span>${name}</li>`)
            .join('');
        }
      }

      // 2b. Remove any built-in static projects that the admin chose to hide/delete/replace
      const hiddenIds = new Set(
        items.filter((i) => i.media_type === 'hidden_static').map((i) => i.media_url)
      );
      if (hiddenIds.size > 0) {
        grid.querySelectorAll('.portfolio-item').forEach((el) => {
          const btn = el.querySelector('.preview-trigger');
          const staticId = btn ? btn.getAttribute('data-title') || '' : '';
          if (hiddenIds.has(staticId)) {
            el.remove();
          }
        });
      }

      const categoryLabelMap = {
        ads: 'Ads',
        ecommerce: 'E-Commerce',
        branding: 'Branding',
        packaging: 'Packaging',
        'social-media': 'Social Media',
        'motion-graphics': 'Motion Graphics',
        'ai-visuals': 'AI Visuals',
        emailer: 'Emailer'
      };

      const frag = document.createDocumentFragment();

      items
        .filter((item) => item.media_type !== 'hidden_static' && item.media_type !== 'site_skills' && item.media_type !== 'contact_message')
        .forEach((item) => {
        const wrapper = document.createElement('div');
        wrapper.className = 'portfolio-item';
        wrapper.setAttribute('data-category', item.category);
        if (!item.show_in_all) {
          wrapper.setAttribute('data-all', 'false');
        }

        const thumbClass = item.media_type === 'emailer' ? 'portfolio-thumb thumb-top' : 'portfolio-thumb';
        const isVideo = item.media_type === 'video';
        const mediaEl = isVideo
          ? `<video src="${item.media_url}" muted loop autoplay playsinline></video>`
          : `<img src="${item.media_url}" alt="${item.title}" loading="lazy" />`;

        const catLabel =
          categoryLabelMap[item.category] ||
          item.category
            .split('-')
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(' ');

        // Auto-add filter tab on index.html if this is a newly created custom category
        const filtersBar = document.querySelector('.portfolio-filters');
        if (filtersBar && !filtersBar.querySelector(`.filter-btn[data-filter="${item.category}"]`)) {
          const newBtn = document.createElement('button');
          newBtn.className = 'filter-btn';
          newBtn.setAttribute('data-filter', item.category);
          newBtn.textContent = catLabel;
          newBtn.addEventListener('click', () => {
            filtersBar.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
            newBtn.classList.add('active');
            if (window.PortfolioApp?.applyFilter) window.PortfolioApp.applyFilter(item.category);
          });
          filtersBar.appendChild(newBtn);
        }
        const hasGallery = item.media_type === 'gallery' && Array.isArray(item.slides) && item.slides.length > 0;
        const slidesAttr = hasGallery ? `data-slides='${JSON.stringify(item.slides)}'` : `data-src="${item.media_url}"`;
        const iconClass = isVideo ? 'fa-solid fa-play' : 'fa-solid fa-magnifying-glass-plus';

        wrapper.innerHTML = `
          <div class="portfolio-box">
            <div class="${thumbClass}">
              ${mediaEl}
            </div>
            <div class="portfolio-overlay">
              <div class="portfolio-overlay-content">
                <h4>${item.title}</h4>
                <span>${catLabel}</span>
                <div class="portfolio-actions">
                  <button class="portfolio-action-btn preview-trigger" data-type="${item.media_type}" ${slidesAttr} data-title="${item.title}" aria-label="Preview ${item.title}">
                    <i class="${iconClass}"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>
        `;

        frag.appendChild(wrapper);
      });

      grid.prepend(frag);
      if (window.PortfolioApp?.refreshPortfolio) {
        window.PortfolioApp.refreshPortfolio();
      }
    }
  } catch (err) {
    console.warn('Supabase sync skipped:', err.message);
  }
})();
