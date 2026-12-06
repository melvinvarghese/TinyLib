# TinyLib Phase 1 Visual Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a GitHub Pages-ready, responsive first view of a cozy isometric TinyLib with observable animal routines.

**Architecture:** A Vite TypeScript application hosts a Phaser scene for the isometric room and animals, while small framework-free modules own coordinates, animal activity state, and HUD data. Rendering consumes those modules but contains no persistent-world logic, leaving the later simulation layer independent.

**Tech Stack:** TypeScript, Vite, Phaser 3, Vitest, CSS.

**Spec:** `C:/Users/Comsol/.codex/attachments/cd3de720-c825-4f7c-bae0-54034723547d/Pasted text.txt`

## Global Constraints

- Use TypeScript and Phaser for frontend rendering.
- Remain deployable with GitHub Pages and free GitHub services only.
- Do not introduce an external backend, accounts, API keys, or frontend repository writes.
- Keep rendering and future simulation logic separate.
- Preserve persistent world data; this milestone creates no mutable world data.
- Support desktop and mobile browsers.
- Avoid generic dashboards; the interface must remain immersive.
- Do not commit changes or add Codex/Anthropic authorship metadata.

## Review Focus

- A zero-length movement vector must leave an animal in place rather than produce `NaN` coordinates (Task 1 test).
- Activities must rotate predictably, including after an elapsed duration spans more than one activity (Task 1 test).
- Narrow screens must keep HUD controls reachable and the canvas sized to its container (Task 3 manual viewport check).
- Scene resize must preserve a visible library rather than crop all gameplay content (Task 2 manual resize check).
- The static prototype must not fetch, modify, or reset data from a repository (Task 4 build/source check).

---

## File Structure

- `package.json` — scripts and application dependencies.
- `vite.config.ts` — GitHub Pages-safe build configuration.
- `src/main.ts` — application bootstrap.
- `src/game/animal.ts` — deterministic animal movement and activity rotation.
- `src/game/animal.test.ts` — unit tests for pure animal behavior.
- `src/game/library-scene.ts` — Phaser scene that draws the isometric library and updates animal sprites.
- `src/ui/overlay.ts` — HUD markup and selected-animal presentation.
- `src/styles.css` — responsive immersive styling.
- `index.html` — application shell.
- `README.md` — local development, testing, build, and Pages deployment notes.

### Task 1: Game-State Foundation

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `src/game/animal.ts`, `src/game/animal.test.ts`

**Interfaces:**
- Produces: `type Animal`, `createAnimals(): Animal[]`, and `advanceAnimals(animals: Animal[], elapsedMs: number): Animal[]`.

- [ ] **Step 1: Write failing animal behavior tests**

Test that `createAnimals()` creates eight uniquely named animals with display activities, `advanceAnimals()` changes positions for a positive elapsed duration, preserves finite positions for stationary animals, and rotates an expired activity.

- [ ] **Step 2: Run the targeted test to verify it fails**

Run: `npm test -- animal.test.ts`

Expected: FAIL because project configuration and the animal module do not exist.

- [ ] **Step 3: Add the minimum project configuration and animal behavior module**

Implement `createAnimals(): Animal[]` with eight cozy residents, and `advanceAnimals(animals, elapsedMs): Animal[]` as a pure function using bounded room coordinates and deterministic activity transitions.

- [ ] **Step 4: Run the targeted test to verify it passes**

Run: `npm test -- animal.test.ts`

Expected: PASS.

### Task 2: Isometric Library Scene

**Files:**
- Create: `index.html`, `src/main.ts`, `src/game/library-scene.ts`
- Modify: `src/game/animal.ts`

**Interfaces:**
- Consumes: `createAnimals()` and `advanceAnimals()` from `src/game/animal.ts`.
- Produces: `createLibraryGame(parent: HTMLElement, onAnimalSelected: (animal: Animal) => void): Phaser.Game`.

- [ ] **Step 1: Write a failing scene-composition test**

Test that `createIsometricPoint(gridX, gridY, tileWidth, tileHeight)` converts the room origin to the expected screen center and maps diagonal grid positions consistently.

- [ ] **Step 2: Run the targeted test to verify it fails**

Run: `npm test -- library-scene.test.ts`

Expected: FAIL because the scene helper does not exist.

- [ ] **Step 3: Implement the scene helper and the Phaser library scene**

Implement `createIsometricPoint(gridX: number, gridY: number, tileWidth: number, tileHeight: number): { x: number; y: number }` and render a warm Main Library with drawn floor tiles, shelves, tables, rugs, lamps, plants, and clickable animal characters. Advance animals in the Phaser update loop and resize to the containing element.

- [ ] **Step 4: Run targeted tests and perform a responsive visual check**

Run: `npm test -- library-scene.test.ts`

Expected: PASS. Then run the dev server and verify both desktop and 390px-wide mobile viewports retain a visible room and selectable animals.

### Task 3: Immersive HUD and Animal Inspector

**Files:**
- Create: `src/ui/overlay.ts`, `src/styles.css`
- Modify: `src/main.ts`, `src/game/library-scene.ts`

**Interfaces:**
- Consumes: `Animal` from `src/game/animal.ts` and selected-animal callbacks from the scene.
- Produces: `createOverlay(root: HTMLElement): { selectAnimal(animal: Animal): void; destroy(): void }`.

- [ ] **Step 1: Write a failing overlay formatting test**

Test that the inspector copy exposes an animal's name, species, current activity, and a favorite genre when given an `Animal` fixture.

- [ ] **Step 2: Run the targeted test to verify it fails**

Run: `npm test -- overlay.test.ts`

Expected: FAIL because the overlay module does not exist.

- [ ] **Step 3: Implement the overlay and responsive styles**

Implement `createOverlay(root)` with a compact world clock, opening status, visitor count, available-books cue, current-room label, event note, and a collapsible animal inspector; bind scene selection to `selectAnimal`.

- [ ] **Step 4: Run the targeted test and check mobile interaction**

Run: `npm test -- overlay.test.ts`

Expected: PASS. At 390px width, confirm the inspector can open, close, and does not cover the primary view permanently.

### Task 4: Build Documentation and Final Verification

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: npm scripts from `package.json`.
- Produces: documented local setup, test, build, and GitHub Pages deployment instructions.

- [ ] **Step 1: Document the prototype's scope and commands**

Explain that this release is a visual prototype, list `npm install`, `npm run dev`, `npm test`, and `npm run build`, and state that persistence and GitHub Actions simulation are intentionally deferred.

- [ ] **Step 2: Run full verification**

Run: `npm test && npm run build`

Expected: both commands exit successfully with no warnings.

- [ ] **Step 3: Inspect repository changes**

Run: `git status --short` and confirm no commit was created, no authorship trailers were added, and no state data or secrets are present.
