# Tapeout

A study app that takes an electronics student from first year to a semiconductor job. It shows one next step at a time, brings topics back before they are forgotten, and draws progress as a chip whose blocks light up.

No framework, no build step, no server and no tracking. Plain HTML, CSS and JavaScript.

**Live site:** https://tapeout-three.vercel.app

## Run it

Open `index.html` in a browser. Progress is saved in that browser, so export a backup now and then (You > Settings).

It is hosted on Vercel, which updates the live site on every push to `main`. Any static host works, with no build settings.

## What it does

- **Next step:** one button. Reviews first, then the active topic, then a project task.
- **Topics:** check, learn, practise, apply, prove. A topic closes only at 80% or more without notes.
- **Reviews:** 1, 3, 7 and 21 days after a topic is done, starting with free recall.
- **Mistake book:** every wrong answer, with what you were thinking. Many questions return with new numbers.
- **Plan rules:** the plan changes when you watch too much, lose focus, forget too fast, fall behind or get stuck.
- **Exam mode and comeback mode:** new topics pause before exams, and a missed week never becomes a backlog.
- **Bit, stages and badges:** a small chip that reacts to you, and points that take you from sand to packaged chip. Only finished topics, passed reviews and project work count.
- **Gate playground:** flip switches on gates, adders, a multiplexer, a latch and a flip-flop, take six quick challenges, or build circuits from NAND gates.
- **Career:** interview practice, projects, resume builder, internships, certificates and a role finder.

## How it is organised

| Path | What it holds |
|---|---|
| `content/` | Subjects, questions, projects, internships. Most changes happen here. |
| `js/engine.js` | Every decision: what is next, when to review, when the plan changes. No page code. |
| `js/store.js` | Saving, backup and import. |
| `js/fun.js` | Bit the mascot, icons, confetti and optional sounds. |
| `js/gates.js`, `js/lab.js` | The gate playground: circuits and drawing, then its screen. |
| `js/app.js` | Screens and buttons. |
| `css/style.css` | Look and motion. Colours are at the top. |
| `tests/` | Checks for the engine and every question. |

## Change it

- Questions, topics and links: see [docs/CONTENT.md](docs/CONTENT.md).
- Review gaps: `GAPS` in `js/engine.js`. Colours: first lines of `css/style.css`.
- Order of topics: `TAPEOUT.path` in `content/00-setup.js`.

Test before you commit (needs Node 18 or newer):

    node --test

## Credits

First version designed with and written by Claude (Anthropic) from my requirements. Changes since then are in the commit history.

Subject notes and questions were written for this app and may contain errors. Links go to work owned by others.
