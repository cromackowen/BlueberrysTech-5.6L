Blueberry's Tech 2.0
A static browser-tools workspace built with vanilla HTML, CSS, and JavaScript. It can be hosted on GitHub Pages without a build step.
Files
- index.html — app structure and pages
- styles.css — responsive dark/light theme
- app.js — navigation, local snippets, bookmarklet copying, Web Lab, mini-games, and utilities
- AI_BUILD_PROMPT.txt — prompt for asking another AI to recreate/extend the project
Deploy on GitHub Pages
1. Create or open a GitHub repository.
2. Upload the three website files (index.html, styles.css, app.js) to the repository root.
3. Open Settings → Pages.
4. Under Build and deployment, select Deploy from a branch, choose your main branch and / (root), then save.
5. Open the Pages URL after deployment finishes.
Notes
- Snippets and theme preferences are stored in the current browser's localStorage; they do not sync between devices.
- The AI Assistant is intentionally local-only until a secure backend is connected. Never place a private AI API key in public client-side JavaScript.
- Web Lab sends unauthenticated HTTPS GET requests only. Browser CORS rules may prevent reading some responses.
- The Script Studio is a text editor and does not execute pasted scripts.
- Bookmarklets are simple examples. Review code before installing it in your browser
