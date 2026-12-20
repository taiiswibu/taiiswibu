# Animated GitHub profile — Navy edition

The existing biography and all 29 tools have been preserved. Public project
descriptions are based on the respective repository READMEs. The portrait source
is cropped and masked so the original full photo is not included in the repo.

## Local usage

Use Node.js 24 (or >=22). From the repository root:

```sh
npm ci
npm run fetch
npm run render
npm run check
npm run preview
```

Open http://localhost:4173. The standalone preview can also be generated via
`node profile/preview.mjs --build` and opened directly in a browser. It contains
the animated SVGs for both themes; no network connection is required.

Edit `profile/config.json` to change your biography, colors, stack, projects,
links, or photo crop. The photo source is `profile/assets/portrait.webp`; choose
a new image and adjust crop/mask in config if desired. The short name uses
letters A–Z; max eight letters.

## GitHub data and updates

The fetch script uses the environment variable GITHUB_TOKEN, never a hardcoded
token. Without a token, cached data remains untouched. If there is no cache,
the renderer creates visibly marked Sample data cards. Numeric contribution
metrics are for the trailing 365 days; stars, owned public repos and followers
are current totals. Language shares use aggregate code-byte counts across owned
public non-fork repositories, with smaller languages grouped into Other.
Streaks are measured within that calendar; an unfinished current day does not
break a streak ending yesterday.

The daily workflow runs from your repository using its built-in GITHUB_TOKEN
with contents: write. If your account/repository restricts its GitHub GraphQL
access or pushes, check the workflow logs and repository Actions settings.
The workflow only commits changed README.md and SVG cards; no user token or
raw GitHub response is committed.

## Apply to the profile repository

Unzip the provided package over a local clone of taiiswibu/taiiswibu, review
the diff (especially existing .gitignore/workflows), and run the commands
above. You own the final commit and push. The implementation generated here
does not push any changes.
