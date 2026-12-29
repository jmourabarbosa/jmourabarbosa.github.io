# jbarbosa.org

Personal and lab website of Joao Barbosa, served by GitHub Pages from `master`. Plain HTML, CSS and JavaScript, with no build step.

- `data/*.json`: news, research, people, publications, teaching, community and CV content. Edit it on the site itself (Login, in the footer) or directly in these files.
- `index.html` and `*/index.html`: the pages. About and Photography hold their text directly.
- `assets/js/content-loader.js`: turns the data files into page sections.
- `assets/js/admin.js`, `assets/js/editor.js`: login and the on-site editor.
- `assets/css/site.css`: the design. `assets/css/admin.css`: the editor.
- `images/`, `files/`: photos and PDFs.
- `tests/index.html`: editor tests, run by opening the page.

To view it locally, run `python3 -m http.server` and open http://localhost:8000.
