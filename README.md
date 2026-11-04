# Renato Viola — personal portfolio

A responsive, buildless HTML/CSS/JavaScript portfolio. Site source and deployable files are in `dist/`.

## Local preview

Run `node preview.mjs` from this directory, then visit the printed local URL.

## Editing

- `dist/index.html`: content, real links, featured dissertation, and six explicit project placeholders.
- `dist/styles.css`: design tokens, responsive layouts, portrait treatments, reduced-motion styling.
- `dist/app.js`: portrait tilt/reveal and section navigation state.
- `dist/assets/renato-viola.png`: user-provided portrait, copied without image alteration.

Replace the six `.placeholder-project` articles when project details are supplied. Add repository or live-demo links only when verified. The featured project artwork is an abstract SVG concept illustration, not an application screenshot.

The site intentionally contains no CV download, phone number, contact form, analytics, or live demo claims. Contact links are LinkedIn, GitHub, and the supplied professional email. Critical TechWorks is a completed role. Cloud infrastructure and DevOps are described as growth interests.

Content sources: supplied CV and user-approved clarifications, plus the dissertation repository README. The CV itself is not included in this project.

The Google Fonts stylesheet is optional: local system font fallbacks preserve usability if it is unavailable. There are no JavaScript package dependencies or build step.

## Sites publishing

The Site identity and static directory are recorded in `.openai/hosting.json`. Use the Sites skill's source workflow helper to synchronize source and package the static directory before publishing. Keep deployment archives outside this source directory.
