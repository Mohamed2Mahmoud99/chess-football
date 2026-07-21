import { Router } from "express";

const privacyRouter = Router();

const PRIVACY_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Chess Football — Privacy Policy</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg: #0a0a0a; --card: #111009; --text: #f5f1ea;
    --dim: #7a7168; --faint: #3a3530; --border: #1e1c18;
    --amber: #c8922a; --amber-l: #e8b84a;
    --serif: Georgia, serif;
    --sans: system-ui, -apple-system, sans-serif;
  }
  html, body { height: 100%; background: var(--bg); color: var(--text); font-family: var(--sans); font-size: 16px; -webkit-font-smoothing: antialiased; }
  .wrap { max-width: 640px; margin: 0 auto; padding: 80px 32px; }
  .tag { font-size: 10px; font-weight: 700; letter-spacing: 3px; text-transform: uppercase; color: var(--amber); margin-bottom: 24px; }
  h1 { font-family: var(--serif); font-size: 48px; font-style: italic; color: var(--text); line-height: 1; margin-bottom: 8px; }
  .sub { font-size: 13px; color: var(--dim); margin-bottom: 16px; }
  .rule { width: 1px; height: 48px; background: var(--amber); opacity: .4; margin: 32px 0; }
  .tagline { font-size: 22px; font-weight: 700; color: var(--amber-l); line-height: 1.4; margin-bottom: 56px; }
  .section { display: flex; gap: 20px; margin-bottom: 36px; }
  .num { font-size: 10px; font-weight: 700; color: var(--faint); letter-spacing: 1px; padding-top: 3px; min-width: 24px; }
  .body { flex: 1; }
  h2 { font-size: 13px; font-weight: 600; letter-spacing: .3px; color: var(--text); margin-bottom: 8px; }
  p { font-size: 14px; color: var(--dim); line-height: 1.7; }
  .footer { margin-top: 64px; padding-top: 24px; border-top: 1px solid var(--border); display: flex; align-items: center; gap: 16px; }
  .footer-dot { width: 4px; height: 4px; border-radius: 2px; background: var(--faint); }
  .footer p { font-size: 10px; color: var(--faint); letter-spacing: 1.5px; text-transform: uppercase; }
</style>
</head>
<body>
<div class="wrap">
  <p class="tag">Chess Football</p>
  <h1>Privacy<br>Policy</h1>
  <p class="sub">Effective January 1, 2025</p>
  <div class="rule"></div>
  <p class="tagline">No data. No tracking.<br>Just the game.</p>

  <div class="section">
    <span class="num">01</span>
    <div class="body"><h2>Overview</h2><p>Chess Football is an offline strategy game. We do not collect, store, transmit, or share any personal data. There are no accounts, no sign-ins, no analytics, and no advertisements.</p></div>
  </div>
  <div class="section">
    <span class="num">02</span>
    <div class="body"><h2>Data We Collect</h2><p>None. Chess Football does not collect any personal information, device identifiers, usage statistics, location data, contacts, or any other user data of any kind.</p></div>
  </div>
  <div class="section">
    <span class="num">03</span>
    <div class="body"><h2>Internet Connection</h2><p>The app may use an internet connection only to load display fonts (Google Fonts). No user data is transmitted in this process. The game itself runs entirely offline on your device.</p></div>
  </div>
  <div class="section">
    <span class="num">04</span>
    <div class="body"><h2>Third-Party Services</h2><p>Chess Football does not integrate with any third-party analytics, advertising, crash-reporting, or tracking SDKs. Google Fonts is the only external resource loaded, and it does not receive any user-identifying information from us.</p></div>
  </div>
  <div class="section">
    <span class="num">05</span>
    <div class="body"><h2>Children's Privacy</h2><p>Chess Football does not collect data from any users, including children under 13. The game contains no chat, no user accounts, and no social features.</p></div>
  </div>
  <div class="section">
    <span class="num">06</span>
    <div class="body"><h2>Data Storage</h2><p>Game preferences and settings are stored locally on your device only. This data never leaves your device and can be cleared at any time by uninstalling the app.</p></div>
  </div>
  <div class="section">
    <span class="num">07</span>
    <div class="body"><h2>Changes to This Policy</h2><p>If our privacy practices change, we will update this policy with a new effective date. Continued use of the app after changes constitutes acceptance of the updated policy.</p></div>
  </div>
  <div class="section">
    <span class="num">08</span>
    <div class="body"><h2>Contact</h2><p>If you have any questions about this Privacy Policy, please contact the developer through the app store listing page.</p></div>
  </div>

  <div class="footer">
    <div class="footer-dot"></div>
    <p>Chess Football · Privacy Policy · v1.0</p>
  </div>
</div>
</body>
</html>`;

privacyRouter.get("/privacy", (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.send(PRIVACY_HTML);
});

export default privacyRouter;
