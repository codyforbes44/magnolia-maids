# Astro Maids Facebook profile image

## Goal
Deliver a crisp, recognizable Facebook profile image that matches the newly created navy-and-silver launch cover.

## Recommended design
Use the existing Astro Maids star-and-orbit logo, centered on a clean white background. The logo already contains the blue, navy, and silver brand colors. White provides strong separation from the darker cover and keeps the mark recognizable at small sizes.

Do not add the company name, opening date, website, offer, photography, or a mascot: these would compete with the mark and become unreadable in a small circular profile image.

## Production
1. Use the existing 1024 × 1024 transparent Astro mark at `src/assets/astro-symbol.png`; preserve the logo rather than generating a replacement.
2. Compose a 1024 × 1024 square image with a white background. Scale and position the mark so its star points and orbit remain comfortably inside a circular crop.
3. Inspect the full-size image, a circular crop, and small-size previews to check clarity, contrast, centering, and unclipped edges.
4. Export a high-quality PNG to the user’s Files and display it in chat as the recommended upload image.

## Technical details
Use local image composition and high-quality resampling. No AI generation is needed, so no image-generation credits are required. Keep crop-check previews temporary; deliver the square PNG because the platform applies its own display crop.

## Scope
Create a standalone downloadable image only. Do not replace website assets, alter the existing cover, change Facebook settings, or upload the image to Facebook.
