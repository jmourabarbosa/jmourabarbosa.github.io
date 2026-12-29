/**
 * Content Loader Module
 * Fetches JSON data files and renders HTML for each section.
 * Preserves all existing CSS classes and structure.
 */
(function () {
  'use strict';

  window.ContentLoader = window.ContentLoader || {};

  // Cache for loaded data
  var dataCache = {};

  // --- localStorage bridge for CMS edits ---
  // GitHub Pages CDN takes 1-2 min to rebuild after a save.
  // We store edits in localStorage so they survive page refresh.
  var LS_PREFIX = 'cms_data_';
  var LS_TTL = 5 * 60 * 1000; // keep for 5 minutes

  function lsGet(file) {
    try {
      var raw = localStorage.getItem(LS_PREFIX + file);
      if (!raw) return null;
      var entry = JSON.parse(raw);
      if (Date.now() - entry.ts > LS_TTL) {
        localStorage.removeItem(LS_PREFIX + file);
        return null;
      }
      return entry.data;
    } catch (e) { return null; }
  }

  function lsSet(file, data) {
    try {
      localStorage.setItem(LS_PREFIX + file, JSON.stringify({ ts: Date.now(), data: data }));
    } catch (e) { /* quota exceeded, ignore */ }
  }

  function lsClear(file) {
    try { localStorage.removeItem(LS_PREFIX + file); } catch (e) {}
  }

  // --- Fetch JSON data ---
  function fetchData(file) {
    if (dataCache[file]) {
      return Promise.resolve(dataCache[file]);
    }
    // Check localStorage bridge first (survives refresh)
    var lsData = lsGet(file);
    if (lsData) {
      dataCache[file] = lsData;
      return Promise.resolve(lsData);
    }
    return fetch('/data/' + file + '?t=' + Date.now())
      .then(function (resp) {
        if (!resp.ok) throw new Error('Failed to load ' + file);
        return resp.json();
      })
      .then(function (data) {
        dataCache[file] = data;
        return data;
      });
  }

  window.ContentLoader.fetchData = fetchData;

  // Clear cache for a specific file (after editing)
  window.ContentLoader.clearCache = function (file) {
    delete dataCache[file];
    lsClear(file);
  };

  // Set cache directly (used after saving to avoid stale GitHub Pages fetch)
  window.ContentLoader.setCache = function (file, data) {
    dataCache[file] = data;
    lsSet(file, data);
  };

  // ============================================================
  // HELPERS
  // ============================================================
  function isAdmin() { return !!(window.CMS && window.CMS.isAdmin); }

  function addButton(label, fn) {
    return isAdmin() ? '<button class="cms-add-btn" onclick="Editor.' + fn + '()">+ ' + label + '</button>' : '';
  }

  // Edit/delete buttons for one item, e.g. itemActions('Person', id)
  function itemActions(type, id, onCard, extra) {
    if (!isAdmin()) return '';
    return '<div class="cms-item-actions' + (onCard ? ' cms-item-actions--card' : '') + '">' + (extra || '') +
      '<button class="cms-edit-btn" onclick="Editor.edit' + type + '(\'' + id + '\')" title="Edit">&#9998;</button>' +
      '<button class="cms-delete-btn" onclick="Editor.delete' + type + '(\'' + id + '\')" title="Delete">&times;</button></div>';
  }

  function titleLink(title, url) {
    return url && url !== '#' ? '<a href="' + url + '">' + title + '</a>' : title;
  }

  function linkList(links) {
    return (links || []).filter(function (l) { return l.url && l.url !== '#'; }).map(function (l) {
      return '<a href="' + l.url + '">' + l.label.charAt(0).toUpperCase() + l.label.slice(1) + '</a>';
    }).join(' ');
  }

  // Load a data file and put the HTML made from it in a container
  function renderInto(containerId, file, build) {
    var container = document.getElementById(containerId);
    if (!container) return Promise.resolve();
    return fetchData(file).then(function (data) {
      container.innerHTML = build(data);
      return container;
    });
  }

  // ============================================================
  // NEWS
  // ============================================================
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var RECENT_NEWS = 5;

  window.ContentLoader.renderNews = function (containerId) {
    return renderInto(containerId, 'news.json', function (news) {
      news.sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });

      function list(items) {
        return '<ul class="rows">' + items.map(function (item) {
          var d = (item.date || '').split('-');
          return '<li data-id="' + item.id + '"><time>' + (MONTHS[d[1] - 1] || '') + ' ' + d[0] + '</time>' +
            '<div>' + item.content + ' ' + itemActions('News', item.id) + '</div></li>';
        }).join('') + '</ul>';
      }

      var older = news.slice(RECENT_NEWS);
      return addButton('Add News', 'addNews') + list(news.slice(0, RECENT_NEWS)) +
        (older.length ? '<details><summary>Older news</summary>' + list(older) + '</details>' : '');
    });
  };

  // ============================================================
  // INTRO: the research summary, shown on the homepage and the research page
  // ============================================================
  window.ContentLoader.renderIntro = function (containerId) {
    return renderInto(containerId, 'research.json', function (data) {
      return '<p class="lead">' + ((data.header && data.header.subtitle) || '') + '</p>' +
        (isAdmin() ? '<button class="cms-add-btn" onclick="Editor.editIntro()">Edit text</button>' : '');
    });
  };

  // ============================================================
  // OPEN POSITIONS: shown on the homepage and the research page
  // ============================================================
  window.ContentLoader.renderPositions = function (containerId) {
    return renderInto(containerId, 'research.json', function (data) {
      var alert = data.hiringAlert || {};
      return '<div class="prose"><p>' + (alert.content || '') + '</p>' +
        (alert.linkUrl && alert.linkText ? '<p>' + titleLink(alert.linkText, alert.linkUrl) + '</p>' : '') + '</div>' +
        (isAdmin() ? '<button class="cms-add-btn cms-add-btn--after" onclick="Editor.editPositions()">Edit text</button>' : '');
    });
  };

  // ============================================================
  // RESEARCH
  // ============================================================
  window.ContentLoader.renderResearch = function (containerId) {
    return renderInto(containerId, 'research.json', function (data) {
      function sentenceCase(t) { return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase(); }

      // The first section of a topic is always shown; the rest opens on click
      function topic(card) {
        var visible = card.visible !== false;
        var sections = card.sections || [];
        var toggle = '<button class="cms-edit-btn" onclick="Editor.toggleResearchVisibility(\'' + card.id + '\')">' + (visible ? 'Hide' : 'Show') + '</button>';
        return '<article class="topic' + (visible ? '' : ' topic--hidden') + '" data-id="' + card.id + '">' +
          '<h3>' + card.title + (visible ? '' : ' (hidden)') + '</h3>' + itemActions('Research', card.id, false, toggle) +
          (sections[0] ? '<div>' + sections[0].content + '</div>' : '') +
          (sections.length > 1 ? '<details><summary>Read more</summary><div class="details-body">' +
            sections.slice(1).map(function (s) {
              return (s.title ? '<h4>' + sentenceCase(s.title) + '</h4>' : '') + '<div>' + s.content + '</div>';
            }).join('') + '</div></details>' : '') +
          '</article>';
      }

      var shown = data.cards.filter(function (c) { return c.visible !== false; });
      var hidden = isAdmin() ? data.cards.filter(function (c) { return c.visible === false; }) : [];
      return addButton('Add Research Topic', 'addResearch') + shown.concat(hidden).map(topic).join('');
    });
  };

  // ============================================================
  // PUBLICATIONS
  // ============================================================
  window.ContentLoader.renderPublications = function (containerId) {
    return renderInto(containerId, 'publications.json', function (data) {
      var topics = data.keywordTabs || [];

      // Match on category or tag, by key or label, so hand-typed tags like "M/EEG" also count
      function topicsOf(pub) {
        var own = (pub.categories || '').split(' ');
        (pub.tags || []).forEach(function (t) { own.push(t.key, t.label); });
        return topics.filter(function (t) {
          return own.indexOf(t.filter) !== -1 || own.indexOf(t.label) !== -1;
        }).map(function (t) { return t.filter; }).join(' ');
      }

      return addButton('Add Publication', 'addPublication') +
        '<div class="filter" role="group" aria-label="Filter by topic">' + topics.map(function (t, i) {
          return '<button type="button" data-filter="' + t.filter + '" aria-pressed="' + (i === 0) + '">' + t.label + '</button>';
        }).join('') + '</div>' +
        data.sections.map(function (section) {
          return '<div class="group"><h3 class="sub">' + section.title + '</h3>' + section.publications.map(function (pub) {
            return '<article class="pub" data-id="' + pub.id + '" data-topics="' + topicsOf(pub) + '">' +
              '<h4>' + titleLink(pub.title, pub.url) + '</h4>' +
              '<p>' + pub.authors + '</p>' +
              '<p class="pub-meta"><span>' + pub.journal + '</span> ' + linkList(pub.links) + '</p>' +
              itemActions('Publication', pub.id) + '</article>';
          }).join('') + '</div>';
        }).join('');
    }).then(function (container) {
      if (!container) return;
      var buttons = container.querySelectorAll('.filter button');
      buttons.forEach(function (btn, i) {
        btn.addEventListener('click', function () {
          buttons.forEach(function (b) { b.setAttribute('aria-pressed', b === btn); });
          container.querySelectorAll('.group').forEach(function (group) {
            var any = false;
            group.querySelectorAll('.pub').forEach(function (pub) {
              // The first button is "All"
              pub.hidden = i !== 0 && pub.dataset.topics.split(' ').indexOf(btn.dataset.filter) === -1;
              any = any || !pub.hidden;
            });
            group.hidden = !any;
          });
        });
      });
    });
  };

  // ============================================================
  // PEOPLE
  // ============================================================
  // Long bios are cut after a few lines (see .bio in site.css) with a button to
  // open them. The button only shows where the text is really cut.
  function setupBios(container) {
    var bios = [].slice.call(container.querySelectorAll('.bio'));
    function update() {
      bios.forEach(function (bio) {
        if (!bio.classList.contains('is-open')) bio.nextElementSibling.hidden = bio.scrollHeight <= bio.clientHeight + 2;
      });
    }
    function toggle(bio, open) {
      var btn = bio.nextElementSibling;
      bio.classList.toggle('is-open', open);
      btn.textContent = open ? 'Show less' : 'Show more';
      btn.setAttribute('aria-expanded', open);
    }
    bios.forEach(function (bio) {
      bio.nextElementSibling.addEventListener('click', function () {
        toggle(bio, !bio.classList.contains('is-open'));
        update();
      });
      // Tabbing to a link in the hidden part opens the bio
      bio.addEventListener('focusin', function (e) {
        if (!bio.nextElementSibling.hidden && e.target.matches(':focus-visible')) toggle(bio, true);
      });
    });
    update();
    if (window.ResizeObserver) new ResizeObserver(update).observe(container);
    if (document.fonts) document.fonts.ready.then(update);
  }

  window.ContentLoader.renderPeople = function (containerId) {
    return renderInto(containerId, 'people.json', function (data) {
      function member(p) {
        return '<article class="person" data-id="' + p.id + '">' +
          (p.photo ? '<img src="' + p.photo + '" alt="' + p.name + '" width="480" height="480" loading="lazy">' : '') +
          itemActions('Person', p.id, true) +
          '<h3>' + p.name + '</h3><p class="position">' + p.position + '</p>' +
          (p.description ? '<div class="bio">' + p.description + '</div>' +
            '<button type="button" class="bio-toggle" aria-expanded="false" hidden>Show more</button>' : '') +
          '<p class="links">' + linkList(p.links) + '</p></article>';
      }

      function alumnus(p) {
        return '<li data-id="' + p.id + '"><b>' + p.name + '</b>' +
          '<span class="position">' + p.position.replace(/^Former /, '') + '</span>' +
          '<span class="links">' + linkList(p.links) + itemActions('Person', p.id) + '</span></li>';
      }

      var current = data.members.filter(function (m) { return m.current; });
      var alumni = data.members.filter(function (m) { return !m.current; });
      return addButton('Add Person', 'addPerson') +
        '<div class="people">' + current.map(member).join('') + '</div>' +
        (alumni.length ? '<h3 class="sub">Alumni</h3><ul class="alumni">' + alumni.map(alumnus).join('') + '</ul>' : '');
    }).then(function (container) {
      if (container) setupBios(container);
      return container;
    });
  };

  // ============================================================
  // TEACHING
  // ============================================================
  window.ContentLoader.renderTeaching = function (containerId) {
    return renderInto(containerId, 'teaching.json', function (data) {
      return addButton('Add Teaching Item', 'addTeaching') + data.columns.map(function (column) {
        return '<div class="group"><h3 class="sub">' + column.title + '</h3>' + column.items.map(function (item) {
          return '<article class="pub" data-id="' + item.id + '"><h4>' + titleLink(item.title, item.url) + '</h4>' +
            '<p>' + item.summary + '</p>' +
            '<p class="pub-meta"><span>' + item.type + ', ' + item.venue + '</span></p>' +
            (item.details ? '<details><summary>Content</summary><div class="details-body">' + item.details + '</div></details>' : '') +
            itemActions('Teaching', item.id) + '</article>';
        }).join('') + '</div>';
      }).join('');
    });
  };

  // ============================================================
  // COMMUNITY
  // ============================================================
  window.ContentLoader.renderCommunity = function (containerId) {
    return renderInto(containerId, 'community.json', function (data) {
      return addButton('Add Community Item', 'addCommunity') + data.cards.map(function (card) {
        return '<article class="topic" data-id="' + card.id + '">' +
          (card.image ? '<img src="' + card.image + '" alt="' + (card.imageAlt || '') + '">' : '') +
          '<h3>' + card.title + '</h3>' + itemActions('Community', card.id) +
          '<div>' + card.content + '</div>' +
          (card.organizers ? '<p class="organizers">Organizers: ' + card.organizers + '</p>' : '') +
          '<p class="links">' + linkList(card.links) + '</p></article>';
      }).join('');
    });
  };

  // ============================================================
  // CV: entries appear in the order they are stored
  // ============================================================
  window.ContentLoader.renderCV = function (containerId) {
    return renderInto(containerId, 'cv.json', function (data) {
      return addButton('Add CV Entry', 'addCV') + '<ul class="rows rows--cv">' + data.entries.map(function (entry) {
        return '<li data-id="' + entry.id + '"><time>' + (entry.years || '') + '</time>' +
          '<div>' + entry.text + ' ' + itemActions('CV', entry.id) + '</div></li>';
      }).join('') + '</ul>';
    });
  };

  // ============================================================
  // PAGE
  // ============================================================
  // Fill every section present on the page, then go to the #section in the
  // address, which the browser could not reach while the page was still empty
  window.ContentLoader.renderPage = function () {
    var CL = window.ContentLoader;
    return Promise.all([
      CL.renderPositions('cms-positions'), CL.renderIntro('cms-intro'),
      CL.renderNews('cms-news'), CL.renderResearch('cms-research'), CL.renderPeople('cms-people'),
      CL.renderPublications('cms-publications'), CL.renderTeaching('cms-teaching'), CL.renderCommunity('cms-community'),
      CL.renderCV('cms-cv')
    ]).then(function () {
      var target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView();
    });
  };

})();
