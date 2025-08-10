
FnO Buying Pressure — Frontend-only PWA (client side)

How it works:
- This is a static website (HTML+JS) that attempts to fetch NSE equity quotes via a public CORS proxy (allorigins.win).
- It polls a selected list of liquid FnO symbols every N seconds, computes a simple buying-pressure score (price% * volume%), and alerts when the top symbol crosses threshold.
- Alerts: Browser Notification + Vibration (on supported mobile devices).

Usage:
1. Upload these files to GitHub Pages or Netlify (drag and drop).
2. Open the site on your mobile, allow notifications, then click Start.
3. Optionally add to Home Screen to get PWA behaviour.

Notes & Limitations:
- Public CORS proxies may rate-limit or block. For reliable production use, host a small proxy/backend to fetch NSE data server-side.
- NSE website may change APIs; if some symbols show zero data, try later or use a backed proxy.
