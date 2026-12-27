
var SOURCE_ID = (typeof __SOURCE_ID !== 'undefined' && __SOURCE_ID)
  ? String(__SOURCE_ID) : 'anime-waku';

var SITE = 'https://anime-waku.com';
var VERSION = '1.1.0';

var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36';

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

function _get(url) {
  return fetch(url, {
    headers: {
      'User-Agent': UA,
      'Referer': SITE + '/'
    }
  }).then(function (r) {
    return r.body || '';
  }).catch(function () {
    return '';
  });
}

function _text(s) {
  return htmlText(String(s || '').replace(/<[^>]*>/g, ''))
    .replace(/^\s+|\s+$/g, '');
}

function _absolute(url) {
  var u = String(url || '').trim();

  if (!u) return null;
  if (u.indexOf('//') === 0) return 'https:' + u;
  if (u.indexOf('http://') === 0 || u.indexOf('https://') === 0) return u;
  if (u.charAt(0) === '/') return SITE + u;

  return SITE + '/' + u;
}

function _attribute(s, name) {
  var re = new RegExp(name + '=["\\x27]([^"\\x27]*)["\\x27]', 'i');
  var m = String(s || '').match(re);
  return m ? m[1] : '';
}

// --------------------------------------------------
// ANIME CARDS
// --------------------------------------------------

function _cards(html) {
  var output = [];
  var seen = {};
  var re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  var m;

  while ((m = re.exec(String(html || ''))) !== null) {
    var attrs = m[1] || '';
    var body = m[2] || '';

    var href = _attribute(attrs, 'href');

    if (!href) continue;

    href = _absolute(href);

    if (href.indexOf(SITE + '/') !== 0) continue;
    if (href.indexOf('/anime/') < 0) continue;
    if (seen[href]) continue;

    var imgMatch = body.match(/<img\b[^>]*>/i);

    if (!imgMatch) continue;

    var img = imgMatch[0];

    var title =
      _attribute(img, 'alt') ||
      _attribute(img, 'title');

    var cover =
      _attribute(img, 'data-lazy-src') ||
      _attribute(img, 'data-src') ||
      _attribute(img, 'data-original') ||
      _attribute(img, 'src');

    title = _text(title);
    cover = _absolute(cover);

    if (!title || !cover) continue;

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
// LIST
// --------------------------------------------------

function _list(path) {
  return _get(SITE + path).then(function (html) {
    return _cards(html);
  });
}

// --------------------------------------------------
// HOME
// --------------------------------------------------

function getHome(opts) {
  return Promise.all([
    _list('/anime/'),
    _list('/trending/'),
    _list('/'),
    _list('/genre/action/'),
    _list('/genre/adventure/'),
    _list('/genre/comedy/'),
    _list('/genre/fantasy/'),
    _list('/genre/romance/')
  ]).then(function (data) {

    var rows = [];

    function add(title, items) {
      if (items && items.length) {
        rows.push({
          title: title,
          items: items
        });
      }
    }

    add('อนิเมะล่าสุด', data[0]);
    add('อนิเมะยอดนิยม', data[1]);
    add('อัปเดตตอนล่าสุด', data[2]);
    add('Action - ต่อสู้', data[3]);
    add('Adventure - ผจญภัย', data[4]);
    add('Comedy - ตลก', data[5]);
    add('Fantasy - แฟนตาซี', data[6]);
    add('Romance - โรแมนติก', data[7]);

    return rows;
  });
}

// --------------------------------------------------
// SEARCH
// --------------------------------------------------

function search(query, page, opts) {
  var q = String(query || '').trim();

  if (!q) return Promise.resolve([]);
  if (page && page > 1) return Promise.resolve([]);

  return _get(SITE + '/?s=' + encodeURIComponent(q))
    .then(function (html) {
      return _cards(html);
    });
}

// --------------------------------------------------
// DETAIL
// --------------------------------------------------

function getDetail(url, opts) {
  var detailUrl = String(url || '');

  if (detailUrl.indexOf(SITE + '/') !== 0) {
    return Promise.reject(new Error('Invalid Anime-Waku URL'));
  }

  return _get(detailUrl).then(function (html) {

    if (!html) {
      throw new Error('Cannot load anime detail');
    }

    var h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
    var title = h1 ? _text(h1[1]) : 'Anime';

    var image = html.match(/<img\b[^>]*>/i);
    var cover = null;

    if (image) {
      cover = _absolute(
        _attribute(image[0], 'data-src') ||
        _attribute(image[0], 'src')
      );
    }

    var desc = '';
    var dm = html.match(
      /class=["'][^"']*(?:description|synopsis)[^"']*["'][^>]*>([\s\S]*?)<\/div>/i
    );

    if (dm) desc = _text(dm[1]);

    var episodes = [];
    var seen = {};
    var re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
    var m;

    while ((m = re.exec(html)) !== null) {
      var href = _attribute(m[1], 'href');

      if (!href) continue;

      href = _absolute(href);

      if (href.indexOf(SITE + '/') !== 0) continue;
      if (href.indexOf('/ep/') < 0) continue;
      if (seen[href]) continue;

      seen[href] = true;

      var epTitle = _text(m[2]);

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

    return {
      id: detailUrl,
      title: title,
      englishTitle: title,
      url: detailUrl,
      cover: cover,
      description: desc,
      episodes: episodes,
      genres: [],
      type: 'anime',
      sourceId: SOURCE_ID
    };
  });
}

// --------------------------------------------------
// EPISODES
// --------------------------------------------------

function getEpisodes(url, opts) {
  return getDetail(url, opts).then(function (detail) {
    return detail.episodes || [];
  });
}
