import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import * as cheerio from 'cheerio';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '../public/data');

async function curlGet(url, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const { stdout } = await execFileAsync(
        'curl',
        [
          '-sL',
          '--max-time', '15',
          '-A', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          url,
        ],
        { maxBuffer: 15 * 1024 * 1024 }
      );
      if (stdout && stdout.length > 200) return stdout;
    } catch {
      // Retry on transient timeout
    }
    if (attempt < retries) await new Promise((r) => setTimeout(r, 350));
  }
  return '';
}

async function runWorkerPool(items, concurrency, workerFn) {
  const results = new Array(items.length);
  let cursor = 0;

  async function worker() {
    while (true) {
      const idx = cursor++;
      if (idx >= items.length) return;
      results[idx] = await workerFn(items[idx], idx);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

function cleanText(str) {
  return (str || '').replace(/\s+/g, ' ').trim();
}

function absolutizeImages(html, baseUrl) {
  if (!html) return '';
  const origin = new URL(baseUrl).origin;
  const dir = baseUrl.endsWith('/') ? baseUrl : baseUrl.slice(0, baseUrl.lastIndexOf('/') + 1);
  return html.replace(/src=["']([^"']+)["']/gi, (m, src) => {
    if (src.startsWith('http') || src.startsWith('data:')) return m;
    if (src.startsWith('/')) return `src="${origin}${src}"`;
    return `src="${dir}${src}"`;
  });
}

function extractTopicFromHtmlComments(liHtml) {
  const match = liHtml.match(/<!--\s*([A-Za-z0-9_&-]+)\s*-->/);
  if (!match) return null;
  return match[1].replace(/_/g, ' ').trim();
}

function parseTooltipAnswer(tooltipHtml, options) {
  const $t = cheerio.load(`<div>${tooltipHtml || ''}</div>`);
  const text = cleanText($t.text());
  // Pattern: "Choice D 10" or "Choice B"
  const choiceMatch = text.match(/Choice\s+([A-D])/i);
  if (choiceMatch && options.length >= 2) {
    const idx = choiceMatch[1].toUpperCase().charCodeAt(0) - 65;
    if (idx >= 0 && idx < options.length) {
      return { isNat: false, correct: idx, answerText: options[idx] };
    }
  }
  // Sometimes tooltip has option text without "Choice X" or it's a TITA answer
  const boldText = cleanText($t('b').text());
  const rawAnswer = cleanText(text.replace(/^Choice\s+[A-D]/i, '')).trim() || boldText;
  if (options.length === 0) {
    return { isNat: true, correct: rawAnswer, answerText: rawAnswer };
  }
  // Try matching option text
  const matchedIdx = options.findIndex((o) => cleanText(cheerio.load(o).text()) === rawAnswer);
  if (matchedIdx !== -1) {
    return { isNat: false, correct: matchedIdx, answerText: options[matchedIdx] };
  }
  return { isNat: options.length === 0, correct: 0, answerText: rawAnswer || options[0] || '' };
}

function parseQuestionsFromPage(html, pageUrl, meta) {
  if (!html) return [];
  const $ = cheerio.load(html);
  const items = [];

  const containers = $('ol.ques1').length ? $('ol.ques1') : $('.ques').filter((_, el) => $(el).find('li .choice').length > 0);

  containers.each((_, container) => {
    let contextBuffer = [];
    let seenQuestionSinceContext = false;

    // Some pages (e.g. CAT 2026 DILR) place Set 1 passage paragraphs immediately before <ol class="ques1">
    const preBlocks = [];
    const prevNodes = $(container).prevAll().toArray();
    for (const prevEl of prevNodes) {
      const pTag = (prevEl.tagName || '').toLowerCase();
      if (['h1', 'h2', 'h3', 'h4', 'hr', 'nav', 'header'].includes(pTag)) break;
      if (['p', 'table', 'div', 'ul', 'ol', 'blockquote', 'img'].includes(pTag)) {
        const txt = cleanText($(prevEl).text());
        if (/best way to improve|section has become increasingly|read tons of stuff|score calculator/i.test(txt)) continue;
        if (txt.length > 0 || $(prevEl).find('img').length > 0 || pTag === 'img') {
          preBlocks.unshift(absolutizeImages($.html(prevEl), pageUrl));
        }
      }
    }
    if (preBlocks.length > 0) {
      contextBuffer = preBlocks;
    }

    $(container)
      .children()
      .each((__, child) => {
        const tag = (child.tagName || '').toLowerCase();
        if (tag === 'li') {
          seenQuestionSinceContext = true;
          const $li = $(child);
          const headerText = cleanText($li.find('h4').first().text());
          if (/\b(XAT|IPMAT|IIFT|TANCET|SNAP|GMAT)\b/i.test(headerText)) return;
          const liClone = $li.clone();
          liClone.find('h4, .group, .btn-group, hr').remove();

          // Extract question HTML/text
          const qHtmlRaw = absolutizeImages(liClone.html() || '', pageUrl);
          // Strip empty tags and html comments
          const qHtml = qHtmlRaw.replace(/<!--[\s\S]*?-->/g, '').trim();
          const qPlain = cleanText($('<div>' + qHtml + '</div>').text());
          if (!qPlain || qPlain.length < 8) return;

          // Extract options
          const options = [];
          $li.find('ol.choice > li').each((___, optEl) => {
            const optHtml = absolutizeImages($(optEl).html() || '', pageUrl).trim();
            if (optHtml) options.push(optHtml);
          });

          const tooltipHtml = $li.find('.tooltiptext').first().html() || '';
          const parsedAns = parseTooltipAnswer(tooltipHtml, options);
          if (parsedAns.isNat && !parsedAns.answerText) return;

          // Extract explanation link if present
          let expUrl = '';
          $li.find('a').each((___, aEl) => {
            const txt = cleanText($(aEl).text()).toLowerCase();
            const href = $(aEl).attr('href');
            if (href && txt.includes('explanation') && !txt.includes('video')) {
              try {
                expUrl = new URL(href, pageUrl).toString();
              } catch {
                expUrl = '';
              }
            }
          });

          const commentTopic = extractTopicFromHtmlComments($li.html() || '');
          const topic =
            commentTopic ||
            meta.topic ||
            (headerText.includes(':') ? headerText.split(':')[1].split('-')[0].trim() : '') ||
            meta.section;

          const contextHtml =
            meta.section !== 'Quant' && contextBuffer.length > 0
              ? `<div class="cat-context-passage">${contextBuffer.join('\n')}</div>`
              : '';

          items.push({
            question: qHtml,
            options: parsedAns.isNat ? [] : options,
            correct: parsedAns.correct,
            correctAnswer: parsedAns.answerText,
            answer: parsedAns.answerText,
            explanation: '',
            contextHtml,
            difficulty: meta.difficulty || 'MEDIUM',
            topic,
            category: meta.category,
            type: parsedAns.isNat ? 'NAT' : 'MCQ',
            sourceName: headerText || meta.sourceName,
            originType: meta.originType,
            year: meta.year || null,
            verifiedPyq: meta.originType === 'PYQ',
            _expUrl: expUrl,
          });
        } else if (tag === 'p' || tag === 'table' || tag === 'div' || tag === 'ul' || tag === 'blockquote' || tag === 'img') {
          const text = cleanText($(child).text());
          const hasImg = $(child).find('img').length > 0 || tag === 'img';
          if (!text && !hasImg) return;
          if (/video explanation|correct answer|click here/i.test(text) && text.length < 40) return;

          if (seenQuestionSinceContext) {
            contextBuffer = [];
            seenQuestionSinceContext = false;
          }
          const blockHtml = absolutizeImages($.html(child), pageUrl);
          contextBuffer.push(blockHtml);
        }
      });
  });

  return items;
}

function parseExplanationPage(html, pageUrl) {
  if (!html) return '';
  const $ = cheerio.load(html);
  const solHeading = $('#solution');
  if (!solHeading.length) return '';

  const parts = [];
  let el = solHeading.next();
  while (el.length) {
    const tag = (el[0].tagName || '').toLowerCase();
    const cls = (el.attr('class') || '').toLowerCase();
    const text = cleanText(el.text());
    if (tag === 'h3' || tag === 'h2' || cls.includes('group') || /prev|next|video solution|want to ace cat/i.test(text)) {
      if (parts.length > 0) break;
    }
    if ((tag === 'p' || tag === 'div' || tag === 'table' || tag === 'ul' || tag === 'ol') && (text.length > 0 || el.find('img').length > 0)) {
      if (!/explanatory answer|correct answer/i.test(text)) {
        parts.push(absolutizeImages($.html(el), pageUrl));
      }
    }
    el = el.next();
  }
  return parts.join('\n').trim();
}

function inferSectionMeta(url) {
  const lower = url.toLowerCase();
  const yearMatch = url.match(/CAT-(\d{4})-/i);
  const year = yearMatch ? yearMatch[1] : null;
  const slotMatch = url.match(/Slot-(\d)/i);
  const slot = slotMatch ? `Slot ${slotMatch[1]}` : '';

  if (lower.includes('-quant') || lower.includes('/quant/')) {
    const topicPart = url.split('/').filter(Boolean).pop() || 'Quantitative Aptitude';
    return {
      section: 'Quant',
      category: 'CAT Quant',
      topic: year ? 'CAT Quantitative Aptitude' : topicPart.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      year,
      sourceName: year ? `CAT ${year} ${slot} Quant` : '2IIM CAT Quant Practice',
      originType: year ? 'PYQ' : 'PRACTICE',
    };
  }
  if (lower.includes('-dilr') || lower.includes('/dilr_') || lower.includes('/di_') || lower.includes('/lr_')) {
    const topicPart = url.split('/').filter(Boolean).pop() || 'DILR';
    return {
      section: 'DILR',
      category: 'CAT DILR',
      topic: year ? 'Data Interpretation & Logical Reasoning' : topicPart.replace(/[_-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      year,
      sourceName: year ? `CAT ${year} ${slot} DILR` : '2IIM CAT DILR Practice',
      originType: year ? 'PYQ' : 'PRACTICE',
    };
  }
  if (lower.includes('-varc') || lower.includes('/verbal/')) {
    const topicPart = url.split('/').filter(Boolean).pop() || 'VARC';
    return {
      section: 'VARC',
      category: 'CAT VARC',
      topic: year ? 'Verbal Ability & Reading Comprehension' : topicPart.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      year,
      sourceName: year ? `CAT ${year} ${slot} VARC` : '2IIM CAT VARC Practice',
      originType: year ? 'PYQ' : 'PRACTICE',
    };
  }
  return null;
}

async function main() {
  console.log('1. Discovering CAT PYQ & Topic URLs...');
  const [pyqIndexHtml, topicIndexHtml] = await Promise.all([
    curlGet('https://online.2iim.com/CAT-question-paper/'),
    curlGet('https://iim-cat-questions-answers.2iim.com/'),
  ]);

  const pyqUrls = Array.from(
    new Set(pyqIndexHtml.match(/https:\/\/online\.2iim\.com\/CAT-question-paper\/CAT-\d{4}-[^"'\s]+/g) || [])
  ).filter((u) => !u.endsWith('.pdf'));

  const topicUrls = Array.from(
    new Set(topicIndexHtml.match(/https:\/\/iim-cat-questions-answers\.2iim\.com\/[^"'\s]+/g) || [])
  ).filter((u) => !u.includes('/GK/') && (u.includes('/quant/') || u.includes('/verbal/') || u.includes('/DI_') || u.includes('/LR_') || u.includes('/DILR_')));

  const allUrls = Array.from(new Set([...pyqUrls, ...topicUrls]))
    .map((url) => ({ url, meta: inferSectionMeta(url) }))
    .filter((entry) => entry.meta !== null);

  console.log(`2. Crawling ${allUrls.length} CAT pages (${pyqUrls.length} PYQ papers + ${topicUrls.length} topic banks) with 12 parallel workers...`);

  const pageResults = await runWorkerPool(allUrls, 12, async ({ url, meta }) => {
    const html = await curlGet(url);
    const parsed = parseQuestionsFromPage(html, url, meta);
    return { url, count: parsed.length, items: parsed };
  });

  const allItems = pageResults.flatMap((r) => (r ? r.items : []));
  console.log(`3. Parsed ${allItems.length} raw CAT questions. Deduplicating...`);

  const seenQuestions = new Set();
  const deduped = [];
  for (const item of allItems) {
    const key = `${item.category}::${cleanText(cheerio.load(item.question).text()).toLowerCase().slice(0, 140)}`;
    if (seenQuestions.has(key)) continue;
    seenQuestions.add(key);
    deduped.push(item);
  }
  console.log(`   -> ${deduped.length} unique CAT questions.`);

  // Fetch explanations concurrently for PYQ questions (and topic items with explanation links)
  const itemsWithExpUrl = deduped.filter((item) => item._expUrl);
  console.log(`4. Fetching step-by-step explanations for ${itemsWithExpUrl.length} questions with 16 parallel workers...`);

  await runWorkerPool(itemsWithExpUrl, 16, async (item) => {
    const html = await curlGet(item._expUrl, 1);
    const exp = parseExplanationPage(html, item._expUrl);
    if (exp) item.explanation = exp;
  });

  // Assign stable IDs & split by CAT section
  const quant = [];
  const dilr = [];
  const varc = [];

  deduped.forEach((item, idx) => {
    const { _expUrl, ...clean } = item;
    clean.id = `cat_${clean.category.replace(/\s+/g, '_').toLowerCase()}_${idx + 1}`;
    if (clean.category === 'CAT Quant') quant.push(clean);
    else if (clean.category === 'CAT DILR') dilr.push(clean);
    else if (clean.category === 'CAT VARC') varc.push(clean);
  });

  fs.writeFileSync(path.join(DATA_DIR, 'cat_quant.json'), JSON.stringify(quant, null, 2));
  fs.writeFileSync(path.join(DATA_DIR, 'cat_dilr.json'), JSON.stringify(dilr, null, 2));
  fs.writeFileSync(path.join(DATA_DIR, 'cat_varc.json'), JSON.stringify(varc, null, 2));

  console.log(`✅ Done! Saved:`);
  console.log(`   - cat_quant.json: ${quant.length} questions`);
  console.log(`   - cat_dilr.json:  ${dilr.length} questions`);
  console.log(`   - cat_varc.json:  ${varc.length} questions`);
}

main().catch((err) => {
  console.error('Fatal scraper error:', err);
  process.exit(1);
});
