# Changing the content

Files in `content/` load in number order. Each subject calls `TAPEOUT.subject({...})`.

## A subject

| Field | Meaning |
|---|---|
| `id` | Short and permanent, such as `dig`. Progress is saved under it. |
| `name`, `term`, `why` | Shown on the page. |
| `depth` | `core` gives a large block on the chip. `standard`, `support` and `light` give a small one. |
| `hue` | 0 to 360, the block's colour. |
| `needs` | Subjects to start first. |
| `main`, `backup`, `practice`, `book` | `{t: 'Title', u: 'https://…'}`. Leave `u` out if there is no link. |
| `topics` | The list below. |
| `iv` | Interview questions: `[question, model answer, [points to hit]]`. |

## A topic

    {name: 'K-maps', h: 1.5,
     keys: ['Facts to recall'],
     trap: 'The common mistake',
     q: [['Question', 'Right', 'Wrong', 'Wrong', 'Wrong', 'Why']],
     p: [['Easy', 'Problem', 'Solution']],
     apply: ['Unfamiliar problem', 'A good answer']}

Topics are numbered from their position: the first in `dig` is `dig-1`. **Only add topics and questions at the end of a list.** Reordering or deleting them attaches saved progress to the wrong item.

## Objectives and videos

`content/08-objectives.js` lists what to learn in each topic, with one exact video each and the questions it covers. The app shows missed ones first and only as many as fit the session.

## Lessons

`content/09-lessons.js` holds the “Teach me here” lessons, one per objective and in the same order. Each has three explanations (plain, everyday picture, worked example) and six questions. The app uses two questions per explanation. Topics without lessons are taught from their key points and problems.

## Questions with new numbers each time

Use a function in place of the list. `r(a, b)` gives a whole number from a to b.

    r => { const n = r(3, 8); return [`How many states does a ${n}-bit Johnson counter use?`,
      String(2 * n), String(n), String(2 ** n), String(2 * n - 1), 'The pattern takes 2n steps.']; }

If two answers come out equal, the app draws new numbers. Run `node --test` to check that every question works.

## Without editing files

You > Add content takes a pasted pack and checks it. The prompt on that page makes one with any AI tool. Check its answers before you rely on them.

## Every year

Update `content/07-career.js`: internship months, fees, links and `TAPEOUT.checked`.
