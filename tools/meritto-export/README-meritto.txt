SRM admissions landing page – package for Meritto / NoPaperForms
================================================================

For the Meritto template builder, use the meritto/ folder
--------------------------------------------------------
meritto/README.txt has the step-by-step upload instructions. In short:

  Upload Images:  meritto/images.zip
  Upload Font:    meritto/fonts.zip
  Upload Favicon: meritto/favicon.ico
  Upload CSS:     meritto/css/meritto.css       (the only CSS entry)
  Upload JS:      meritto/js/main-meritto.js    (the only JS entry; includes jQuery and Bootstrap)
  Body block:     paste meritto/body.html in Source mode

body.html already contains the registration form token in the hero:
  <div id="meritto-form" class="meritto-form"><!--register login panel-->{{RegistrationForm}}<!--end register login panel--></div>
Meritto expands {{RegistrationForm}} there. Do not paste a form into index.html.

meritto/meritto-upload-kit.zip holds the same upload files in one archive.
meritto/standalone-preview.zip is the same page as a plain folder for checking.

Standalone page (this folder)
-----------------------------
  index.html                 the page (no PHP)
  css/bootstrap.min.css      Bootstrap 4.6.2, scoped to the form area (#meritto-form)
  css/style.css              page styles (scoped to #lp, never applied inside #meritto-form)
  js/jquery.min.js           jQuery 3.7.1
  js/bootstrap.bundle.min.js Bootstrap 4.6.2 JS
  js/main.js                 page runtime (carousels, course finder, videos, FAQs)
  images/                    page images (under 5 MB; favicon.ico separate)
  fonts/                     page fonts (woff2)

Its form placeholder is a comment inside <div id="meritto-form"> in index.html.
The page's own styles do not reach inside #meritto-form, so the form keeps its
own look. Keep the id "meritto-form" on the div; the page script uses it.

All files here are generated from the landing-page project
(tools/meritto-export); change the page there and regenerate rather than
editing these files by hand.
