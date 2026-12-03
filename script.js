(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.querySelector('.site-header');
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // Scroll entrance: each block rises and fades in once. Without IntersectionObserver (or with reduced motion) nothing is hidden.
  var revealObserver = ('IntersectionObserver' in window && !reduceMotion) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      revealObserver.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }) : null;
  var reveal = function (el, step) {
    if (!revealObserver) return;
    el.style.setProperty('--i', String(Math.min(step || 0, 4)));
    el.classList.add('reveal');
    revealObserver.observe(el);
  };
  document.querySelectorAll('.section-heading, .theme-card, .path, .pack, .pack-cta, .service-grid, .about-copy, .promise-copy, .comparison, .faq-intro, .questions, .social-grid, .work-cta, .gallery-cta-inner, .contact-copy, .form').forEach(function (el) {
    reveal(el, el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0);
  });

  var menuButton = document.querySelector('.nav-toggle');
  var menu = document.getElementById('nav-links');
  var setMenu = function (open) {
    if (!menuButton || !menu) return;
    menu.classList.toggle('is-open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  if (menuButton && menu) {
    menuButton.addEventListener('click', function () {
      setMenu(menuButton.getAttribute('aria-expanded') !== 'true');
    });
    menu.addEventListener('click', function (event) {
      if (event.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menuButton.focus();
      }
    });
  }

  if (header) {
    var updateHeader = function () { header.classList.toggle('is-scrolled', window.scrollY > 24); };
    window.addEventListener('scroll', updateHeader, { passive: true });
    updateHeader();
  }

  var range = document.getElementById('comparison-range');
  var comparison = document.getElementById('comparison-frame');
  if (range && comparison) {
    var setComparison = function (value) {
      var split = Math.max(Number(range.min), Math.min(Number(range.max), Math.round(value)));
      range.value = String(split);
      comparison.style.setProperty('--split', split + '%');
      range.setAttribute('aria-valuetext', split + ' percent finished photo');
    };
    var updateFromPointer = function (event) {
      var bounds = comparison.getBoundingClientRect();
      setComparison(((event.clientX - bounds.left) / bounds.width) * 100);
    };
    var activePointer = null;
    range.addEventListener('input', function () {
      setComparison(range.value);
    });
    comparison.addEventListener('pointerdown', function (event) {
      if (event.button !== 0) return;
      activePointer = event.pointerId;
      comparison.setPointerCapture(activePointer);
      updateFromPointer(event);
    });
    comparison.addEventListener('pointermove', function (event) {
      if (event.pointerId === activePointer) updateFromPointer(event);
    });
    comparison.addEventListener('pointerup', function (event) {
      if (event.pointerId === activePointer) activePointer = null;
    });
    comparison.addEventListener('pointercancel', function () {
      activePointer = null;
    });
    comparison.addEventListener('lostpointercapture', function () {
      activePointer = null;
    });
  }

  var gallery = document.querySelector('.gallery');
  var filters = document.querySelector('.gallery-filters');
  var count = document.getElementById('frame-count');
  var empty = document.querySelector('.gallery-empty');
  var activeFilter = 'all';
  var updateGallery = function () {
    if (!gallery) return;
    var visibleCount = 0;
    gallery.querySelectorAll('.shot').forEach(function (shot) {
      var isVisible = activeFilter === 'all' || shot.dataset.category === activeFilter;
      shot.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    });
    if (count) count.innerHTML = String(visibleCount).padStart(2, '0') + ' <span>frames</span>';
    if (empty && visibleCount) empty.hidden = true;
    else if (empty && activeFilter !== 'all') {
      empty.textContent = 'No frames in this little corner yet. Try another filter?';
      empty.hidden = false;
    } else if (empty) {
      empty.textContent = 'No photos found in the studio library yet.';
      empty.hidden = false;
    }
  };
  updateGallery();
  if (filters) {
    filters.addEventListener('click', function (event) {
      var button = event.target.closest('[data-filter]');
      if (!button) return;
      activeFilter = button.dataset.filter;
      filters.querySelectorAll('[data-filter]').forEach(function (filter) {
        filter.setAttribute('aria-pressed', String(filter === button));
      });
      updateGallery();
    });
  }

  var safePhotoPath = function (file) {
    return file.split('/').map(encodeURIComponent).join('/');
  };
  var setLibraryPhoto = function (image, photo, alt) {
    if (!image || !photo) return;
    var imagePath = 'assets/photos/' + safePhotoPath(photo.file);
    image.alt = typeof alt === 'string' ? alt : (photo.alt || photo.caption);
    if (image.dataset.libraryPhoto === 'featured') {
      var caption = image.closest('.hero-photo').querySelector('.photo-caption');
      if (caption) caption.textContent = photo.caption;
    }
    image.addEventListener('load', function () { image.classList.remove('is-unloaded'); }, { once: true });
    image.addEventListener('error', function () {
      image.classList.add('is-unloaded');
      console.error('Unable to load studio photo: ' + imagePath);
    }, { once: true });
    image.src = imagePath;
  };
  if (gallery || document.querySelector('[data-library-photo]')) {
    fetch('assets/photos/gallery.json')
      .then(function (response) {
        if (!response.ok) throw new Error('Photo manifest request failed: ' + response.status);
        return response.json();
      })
      .then(function (photos) {
        if (!Array.isArray(photos)) throw new Error('Photo manifest must be an array.');
        photos.forEach(function (photo, index) {
          if (!photo || typeof photo.file !== 'string' || typeof photo.caption !== 'string' ||
              typeof photo.category !== 'string' || typeof photo.categoryLabel !== 'string' ||
              !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(photo.category) ||
              !/^[A-Za-z0-9_][A-Za-z0-9 _-]*(?:\/[A-Za-z0-9_][A-Za-z0-9 _-]*)*\.(avif|webp|jpe?g|png|gif|bmp)$/i.test(photo.file)) {
            throw new Error('Photo manifest contains an invalid entry.');
          }
          if (photo.alt !== undefined && typeof photo.alt !== 'string') throw new Error('Photo alt text must be a string.');
          if (photo.tags !== undefined && (!Array.isArray(photo.tags) || !photo.tags.every(function (tag) { return typeof tag === 'string'; }))) {
            throw new Error('Photo tags must be an array of strings.');
          }
        });
        if (gallery) {
          var imageSchema = document.createElement('script');
          imageSchema.type = 'application/ld+json';
          imageSchema.textContent = JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: 'Stay Tilted cosplay, portrait and event photography gallery',
            itemListElement: photos.map(function (photo, index) {
              var image = {
                '@type': 'ImageObject',
                name: photo.caption,
                description: photo.alt || photo.caption,
                contentUrl: new URL('assets/photos/' + safePhotoPath(photo.file), document.baseURI).href,
                creator: { '@type': 'Organization', name: 'Stay Tilted' }
              };
              if (Array.isArray(photo.tags) && photo.tags.length) image.keywords = photo.tags.join(', ');
              return { '@type': 'ListItem', position: index + 1, item: image };
            })
          });
          document.head.appendChild(imageSchema);
        }
        var featuredPhoto = photos[0];
        setLibraryPhoto(document.querySelector('[data-library-photo="featured"]'), featuredPhoto);
        setLibraryPhoto(document.querySelector('[data-library-photo="comparison-base"]'), featuredPhoto);
        setLibraryPhoto(document.querySelector('[data-library-photo="comparison-finish"]'), featuredPhoto, '');

        // The landing page sets data-limit to show a few thumbnails; the gallery page shows everything.
        var limit = gallery ? parseInt(gallery.dataset.limit, 10) : 0;
        var shown = !gallery ? [] : (limit > 0 ? photos.slice(0, limit) : photos);
        var totalLabel = document.getElementById('gallery-total');
        if (totalLabel) totalLabel.textContent = String(photos.length).padStart(2, '0');

        shown.forEach(function (photo, index) {
          var imagePath = 'assets/photos/' + safePhotoPath(photo.file);
          var figure = document.createElement('figure');
          figure.className = 'shot';
          figure.dataset.category = photo.category;
          var button = document.createElement('button');
          button.className = 'shot-open';
          button.type = 'button';
          button.setAttribute('aria-label', 'View larger: ' + photo.caption);
          var image = new Image();
          image.src = imagePath;
          image.alt = photo.alt || photo.caption;
          image.loading = 'lazy';
          image.decoding = 'async';
          image.addEventListener('error', function () {
            console.error('Unable to load studio photo: ' + imagePath);
            figure.remove();
            updateGallery();
          }, { once: true });
          var overlay = document.createElement('span');
          overlay.className = 'shot-overlay';
          var text = document.createElement('span');
          var category = document.createElement('small');
          category.textContent = photo.categoryLabel;
          var title = document.createElement('strong');
          title.textContent = photo.caption;
          text.append(category, title);
          var zoom = document.createElement('span');
          zoom.className = 'zoom-icon';
          zoom.setAttribute('aria-hidden', 'true');
          zoom.textContent = '↗';
          overlay.append(text, zoom);
          button.append(image, overlay);
          var caption = document.createElement('figcaption');
          caption.append(document.createTextNode(photo.caption));
          var position = document.createElement('span');
          position.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(shown.length).padStart(2, '0');
          caption.appendChild(position);
          figure.append(button, caption);
          gallery.appendChild(figure);
          reveal(figure, index % 3);

          if (filters && !filters.querySelector('[data-filter="' + photo.category + '"]')) {
            var filter = document.createElement('button');
            filter.className = 'filter-chip';
            filter.type = 'button';
            filter.dataset.filter = photo.category;
            filter.setAttribute('aria-pressed', 'false');
            filter.textContent = photo.categoryLabel;
            filters.appendChild(filter);
          }
        });
        if (empty) {
          empty.textContent = photos.length ? 'No frames in this little corner yet. Try another filter?' : 'No photos found in the studio library yet.';
        }
        if (filters) {
          filters.querySelectorAll('[data-filter]').forEach(function (chip) {
            var n = chip.dataset.filter === 'all' ? shown.length : shown.filter(function (p) { return p.category === chip.dataset.filter; }).length;
            var badge = document.createElement('span');
            badge.className = 'chip-count';
            badge.textContent = String(n);
            chip.append(' ', badge);
          });
        }
        updateGallery();
        // gallery.html#cosplay opens the gallery already filtered to that category
        var hash = decodeURIComponent((window.location.hash || '').slice(1)).replace(/[^a-z0-9-]/g, '');
        var hashChip = filters && hash ? filters.querySelector('[data-filter="' + hash + '"]') : null;
        if (hashChip) hashChip.click();
      })
      .catch(function (error) {
        console.error('Unable to load additional gallery photos.', error);
        if (empty) {
          empty.textContent = 'The studio photos could not load just now. Please try again later.';
          empty.hidden = false;
        }
      });
  }

  var igFeed = document.getElementById('ig-feed');
  if (igFeed) {
    fetch('assets/instagram.txt')
      .then(function (response) {
        if (!response.ok) throw new Error('Instagram list request failed: ' + response.status);
        return response.text();
      })
      .then(function (text) {
        // shortcut: newest-first list capped at 12 embeds, raise the cap if the feed should show more
        var urls = text.split(/\r?\n/).map(function (line) { return line.trim(); }).filter(function (line) {
          return /^https:\/\/www\.instagram\.com\/(p|reel)\/[A-Za-z0-9_-]+\/?(\?.*)?$/.test(line);
        }).slice(0, 12);
        if (!urls.length) return;
        var igHeading = document.getElementById('ig-heading');
        if (igHeading) igHeading.hidden = false;
        urls.forEach(function (url) {
          var post = document.createElement('blockquote');
          post.className = 'instagram-media';
          post.dataset.instgrmPermalink = url;
          post.dataset.instgrmVersion = '14';
          post.style.cssText = 'margin:0;width:100%;min-width:326px;max-width:540px';
          var box = document.createElement('div');
          box.className = 'ig-post';
          box.appendChild(post);
          igFeed.appendChild(box);
        });
        var embedScript = document.createElement('script');
        embedScript.async = true;
        embedScript.src = 'https://www.instagram.com/embed.js';
        document.body.appendChild(embedScript);
      })
      .catch(function (error) { console.error('Unable to load Instagram posts.', error); });
  }

  var themeCard = document.getElementById('theme-card');
  if (themeCard) {
    fetch('assets/theme.json')
      .then(function (response) {
        if (!response.ok) throw new Error('Theme request failed: ' + response.status);
        return response.json();
      })
      .then(function (theme) {
        if (!theme || typeof theme.name !== 'string' || !theme.name) return; // no name: card stays hidden
        document.getElementById('theme-name').textContent = theme.name;
        document.getElementById('theme-blurb').textContent = theme.blurb || '';
        document.getElementById('theme-until').textContent = theme.until || 'Now on set';
        var themeImage = document.getElementById('theme-image');
        if (typeof theme.image === 'string' && theme.image) {
          themeImage.src = safePhotoPath(theme.image);
          themeImage.alt = theme.imageAlt || 'The ' + theme.name + ' set in the studio';
        }
        themeCard.hidden = false;
      })
      .catch(function (error) { console.error('Unable to load the current theme.', error); });
  }

  var lightbox = document.getElementById('lightbox');
  if (gallery && lightbox && typeof lightbox.showModal === 'function') {
    var lightboxImage = lightbox.querySelector('.lb-img');
    var lightboxCaption = lightbox.querySelector('.lb-caption');
    var lightboxCount = lightbox.querySelector('.lb-count');
    var previous = lightbox.querySelector('.lb-prev');
    var next = lightbox.querySelector('.lb-next');
    var close = lightbox.querySelector('.lb-close');
    var openButtons = [];
    var currentIndex = 0;
    var previousFocus = null;
    var renderPhoto = function () {
      var button = openButtons[currentIndex];
      var image = button.querySelector('img');
      var figure = button.closest('.shot');
      lightboxImage.src = image.currentSrc || image.src;
      lightboxImage.alt = image.alt;
      lightboxCaption.textContent = image.alt;
      lightboxCount.textContent = (currentIndex + 1) + ' / ' + openButtons.length;
      previous.hidden = openButtons.length < 2;
      next.hidden = openButtons.length < 2;
    };
    var movePhoto = function (step) {
      if (openButtons.length < 2) return;
      currentIndex = (currentIndex + step + openButtons.length) % openButtons.length;
      renderPhoto();
    };
    gallery.addEventListener('click', function (event) {
      var button = event.target.closest('.shot-open');
      if (!button) return;
      openButtons = Array.prototype.slice.call(gallery.querySelectorAll('.shot:not([hidden]) .shot-open'));
      currentIndex = Math.max(0, openButtons.indexOf(button));
      previousFocus = button;
      renderPhoto();
      lightbox.showModal();
      close.focus();
    });
    close.addEventListener('click', function () { lightbox.close(); });
    previous.addEventListener('click', function () { movePhoto(-1); });
    next.addEventListener('click', function () { movePhoto(1); });
    lightbox.addEventListener('click', function (event) {
      if (event.target === lightbox) lightbox.close();
    });
    lightbox.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft') movePhoto(-1);
      if (event.key === 'ArrowRight') movePhoto(1);
      if (event.key === 'Escape') lightbox.close();
    });
    lightbox.addEventListener('close', function () {
      if (previousFocus && previousFocus.isConnected) previousFocus.focus();
    });
    var touchStartX = null;
    lightbox.addEventListener('touchstart', function (event) {
      touchStartX = event.changedTouches[0].clientX;
    }, { passive: true });
    lightbox.addEventListener('touchend', function (event) {
      if (touchStartX === null) return;
      var distance = event.changedTouches[0].clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(distance) > 48) movePhoto(distance < 0 ? 1 : -1);
    }, { passive: true });
  }

  var select = document.getElementById('f-type');
  document.querySelectorAll('[data-type]').forEach(function (link) {
    link.addEventListener('click', function () {
      if (select) select.value = link.dataset.type;
    });
  });

  var form = document.getElementById('enquiry');
  var status = document.getElementById('form-status');
  if (form && status) {
    var fields = [
      { input: document.getElementById('f-name'), error: document.getElementById('name-error'), message: 'Tell us your name so we know what to call you.' },
      { input: document.getElementById('f-email'), error: document.getElementById('email-error'), message: 'Add a valid email address so we can write back.' },
      { input: document.getElementById('f-type'), error: document.getElementById('type-error'), message: 'Choose what we’ll be shooting together.' },
      { input: document.getElementById('f-message'), error: document.getElementById('message-error'), message: 'A few words about what you’re picturing would be lovely.' }
    ];
    var validateField = function (field) {
      var valid = field.input.checkValidity();
      field.input.setAttribute('aria-invalid', String(!valid));
      field.error.textContent = valid ? '' : field.message;
      return valid;
    };
    fields.forEach(function (field) {
      field.input.addEventListener('blur', function () {
        if (field.input.value || field.input.dataset.touched) {
          field.input.dataset.touched = 'true';
          validateField(field);
        }
      });
      field.input.addEventListener('input', function () {
        if (field.input.dataset.touched) validateField(field);
      });
      field.input.addEventListener('change', function () {
        if (field.input.dataset.touched) validateField(field);
      });
    });
    var checkForm = function () {
      var valid = fields.map(validateField).every(Boolean);
      if (valid) {
        status.classList.remove('is-error');
        return true;
      }
      status.classList.add('is-error');
      status.textContent = 'A couple of details need a little love before we can send your note.';
      var firstInvalid = fields.find(function (field) { return !field.input.checkValidity(); });
      if (firstInvalid) firstInvalid.input.focus();
      return false;
    };
    var buildNote = function () {
      var data = new FormData(form);
      return {
        subject: 'Stay Tilted shoot enquiry: ' + data.get('type'),
        body: [
          'Name: ' + data.get('name'),
          'Email: ' + data.get('email'),
          'What we are shooting: ' + data.get('type'),
          'Date: ' + (data.get('date') || 'Flexible'),
          '',
          'What I am picturing:',
          data.get('message')
        ].join('\n')
      };
    };
    // Enquiries are stored in Supabase when data-supabase-url / data-supabase-key are set on the form (see supabase/schema.sql).
    // The anon key is public by design: row-level security only allows inserts. Without it, the mailto/WhatsApp flow is used as before.
    var dbUrl = (form.dataset.supabaseUrl || '').replace(/\/$/, '');
    var dbKey = form.dataset.supabaseKey || '';
    var dbReady = function () { return /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(dbUrl) && dbKey.length > 20; };
    var saveEnquiry = function (via) {
      if (!dbReady()) return Promise.resolve(false);
      var data = new FormData(form);
      if (data.get('website')) return Promise.resolve(true); // honeypot: bots fill this in
      return fetch(dbUrl + '/rest/v1/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: dbKey, Authorization: 'Bearer ' + dbKey, Prefer: 'return=minimal' },
        body: JSON.stringify({
          name: String(data.get('name')).trim(),
          email: String(data.get('email')).trim(),
          shoot_type: data.get('type'),
          preferred_date: data.get('date') || null,
          message: String(data.get('message')).trim(),
          via: via,
          page: window.location.pathname
        })
      }).then(function (response) { return response.ok; }).catch(function () { return false; });
    };
    if (dbReady()) {
      form.querySelector('.submit-label').textContent = 'Send enquiry';
      var formSmall = form.querySelector('.form-small');
      if (formSmall) formSmall.textContent = 'Your enquiry goes straight to the studio and we’ll reply by email or WhatsApp.';
    }
    var waButton = document.getElementById('wa-send');
    if (waButton) {
      waButton.addEventListener('click', function () {
        if (!checkForm()) return;
        var note = buildNote();
        window.open('https://wa.me/' + form.dataset.whatsapp + '?text=' +
          encodeURIComponent(note.subject + '\n\n' + note.body), '_blank', 'noopener');
        saveEnquiry('whatsapp');
        status.textContent = 'WhatsApp should open with your note ready to send. Nothing is sent until you hit send there.';
      });
    }
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!checkForm()) return;
      var button = form.querySelector('.submit-btn');
      var label = button.querySelector('.submit-label');
      var note = buildNote();
      var subject = note.subject;
      var body = note.body;
      button.disabled = true;
      label.textContent = 'Sending your note…';
      status.textContent = '';
      var openEmail = function () {
        window.location.href = 'mailto:' + form.dataset.email +
          '?subject=' + encodeURIComponent(subject) +
          '&body=' + encodeURIComponent(body);
        label.textContent = 'Email draft is ready';
        button.disabled = false;
        status.textContent = 'Your email app should open with your note ready to send. Nothing is sent until you hit send there.';
      };
      if (!dbReady()) {
        window.setTimeout(openEmail, reduceMotion ? 0 : 350);
        return;
      }
      saveEnquiry('form').then(function (saved) {
        if (!saved) { openEmail(); return; } // database unreachable: fall back to the email draft
        form.reset();
        label.textContent = 'Send enquiry';
        button.disabled = false;
        status.classList.remove('is-error');
        status.textContent = 'Thank you! Your enquiry is in and we’ll be in touch soon.';
      });
    });
  }
})();
