
/*
 * Anime-Waku Provider for Zangetsu
 * Version: 1.0.0
 * Website: https://anime-waku.com
 */

var SOURCE_ID = (typeof __SOURCE_ID !== 'undefined' && __SOURCE_ID)
  ? String(__SOURCE_ID)
  : 'anime-waku';

var SITE = 'https://anime-waku.com';

var VERSION = '1.0.0';

var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

// Genres verified from Anime-Waku genre pages.
var GENRES = [
  { id: 'action', title: 'Action (ต่อสู้)' },
  { id: 'comedy', title: 'Comedy (ตลก)' },
  { id: 'romance', title: 'Romance (โรแมนติก)' },
  { id: 'fantasy', title: 'Fantasy (แฟนตาซี)' }
];

// --------------------------------------------------
// PROVIDER INFO
// --------------------------------------------------

function getInfo() {
  return {
    name: 'Anime-Waku',
    lang: 'th',
    baseUrl: SITE,
    logo: SITE + '/favicon.ico',
    type: 'anime',
    version: VERSION
  };
}

// --------------------------------------------------
// HTTP
// --------------------------------------------------

function _get(url, referer) {
  return fetch(url, {
    headers: {
      'User-Agent': UA,
      'Referer': referer || SITE + '/'
    },
    timeoutMs: 15000
  }).then(function (response) {
    return response.body || '';
  }).catch(function () {
    return '';
  });
}

// --------------------------------------------------
// HTML HELPERS
// --------------------------------------------------

function _text(value) {
  return htmlText(
    String(value || '')
      .replace(/<script\b[\s\S]*?<\/script>/gi, '')
      .replace(/<style\b[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]*>/g, ' ')
  ).replace(/\s+/g, ' ').trim();
}

function _attr(tag, name) {
  var re = new RegExp(
    '\\b' + name + '\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27)',
    'i'
  );

  var match = String(tag || '').match(re);

  return match ? (match[1] || match[2] || '') : '';
}

function _absolute(url) {
  var value = String(url || '').trim();

  if (!value) return null;

  if (value.indexOf('//') === 0) {
    return 'https:' + value;
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  if (value.charAt(0) === '/') {
    return SITE + value;
  }

  return SITE + '/' + value;
}

function _decodeUrl(url) {
  return String(url || '')
    .replace(/&amp;/g, '&')
    .replace(/&#038;/g, '&');
}

// --------------------------------------------------
// ANIME CARD PARSER
// --------------------------------------------------

function _cards(html) {
  var output = [];
  var seen = {};

  var anchorRe = /<a\b([^>]*?)>([\s\S]*?)<\/a>/gi;
  var match;

  while ((match = anchorRe.exec(String(html || ''))) !== null) {
    var attrs = match[1] || '';
    var body = match[2] || '';

    var href = _attr(attrs, 'href');

    if (!href) continue;

    href = _absolute(_decodeUrl(href));

    // Only anime detail pages.
    if (!/\/anime\/[^/?#]+\/?$/i.test(href)) {
      continue;
    }

    if (seen[href]) continue;

    var imgMatch = body.match(/<img\b[^>]*>/i);

    if (!imgMatch) continue;

    var img = imgMatch[0];

    var title =
      _attr(img, 'alt') ||
      _attr(img, 'title') ||
      _attr(attrs, 'title');

    var cover =
      _attr(img, 'data-lazy-src') ||
      _attr(img, 'data-src') ||
      _attr(img, 'data-original') ||
      _attr(img, 'src');

    title = _text(title);
    cover = _absolute(_decodeUrl(cover));

    if (!title || !cover) continue;

    if (/^(logo|avatar|icon)$/i.test(title)) continue;

    seen[href] = true;

    output.push({
      id: href,
      title: title,
      englishTitle: title,
      url: href,
      cover: cover,
      type: 'anime',
      sourceId: SOURCE_ID
    });
  }

  return output;
}

// --------------------------------------------------
// LIST PAGE
// --------------------------------------------------

function _listPage(path) {
  return _get(SITE + path, SITE + '/')
    .then(function (html) {
      if (!html) return [];

      return _cards(html);
    })
    .catch(function () {
      return [];
    });
}

// --------------------------------------------------
// HOME
// --------------------------------------------------

function getHome(opts) {

  return Promise.all([

    // Latest anime catalogue
    _listPage('/anime/'),

    // Popular / trending
    _listPage('/trending/'),

    // Latest updates from homepage
    _listPage('/'),

    // Genre catalogues
    _listPage('/genre/action/'),
    _listPage('/genre/comedy/'),
    _listPage('/genre/romance/'),
    _listPage('/genre/fantasy/')

  ]).then(function (results) {

    var rows = [];

    function addRow(title, items) {
      if (items && items.length > 0) {
        rows.push({
          title: title,
          items: items
        });
      }
    }

    addRow('อนิเมะล่าสุด', results[0]);

    addRow('อนิเมะยอดนิยม', results[1]);

    addRow('อัปเดตตอนล่าสุด', results[2]);

    addRow('Action (ต่อสู้)', results[3]);

    addRow('Comedy (ตลก)', results[4]);

    addRow('Romance (โรแมนติก)', results[5]);

    addRow('Fantasy (แฟนตาซี)', results[6]);

    return rows;

  }).catch(function () {
    return [];
  });
}

// --------------------------------------------------
// POPULAR
// --------------------------------------------------

function popular(opts) {

  var page = opts && opts.page ? opts.page : 1;

  if (page > 1) {
    return Promise.resolve([]);
  }

  return _listPage('/trending/');
}

// --------------------------------------------------
// SEARCH
// --------------------------------------------------

function search(query, page, opts) {

  var keyword = String(query || '').trim();

  if (!keyword || (page && page > 1)) {
    return Promise.resolve([]);
  }

  var url = SITE + '/?s=' + encodeURIComponent(keyword);

  return _get(url, SITE + '/')
    .then(function (html) {

      if (!html) return [];

      return _cards(html);

    })
    .catch(function () {
      return [];
    });
}

// --------------------------------------------------
// DETAIL
// --------------------------------------------------

function getDetail(url, opts) {

  var detailUrl = String(url || '');

  if (!/^https?:\/\//i.test(detailUrl)) {
    return Promise.reject(
      new Error('Anime-Waku: Invalid anime URL')
    );
  }

  if (detailUrl.indexOf(SITE + '/') !== 0) {
    return Promise.reject(
      new Error('Anime-Waku: Invalid website')
    );
  }

  return _get(detailUrl, SITE + '/')
    .then(function (html) {

      if (!html) {
        throw new Error('Anime-Waku: Cannot load detail page');
      }

      var titleMatch =
        html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) ||
        html.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i);

      var title = titleMatch
        ? _text(titleMatch[1])
        : 'Anime-Waku Anime';

      var imageMatch =
        html.match(/<img\b[^>]*alt=["'][^"']*อนิเมะ[^"']*["'][^>]*>/i) ||
        html.match(/<img\b[^>]*>/i);

      var cover = null;

      if (imageMatch) {
        cover = _absolute(
          _attr(imageMatch[0], 'data-src') ||
          _attr(imageMatch[0], 'data-lazy-src') ||
          _attr(imageMatch[0], 'src')
        );
      }

      var description = '';

      var descMatch =
        html.match(/class=["'][^"']*(?:description|synopsis)[^"']*["'][^>]*>([\s\S]*?)<\/(?:div|p)>/i);

      if (descMatch) {
        description = _text(descMatch[1]);
      }

      // Extract episode links.
      var episodes = [];
      var seen = {};
      var episodeRe =
        /<a\b([^>]*?)>([\s\S]*?)<\/a>/gi;

      var epMatch;

      while ((epMatch = episodeRe.exec(html)) !== null) {

        var href = _attr(epMatch[1], 'href');

        if (!href) continue;

        href = _absolute(_decodeUrl(href));

        if (!/\/ep\/[^/?#]+\/?$/i.test(href)) {
          continue;
        }

        if (seen[href]) continue;

        seen[href] = true;

        var epTitle = _text(epMatch[2]);

        if (!epTitle) {
          epTitle = 'Episode ' + (episodes.length + 1);
        }

        episodes.push({
          id: href,
          number: episodes.length + 1,
          title: epTitle,
          url: href
        });
      }

      // Extract genres belonging to the anime.
      var genres = [];
      var genreRe =
        /<a\b[^>]*href=["'][^"']*\/genre\/([^/"']+)\/?["'][^>]*>([\s\S]*?)<\/a>/gi;

      var genreMatch;
      var genreSeen = {};

      while ((genreMatch = genreRe.exec(html)) !== null) {
        var genre = _text(genreMatch[2]);

        if (genre && !genreSeen[genre]) {
          genreSeen[genre] = true;
          genres.push(genre);
        }
      }

      return {
        id: detailUrl,
        title: title,
        englishTitle: title,
        url: detailUrl,
        cover: cover,
        description: description,
        genres: genres,
        episodes: episodes,
        type: 'anime',
        sourceId: SOURCE_ID
      };

    });
}

// --------------------------------------------------
// EPISODES
// --------------------------------------------------

function getEpisodes(url, opts) {

  return getDetail(url, opts)
    .then(function (detail) {
      return detail.episodes || [];
    });
}

// --------------------------------------------------
// HOME PAGE CATEGORY SUPPORT
// --------------------------------------------------

function getHomePage(rowId, page, opts) {

  var id = String(rowId || '');

  var routes = {
    latest: '/anime/',
    popular: '/trending/',
    updated: '/',
    'genre:action': '/genre/action/',
    'genre:comedy': '/genre/comedy/',
    'genre:romance': '/genre/romance/',
    'genre:fantasy': '/genre/fantasy/'
  };

  var path = routes[id];

  if (!path) {
    return Promise.resolve([]);
  }

  var p = parseInt(page || 1, 10);

  if (p > 1) {
    path = path.replace(/\/$/, '') + '/page/' + p + '/';
  }

  return _listPage(path);
}
