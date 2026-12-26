# Post Photo Downloader (Chrome, Edge, and Firefox)

## Why an extension, not a website
- Facebook disallows automated fetching of both test links, and logged-out servers may get a login page or only some photos.
- Meta's Graph API reads your own posts only with the reviewed `user_posts` permission; other Pages need Page Public Content Access review. It is not a route to arbitrary people's posts.
- The extension steps through the photos in your own browser, showing only what your account can already see. It reads no passwords or cookies.
- Meta's terms restrict automated collection without its permission, so this could get an account flagged. Use it sparingly and only save photos you have the right to keep.

## Install for local testing
1. Run `node build.mjs` from the project root.
2. Chrome: open `chrome://extensions`, turn on Developer mode, and select Load unpacked > `dist/chrome`.
3. Microsoft Edge: open `edge://extensions`, turn on Developer mode, and select Load unpacked > `dist/edge`.
4. Firefox: open `about:debugging` > This Firefox > Load Temporary Add-on > select `dist/firefox/manifest.json`.

The unpacked Chrome and Edge builds are for desktop browsers.
Do not open `app.html` through Live Server; the app needs the browser extension APIs.

## Use
1. Log in to Facebook yourself in the same browser. Set the language to English (the script looks for "Next photo").
2. On Firefox for Android, turn on "Desktop site" for facebook.com.
3. Open the browser's extensions menu > Post Photo Downloader. Paste the link, tap Fetch photos.
4. Stay on the Facebook tab while it counts. If it does not start, open the post's first photo and tap "Collect photos".
5. In the gallery, check the count against the post, select, then download ZIP or PDF.

"Complete" means the viewer wrapped back to the first photo. Anything else is labelled "Possibly partial".
Photos are the largest version the viewer serves, which may be smaller than the original upload.
Videos are skipped. A run is limited to 2000 photos; very large sets may exhaust phone memory.

## Test results
Passed (run with `node test/test.js`, then checked with Python zipfile and pypdf):
- Walk logic: 300-item complete run; no Next button, early loop and leaving the post are all reported partial.
- ZIP of 300 files: CRC and bytes intact. PDF of 300 pages: opens in strict mode, image size preserved.

NOT tested:
- Real Facebook extraction, including both of your links (automated access was refused).
- The page selectors, on desktop or Android.
- Installation, downloads and PDF conversion in Chrome, Edge, or Firefox.
