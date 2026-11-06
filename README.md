# Renato Viola — personal portfolio

A responsive, buildless HTML/CSS/JavaScript portfolio. Edit the site in `docs/`.

## Local preview

Run `node preview.mjs` from this directory, then visit the printed local URL.

## Editing

- `docs/index.html`: featured dissertation, six university projects, experience, and contact links.
- `docs/styles.css`: design tokens, responsive layouts, portrait treatments, and reduced-motion styling.
- `docs/app.js`: portrait tilt/reveal and section navigation state.
- `docs/assets/renato-viola.png`: portrait.

Each `.project-card` holds the description, collaborator credits, technologies, and demo and repository links. The featured dissertation includes an SVG illustration, a direct PDF link, and separate editor and player videos.

Contact links are LinkedIn, GitHub, and email. The portfolio content draws on the supplied CV, project reports, and linked repositories.

The Google Fonts stylesheet is optional: local system font fallbacks preserve usability if it is unavailable. There are no JavaScript package dependencies or build step.

## Sites publishing

The Site identity and static directory are recorded in `.openai/hosting.json`. Copy `docs/` into a clean `dist/` directory when packaging a Sites deployment. The Sites source workflow helper synchronizes source and packages `dist/`. Keep deployment archives outside this checkout.
