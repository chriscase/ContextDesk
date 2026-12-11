#!/usr/bin/env node
// Builds index.html from prompts.mjs. No dependencies: node build.mjs
// Options: --check  exit 1 if index.html is out of date (for CI or review)
//          --print <ID>  print one story's full copy text to stdout
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as P from "./prompts.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const REPO = `https://github.com/${P.meta.repo}`;
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const byId = new Map(P.stories.map((s) => [s.id, s]));
const laneOf = new Map(P.lanes.map((l) => [l.id, l]));
const waveOf = new Map(P.waves.map((w) => [w.id, w]));

for (const s of P.stories) {
  if (!laneOf.has(s.lane)) throw new Error(`${s.id}: unknown lane ${s.lane}`);
  if (!waveOf.has(s.wave)) throw new Error(`${s.id}: unknown wave ${s.wave}`);
  if (!P.statuses[s.status]) throw new Error(`${s.id}: unknown status ${s.status}`);
  for (const d of s.deps) if (!byId.has(d)) throw new Error(`${s.id}: unknown dep ${d}`);
}

const branchOf = (s) => (s.owner === "codex" && s.issue ? `codex/${s.issue}-${s.slug}` : null);
const ref = (id) => {
  const s = byId.get(id);
  return s.issue ? `${id} (#${s.issue})` : id;
};

function houseRulesText() {
  const table = P.ownership.map(([file, owner]) => `- ${file}: ${owner}${byId.get(owner)?.issue ? ` (#${byId.get(owner).issue})` : ""}`).join("\n");
  return P.houseRules.replace("{{OWNERSHIP}}", table);
}

function promptText(s, gateLine) {
  const w = waveOf.get(s.wave);
  const lines = [
    houseRulesText(),
    "----------------------------------------------------------------",
    `STORY ${s.id}: ${s.title}`,
    `Issue: ${REPO}/issues/${s.issue} (epic #${P.meta.epic})`,
    `Branch: ${branchOf(s)}`,
    `Pull request: one draft PR into ${P.meta.base}, titled "${s.prTitle}"`,
    gateLine ? `Wave ${s.wave} (${w.name}). ${gateLine}` : `Wave ${s.wave} (${w.name}). Its gate is already met when you receive this: ${w.gate}`,
    `Merged dependencies: ${s.deps.map(ref).join(", ")}`,
    "",
    "GOAL",
    s.goal,
    "",
    "READ FIRST (committed repo paths; line numbers are approximate, from main 9eb5c68)",
    ...s.readFirst.map((r) => `- ${r}`),
    "",
    "FILES THIS STORY OWNS (change nothing else; see house rule 5)",
    ...s.owns.map((r) => `- ${r}`),
    "",
    "WHAT TO BUILD",
    s.spec,
    "",
    "ACCEPTANCE CRITERIA",
    ...s.acceptance.map((a, i) => `${i + 1}. ${a}`),
    "",
    "DONE CHECKS",
    ...s.done.map((d) => `- ${d.replaceAll("{{ISSUE}}", s.issue)}`),
  ];
  return lines.join("\n");
}

// ---------- transit map (static SVG, sized by viewBox) ----------
function transitMap() {
  const left = 150, top = 64, rowH = 58, slotW = 92, pad = 34;
  const cols = P.waves.map((w) => {
    const slots = Math.max(1, ...P.lanes.map((l) => P.stories.filter((s) => s.wave === w.id && s.lane === l.id).length));
    return { w, slots, width: slots * slotW + pad * 2 };
  });
  let x = left;
  for (const c of cols) { c.x = x; x += c.width; }
  const W = x + 20, H = top + P.lanes.length * rowH + 20;
  const pos = new Map();
  for (const c of cols) for (const [li, l] of P.lanes.entries()) {
    const here = P.stories.filter((s) => s.wave === c.w.id && s.lane === l.id);
    here.forEach((s, i) => pos.set(s.id, { x: c.x + pad + slotW / 2 + i * slotW + ((c.slots - here.length) * slotW) / 2, y: top + li * rowH + rowH / 2, lane: l }));
  }
  const parts = [];
  for (const [i, c] of cols.entries()) {
    parts.push(`<rect x="${c.x}" y="${top - 6}" width="${c.width}" height="${P.lanes.length * rowH + 12}" class="col ${i % 2 ? "odd" : ""}"/>`);
    parts.push(`<text x="${c.x + c.width / 2}" y="${top - 34}" class="wv" text-anchor="middle">${esc(c.w.id)}</text>`);
    parts.push(`<text x="${c.x + c.width / 2}" y="${top - 16}" class="wn" text-anchor="middle">${esc(c.w.name)}</text>`);
    if (i > 0) parts.push(`<line x1="${c.x}" x2="${c.x}" y1="${top - 6}" y2="${top + P.lanes.length * rowH + 6}" class="gate"/><text x="${c.x}" y="${top + P.lanes.length * rowH + 18}" class="gl" text-anchor="middle">gate</text>`);
  }
  for (const [li, l] of P.lanes.entries()) {
    const y = top + li * rowH + rowH / 2;
    parts.push(`<text x="12" y="${y - 3}" class="ln">${esc(l.name)}</text><text x="12" y="${y + 13}" class="lnn">${esc(l.note)}</text>`);
    const xs = P.stories.filter((s) => s.lane === l.id).map((s) => pos.get(s.id).x);
    if (xs.length) {
      const a = Math.min(...xs), b = Math.max(...xs);
      parts.push(`<line x1="${left}" x2="${W - 20}" y1="${y}" y2="${y}" class="ghost" style="stroke:${l.color}"/>`);
      if (b > a) parts.push(`<line x1="${a}" x2="${b}" y1="${y}" y2="${y}" class="track" style="stroke:${l.color}"/>`);
    }
  }
  for (const s of P.stories) for (const d of s.deps) {
    const p = pos.get(d), q = pos.get(s.id);
    if (p.lane.id === s.lane || s.owner === "claude" || byId.get(d).owner === "claude") continue;
    const mx = (p.x + q.x) / 2;
    parts.push(`<path d="M${p.x + 10},${p.y} C${mx},${p.y} ${mx},${q.y} ${q.x - 10},${q.y}" class="xfer"/>`);
  }
  for (const s of P.stories) {
    const p = pos.get(s.id), st = P.statuses[s.status].tone;
    const shape = s.owner === "claude"
      ? `<rect x="${p.x - 10}" y="${p.y - 10}" width="20" height="20" rx="5" class="stn ${st}" style="--c:${p.lane.color}"/>`
      : `<circle cx="${p.x}" cy="${p.y}" r="10" class="stn ${st}" style="--c:${p.lane.color}"/>`;
    parts.push(`<a href="#${esc(s.id)}"><title>${esc(`${s.id}: ${s.title} (${P.statuses[s.status].label})`)}</title>${shape}<text x="${p.x}" y="${p.y + 26}" class="sid" text-anchor="middle">${esc(s.id)}</text></a>`);
  }
  const claim = "Transit map: seven lanes run left to right through waves W0 to W4. Claude's track starts W0 and reviews every wave; grey transfer lines show Codex dependencies that cross lanes and must merge first.";
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="${esc(claim)}">${parts.join("")}</svg>`;
}

// ---------- page ----------
function card(s) {
  const lane = laneOf.get(s.lane), st = P.statuses[s.status];
  const written = Boolean(s.goal);
  const head = `<div class="ch"><span class="sid2" style="--c:${lane.color}">${esc(s.id)}</span><h4>${esc(s.title)}</h4><span class="badge ${st.tone}">${esc(st.label)}</span></div>`;
  const facts = [
    s.issue ? `<a href="${REPO}/issues/${s.issue}">#${s.issue}</a>` : s.noIssue ? `<span>No issue${s.id === "CL-0" ? ": reviews existing PRs" : ": needs your selection"}</span>` : "",
    branchOf(s) ? `<code>${esc(branchOf(s))}</code>` : "",
    s.deps.length ? `<span>after ${s.deps.map((d) => `<a href="#${d}">${d}</a>`).join(", ")}</span>` : "",
  ].filter(Boolean).join("");
  const body = written
    ? `<p>${esc(s.goal)}</p><details><summary>Show full prompt</summary><pre>${esc(promptText(s))}</pre></details><button class="copy" data-id="${esc(s.id)}" type="button">Copy prompt for Codex</button>`
    : `<p>${esc(s.summary)}</p>${s.owner === "codex" ? `<p class="later">Prompt written after the previous wave merges, against what actually landed.</p>` : ""}`;
  return `<article class="card ${s.owner}" id="${esc(s.id)}">${head}<div class="facts">${facts}</div>${body}</article>`;
}

function page() {
  const counts = {};
  for (const s of P.stories) counts[s.status] = (counts[s.status] ?? 0) + 1;
  const codexReady = P.stories.filter((s) => s.owner === "codex" && s.goal).length;
  const prompts = Object.fromEntries(P.stories.filter((s) => s.goal).map((s) => [s.id, promptText(s)]));
  const waveBlocks = P.waves.map((w) => {
    const list = P.stories.filter((s) => s.wave === w.id);
    return `<section class="wave" id="wave-${w.id}"><div class="wh"><h3>${esc(w.id)} · ${esc(w.name)}</h3><p class="gatep"><b>Gate:</b> ${esc(w.gate)}</p></div><div class="cards">${list.map(card).join("")}</div></section>`;
  }).join("");
  const tally = Object.entries(counts).map(([k, n]) => `<span class="badge ${P.statuses[k].tone}">${esc(P.statuses[k].label)}: ${n}</span>`).join("");
  const defaults = P.defaultsTaken.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join("");
  const owners = P.ownership.map(([f, o]) => `<tr><td><code>${esc(f)}</code></td><td>${byId.get(o) ? `<a href="#${o}">${esc(o)}</a>` : esc(o)}</td></tr>`).join("");
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(P.meta.title)}</title>
<meta name="claude:search" content="A phased handoff page of copy-paste Codex prompts for a software goal, grouped into dependency-ordered waves with status badges. A transit-map diagram shows each work lane running through the waves with transfer lines for dependencies. Each story card has a Copy button for its full prompt, like a project runbook or delivery timetable.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Red+Hat+Display:wght@700;800&family=Red+Hat+Text:wght@400;500;700&family=Red+Hat+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
/* VOICE work: a delivery runbook a reviewer keeps open for days
   IDEA a metro system map and its timetable booklet: lines are work lanes, stations are stories, gates are fare barriers
   PICTURE the lane-by-wave transit map, full width under the title
   COLOUR white ground, near-black ink, one line colour per lane, purple for Claude's own track
   TYPE Red Hat Display 800 + Red Hat Text, Red Hat Mono for prompts and branches
   LAYOUT title strip with the ask and tally, map band, then waves of story cards in two columns, reference tables last; one column below 700px */
:root{color-scheme:light dark;--bg:light-dark(#ffffff,#111317);--ink:light-dark(#15171c,#eceef2);--mute:light-dark(#5b606b,#a3a8b3);--rule:light-dark(#e3e5ea,#2a2e36);--panel:light-dark(#f6f7f9,#181b21);--col:light-dark(#fafbfc,#14171c);--wait:light-dark(#8a5a00,#f2c26b);--go:light-dark(#0a7a3d,#6fdc9c);--plan:light-dark(#5b606b,#a3a8b3);--run:light-dark(#1d4ed8,#8fb0ff);--done:light-dark(#0a7a3d,#6fdc9c);--claude:light-dark(#6d28d9,#c4a8ff)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 "Red Hat Text",system-ui,sans-serif;overflow-x:clip}
a{color:inherit;text-underline-offset:2px}
code,pre{font-family:"Red Hat Mono",ui-monospace,monospace}
code{font-size:13px;overflow-wrap:anywhere}
.band{padding:clamp(24px,4vw,52px) max(5vw,16px)}
.wrap{max-width:1240px;margin:0 auto}
h1,h2,h3,h4{font-family:"Red Hat Display",system-ui,sans-serif;letter-spacing:-.02em;line-height:1.08;margin:0}
h1{font-size:clamp(32px,5vw,50px);font-weight:800;text-wrap:balance}
h2{font-size:26px;margin-bottom:14px}
h3{font-size:21px}
h4{font-size:17px;flex:1}
.top{border-bottom:1px solid var(--rule)}
.lede{font-size:18px;max-width:68ch;margin:12px 0 16px}
.meta{display:flex;flex-wrap:wrap;gap:8px 18px;color:var(--mute);font-size:14px}
.tally{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.badge{display:inline-block;font-size:13px;font-weight:700;padding:3px 10px;border-radius:999px;border:1.5px solid currentColor;white-space:nowrap}
.badge.wait{color:var(--wait)}.badge.go{color:var(--go)}.badge.plan{color:var(--plan);border-style:dashed}.badge.run{color:var(--run)}.badge.done{color:var(--done);background:color-mix(in srgb,var(--done) 14%,transparent)}.badge.claude{color:var(--claude)}
.mapband{background:var(--panel);border-bottom:1px solid var(--rule)}
.scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}
figure{margin:0}
figure svg{display:block;height:auto;max-width:none}
@media(min-width:1100px){figure svg{width:100%}}
figcaption{color:var(--mute);font-size:14px;margin-top:10px;max-width:80ch}
svg text{fill:var(--ink);font-family:"Red Hat Text",system-ui,sans-serif}
svg .wv{font:800 18px "Red Hat Display",sans-serif}svg .wn{font-size:13px;fill:var(--mute)}
svg .ln{font-weight:700;font-size:14px}svg .lnn{font-size:12px;fill:var(--mute)}
svg .sid{font-weight:700;font-size:12px;paint-order:stroke;stroke:var(--panel);stroke-width:4px}
svg .gl{font-size:12px;fill:var(--mute)}
svg .col{fill:transparent}svg .col.odd{fill:var(--col)}
svg .gate{stroke:var(--ink);stroke-width:1.5;stroke-dasharray:5 5;opacity:.55}
svg .track{stroke-width:8;stroke-linecap:round}
svg .ghost{stroke-width:2;opacity:.18}
svg .xfer{fill:none;stroke:var(--mute);stroke-width:2;opacity:.7}
svg .stn{fill:var(--panel);stroke:var(--c);stroke-width:4}
svg .stn.done{fill:var(--c)}svg .stn.run{fill:color-mix(in srgb,var(--c) 45%,var(--panel))}
svg .stn.plan{stroke-dasharray:4 3}
svg a:focus-visible .stn{stroke:var(--ink)}
.legend{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:13px;color:var(--mute);margin-top:8px}
.wave{border-top:1px solid var(--rule);padding-top:22px;margin-top:26px}
.wh{display:grid;grid-template-columns:minmax(0,220px) minmax(0,1fr);gap:8px 24px;align-items:baseline;margin-bottom:14px}
.gatep{margin:0;color:var(--mute);font-size:15px}
.gatep b{color:var(--ink)}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,520px),1fr));gap:14px}
.card{border:1px solid var(--rule);border-radius:12px;padding:16px 18px;background:var(--bg)}
.card.claude{background:color-mix(in srgb,var(--claude) 6%,var(--bg))}
.card:target{outline:3px solid var(--run);outline-offset:2px}
.ch{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.sid2{font:800 14px "Red Hat Display",sans-serif;color:#fff;background:var(--c);border-radius:6px;padding:2px 8px}
.facts{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:14px;color:var(--mute);margin:8px 0 6px}
.card p{margin:6px 0}
.later{color:var(--mute);font-size:14px}
details summary{cursor:pointer;font-weight:500;padding:6px 0;min-height:32px}
pre{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--panel);border:1px solid var(--rule);border-radius:8px;padding:12px;font-size:13px;line-height:1.5;max-height:420px;overflow:auto}
.copy{font:700 15px "Red Hat Text",sans-serif;min-height:44px;padding:0 18px;margin-top:8px;border-radius:10px;border:0;background:var(--ink);color:var(--bg);cursor:pointer}
.copy:focus-visible{outline:3px solid var(--run);outline-offset:2px}
.copy.ok{background:var(--go)}
table{border-collapse:collapse;width:100%;font-size:15px}
th,td{text-align:left;vertical-align:top;border-top:1px solid var(--rule);padding:9px 10px 9px 0}
th{width:170px;font-weight:700}
.two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr));gap:28px}
ol li{margin:6px 0}
.toc{display:flex;gap:6px 18px;flex-wrap:wrap;font-size:14px;margin-top:16px}
@media(max-width:700px){.wh{grid-template-columns:1fr}th{width:auto;display:block;border:0;padding-bottom:0}td{display:block;border-top:0}tr{display:block;border-top:1px solid var(--rule)}}
@media(prefers-reduced-motion:no-preference){.copy{transition:background .2s}}
</style></head><body>
<header class="band top"><div class="wrap">
<h1>${esc(P.meta.title)}</h1>
<p class="lede">${esc(P.meta.ask)} ${codexReady} Codex prompts are written; later waves are mapped and get their prompts once the wave before them lands.</p>
<div class="meta"><span>Goal: ${esc(P.meta.goal)}</span><span>Epic <a href="${REPO}/issues/${P.meta.epic}">#${P.meta.epic}</a></span><span>Base <code>${esc(P.meta.base)}</code></span><span>Updated ${esc(P.meta.updated)}</span></div>
<div class="tally">${tally}</div>
<nav class="toc" aria-label="Sections"><a href="#map">Map</a>${P.waves.map((w) => `<a href="#wave-${w.id}">${w.id}</a>`).join("")}<a href="#defaults">Defaults</a><a href="#rules">House rules</a><a href="#review">Review and merge</a><a href="#regen">Regenerate</a></nav>
</div></header>
<section class="band mapband" id="map"><div class="wrap">
<h2>Lanes by wave</h2>
<figure><div class="scroll">${transitMap()}</div>
<figcaption>Each line is a lane of work and each station a story. Squares are Claude's own track. Dashed rules between waves are gates: everything before a gate merges before the next wave starts. Grey curves are dependencies between Codex stories in different lanes; Claude's track feeds and reviews every wave, so its links are left implicit. Select a station to jump to its card.</figcaption></figure>
<div class="legend"><span>Hollow: not started</span><span>Half filled: sent or in review</span><span>Filled: merged</span><span>Dashed outline: prompt not written yet</span></div>
</div></section>
<main class="band"><div class="wrap">
<h2>Waves and prompts</h2>
<p>Every Copy button copies the house rules followed by that story's prompt, so one paste gives Codex everything it needs.</p>
${waveBlocks}
<section class="wave" id="defaults"><h2>Defaults I took</h2><table>${defaults}</table></section>
<section class="wave two" id="rules"><div><h2>House rules</h2><p>Included at the top of every copied prompt.</p><details><summary>Show house rules</summary><pre>${esc(houseRulesText())}</pre></details></div>
<div><h2>Who owns each shared file</h2><div class="scroll"><table><thead><tr><th>File or module</th><th>Owner</th></tr></thead><tbody>${owners}</tbody></table></div></div></section>
<section class="wave" id="review"><h2>How Claude reviews and merges each wave</h2><ol>
<li>Review every Codex PR in place on its own branch. No duplicate or replacement PRs.</li>
<li>Check the diff against the owners table and flag any shared-file overlap between PRs in the same wave before anything merges.</li>
<li>Fix gaps in one push per PR, then rerun CI on that branch. Long runs stay in hosted CI.</li>
<li>Apply the <code>ready-for-merge</code> label so the full hosted gates run (AGENTS.md CI run policy), then merge only after they are green, in dependency order within the wave, and update this page's badges.</li>
<li>Write the next wave's prompts against what actually merged, then wait for your confirmation before the next wave starts.</li>
</ol></section>
<section class="wave" id="regen"><h2>Regenerate this page</h2><p>Edit <code>${esc(P.meta.folder)}prompts.mjs</code> (statuses, gates, new prompts), then run <code>node ${esc(P.meta.folder)}build.mjs</code>. Use <code>--check</code> to confirm the committed page is current, or <code>--print W1A</code> to print one prompt.</p></section>
</div></main>
<script>{
const prompts=${JSON.stringify(prompts).replace(/</g, "\\u003c")};
for(const b of document.querySelectorAll(".copy")){b.addEventListener("click",async()=>{const t=prompts[b.dataset.id];const label=b.textContent;try{await navigator.clipboard.writeText(t);b.textContent="Copied";b.classList.add("ok")}catch(e){const a=document.createElement("textarea");a.value=t;a.setAttribute("readonly","");a.style.position="fixed";a.style.opacity="0";document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand("copy")}catch(_){}a.remove();b.textContent=ok?"Copied":"Copy blocked: open Show full prompt";}setTimeout(()=>{b.textContent=label;b.classList.remove("ok")},2200)})}
}</script>
</body></html>
`;
}

function codexFile(batch) {
  const items = batch.stories.map((id) => byId.get(id));
  for (const s of items) if (!s?.goal) throw new Error(`${batch.id}: no written prompt for ${s?.id}`);
  const sections = items.map((s) => `<section id="${esc(s.id)}"><h2>${esc(s.id)}: ${esc(s.title)}</h2><p>Issue <a href="${REPO}/issues/${s.issue}">#${s.issue}</a> · branch <code>${esc(branchOf(s))}</code></p><pre>${esc(promptText(s, batch.gateLine))}</pre></section>`).join("\n<hr>\n");
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(batch.title)}</title>
<style>body{max-width:960px;margin:0 auto;padding:24px 16px;font:16px/1.55 system-ui,sans-serif}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.5 ui-monospace,monospace;background:#f5f5f5;padding:12px;border-radius:6px}code{font-family:ui-monospace,monospace}</style>
</head><body>
<h1>${esc(batch.title)}</h1>
<p>Repository ${esc(P.meta.repo)}, base branch ${esc(P.meta.base)}, epic <a href="${REPO}/issues/${P.meta.epic}">#${P.meta.epic}</a>. Generated ${esc(P.meta.updated)} from ${esc(P.meta.folder)}prompts.mjs.</p>
<h2>Before you start</h2>
${batch.preface.map((l) => `<p>${esc(l)}</p>`).join("\n")}
<p>Stories in this file: ${items.map((s) => `<a href="#${esc(s.id)}">${esc(s.id)}</a>`).join(", ")}.</p>
<hr>
${sections}
</body></html>
`;
}

const args = process.argv.slice(2);
if (args[0] === "--codex") {
  const batch = P.codexBatches.find((b) => b.id === args[1]);
  if (!batch || !args[2]) { console.error("usage: build.mjs --codex <batch id> <output.html>"); process.exit(1); }
  writeFileSync(args[2], codexFile(batch));
  console.log(`wrote ${args[2]}`);
} else if (args[0] === "--print") {
  const s = byId.get(args[1]);
  if (!s?.goal) { console.error(`No written prompt for ${args[1]}`); process.exit(1); }
  process.stdout.write(promptText(s) + "\n");
} else {
  const html = page();
  const target = join(here, "index.html");
  if (args[0] === "--check") {
    const same = existsSync(target) && readFileSync(target, "utf8") === html;
    console.log(same ? "index.html is current" : "index.html is out of date: run node build.mjs");
    process.exit(same ? 0 : 1);
  }
  writeFileSync(target, html);
  console.log(`wrote ${target} (${html.length} bytes, ${P.stories.length} stories)`);
}
