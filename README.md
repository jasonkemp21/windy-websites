# Windy Websites

The company site for Windy Websites, live at https://windywebsites.com. Static files, no build step.

## Files

```
index.html      The whole site and all its wording: three pages in one file.
css/site.css    Main styles. Colors and fonts are the tokens at the top.
css/kit.css     Styles for the six live demos in "In every site".
css/inbox.css   Styles for the staff inbox demo.
js/site.js      Pages, in-page links, work filter, pop-up viewer, the hero (wind, stars, clock,
                rotating showcase), the stops board, the before and after sliders, the contact message.
js/kit.js       The six live demos.
js/inbox.js     The animated staff inbox demo.
img/work/       Screenshots of the 12 featured sites: <name>.webp (card), <name>-full.webp
                (pop-up, desktop), <name>-phone.webp (pop-up, phone).
img/ba/         Before and after pairs: <name>-before.webp, <name>-after.webp, and the same
                with -phone for the phone view.
CNAME           Tells GitHub Pages the site lives at windywebsites.com.
.nojekyll       Lets GitHub Pages serve the folder as is.
```

## Pages

The site is one file with three pages. The address decides which one shows:

| Address | Page |
| --- | --- |
| no hash, or `#work`, `#process`, `#pricing` and so on | Home, scrolled to that section |
| `#before-after` | Before and after: six businesses, current site against our concept |
| `#inbox` | The staff inbox demo |

The contact section and the footer show on every page.

## The design

The page is laid out like Chicago's flag: a white field, two light blue bars and red six-point
stars. Blue is only used for bars, lines and flat shadows. Red is only used for stars, the main
button and "new" markers. Dark panels are station signs: the showcase header and the stops board.

Moving parts: the two bars ripple, thin wind streaks cross the first screen and speed up near
the pointer, the stars turn as the page scrolls, and the showcase changes site every few seconds.
All of it stops for visitors who ask their device for reduced motion.

## Change the work

Each featured site is one `<li class="job">` in `index.html` under `<!-- WORK -->`. It holds the
tag (Live or Concept), the neighborhood, the name, one sentence, three bullets and the link.
The same twelve also appear in the showcase at the top (`<span class="show-stack">`).
The twelve sites listed under "Twelve more" are the `<ul class="roster">` right below.
Every site also has a row in the stops board (`<ul id="board-rows">`).
If you add or remove a site, update the counts too: the "Twenty-four sites" heading, the
filter numbers, and the stops.

## Before and after

Each pair is one `<div class="ba-panel">` on the before and after page. The numbers under
"First load" and "Requests" were measured on December 6, 2026: one first load of each home
page on a desktop with nothing cached, counting everything downloaded before the page settled.
The "middle" figures at the bottom of that page, and in the speed demo on the home page, are
the medians of the 19 pairs where both pages loaded normally. Re-measure before quoting them
again, because both sides change.

## Hosting

GitHub Pages serves the `main` branch of this repository at windywebsites.com. Push to `main`
and the site updates in a minute or two.
