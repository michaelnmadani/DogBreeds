# Breed Finder

Find the dog or cat breeds that suit your life. Answer 12 quick questions and get your top matches, with photos, the reasons each breed fits, honest health notes, an allergy / low-shedding filter, and a one-tap way to share your results.

- **Web app:** https://dog-breeds-omega.vercel.app/ (installable on iPhone and Android: *Share → Add to Home Screen* / *Install app*). GitHub Pages also serves it at https://michaelnmadani.github.io/DogBreeds/, but only while the repository is public on GitHub's free plan.
- **iPhone and Android apps:** native projects in `ios/` and `android/`, built by CI (see [Mobile apps](#mobile-apps))
- **Breeds:** 51 dogs and 57 cats

## What's in the app

- **One app for dogs and cats.** Pick a pet, answer 12 questions, get your top 5 (plus 5 more on request).
- **Honest "Good to know" notes** on every breed: health screening to ask breeders about, care needs, legal restrictions.
- **Allergy filter.** Choosing "Allergies in the home" shows *only* allergy-friendlier cats or low-shedding dogs, with an evidence-based advisory (see [Allergies](#allergies)).
- **Sharing.** The results screen has a *Share results* button. It offers:
  - the phone's own share sheet (every installed app: Messages, WhatsApp, Instagram, Mail…)
  - quick links to WhatsApp, Messages, Email, Facebook, X and Telegram
  - copy link
  - a portrait image card for Instagram and stories

  Shared links reopen the exact results, e.g. `#pet=cat&a=110120112121`, and get a link preview image. Older `?pet=…&a=…` links still work.
- **Saved results.** Each quiz you finish is saved on your device and listed on the home screen, so you can reopen it later. You can remove one result or clear them all. They are never uploaded, synced or backed up to the cloud (see [Privacy and security](#privacy-and-security)).
- **Works like an app.** The back button steps through the quiz, results survive a refresh, there's dark mode, it works offline (PWA), and it's built for screen readers: focus moves to each new question, and automated axe-core checks pass. It hasn't yet been tested with VoiceOver or TalkBack.

## Look and artwork

Every visual in the app is original and made by hand as SVG in `js/art.js`. No stock art, image generators or paid assets were used.

- **Logo:** one face that is half dog, half cat. It is the app icon, favicon and splash screen.
- **Illustrations:** a dog and a cat in the same flat style, used on the home screen, the quiz, the results, the photo placeholder and the share card.
- **Icons:** about 60 hand-drawn icons, one for every quiz answer, plus the interface icons. The app no longer uses emoji, which look different on every phone.
- **Colour:** warm cream and ink, with amber for dogs and lilac for cats. Each quiz takes on its pet's colour, in light and dark mode.
- **Type:** [Fredoka](https://fonts.google.com/specimen/Fredoka) for headings and [Nunito](https://fonts.google.com/specimen/Nunito) for text. Both are free under the SIL Open Font License and bundled in `fonts/`, so the app looks the same offline and on every device.
- **Image files:** the app icons, splash screens and link-preview image are all rendered from the same artwork by `scripts/render-art.js`.

Breed photos are the one visual that isn't drawn here: they come from free photo sources (see [Photos](#photos)).

## Review: what changed and why

The previous version was two separate copies of the same app (dogs at `/`, cats at `/cats/`). A full review found:

| Finding | Fix |
|---|---|
| Dog and cat apps duplicated all code and drifted apart | One shared engine (`js/engine.js`) and UI; breed data in `js/data/` |
| Cavalier King Charles Spaniel showed Cocker Spaniel photos | Correct photo source, plus a Wikipedia fallback for every breed |
| Dog app had no health notes, allergy filter or welfare caveats | Every dog now has researched notes and a low-shedding weight |
| Only 23 dog breeds | 51 dogs (and 7 more cats, 57 total) |
| Results lost on refresh, couldn't be bookmarked or shared | Results live in the URL; share sheet added |
| Browser/Android back button left the app | Every quiz step is a history entry |
| Accessibility: low-contrast labels, no heading on quiz screens, focus not moved, progress hidden from screen readers | AA contrast in light and dark mode, focus management, labelled progress bar; automated axe checks in CI |
| Blank strip in the header on question 1 | New top bar with back button and progress |
| No dark mode, no app icon, no link previews | Dark mode, icon set, Open Graph image |
| Wikimedia photos shown without the attribution their licences require | Each photo shows its author and licence |
| Security review (December 2026) | See [Privacy and security](#privacy-and-security) |

The old `/cats/` URL redirects to the cat quiz.

## Project structure

```
index.html            App shell (home, quiz, results, share sheet)
css/app.css           Styles: tokens, light/dark themes, per-pet accent
js/art.js             All artwork as SVG: logo, dog and cat illustrations, icon set
fonts/                Fredoka and Nunito (SIL Open Font License)
js/data/dogs.js       Dog questions + breeds (traits 0–3, reasons, notes)
js/data/cats.js       Cat questions + breeds
js/engine.js          Scoring, allergy filter, shareable answer codes (pure, tested)
js/saved.js           Saved results, kept in local storage on the device only
js/photos.js          Photo lookup (dog.ceo / TheCatAPI → Wikipedia) and credits
js/share.js           Share sheet, native share, image card
js/app.js             Screens, history/back handling, rendering
js/vendor/capacitor.js  Capacitor's runtime, so the native apps can call plugins (kept in sync by a test)
sw.js, manifest.webmanifest   Offline + install support
icons/                App icons and link-preview image (rendered from js/art.js)
tests/                Data/engine tests and browser (Playwright) tests
scripts/              Build for the native apps; renderer for icons, splash screens and the link preview
android/, ios/        Capacitor native projects
```

Vercel is the main site: it runs `npm run build`, which copies the web app into `www/`, and publishes that (`vercel.json`). The native apps bundle the same `www/` and share links to the Vercel site. GitHub Pages, while enabled, serves the repo root as-is with no build step.

## Privacy and security

**What the app sends, and to whom.** There's no account, no server code, no analytics, no ads, no cookies and no error reporting. The app never sends your answers or results anywhere. It makes only these requests, all plain GETs:

| Request | Who receives it | What they can see |
|---|---|---|
| The app's own files | The web host (GitHub Pages or Vercel), or nobody in the native apps, which bundle them | Your IP address and which file was fetched, like any website |
| Breed photos and credits | dog.ceo, TheCatAPI, Wikipedia / Wikimedia | Your IP address and the breed name being looked up |

These services keep normal server logs, as any website does. The app sends them no referrer (`Referrer-Policy: no-referrer`), no answers and no identifiers. A browser test (`nothing is sent or logged anywhere…` in `tests/e2e.test.js`) goes through both quizzes, sharing and saved results. It fails if any request goes to another host, isn't a GET, has a body or contains the answers. It also checks what the web server received.

**Answers stay out of server logs.** Results URLs keep the answers after the `#` (`#pet=dog&a=…`), and browsers never send that part to the server. Older `?pet=…&a=…` links still open, and the app immediately rewrites the address to the `#` form.

**Saved results stay on the device.** They're kept in local storage (`js/saved.js`) and only leave the device if you share them:
- **Android:** backups are turned off (`android:allowBackup="false"`). Data extraction rules (`res/xml/data_extraction_rules.xml`) also leave everything out of cloud backup and device-to-device transfer. CI checks on an emulator that Android has backups turned off for the app.
- **iPhone:** at launch, the app marks the web view's storage folder (`Library/WebKit`) as excluded from iCloud and computer backups (`AppDelegate.swift`). CI checks the flag on a simulator.
- **Web:** the data lives in the browser's storage for this site. Browsers don't sync it between devices, and clearing the site's data removes it.

Saved entries are checked when read, so edited or damaged storage is ignored rather than breaking the app.

**Protections in the page**
- **Content-Security-Policy** (`index.html`, and as a header on Vercel): only the app's own scripts and styles run. Images can only come from `images.dog.ceo`, `cdn2.thecatapi.com` and `upload.wikimedia.org`, and the page can only call the three photo APIs. If you add a photo source, update the policy in `index.html` and `vercel.json`, and the allowed hosts in `js/photos.js`.
- Photo and credit links from the APIs are used only if they're `https` addresses on those hosts. Wikimedia credit text is reduced to plain text before it's shown.
- Addresses that aren't a valid quiz (including `#pet=__proto__`) go to the home screen.
- External links open with `noopener noreferrer`.
- **Vercel** also sends `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `nosniff`, `Cross-Origin-Opener-Policy` and a restrictive `Permissions-Policy`. GitHub Pages can't set headers, so it relies on the page's own policy.

**Native apps.** These are release-build defaults, and nothing in the project changes them:
- No cleartext HTTP.
- Web debugging and Capacitor's console logging only in debug builds.
- The only exported component is the launcher screen.
- The file provider can only share the results image from the app's cache.

**Repository and CI**
- The repository is public, and so is everything in it.
- A scan of the files and the full git history found no keys, tokens or passwords. Commits use a no-reply address.
- `CAT_API_KEY` in `js/photos.js` is empty. A key added there would be public.
- CI runs with a read-only token and doesn't keep git credentials. Third-party actions are pinned to exact commits.
- `npm audit` reports no known vulnerabilities. `package.json` makes the Capacitor CLI use a patched `tar`.

## Running and testing locally

```bash
npm install
npx serve .            # or any static server, then open the printed URL
npm test               # data + engine checks (every breed complete, allergy filter, codes)
npx playwright install chromium
npm run test:e2e       # browser tests: quiz, back button, sharing, saved results, CSP, network audit, a11y (photos are mocked)
```

### How scoring works

Each breed scores 0–3 for every possible answer. A user's match is the sum for their answers, shown as a percentage of the maximum (36). An answer can carry a `minWeight`: the allergy answer uses it to rule out every breed below the threshold instead of just lowering their score. To add a breed, copy an entry in `js/data/*.js`. The tests fail if any trait, answer or allergy reason is missing.

## Mobile apps

The iPhone and Android apps are built with [Capacitor](https://capacitorjs.com). It packages this same web app into genuine native projects and uses the native share sheet (`@capacitor/share`, `@capacitor/filesystem` for the image card).

- App ID: `io.github.michaelnmadani.breedfinder`
- App name: Breed Finder
- iOS 16+, Android 8.0+ (API 26)

### Try them without building anything

Every push runs the **CI** workflow (`.github/workflows/ci.yml`). It tests the web app, builds both apps, and launches each one in an emulator or simulator for a screenshot. The job fails if the app logs any JavaScript error on the device, if the iOS home screen isn't drawn (`scripts/check-screenshot.py`), or if saved results could end up in a backup. From the workflow run's **Artifacts**:

- `breed-finder-android-debug-apk`: install on an Android phone. Download it on the phone, open it, and allow "Install unknown apps" when asked.
- `breed-finder-ios-simulator-app`: runs in the Xcode iOS Simulator only. Installing on a real iPhone requires signing with an Apple Developer account (below).

### Build on your own machine

```bash
npm install
npm run android        # copies the web app into the project and opens Android Studio
npm run ios            # same for Xcode (macOS only)
```

After changing any web files, run `npm run sync` to copy them into both native projects.

### Publishing to the stores

| | Google Play | Apple App Store |
|---|---|---|
| Account | Google Play Console, one-time $25 | Apple Developer Program, $99/year |
| Build | Android Studio → *Build → Generate Signed Bundle* (AAB) with your own upload key | Xcode → *Product → Archive*, signed with your team |
| Before launch | New personal accounts must run a closed test (currently 12 testers for 14 days) | TestFlight beta is optional; App Review is required |
| Listing needs | Icon (512 px), feature graphic, screenshots, privacy policy URL, data-safety form | Screenshots, privacy policy URL, App Privacy answers |

Notes for review:
- **The app collects no personal data.** Saved results stay on the device and are excluded from backups. Photos come from dog.ceo, TheCatAPI and Wikipedia, which see the request like any website. You still need a short privacy policy page to say so (see [Privacy and security](#privacy-and-security)).
- **Apple guideline 4.2 ("minimum functionality") can reject apps that are just a website in a wrapper.** This app bundles all its content, works offline, and uses the native share sheet, which helps, but there is no guarantee.
- Store screenshots can be taken from the emulator/simulator, or from the CI screenshot artifacts.

### Icons and splash screens

All image files are rendered from the artwork in `js/art.js`. After editing it, run:

```bash
CHROMIUM_PATH=... node scripts/render-art.js
```

This rewrites:
- the web icons, favicon and link-preview image in `icons/`
- the Android launcher icons and splash screens (light and dark)
- the iOS app icon and splash screens (light and dark)

## Photos

Each breed card tries, in order:
1. **Dogs:** [dog.ceo](https://dog.ceo/dog-api/) (the breed is fixed by its path). **Cats:** [TheCatAPI](https://thecatapi.com), used only when the photo is tagged with the requested breed, since without an API key the breed filter may be ignored.
2. The lead image of the breed's **Wikipedia** article, credited with author and licence from Wikimedia Commons.
3. A placeholder.

A source that can't vouch for the breed is skipped, so a card shows a placeholder rather than the wrong animal. Optional: set `CAT_API_KEY` in `js/photos.js` to a free TheCatAPI key for more varied cat photos. It is visible in the page source.

## Allergies

- **Cats:** "Allergy-friendlier" means a breed with a reputation for producing less Fel d 1 or shedding less.
  - Siberian, Balinese and Javanese have the strongest reputation.
  - Rex breeds, hairless breeds and Siamese-type coats are next.
  - The advisory explains that individual cats vary more than breeds; that intact males produce the most allergen; and that a diet with an anti-Fel d 1 antibody reduced active allergen on hair by 47% on average in a 105-cat study.
- **Dogs:** no breed is proven hypoallergenic. A Dutch study found homes with "hypoallergenic" breeds had the same allergen levels as other homes, and Poodle coats carried the most allergen. So the dog filter is honestly labelled **"Low-shedding"**: less hair around the house, not less allergen.

**Excluded on welfare grounds:**
- **Scottish Fold:** the fold gene causes painful osteochondrodysplasia.
- **Munchkin and Munchkin crosses:** dwarfism.
- **Manx and Cymric:** Manx syndrome.

Flat-faced breeds (French Bulldog, Bulldog, Pug, Persian…) are included with clear warnings, including the Netherlands' breeding rules. Hairless cats carry the 2026 Dutch ban and German "torture breeding" rules in their notes.

## Research sources

**Allergies**
- [Can f 1 levels in hair and homes of different dog breeds (Vredegoor et al., 2012)](https://research-portal.uu.nl/en/publications/can-f-1-levels-in-hair-and-homes-of-different-dog-breeds-lack-of-/)
- [AKC on hypoallergenic dogs](https://www.akc.org/dog-breeds/hypoallergenic-dogs/)
- [Sex difference in Fel d 1 production](https://pubmed.ncbi.nlm.nih.gov/8765830/)
- [Anti-Fel d 1 IgY diet study (Satyaraj et al., 2019)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6485700/)
- [PetMD "hypoallergenic" cats](https://www.petmd.com/cat/general-health/hypoallergenic-cat-breeds)
- [Mayo Clinic: allergy-proof your home](https://www.mayoclinic.org/diseases-conditions/allergies/in-depth/allergy/art-20049365)

**Breed health**
- Cavalier heart and spine studies: [MRI screening for syringomyelia](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10859423/) and [the Swedish mitral valve disease programme](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC2955655/)
- [Dobermann dilated cardiomyopathy prevalence (Wess et al., 2010)](https://pubmed.ncbi.nlm.nih.gov/20202106/)
- [Dachshund disc disease (DachsLife 2015)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5097381/)
- [Golden Retriever Lifetime Study](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9182714/)
- [FCI report on brachycephalic breeds and BOAS](https://www.fci.be/medias/SCI-COM-RAP-BOAS-en-12683.pdf)
- [Korat gangliosidosis tests (UC Davis)](https://vgl.ucdavis.edu/test/korat-gm1)
- [Manx syndrome](https://www.petmd.com/cat/conditions/genetic/manx-syndrome-cats)
- [Japanese Bobtail vertebral study](https://pubmed.ncbi.nlm.nih.gov/25488973/)
- [Staffordshire Bull Terrier health screening (DogWellNet)](https://dogwellnet.com/content/health-and-breeding/breeds/breed-specific-health-reports/get-a-grihp-on-staffordshire-bull-terriers-r796/)

**Welfare and the law**
- [Labradoodle creator's regrets (ABC News)](https://www.abc.net.au/news/science/2019-09-23/labradoodle-guide-dogs-designer-regret/10717186)
- [Retired racing greyhound adoption](https://en.wikipedia.org/wiki/Greyhound)
- [International Cat Care on Scottish Folds](https://icatcare.org/articles/scottish-fold-osteochondrodysplasia)
- [RSPCA on exaggerated features](https://kb.rspca.org.au/categories/companion-animals/cats/health-issues/what-are-the-health-and-welfare-issues-associated-with-exaggerated-physical-features-in-cats)
- [Dutch Sphynx/Fold ban](https://www.dutchnews.nl/2025/10/dutch-ban-new-ownership-of-sphynx-and-scottish-fold-cats/)
- [German whiskerless-cat ruling](https://www.thelocal.de/20150924/willi-the-naked-cat-must-be-castrated-court-rules)
- US state laws on [Savannah](https://www.catster.com/lifestyle/are-savannah-cats-legal-in-the-united-states/) and [Bengal](https://www.catster.com/lifestyle/are-bengal-cats-illegal-in-some-states/) cats

**Building the app**
- [Capacitor edge-to-edge and safe areas](https://capacitorjs.com/docs/apis/system-bars)

The trait scores are a matching aid, not a guarantee. Every animal is an individual, so meet the animal before committing.
