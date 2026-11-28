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
* **customize/** - the editor views, in this order: `1-front`, `2-back`, `3-right`, `4-left` (extension .png/.jpg/.webp). Up to 4 files are used. If this folder is empty the editor falls back to the product's `images/`.
* The product folder name must equal the product's URL slug (`/customize/<slug>`), case-insensitive. A folder whose name matches no product is ignored.
* Category folder names are listed in `web/data/category-meta.json` (`folder`). The category title and Arabic title shown over the banner are there too.
* Changes show up within ~10 seconds in development (`npm run dev`); in production redeploy after changing files.
* Never put anything private here: every file in `assets/` is publicly downloadable at `/assets/...`.
