Gala — Hall of Fame

A local-first music awards archive built with Vanilla JavaScript, Vite, Dexie / IndexedDB and Vitest.

## Run

Node.js 20.19+ or 22.12+ is required by Vite. Recommended: Node.js 24 LTS.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

## Live Gala

The [public Gala](https://gala.marcos-gaitan.workers.dev/) reads the latest
results and catalog from the dedicated `gala-archive` D1 database. Admin opens
the sign-in form on the same site. The existing GitHub Pages address forwards
visitors to Cloudflare, preserving links to profiles and editions.

The root `wrangler.jsonc` builds and deploys the live site with
`npm run build:unified`. Set the `GALA_ADMIN_DIGEST` Worker secret to the
lowercase SHA-256 digest of the administrator key. Public requests receive the
catalog and winners. The full archive, audit history and writes require a
signed administrator session. The authenticated browser keeps a local cache
and the Worker retains earlier revisions. Conflicts preserve a local recovery
copy before loading the cloud version.

The earlier private deployment remains available as a fallback with
`npm run build:cloud` and `wrangler.gala-cloud.jsonc`. Both Workers bind only
`gala-archive`. Run the initial migration and use
`node cloud/prepareSeed.js <backup.json> <new-output.sql>` only when setting up
an empty archive. Keep the generated SQL private.

## Using the archive

- Home draws its spotlight, records, recent winners and top artists from real results. It does not create sample winners.
- Artists and Groups open profiles; links also work for songs, albums, music videos, performances, outfits and documentaries.
- Gala has a year selector and a keyboard-accessible presentation (left / right arrows, Escape to exit).
- Admin provides focused creation forms and a searchable collection editor. Archive/unarchive preserves IDs, relations and award history.
- Register Award searches categories and winners. Create missing winners inside the dialog without losing the current season/category or selected winners.
- Song winners must have a release date in the selected gala year or the year before and no wins in earlier galas. Existing winners can be retained when editing their original result.
- Actors and actresses use artist profiles with acting credits, agency representation, and dedicated award eligibility. Dramas, series and films have separate records with cast, production companies and release details.
- Use **Linked drama / series** on a documentary to make the original title appear in the Documentary filter as well as its main format. The documentary entry can be selected for **Best Documentary**.
- To register a subunit, choose **Subunit** in the group form and select its **Parent group**.
- Paste a photo address into the artist or group form to preview it before saving. Missing or unavailable images receive a monogram.
- Song forms can search YouTube or import a shared YouTube Music link. MusicBrainz can enrich a matching track with artist, album, release date and cover art; missing albums are created with the song, and the YouTube video is linked in the same save. Drama and actor forms can search TMDB. Imported details can be reviewed before saving; API keys stay in the current browser session and are not included in backups.
- Categories default to shared winners without a fixed count. Existing category rules can be changed when the recorded winners and nominations still fit the new rules.

## Counting rules

- An AwardResult is one distributed award. A pair or multiple-winner result remains one award.
- Each winning artist receives one direct win per result.
- Associated group wins count only idol winners with a qualifying membership in that season.
- Membership intervals overlap the calendar year, with inclusive start/end boundaries. Season data has year precision; the app does not invent award dates.
- Undated current memberships retain legacy compatibility. Former memberships without an end date are excluded from associations until corrected.
- Group totals include awards credited to their subunits, including directly linked music and other works. Legacy also includes eligible member results. Each result counts once per group, even when it names several of its subunits or the group itself.
- Daesangs use the same direct / associated / union rules.
- Artist totals include credited songs, albums, performances, documentaries, outfits and music videos. Videos without explicit credits use the linked song. Covers credit performers and outfits credit wearers. Direct wins count only named winners.
- maleFemale and userGenderSlots store one result per slot. Pair and multiple structures store one shared result. Slot labels are editable on unused categories.
- The default Bias slots are user1 and user2; customize their identifiers in Categories before registering results.
- Win rate is matched winning nominations divided by distinct recorded nominations (season/category/slot), not all wins divided by an incomplete nomination list.
- Best season uses direct results for idols, Legacy for groups. Ties choose the latest year. Leaderboard ties share a rank.
- All statistical derivations are read-only. One snapshot per view avoids database queries per card.

## Data and recovery

The database name remains `KPopGalaDatabase`.

Schema v7 preserves the original tables/IDs, adds documentaries, agencies and drama/series records, local restore points, a compound award lookup index, and category defaults for acting and screen awards. Existing category names, IDs and award history are preserved.

Backups include all archive tables and audit history, plus schema/app versions and a timestamp. Recovery points are local operational history, kept separately to avoid recursively embedding backups. Download a recovery point from Admin to retain it outside the browser.

Restore validates table shapes, unique IDs, references and winner structures, previews counts, then asks for confirmation. Replacement and recovery-point creation are one transaction: a failure rolls everything back. Legacy v1 files preserve omitted media tables from the current archive, provided their references remain valid. Future schema versions are rejected.

No cloud service or account is needed. Photos and optional Google Fonts require their respective URLs to remain accessible; local fonts and monograms are fallbacks.

## Code layout

- `src/data`: database, initial categories, entity and form definitions
- `src/services`: catalog/award writes, validation, resolver, statistics and backup
- `src/components`: accessible autocomplete, cards, dialogs and toasts
- `src/views`: Home, directories, Gala, profiles, Records and focused Admin modules
- `src/css`: tokens, base styles, layout, cards and forms
- `test`: pure logic and isolated IndexedDB integration tests

Tests use fake-indexeddb with disposable database names. They never open the real browser archive.
