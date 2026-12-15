---
paths:
  - "**/*.tsx"
  - "**/*.jsx"
  - "**/*.vue"
  - "**/*.svelte"
  - "**/*.css"
  - "**/*.scss"
  - "**/*.html"
---
> This file extends [common/coding-style.md](../common/coding-style.md) with web-specific frontend content.

# Web Coding Style

## File Organization

Organize by feature/domain, not by file type. Top-level folders of `src/` should name bounded contexts (for apps) or page surfaces (for marketing sites), never technology categories.

### App with multiple bounded contexts (the default)

```text
src/
├── app/              # composition root — router, providers, entry
│   ├── App.tsx
│   ├── main.tsx
│   └── globals.css
├── domain/           # one folder per bounded context
│   ├── auth/
│   │   ├── AuthProvider.tsx
│   │   ├── UserMenu.tsx
│   │   ├── SessionTimeoutGate.tsx
│   │   ├── use-auth.ts
│   │   └── __tests__/
│   ├── projects/
│   │   ├── NewProjectModal.tsx
│   │   ├── AllProjectsPage.tsx
│   │   ├── use-projects.ts
│   │   ├── project-form.ts
│   │   └── __tests__/
│   └── dashboard/
│       └── ...
└── shared/           # cross-cutting, no domain knowledge
    ├── components/   # design-system primitives (Button, Dialog, Tabs)
    ├── hooks/        # generic (useDebounce, useFocusTrap)
    ├── lib/          # generic (number-format, cookie helpers)
    ├── api/          # authenticated fetch client + typed helpers
    └── i18n/         # provider, detector, resources
```

A domain folder owns everything the feature needs to render and behave: components, hooks, local state, tests, even small typed data fixtures. The only reason to pull code out of a domain folder is that another domain already imports it — at which point it moves to `shared/`.

### Anti-pattern: technology-axis top level

```text
src/
├── components/   ← what's in here? no way to tell from the name
├── hooks/        ← same
├── lib/
└── utils/
```

This shape looks fine in an empty codebase. By the time you have 40 components and 20 hooks it's a junk drawer — new joiners scroll through alphabetical lists hunting for the three files that belong to the feature they're touching. When joining a codebase that already has this shape, flag it (see `common/coding-style.md` → Joining an existing codebase).

### Marketing / single-surface site

A landing page is one bounded context ("the page"), so the top level can name sections of that page directly:

```text
src/
├── sections/
│   ├── hero/
│   ├── scrolly-product/
│   └── cta/
├── shared/
│   ├── components/   # Button, SurfaceCard
│   └── lib/
└── styles/
```

Do not copy this shape into an app with multiple domains. The lack of a `domain/` folder only makes sense when there is one domain.

## Component Boundaries

**One exported React component per file.** Do not batch multiple exports into one file because "they're related" — related does not mean one-file. Single responsibility rules over file size: a 600-line presenter that is mostly JSX is fine; a 200-line component mixing state, data fetching, domain logic, and unrelated UI sections is not.

### Per-component file contents

In order, top to bottom:

1. Imports
2. Props interface/type
3. Tiny private constants used only in this file (prefer moving shared constants to a data file)
4. The component itself
5. Trivial private sub-components (<20 lines, used once). Extract the moment one grows or gets reused elsewhere.

### When a component file grows, the JSX should still be the majority of the lines

If you scroll past several screens of non-JSX code before reaching the `return`, the file is doing too much. Extract in this order:

- **State, effects, timers, refs, scheduled callbacks** → custom hook in `hooks/useXyz.ts`. A component should rarely declare more than 2–3 `useState` calls directly.
- **Data fetching** → custom hook or loader (`useXyz`, or the framework's data-loading primitive).
- **Derived data / computations** → pure function in `lib/` or `domain/`. Anything that doesn't touch React APIs belongs outside the component.
- **Large `switch`/map of sub-components** → extract each branch to its own file and import them.
- **Inline data tables, fixtures, SVG icon maps, copy strings** → sibling data file (`xyzIcons.tsx`, `xyzCopy.ts`, `xyzFixtures.ts`).
- **Repeated presentational blocks** → their own component files the moment the duplication is real (not speculatively).

### Container vs presenter

- **Container**: owns state, side effects, data flow. Usually the file matching a route or feature entry point. Rare — most components should not be containers.
- **Presenter**: pure props-in, JSX-out. The default. Testable with a props fixture, no mocks required.

Introduce the split when a component starts mixing concerns. Don't enforce it speculatively on small components.

### React-specific anti-patterns

- A component file where the first half is `useState`/`useEffect` and the second half is JSX → extract a hook.
- Business logic (pricing rules, validation, formatting specific to a domain) inside a `.tsx` file → move to `domain/` or `lib/`. UI files should not be the source of truth for business rules.
- Inline `useEditor`/`useQuery`/`useForm` setup repeated across components → extract a hook.
- `const ICONS = { ... }` maps declared at the top of a component file → separate `xyzIcons.tsx` sibling.
- A component that grows a new `useState` every time a new UI detail is added → the file is doing multiple jobs; split before adding the next one.

## CSS Custom Properties

Define design tokens as variables. Do not hardcode palette, typography, or spacing repeatedly:

```css
:root {
  --color-surface: oklch(98% 0 0);
  --color-text: oklch(18% 0 0);
  --color-accent: oklch(68% 0.21 250);

  --text-base: clamp(1rem, 0.92rem + 0.4vw, 1.125rem);
  --text-hero: clamp(3rem, 1rem + 7vw, 8rem);

  --space-section: clamp(4rem, 3rem + 5vw, 10rem);

  --duration-fast: 150ms;
  --duration-normal: 300ms;
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
}
```

## Animation-Only Properties

Prefer compositor-friendly motion:
- `transform`
- `opacity`
- `clip-path`
- `filter` (sparingly)

Avoid animating layout-bound properties:
- `width`
- `height`
- `top`
- `left`
- `margin`
- `padding`
- `border`
- `font-size`

## Semantic HTML First

```html
<header>
  <nav aria-label="Main navigation">...</nav>
</header>
<main>
  <section aria-labelledby="hero-heading">
    <h1 id="hero-heading">...</h1>
  </section>
</main>
<footer>...</footer>
```

Do not reach for generic wrapper `div` stacks when a semantic element exists.

## Naming

- Components: PascalCase (`ScrollySection`, `SurfaceCard`)
- Hooks: `use` prefix (`useReducedMotion`)
- CSS classes: kebab-case or utility classes
- Animation timelines: camelCase with intent (`heroRevealTl`)
