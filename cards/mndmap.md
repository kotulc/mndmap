# MndMap

icon: slides
color: purple
description: Animated presentation of informative slides and stories with a suite of visual aids and tools.
purpose: Provide a surface for visual narrative and storytelling.
inputs: docs (Markdown pages and system cards)
outputs: presentations

## Deck reader

type: library
status: active
description: Reads a Markdown page or a YAML file into slides, and names every mistake in it.
inputs: docs (Markdown pages and system cards)
outputs: slides

## Slide layout

type: library
status: active
description: Places what a slide shows, so nothing overlaps and each line has room for its name.
inputs: slides
outputs: drawings
depends on: Deck reader

## Player

type: app
status: active
description: Plays the slides with motion, on a page or over the whole window.
inputs: drawings
outputs: presentations
depends on: Slide layout

## Stills

type: library
status: active
description: Draws a slide as one picture, for pages and previews.
inputs: drawings
outputs: pictures
depends on: Slide layout
