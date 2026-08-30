# Sauna Effect™

**A method for making methods.**

[![CI](https://github.com/pH-7/sauna-effect/actions/workflows/ci.yml/badge.svg)](https://github.com/pH-7/sauna-effect/actions/workflows/ci.yml)

Sauna Effect is a local-first creative tool for turning lived friction into small, testable methodologies. It helps you describe a change, structure an experiment, keep a private library, and compile selected methods into a portable Markdown book.

The premise is simple: we are not fixed, so our methods should not be fixed either.

## The three starting methods

- **The Sauna Method** uses chosen intensity and deliberate recovery to loosen thoughts that have become rigid.
- **The Book Method** turns lived experience into a clear, bounded method that another person can test.
- **The Creative Method** separates generation from judgment, lets the material answer back, and makes learning concrete.

These are starting forms rather than universal prescriptions. Each method states its context, constraints, steps, and evidence so it can be tested and revised.

## What the generator does

1. Begins with a recurring friction and a desired shift.
2. Creates a three-part loop: notice, try, adapt.
3. Keeps generated methods in browser storage; no account or backend is involved.
4. Imports and exports the library as JSON.
5. Compiles selected methods into an editable Markdown book.

## Run locally

Requirements: Node.js 20+ for tests and Python 3 (or any static file server) for the site.

```bash
npm test
npm start
```

Then open [http://localhost:4173](http://localhost:4173).

## Principles

- **Specific over universal.** Name the situation in which a method belongs.
- **Experiments over commandments.** Prefer reversible action and observable evidence.
- **Adaptation over self-blame.** When reality resists, revise the method.
- **Portability over lock-in.** Data can leave as JSON; books can leave as Markdown.
- **Privacy by default.** The current version runs entirely in the browser.

## Project structure

```text
index.html       Page structure and accessible interface
styles.css       Responsive visual system
app.js           Browser state and interactions
core.js          Pure generator and compiler functions
seed-methods.js  The three canonical starting methods
test/            Node test suite for the core
```

## Scope and care

Sauna Effect is a reflective and creative practice. It does not provide medical, psychological, legal, or financial advice. The Sauna Method uses heat as a conceptual metaphor; it is not a protocol for physical sauna use.

## Author

![Pierre-Henry Soria practising the Sauna Effect in a warm timber sauna](assets/sauna-effect-origin.webp)

Made with ❤️ by **[Pierre-Henry Soria](https://pierrehenry.be)**. A super passionate & enthusiastic problem-solver engineer. Also a true cheese 🧀, ristretto ☕️, and dark chocolate lover! 😋

---

## License

[MIT](LICENSE)
