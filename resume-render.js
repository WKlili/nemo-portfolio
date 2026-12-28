// A semantic presentation of the same plain-text résumé the shell serves.
// Only escaped text and source-confirmed contact URLs enter the generated HTML.
const escape = value => String(value).replace(/[&<>"']/g, c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
}[c]));

function linkedLine(line, profile) {
  const contact = [profile.github, profile.x, profile.email].find(value => value && line.endsWith(value));
  if (!contact) return escape(line);
  const href = contact === profile.email ? 'mailto:' + contact : contact;
  const external = contact !== profile.email ? ' target="_blank" rel="noopener noreferrer"' : '';
  return escape(line.slice(0, -contact.length)) + '<a class="contact-link" href="' +
    escape(href) + '"' + external + '>' + escape(contact) + '</a>';
}

function linesHTML(lines, profile) {
  return lines.map(line => linkedLine(line.trim(), profile)).join('<br>');
}

// Keep each skill with its trailing separator when a line wraps.
function skillLinesHTML(lines) {
  return lines.map(line => line.trim().split(' · ').map((skill, index, skills) =>
    '<span>' + escape(skill) + (index < skills.length - 1 ? ' ·' : '') + '</span>'
  ).join(' ')).join('<br>');
}

/** Render the complete public profile, with real headings, paragraphs and lists. */
export function renderAboutHTML(text, profile) {
  const blocks = String(text).trim().split(/\n\s*\n/);
  const [name, role, location, ...extra] = blocks.shift().split('\n');
  let html = '<article class="resume-article output-text">';
  html += '<h1 class="resume-name">' + escape(name) + '</h1>';
  html += '<p class="resume-identity">' + linesHTML([role, location, ...extra].filter(Boolean),profile) + '</p>';
  let section = 'intro';
  let listOpen = false;
  let independent = false;
  function closeList() { if (listOpen) { html += '</ul>'; listOpen = false; } }
  for (const block of blocks) {
    const lines = block.split('\n');
    const heading = lines[0].match(/^#+\s+(.+)$/);
    if (heading) {
      closeList();
      const title = heading[1];
      let level = 3;
      if (/^(专业能力|Core Stack)/.test(title)) { section = 'skills'; level = 2; }
      else if (/^(工作经历|Professional Experience)/.test(title)) { section = 'experience'; level = 2; }
      else if (/^(教育与其他|Education and Background)/.test(title)) { section = 'education'; level = 2; }
      else if (/^(联系方式|Contact)/.test(title)) { section = 'contact'; level = 2; }
      else if (/^(自主研发项目|自主项目|Independent Projects)/.test(title)) { independent = true; level = 3; }
      else if (independent && /^(研棱|Yanleng|跨市场|Cross-Market|多链 DEX|Multi-chain DEX)/.test(title)) level = 4;
      else { independent = false; level = 3; }
      html += '<h' + level + '>' + escape(title) + '</h' + level + '>';
      if (lines.length > 1) html += '<p class="resume-context">' + linesHTML(lines.slice(1),profile) + '</p>';
    } else if (lines[0].startsWith('• ')) {
      if (!listOpen) { html += '<ul class="resume-points">'; listOpen = true; }
      // A block may contain several consecutive bullet lines (e.g. background).
      const points = [];
      for (const line of lines) {
        if (line.startsWith('• ')) points.push([line.slice(2)]);
        else if (points.length) points.at(-1).push(line);
      }
      for (const [lead, ...body] of points) {
        if (body.length) html += '<li><strong>' + escape(lead) + '</strong><br>' + linesHTML(body,profile) + '</li>';
        else html += '<li>' + linkedLine(lead,profile) + '</li>';
      }
    } else {
      closeList();
      if (section === 'skills' && lines.length > 1 && lines[1].startsWith('  ')) {
        html += '<h3 class="resume-skill-title">' + escape(lines[0]) + '</h3><p class="resume-stack">' + skillLinesHTML(lines.slice(1)) + '</p>';
      } else {
        html += '<p' + (section === 'contact' ? ' class="resume-contact"' : '') + '>' + linesHTML(lines,profile) + '</p>';
      }
    }
  }
  closeList();
  return html + '</article>';
}
