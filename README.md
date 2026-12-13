# AirAwareNetwork Hackathon entrance arch, 3D viewer

Static Three.js site. No build step.

Run locally: `python3 -m http.server 8000` in this folder, then open http://localhost:8000
(Opening index.html straight from disk will not work; browsers block ES modules on file://.)

Deploy on Render: New > Static Site, connect this repo, leave Build Command empty, Publish Directory `.`
