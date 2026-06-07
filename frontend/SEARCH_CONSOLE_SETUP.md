# Google Search Console & Bing Webmaster Setup

## 1. Verify your domain

1. Open Google Search Console.
2. Add a new property with `https://phanicglobal.com/`.
3. Choose one of the recommended verification methods:
   - HTML file upload
   - HTML meta tag
   - DNS TXT record
   - Google Analytics / Google Tag Manager (if installed)

## 2. Submit the sitemap

1. After verification, go to the Sitemaps section.
2. Enter:
   - `https://phanicglobal.com/sitemap.xml`
3. Submit and wait for indexing.

## 3. Check coverage and enhancements

- Review the Coverage report for crawl errors.
- Review the Enhancements section for Mobile Usability and Rich Results.
- Confirm the sitemap is indexed and has no errors.

## 4. Repeat for Bing

1. Open Bing Webmaster Tools.
2. Add the same site property.
3. Verify with a file or meta tag.
4. Submit `https://phanicglobal.com/sitemap.xml`.

## 5. If your site is not served from `frontend/`

Ensure your hosting setup serves the following files from the root domain:
- `https://phanicglobal.com/`
- `https://phanicglobal.com/sitemap.xml`
- `https://phanicglobal.com/robots.txt`

## 6. Optional: use a verification file

If you choose HTML file verification, upload the file exactly as provided by Google and keep it available at:
- `https://phanicglobal.com/googleXXXXXXXXXXXX.html`

## Notes

- This repository includes `frontend/sitemap.xml` and `frontend/robots.txt`.
- If your site root differs, move these files to the actual web root or configure your server to serve them from `/`.
