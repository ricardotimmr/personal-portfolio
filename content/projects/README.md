# Project Media Pipeline

This folder keeps original project media out of the web bundle.

## Upload workflow

1. Add/update project metadata in `src/content/projects/projects.json`.
2. Create a folder in `content/projects/raw/<project-slug>/`.
3. Add source images using this exact slot naming:
- `thumbnail.<ext>`
- `cover.<ext>` for an optional separate card image
- `gallery-cover.<ext>` for optional artwork framed for the gallery zoom
- `detail-01.<ext>`
- `detail-02.<ext>`
- `detail-03.<ext>`
- `detail-04.<ext>`
4. Run `npm run optimize:projects`.

Optional targeted runs:
- Single project: `npm run optimize:projects -- --project <project-slug>`
- Single slot in one project: `npm run optimize:projects -- --project <project-slug> --slot detail-03`
- Multiple slots in one project: `npm run optimize:projects -- --project <project-slug> --slot thumbnail,detail-01`

## Output

- Optimized responsive variants are written to `src/assets/projects/generated/<project-slug>/`.
- Original uploads are copied to `content/projects/archive/<project-slug>/` as a non-bundled archive.
- The project hero uses `thumbnail`. The Work cards use `cover` when available and fall back to `thumbnail`. The gallery uses `gallery-cover` when available and otherwise uses the Work image.

## Notes

- The app falls back to legacy project images when generated variants for a slot are missing.
- Source images over configured limits fail optimization (enforced in `scripts/optimize-project-images.mjs`).
- Slot updates are incremental: only generated files for slots that have raw inputs are replaced.
