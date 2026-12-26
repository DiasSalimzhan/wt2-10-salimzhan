const cache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

const BASE_URL = process.env.OPEN_LIBRARY_BASE_URL || 'https://openlibrary.org';

async function getBooksByTopic(topic) {
  if (!topic || typeof topic !== 'string' || topic.trim().length < 2) {
    const err = new Error('Topic query must be at least 2 characters');
    err.status = 400;
    throw err;
  }

  const normalized = topic.trim().toLowerCase().replace(/\s+/g, '_');
  const cached = cache.get(normalized);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return { ...cached.data, cached: true };
  }

  const url = `${BASE_URL}/subjects/${encodeURIComponent(normalized)}.json?limit=5`;

  let response;
  try {
    response = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      headers: { 'User-Agent': 'AITU-WT2-CoursePlatform/1.0' },
    });
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      const timeoutErr = new Error('External API timed out');
      timeoutErr.status = 504;
      throw timeoutErr;
    }
    const gwErr = new Error('External API unreachable');
    gwErr.status = 502;
    throw gwErr;
  }

  if (response.status === 404) {
    const notFound = new Error('No books found for this topic');
    notFound.status = 404;
    throw notFound;
  }

  if (!response.ok) {
    const gwErr = new Error('External API returned an error');
    gwErr.status = 502;
    throw gwErr;
  }

  let json;
  try {
    json = await response.json();
  } catch {
    const parseErr = new Error('Invalid JSON from external API');
    parseErr.status = 502;
    throw parseErr;
  }

  if (!json.works || json.works.length === 0) {
    const notFound = new Error('No books found for this topic');
    notFound.status = 404;
    throw notFound;
  }

  const books = json.works.map((w) => ({
    title: w.title,
    author: w.authors?.[0]?.name || 'Unknown',
    firstPublishYear: w.first_publish_year || null,
  }));

  const cleaned = {
    topic: normalized,
    totalFoundOnServer: json.work_count || books.length,
    returnedCount: books.length, // computed field on our server
    books,
  };

  cache.set(normalized, { data: cleaned, fetchedAt: Date.now() });
  return { ...cleaned, cached: false };
}

module.exports = { getBooksByTopic };