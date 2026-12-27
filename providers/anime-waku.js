// Anime-Waku — Zangetsu anime provider
// Version: 0.1.0
//
// Catalogue adapter only. The public episode page confirms episode links and
// player labels, but this implementation intentionally does not extract or
// resolve embedded video streams. getVideoSources() returns [] until a
// publisher-authorized playback endpoint is available.
//
// Zangetsu provider contract: getInfo, getHome, search, getDetail,
// getEpisodes, getVideoSources.

var SOURCE_ID = (typeof __SOURCE_ID !== 'undefined' && __SOURCE_ID)
  ? String(__SOURCE_ID) : 'anime-waku';
var SITE = 'https://anime-waku.com';

function getInfo() {
  return {
    name: 'Anime-Waku',
    lang: 'th',
    baseUrl: SITE,
    logo: SITE + '/favicon.ico',
    type: 'anime',
    version: '0.1.0'
  };
}

function _get(url, ref) {
  return fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36',
      'Referer': ref || SITE + '/'
    },
    timeoutMs: 15000
  }).then(function (r) {
    return r && typeof r.body === 'string' ? r.body : '';
  }).catch(function () {
    return '';
  });
}

function _decode(s) {
  var v = String(s || '');
  try {
    return htmlText(v.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());
  } catch (e) {
    return v.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/&amp;/g, '&').replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'").replace(/&nbsp;/g, ' ');
  }
}

function _absolute(url) {
  var u = String(url || '').trim();
  if (!u) return '';
  if (/^https?:\/\//i.test(u)) return u;
  if (u.indexOf('//') === 0) return 'https:' + u;
  if (u.charAt(0) === '/') return SITE + u;
  return SITE + '/' + u;
}

function _episodeId(url) {
  var m = String(url || '').match(/\/ep\/(\d+)\/?/i);
  return m ? m[1] : null;
}

function _episodeLinks(html) {
  var out = [], seen = {};
  var re = /<a\b([^>]*?)href=["']([^"']*\/ep\/\d+\/?[^"']*)["']([^>]*)>([\s\S]*?)<\/a>/gi;
  var m;
  while ((m = re.exec(String(html || ''))) !== null) {
    var href = _absolute(m[2]);
    var id = _episodeId(href);
    if (!id || seen[id]) continue;
    var title = _decode(m[4] || m[1] || m[3]);
    if (!title) title = 'ตอน ' + (out.length + 1);
    seen[id] = true;
    out.push({
      id: id,
      number: out.length + 1,
      title: title,
      url: href
    });
  }
  return out;
}


function _cardItems(html) {
  var out = [], seen = {};
  var re = /<a\b([^>]*?)href=["']([^"']+)["']([^>]*)>([\s\S]*?)<\/a>/gi;
  var m;

  while ((m = re.exec(String(html || ''))) !== null) {
    var url = _absolute(m[2]);

    // เลือกเฉพาะหน้ารายละเอียดอนิเมะ
    if (!/\/anime\/[^/?#]+/i.test(url)) continue;
    if (seen[url]) continue;

    var chunk = m[4] || '';
    var img = (chunk.match(/<img\b[^>]*>/i) || [])[0] || '';

    function attr(name) {
      var r = new RegExp(
        '\\b' + name + '\\s*=\\s*["\\']([^"\\']+)["\\']',
        'i'
      );
      var v = img.match(r);
      return v ? v[1] : '';
    }

    var title =
      attr('alt') ||
      attr('title') ||
      (m[1] + ' ' + m[3]).match(/title=["']([^"']+)["']/i)?.[1] ||
      _decode(chunk);

    var cover =
      attr('data-src') ||
      attr('data-lazy-src') ||
      attr('data-original') ||
      attr('src');

    title = _decode(title);
    if (!title || !img) continue;

    seen[url] = true;

    out.push({
      id: url,
      title: title,
      englishTitle: title,
      url: url,
      cover: cover ? _absolute(cover) : null,
      type: 'anime',
      sourceId: SOURCE_ID
    });
  }

  return out;
}

// The live site has Thai-sub and Thai-dub navigation. The exact listing routes
// are not assumed here; the homepage is used until a stable public route is
// confirmed.
function getHome(opts) {
  return _get(SITE + '/', SITE + '/').then(function (html) {
    var items = _cardItems(html);
    return items.length ? [{ title: 'อนิเมะล่าสุด', items: items }] : [];
  });
}

// WordPress-style search is attempted first. If the site changes its search
// route, this returns an empty array rather than fabricating results.
function search(query, page, opts) {
  var q = String(query || '').trim();
  if (!q || (page && page > 1)) return Promise.resolve([]);
  var url = SITE + '/?s=' + encodeURIComponent(q);
  return _get(url, SITE + '/').then(function (html) {
    return _cardItems(html);
  }).catch(function () {
    return [];
  });
}

function getDetail(url, opts) {
  var target = String(url || '');
  if (!/^https?:\/\//i.test(target)) target = _absolute(target);
  return _get(target, SITE + '/').then(function (html) {
    if (!html) {
      return {
        id: _episodeId(target) || target,
        title: 'Anime-Waku',
        url: target,
        type: 'anime',
        sourceId: SOURCE_ID,
        episodes: []
      };
    }

    var title = (html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) || [])[1]
      || (html.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i) || [])[1]
      || 'Anime-Waku';
    var cover = (html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i) || [])[1] || null;
    var desc = (html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i) || [])[1] || '';
    var eps = _episodeLinks(html);

    return {
      id: _episodeId(target) || target,
      title: _decode(title),
      englishTitle: _decode(title),
      url: target,
      cover: cover ? _absolute(cover) : null,
      description: _decode(desc),
      type: 'anime',
      sourceId: SOURCE_ID,
      episodes: eps
    };
  }).catch(function () {
    return {
      id: _episodeId(target) || target,
      title: 'Anime-Waku',
      url: target,
      type: 'anime',
      sourceId: SOURCE_ID,
      episodes: []
    };
  });
}

function getEpisodes(url, opts) {
  return getDetail(url, opts).then(function (d) {
    return d && Array.isArray(d.episodes) ? d.episodes : [];
  });
}

// Playback is deliberately not implemented: the supplied page shows JW Player
// and multiple server choices, but that does not establish authorization to
// extract or resolve the underlying media URL. Add only a documented,
// publisher-authorized playback API here.
function getVideoSources(episodeUrl, fast) {
  return Promise.resolve([]);
}
