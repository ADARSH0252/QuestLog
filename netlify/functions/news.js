// netlify/functions/news.js
//
// This runs on Netlify's servers, never in the browser — so the NewsData.io
// API key stays hidden. Set NEWSDATA_API_KEY in:
// Netlify dashboard → Project configuration → Environment variables.

exports.handler = async function (event) {
  const apiKey = process.env.NEWSDATA_API_KEY;

  if (!apiKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'NEWSDATA_API_KEY is not set in Netlify environment variables.' }),
    };
  }

  const params = event.queryStringParameters || {};
  const allowed = ['category', 'country', 'q', 'language'];
  const search = new URLSearchParams();
  search.set('apikey', apiKey);
  search.set('language', params.language || 'en');
  allowed.forEach((key) => {
    if (key !== 'language' && params[key]) search.set(key, params[key]);
  });

  const url = `https://newsdata.io/api/1/latest?${search.toString()}`;

  try {
    const res = await fetch(url);
    const data = await res.json();

    if (!res.ok || data.status === 'error') {
      const message = (data.results && data.results.message) || data.message || `NewsData request failed (${res.status})`;
      return {
        statusCode: res.status || 502,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: message }),
      };
    }

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=600', // 10 min edge cache cushion
      },
      body: JSON.stringify({ results: data.results || [] }),
    };
  } catch (err) {
    return {
      statusCode: 502,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: err.message || 'Failed to reach NewsData.io' }),
    };
  }
};
