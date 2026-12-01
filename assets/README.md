# Image assets

```
assets/
  <Category>/                          e.g. Tshirt&polos
    image.png                          the category picture shown on the HOME page tile
    banner/banner.webp                 hero image at the top of the category page (wide, ~2880x720)
    products/
      <product-folder>/                e.g. short-sleeve-T-shirt  (matches the product's URL slug, any capitalisation)
        images/                        pictures shown for the product in the shop (first file = main picture)
        customize/                     pictures used in the customization editor
```

Also in `assets/`:

* `mainbanner.png` / `main-banner-mobile.png` - the home page banners (desktop / phone).
* `brands/` - the logos of the home page "Customize world-leading brands" strip. Every image in this folder is shown, in file-name order (`01-...`, `02-...`); add, remove or rename files to change the strip. The file name (without the number) becomes the logo's alt text.

* **image.png** (in the category folder itself) - the picture of that category on the home page. Any of .png/.jpg/.webp/.gif/.avif; it should be named `image`. If it is missing the old picture is used.
* **images/** - PNG, JPG, WebP or GIF. Files are shown in alphabetical order, so name them `1-main.png`, `2-detail.png` ...
* **customize/** - the editor views: front, back, right, left. Files whose name contains `front`, `back`, `right` or `left` (e.g. `front.png`, `rightside.png`, `1-front.jpg`) are put in that order automatically; other names follow in file-name order. Up to 4 files are used (.png/.jpg/.webp). If this folder is empty the editor falls back to the product's `images/`.
* The product folder name must equal the product's URL slug (`/customize/<slug>`), case-insensitive. A folder whose name matches no product is ignored.
* Category folder names are listed in `web/data/category-meta.json` (`folder`). The category title and Arabic title shown over the banner are there too.
* Changes show up within ~10 seconds in development (`npm run dev`); in production redeploy after changing files.
* Never put anything private here: every file in `assets/` is publicly downloadable at `/assets/...`.

### Generated apparel mockups

`npm run mockups` draws simple white front/back/right/left mockups (original vector drawings, transparent PNG) into the
empty `customize/` folders of the apparel categories (T-shirts & polos, hoodies & jackets, jerseys & sportswear,
uniforms & workwear, caps & hats). Folders made this way contain a `.generated` file. To use real photos instead,
replace the PNGs and delete `.generated`; folders without that file are never touched by the script.
`npm run mockups -- --force` redraws all generated folders (e.g. after changing the drawings in `scripts/generate-mockups.mjs`).

## How the pictures reach the live site

`npm run build` first runs `scripts/build-assets.mjs` (the `prebuild` step). It converts every picture here into a
web-sized WebP (max 1600 px wide) in `public/img/` and writes `data/asset-manifest.json`. On the live site the pictures
are served from `/img/...` as static files; this folder itself is not shipped with the server functions (that made the
deployment exceed Vercel's limits). Both outputs are generated, so they are not committed. In development (`npm run dev`)
the pictures are read straight from this folder, so edits show up after a refresh.

Run `npm run assets:build` to try the conversion on its own.
