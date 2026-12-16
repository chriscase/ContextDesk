// These web-only styles use the same palette and local Inter files as the handset.
// Keep the native select, password manager and keyboard behavior of browser inputs.
export const styles = `
.cd-hosted {
  display:flex; flex-direction:column; height:100%; min-height:0; color:var(--text); background:var(--bg);
  font:15px/1.5 Inter_400Regular,system-ui,sans-serif; overflow-wrap:anywhere;
  -webkit-font-smoothing:antialiased;
}
.cd-hosted * {box-sizing:border-box}
.cd-hosted :where(h1,h2,p,blockquote,ol) {margin:0; padding:0}
.cd-hosted :where(strong,h1,h2) {font-family:Inter_600SemiBold,system-ui,sans-serif;font-weight:normal}
.cd-hosted button,.cd-hosted select,.cd-hosted input {
  min-height:44px; border:1px solid transparent; border-radius:12px; font:inherit; background:none;
  color:inherit; min-width:0; margin:0
}
.cd-hosted :is(button,select,summary) {cursor:pointer; touch-action:manipulation}
.cd-hosted :is(button,select,input,summary):focus-visible {outline:2px solid var(--accent); outline-offset:2px}
.cd-hosted button {display:flex; justify-content:center; align-items:center; gap:8px; font:14px Inter_500Medium,system-ui,sans-serif}
.cd-hosted button:disabled {opacity:.5;cursor:default}
.cd-hosted button:active {opacity:.78}
.cd-hosted header {display:flex; align-items:center; gap:8px; min-height:60px; padding:6px 18px; border-bottom:1px solid var(--line)}
.cd-hosted .host-theme {margin-left:auto; color:var(--muted); min-width:44px}
.cd-hosted #logout {background:var(--panel); padding:0 12px; border-color:var(--line)}
.cd-hosted main {overflow:auto; padding:24px clamp(14px,5vw,22px) 32px; flex:1; scrollbar-width:thin; scrollbar-color:var(--border) transparent}
.cd-hosted h1 {font-size:29px; line-height:1.16; letter-spacing:-1.1px; margin:10px 0 18px}
.cd-hosted h2 {font-size:16px; letter-spacing:-.25px}
.cd-hosted p,.cd-hosted small,.cd-hosted footer {color:var(--muted); font-size:13px}
.cd-hosted label {display:block; color:var(--muted); margin-bottom:7px; font:13px Inter_500Medium,system-ui,sans-serif}
.cd-hosted select,.cd-hosted input {width:100%; font-size:16px; padding:11px; background-color:var(--panel); border-color:var(--border)}
.cd-hosted select {font:14px Inter_500Medium,system-ui,sans-serif; text-overflow:ellipsis}
.cd-hosted .host-line,.cd-hosted .host-scope {display:flex; align-items:center; gap:8px; font-size:13px; color:var(--muted)}
.cd-hosted svg {flex-shrink:0}
.cd-hosted .host-line svg,.cd-hosted .host-scope svg,.cd-hosted .host-note svg {color:var(--green)}
.cd-hosted .host-primary {color:white;background:var(--primary);padding:0 14px;min-height:46px}
.cd-hosted .host-hero {display:flex;justify-content:space-between;align-items:center; gap:6px}
.cd-hosted .host-hero h1 {font-size:clamp(28px,8.1vw,34px)}
.cd-hosted .host-hero svg {max-width:40%; margin-right:-8px}
.cd-hosted .host-kicker {font:12px Inter_500Medium,system-ui,sans-serif; color:var(--accent); letter-spacing:.04em}
.cd-hosted .host-gate form {margin-top:30px}
.cd-hosted #hint {margin:10px 0 20px}
.cd-hosted .host-gate button {width:100%}
.cd-hosted #notice:not(:empty) {font-size:14px;color:var(--amber);margin-top:14px}
.cd-hosted .host-retry {margin-top:8px;color:var(--accent);background:var(--soft)}
.cd-hosted .host-note {display:flex;align-items:flex-start;gap:12px;margin-top:26px;padding:16px;background:var(--panel);border:1px solid var(--line);border-radius:16px}
.cd-hosted .host-note strong {font-size:14px}
.cd-hosted .host-note p {margin-top:4px}
.cd-hosted .host-choices {display:flex;gap:10px}
.cd-hosted .host-choices>div {flex:1; min-width:0}
.cd-hosted .host-scope {margin:12px 0 16px}
.cd-hosted #search {display:flex; align-items:stretch; padding:7px; gap:6px; border-radius:17px; border:1px solid var(--accent); background:var(--panel)}
.cd-hosted #query {padding:8px; border-color:transparent;flex:1}
.cd-hosted .host-limit {font-size:12px; margin-top:8px}
.cd-hosted #status:not(:empty){font:14px/1.55 Inter_500Medium,system-ui,sans-serif; margin-top:20px}
.cd-hosted .host-empty {text-align:center; padding:32px 16px; margin-top:18px; background:var(--soft); border-radius:16px}
.cd-hosted .host-empty svg {color:var(--accent)}
.cd-hosted .host-empty h2 {margin:8px 0}
.cd-hosted .host-toggle {display:flex; margin:12px 0; gap:6px; background:var(--panel); padding:4px; border-radius:14px}
.cd-hosted .host-toggle button {flex:1; color:var(--muted)}
.cd-hosted button[aria-pressed=true] {background:var(--soft); color:var(--accent)}
.cd-hosted #results {list-style:none}
.cd-hosted li {background:var(--panel); border:1px solid var(--line); border-radius:16px; margin:12px 0}
.cd-hosted li h2 {font-size:14px; padding:14px 14px 4px}
.cd-hosted details+details {border-top:1px solid var(--line)}
.cd-hosted summary {display:flex; gap:11px; align-items:center; list-style:none; padding:14px}
.cd-hosted summary::-webkit-details-marker {display:none}
.cd-hosted .host-number {align-self:flex-start; font:12px/30px monospace; padding-inline:8px; border-radius:9px; background:var(--soft); color:var(--accent)}
.cd-hosted .host-origin {flex:1; min-width:0; font:15px/1.4 Inter_500Medium,system-ui,sans-serif}
.cd-hosted .host-origin small {display:block; font:12px/1.6 Inter_400Regular,system-ui,sans-serif}
.cd-hosted summary svg {color:var(--dim)}
.cd-hosted details[open] summary svg {transform:rotate(90deg)}
.cd-hosted blockquote {font-size:14px; white-space:pre-wrap; margin:0 15px; line-height:1.6}
.cd-hosted footer {font-size:12px; margin-top:12px; border-top:1px solid var(--line); padding:12px 15px; color:var(--blue)}
.cd-hosted .host-session {margin-top:24px; padding-top:18px; border-top:1px solid var(--line)}
.cd-hosted .host-session h2 {font-size:14px}
.cd-hosted .host-session p {margin-top:8px}
@media (max-width:359px) {
  .cd-hosted header {padding-inline:12px; gap:5px}
  .cd-hosted #logout {padding:0 8px}
  .cd-hosted .host-primary {padding:0 10px}
}
`
