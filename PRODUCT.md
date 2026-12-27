# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Adults in South Africa with a medicine box or bottle in hand, at home, usually on a phone, who no
longer have the paper leaflet and want one part of it quickly. English may be their first or
second language.

## Product Purpose
Search for a medicine and open its patient leaflet at the section needed. Success: the person
finds the leaflet that matches their exact product, strength and form, or learns quickly that it
is not listed and what to do instead.

## Positioning
Opens the official leaflet PDF on the SAHPRA repository at the right page. It never rewrites,
summarises or interprets the leaflet.

## Operating Context
Possibly stressed, unwell or looking after someone, in daylight or at night. The box is the
reference: name, strength and form are compared against it. Some PDF viewers ignore the page
number, so it must always be visible.

## Capabilities and Constraints
- Static PWA: HTML, CSS and JavaScript with no build step, hosted on GitHub Pages. Works offline
  except for the PDFs.
- Few leaflets so far, and the SAHPRA repository does not hold every medicine, so "not found" is
  a common, first-class result.
- Safety rules in CLAUDE.md are binding: no doses extracted or calculated; no substitutes; show
  the approval date, old-medicine warning and poisons helpline (0861 555 777); imply no link with
  SAHPRA or any medicine company; no analytics or search logging.

## Brand Commitments
The name MedLeaflet. Colour, type and tagline are open.

## Evidence on Hand
Three real entries in data/leaflets.json. No testimonials, usage figures or endorsements.

## Product Principles
1. Matching the box comes before reading.
2. Say plainly what is not known or not listed.
3. Point to the source; never stand in for it.
4. The helpline is always within reach.

## Accessibility & Inclusion
Plain, short English for first and second language readers. Light and dark mode.
