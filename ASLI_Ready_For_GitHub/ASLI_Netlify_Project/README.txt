ASLI Netlify project

This folder contains:
- asli.html: the standalone ASLI page, configured to call the Netlify Function
- netlify/functions/ask.mjs: secure Gemini API proxy
- netlify.toml: Netlify configuration

IMPORTANT:
The Gemini key must remain in Netlify project environment variables as GEMINI_API_KEY.
Never put the key in asli.html or share it in chat.

This first AI connection provides cautious informational answers and official UAE links.
It does NOT perform live checks against the EDE medicine directory, recall database, batch records,
or package expiry. Do not present its answers as official verification.

To deploy functions, deploy this whole folder through a Git-connected Netlify site or Netlify CLI.
A plain HTML drag-and-drop deployment will not run the function.
