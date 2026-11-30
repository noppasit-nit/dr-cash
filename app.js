(function () {
  "use strict";

  var TOPIC_LABELS = {
    earnings: "earnings",
    management: "management",
    regulation: "regulation",
    competition: "competition",
    macro: "macro",
    none: "No material item"
  };

  var TOPIC_ORDER = ["earnings", "management", "regulation", "competition", "macro", "none"];

  var state = {
    meta: null,
    watchlist: null,
    news: [],
    companies: [],
    focus: null
  };

  var els = {
    title: document.getElementById("page-title"),
    summary: document.getElementById("summary"),
    updated: document.getElementById("updated"),
    focus: document.getElementById("focus"),
    watch: document.getElementById("watch"),
    newsList: document.getElementById("news-list"),
    newsCount: document.getElementById("news-count"),
    companies: document.getElementById("company-list"),
    error: document.getElementById("load-error"),
    footer: document.getElementById("footer-line"),
    stock: document.getElementById("filter-stock"),
    from: document.getElementById("filter-from"),
    to: document.getElementById("filter-to"),
    topic: document.getElementById("filter-topic"),
    q: document.getElementById("filter-q"),
    form: document.getElementById("filters"),
    tabNews: document.getElementById("tab-news"),
    tabMoat: document.getElementById("tab-moat"),
    panelNews: document.getElementById("panel-news"),
    panelMoat: document.getElementById("panel-moat")
  };

  function safeUrl(url) {
    try {
      var parsed = new URL(url, window.location.href);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") return parsed.href;
    } catch (err) {
      return "";
    }
    return "";
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null && text !== "") node.textContent = text;
    return node;
  }

  function paragraphs(value) {
    if (Array.isArray(value)) return value.filter(Boolean);
    if (value) return [value];
    return [];
  }

  function addParagraphs(parent, value) {
    paragraphs(value).forEach(function (part) {
      parent.appendChild(el("p", "", part));
    });
  }

  function addLink(parent, url, label) {
    var href = safeUrl(url);
    if (!href) return;
    var link = el("a", "", label || href);
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    parent.appendChild(link);
  }

  function formatDate(iso) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!match) return iso || "";
    var date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  function topicLabel(topic) {
    if (!topic) return "";
    return TOPIC_LABELS[topic] || topic;
  }

  function relatedTickers(holding) {
    var tickers = new Set();
    function add(value) {
      if (value) tickers.add(String(value).trim());
    }
    add(holding.symbol);
    (holding.aka || []).forEach(add);
    (holding.also_follow || []).forEach(add);
    var underlying = holding.underlying || "";
    var match = underlying.match(/\(([A-Za-z]+):\s*([^)]+)\)/);
    if (match) add(match[2]);
    return tickers;
  }

  function allNames() {
    return (state.watchlist.holdings || []).concat(state.watchlist.watch_only || []);
  }

  function holdingForSymbol(symbol) {
    var names = allNames();
    for (var i = 0; i < names.length; i += 1) {
      if (relatedTickers(names[i]).has(symbol)) return names[i];
    }
    return null;
  }

  function renderHeader() {
    var meta = state.meta;
    if (meta.title) {
      document.title = meta.title;
      var shortTitle = meta.title.replace(/^dr cash:\s*/i, "");
      els.title.textContent = shortTitle || meta.title;
    }
    els.summary.textContent = meta.summary || "";
    var updated = [meta.last_updated_text, meta.refresh_cadence].filter(Boolean).join(" ");
    els.updated.textContent = updated;
    if (meta.footer) els.footer.textContent = meta.footer;
  }

  function renderFocus() {
    var focus = state.focus || { items: [] };
    clear(els.focus);
    var focusHeading = el("h2", "", "What to focus on");
    focusHeading.id = "focus-heading";
    els.focus.appendChild(focusHeading);
    if (focus.intro) els.focus.appendChild(el("p", "intro", focus.intro));

    var items = (focus.items || []).slice(0, 3);
    var list = document.createElement("ol");
    items.forEach(function (item) {
      var li = document.createElement("li");
      var body = document.createElement("div");
      body.appendChild(el("p", "", item.text || ""));
      var links = item.links || [];
      if (links.length) {
        var linkList = el("ul", "focus-links");
        links.forEach(function (link) {
          var liLink = document.createElement("li");
          addLink(liLink, link.url, link.label);
          if (liLink.firstChild) linkList.appendChild(liLink);
        });
        if (linkList.childNodes.length) body.appendChild(linkList);
      }
      li.appendChild(body);
      list.appendChild(li);
    });
    els.focus.appendChild(list);

    var extra = (focus.items || []).length - items.length;
    if (extra > 0) {
      els.focus.appendChild(el("p", "cap", "The focus list shows 3 items. " + extra + " more in data/focus.json " + (extra === 1 ? "was" : "were") + " not shown."));
    }
  }

  function renderWatch() {
    clear(els.watch);
    var watchHeading = el("h2", "", "Watchlist");
    watchHeading.id = "watch-heading";
    els.watch.appendChild(watchHeading);
    if (state.meta.about) els.watch.appendChild(el("p", "about", state.meta.about));

    var grid = el("div", "watch-grid");
    allNames().forEach(function (holding) {
      var card = el("article", "watch-card");
      var row = el("div", "symbol-row");
      row.appendChild(el("span", "symbol", holding.symbol));
      if (holding.market) row.appendChild(el("span", "market", holding.market));
      card.appendChild(row);
      card.appendChild(el("h3", "", holding.name || holding.symbol));
      if (holding.what_it_is) {
        card.appendChild(el("p", "", holding.what_it_is));
      }
      if (holding.sector) {
        var sector = el("p");
        sector.appendChild(el("span", "k", "Sector "));
        sector.appendChild(document.createTextNode(holding.sector));
        card.appendChild(sector);
      }
      var aka = holding.aka || [];
      if (aka.length) {
        var akaLine = el("p");
        akaLine.appendChild(el("span", "k", "Also called "));
        akaLine.appendChild(document.createTextNode(aka.join(", ")));
        card.appendChild(akaLine);
      }
      var follow = holding.also_follow || [];
      if (follow.length) {
        var followLine = el("p");
        followLine.appendChild(el("span", "k", "Also follow "));
        followLine.appendChild(document.createTextNode(follow.join(", ")));
        card.appendChild(followLine);
      }
      grid.appendChild(card);
    });
    els.watch.appendChild(grid);
  }

  function fillFilters() {
    var currentStock = els.stock.value;
    var currentTopic = els.topic.value;
    els.stock.replaceChildren(new Option("All stocks", ""));
    allNames().forEach(function (holding) {
      var aka = (holding.aka || []).filter(Boolean);
      var label = holding.symbol + (aka.length ? " (also " + aka.join(", ") + ")" : "") + " — " + (holding.name || "");
      els.stock.appendChild(new Option(label, holding.symbol));
    });
    if (currentStock) els.stock.value = currentStock;

    var topics = [];
    state.news.forEach(function (item) {
      if (item.topic && topics.indexOf(item.topic) === -1) topics.push(item.topic);
    });
    topics.sort(function (a, b) {
      var ia = TOPIC_ORDER.indexOf(a);
      var ib = TOPIC_ORDER.indexOf(b);
      if (ia === -1) ia = 99;
      if (ib === -1) ib = 99;
      if (ia !== ib) return ia - ib;
      return a < b ? -1 : 1;
    });
    els.topic.replaceChildren(new Option("All topics", ""));
    topics.forEach(function (topic) {
      els.topic.appendChild(new Option(topicLabel(topic), topic));
    });
    if (currentTopic) els.topic.value = currentTopic;
  }

  function sortedNews() {
    return state.news.map(function (item, index) {
      return { item: item, index: index };
    }).sort(function (a, b) {
      if (a.item.date !== b.item.date) return a.item.date < b.item.date ? 1 : -1;
      return a.index - b.index;
    }).map(function (row) { return row.item; });
  }

  function matches(item) {
    var stock = els.stock.value;
    if (stock) {
      var holding = allNames().filter(function (name) { return name.symbol === stock; })[0];
      if (!holding || !relatedTickers(holding).has(item.symbol)) return false;
    }
    var from = els.from.value;
    var to = els.to.value;
    if (from && item.date < from) return false;
    if (to && item.date > to) return false;
    if (els.topic.value && item.topic !== els.topic.value) return false;
    var q = els.q.value.trim().toLowerCase();
    if (!q) return true;
    var hay = [item.headline, item.summary, item.impact_on_business, item.symbol, item.source_name, item.topic, item.date]
      .join("\n")
      .toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  function renderNews() {
    var from = els.from.value;
    var to = els.to.value;
    clear(els.newsList);
    if (from && to && from > to) {
      els.newsCount.textContent = "The start date is after the end date.";
      els.newsList.appendChild(el("p", "empty", "No items match these filters."));
      return;
    }

    var all = sortedNews();
    var shown = all.filter(matches);
    els.newsCount.textContent = shown.length === all.length
      ? all.length + (all.length === 1 ? " item" : " items") + ", newest first."
      : shown.length + " of " + all.length + (all.length === 1 ? " item" : " items") + ".";

    if (!shown.length) {
      els.newsList.appendChild(el("p", "empty", "No items match these filters."));
      return;
    }

    shown.forEach(function (item) {
      var card = el("article", "news-card");
      var meta = el("div", "news-meta");
      var time = el("time", "when", formatDate(item.date));
      if (item.date) time.dateTime = item.date;
      meta.appendChild(time);
      meta.appendChild(el("span", "symbol", item.symbol || ""));
      var watched = holdingForSymbol(item.symbol || "");
      if (watched && watched.symbol !== item.symbol) {
        meta.appendChild(el("span", "via", "Watchlist: " + watched.symbol));
      }
      if (item.topic) meta.appendChild(el("span", "topic", topicLabel(item.topic)));
      card.appendChild(meta);
      card.appendChild(el("h3", "", item.headline || ""));
      addParagraphs(card, item.summary);
      if (item.impact_on_business) {
        var why = el("div", "why");
        why.appendChild(el("p", "why-label", "Why it matters"));
        why.appendChild(el("p", "", item.impact_on_business));
        card.appendChild(why);
      }
      if (item.url) {
        var source = el("p", "source-link");
        addLink(source, item.url, "Source: " + (item.source_name || item.url));
        if (source.firstChild) card.appendChild(source);
      }
      els.newsList.appendChild(card);
    });
  }

  function addSection(card, title, value) {
    var parts = paragraphs(value);
    if (!parts.length) return;
    card.appendChild(el("h3", "", title));
    parts.forEach(function (part) {
      card.appendChild(el("p", "", part));
    });
  }

  function renderCompanies() {
    clear(els.companies);
    var bySymbol = {};
    allNames().forEach(function (holding) {
      bySymbol[holding.symbol] = holding;
    });

    state.companies.forEach(function (company) {
      var card = el("article", "company");
      card.id = "company-" + String(company.symbol || "").toLowerCase();
      var holding = bySymbol[company.symbol] || {};
      var row = el("div", "symbol-row");
      if (company.symbol) row.appendChild(el("span", "symbol", company.symbol));
      if (holding.market) row.appendChild(el("span", "market", holding.market));
      card.appendChild(row);
      card.appendChild(el("h2", "", company.heading || company.name || company.symbol));
      if (holding.sector) {
        var sector = el("p");
        sector.appendChild(el("span", "k", "Sector "));
        sector.appendChild(document.createTextNode(holding.sector));
        card.appendChild(sector);
      }
      if (company.note) card.appendChild(el("p", "note", company.note));
      addSection(card, "Business model", company.business_model);
      addSection(card, "Moat", company.moat);
      var competitors = paragraphs(company.competitors).join("\n").trim();
      var how = paragraphs(company.how_it_competes).join("\n").trim();
      if (competitors && competitors === how) {
        addSection(card, "Competitors and how it competes", company.competitors);
      } else {
        addSection(card, "Competitors", company.competitors);
        addSection(card, "How it competes", company.how_it_competes);
      }
      var sources = company.sources || [];
      if (sources.length) {
        card.appendChild(el("h3", "", "Sources"));
        var list = el("ul", "sources");
        sources.forEach(function (source) {
          var li = document.createElement("li");
          addLink(li, source.url, source.label || source.url);
          if (!li.firstChild && source.label) li.textContent = source.label;
          if (li.textContent || li.firstChild) list.appendChild(li);
        });
        card.appendChild(list);
      }
      els.companies.appendChild(card);
    });
  }

  function selectTab(which) {
    var newsOn = which === "news";
    els.tabNews.setAttribute("aria-selected", newsOn ? "true" : "false");
    els.tabMoat.setAttribute("aria-selected", newsOn ? "false" : "true");
    els.tabNews.tabIndex = newsOn ? 0 : -1;
    els.tabMoat.tabIndex = newsOn ? -1 : 0;
    els.panelNews.hidden = !newsOn;
    els.panelMoat.hidden = newsOn;
  }

  function bind() {
    ["input", "change"].forEach(function (type) {
      els.form.addEventListener(type, renderNews);
    });
    els.form.addEventListener("reset", function () {
      window.setTimeout(renderNews, 0);
    });

    var tabs = [
      { button: els.tabNews, id: "news" },
      { button: els.tabMoat, id: "moat" }
    ];
    tabs.forEach(function (tab, index) {
      tab.button.addEventListener("click", function () { selectTab(tab.id); });
      tab.button.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        var next = event.key === "ArrowRight" ? (index + 1) % tabs.length : (index + tabs.length - 1) % tabs.length;
        selectTab(tabs[next].id);
        tabs[next].button.focus();
      });
    });
  }

  function fail(message) {
    els.error.hidden = false;
    els.error.textContent = message;
  }

  function load() {
    var files = ["meta.json", "watchlist.json", "news.json", "companies.json", "focus.json"];
    return Promise.all(files.map(function (name) {
      return fetch("data/" + name).then(function (response) {
        if (!response.ok) throw new Error(name + " returned " + response.status);
        return response.json();
      });
    })).then(function (payloads) {
      state.meta = payloads[0];
      state.watchlist = payloads[1];
      state.news = payloads[2];
      state.companies = payloads[3];
      state.focus = payloads[4];
      if (!Array.isArray(state.news)) throw new Error("data/news.json must be an array");
      if (!Array.isArray(state.companies)) throw new Error("data/companies.json must be an array");
      renderHeader();
      renderFocus();
      renderWatch();
      fillFilters();
      renderNews();
      renderCompanies();
      bind();
    }).catch(function (err) {
      fail("Could not load the data files. Serve this folder with a local web server (see the README) and check that data/*.json is valid. " + err.message);
    });
  }

  load();
}());
