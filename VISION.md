# Vision

**Working vision, 2026-11-30.** mndmap is the test bed for the visual information cards that Trendly and mndsite are moving towards, and the way to make them portable and configurable. Next steps are in [PLAN.md](PLAN.md).

| | |
|---|---|
| **form** | micro documentation: content broken into bite-sized cards, read one at a time, like a feed |
| **a card** | a system block with one discrete, simple meaning, that expands to show its sections and its relationships |
| **source** | plain markdown, as written: cards and relationships are inferred from its structure; no rewrites, no special formatting |
| **two views** | every page reads as text (the default); the site's Browse button shows it all as cards; a heading and its card share an address, so the reader keeps their place |
| **one zoom** | site → folder → page → section, all one deck: zoom out from any card to the page, the folder and the site |
| **motion** | mndflow's presentations and animations (camera moves, cards opening, stepped narration) catch the eye and guide attention |
| **mndmap's role** | build, try and refine these cards and components; make them portable (any static site) and configurable |
| **mndsite's role** | a shell that publishes and views them; mndmap keeps its own copy to experiment in, decoupled from the mndsite project |
| **mndflow's role** | the design language; mndmap iterates on its motion, and what works goes back to it |
| **goal** | one idea that works across many kinds of documentation, not only system overviews |


## Where it stands

| Proven | How |
|---|---|
| a page's structure makes a deck | headings are cards, and only they are: a list is a section's detail; a section naming another is a relationship |
| the site is one deck | folders, pages and sections in one zoom; in the mndsite shell, a page's cards view zooms out to its folder and the site, and leaving it lands on the page of the card in focus |
| two views keep the reader's place | in the mndsite shell: Browse Pages opens with the page picked, and closes to where it was; any card leads to its heading |
| the site knows where you are | walking the deck moves the address and the sidebar to the page, folder or site of the card in focus |
| one card at a time, opening in place | a card opens from its own tile into a scene filled before the zoom begins, and closes back into it |
| it travels | the deck mounts into a host page and wears the host's theme; standalone, each deck is one self-contained page |
| it still reads without the motion | the page's text is the default view; the cards are a way through it, never in place of it |

| Learned | |
|---|---|
| infer, don't reshape | pages are read as written; turning their list items into cards broke up text that read better whole, so headings alone make cards |
| conservative inference | only structure that is unambiguous (headings, links, exact heading names) becomes cards or relationships; the rest stays as detail |
| the host stays a shell | editing mndsite to host the cards tangled two lines of work; then sharing its installed packages loaded React twice. mndmap now keeps its own copy |
| fit the host | a deck framed in mndflow's look sat apart from the page; drawn in the page with the site's colours and font, filling the article column, it reads as part of the site |
| attention needs restraint | lines between cards said nothing legible; relationships are listed as Related, and stepping through chips is the navigation |
| one picture moves | animating blocks between two layouts always shuffled, and choosing contents by zoom always popped in; whole scenes, filled first and moved rigidly, do neither |
| picking is not opening | arrows that zoomed at each press lost the reader; a pick previews a card in the panel, and Enter opens it |
| one ladder, both ways | the cards and the pages are layers of one site: Enter goes down a layer, down to the page's text, and Esc comes back up one |
| read alike | cards set in their own style looked off beside the pages; the same title, code, tables and section cards make one site of both |
| show, then name | a tile of chips alone says little; an excerpt with them says what the page is and where it goes |
