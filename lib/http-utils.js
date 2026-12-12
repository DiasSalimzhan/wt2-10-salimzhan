const MAX_BODY_BYTES = 10 * 1024; // 10 KB

function sendHtml(res, statusCode, html) {
  res.writeHead(statusCode, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload, null, 2));
}

function parseParamsToObject(searchParams) {
  const obj = {};
  for (const [key, value] of searchParams.entries()) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      if (Array.isArray(obj[key])) {
        obj[key].push(value);
      } else {
        obj[key] = [obj[key], value];
      }
    } else {
      obj[key] = value;
    }
  }
  return obj;
}

function parseQuery(urlObj) {
  return parseParamsToObject(urlObj.searchParams);
}

async function readBody(req) {
  let totalBytes = 0;
  const chunks = [];

  for await (const chunk of req) {
    totalBytes += chunk.length;
    if (totalBytes > MAX_BODY_BYTES) {
      const err = new Error('Payload Too Large');
      err.statusCode = 413;
      throw err;
    }
    chunks.push(chunk);
  }

  const rawText = Buffer.concat(chunks).toString('utf8');
  const params = new URLSearchParams(rawText);
  return parseParamsToObject(params);
}

module.exports = { sendHtml, sendJson, readBody, parseQuery };