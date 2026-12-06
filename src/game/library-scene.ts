import Phaser from 'phaser';
import { advanceAnimals, createAnimals, type Animal, type AnimalSpecies } from './animal';

export const TILE_WIDTH = 76;
export const TILE_HEIGHT = 38;
const GRID_COLS = 9;
const GRID_ROWS = 7;

const ROOM_CAMERA_BOUNDS = {
  centerX: 38,
  centerY: 112,
  width: 700,
  height: 490,
} as const;

interface SpeciesPalette {
  coat: number;
  secondary: number;
  earInner: number;
}

const SPECIES_PALETTES: Record<AnimalSpecies, SpeciesPalette> = {
  Cat: { coat: 0xd98a4e, secondary: 0xf6e6d0, earInner: 0xe9a89b },
  Fox: { coat: 0xc95b2b, secondary: 0xf7efe4, earInner: 0x4f3224 },
  Rabbit: { coat: 0xd8cfc4, secondary: 0xfaf5ee, earInner: 0xe6a7a1 },
  Bear: { coat: 0x7b5238, secondary: 0xb98d68, earInner: 0x5c3b27 },
  Owl: { coat: 0x8d6e53, secondary: 0xe8dcc8, earInner: 0xd9a441 },
  Hedgehog: { coat: 0x6f5544, secondary: 0xe6d4bc, earInner: 0xd8a898 },
  Deer: { coat: 0xb47b4a, secondary: 0xf2e4cf, earInner: 0xe2b19d },
  Raccoon: { coat: 0x7a7e85, secondary: 0xe8e4dc, earInner: 0x3b3d42 },
};

interface DustMote {
  sprite: Phaser.GameObjects.Arc;
  baseX: number;
  baseY: number;
  phase: number;
  speed: number;
}

interface AnimalVisual {
  id: string;
  container: Phaser.GameObjects.Container;
  body: Phaser.GameObjects.Container;
  selectionRing: Phaser.GameObjects.Ellipse;
  shadow: Phaser.GameObjects.Ellipse;
  label: Phaser.GameObjects.Text;
}

/**
 * Projects isometric grid coordinates into room-centered 2D screen coordinates.
 */
export function createIsometricPoint(
  gridX: number,
  gridY: number,
  tileWidth: number,
  tileHeight: number,
): { x: number; y: number } {
  const x = (gridX - gridY) * (tileWidth / 2);
  const y = (gridX + gridY) * (tileHeight / 2);
  return {
    x: x === 0 ? 0 : x,
    y: y === 0 ? 0 : y,
  };
}

function iso(gridX: number, gridY: number, offsetY = 0): { x: number; y: number } {
  const point = createIsometricPoint(gridX, gridY, TILE_WIDTH, TILE_HEIGHT);
  return { x: point.x, y: point.y - offsetY };
}

function drawIsoBox(
  graphics: Phaser.GameObjects.Graphics,
  gridX: number,
  gridY: number,
  sizeX: number,
  sizeY: number,
  height: number,
  topColor: number,
  leftColor: number,
  rightColor: number,
  strokeColor = 0x4b311d,
): void {
  const pTop = iso(gridX, gridY, height);
  const pRight = iso(gridX + sizeX, gridY, height);
  const pFront = iso(gridX + sizeX, gridY + sizeY, height);
  const pLeft = iso(gridX, gridY + sizeY, height);

  const bRight = iso(gridX + sizeX, gridY, 0);
  const bFront = iso(gridX + sizeX, gridY + sizeY, 0);
  const bLeft = iso(gridX, gridY + sizeY, 0);

  // Left visible face (along y + sizeY edge)
  graphics.fillStyle(leftColor, 1);
  graphics.beginPath();
  graphics.moveTo(pLeft.x, pLeft.y);
  graphics.lineTo(pFront.x, pFront.y);
  graphics.lineTo(bFront.x, bFront.y);
  graphics.lineTo(bLeft.x, bLeft.y);
  graphics.closePath();
  graphics.fillPath();

  // Right visible face (along x + sizeX edge)
  graphics.fillStyle(rightColor, 1);
  graphics.beginPath();
  graphics.moveTo(pFront.x, pFront.y);
  graphics.lineTo(pRight.x, pRight.y);
  graphics.lineTo(bRight.x, bRight.y);
  graphics.lineTo(bFront.x, bFront.y);
  graphics.closePath();
  graphics.fillPath();

  // Top face
  graphics.fillStyle(topColor, 1);
  graphics.beginPath();
  graphics.moveTo(pTop.x, pTop.y);
  graphics.lineTo(pRight.x, pRight.y);
  graphics.lineTo(pFront.x, pFront.y);
  graphics.lineTo(pLeft.x, pLeft.y);
  graphics.closePath();
  graphics.fillPath();

  graphics.lineStyle(1.2, strokeColor, 0.65);
  graphics.strokePoints([pTop, pRight, pFront, pLeft], true);
  graphics.strokePoints([pLeft, bLeft, bFront, bRight, pRight], false);
  graphics.lineBetween(pFront.x, pFront.y, bFront.x, bFront.y);
}

export class LibraryScene extends Phaser.Scene {
  private animals: Animal[] = [];
  private visuals = new Map<string, AnimalVisual>();
  private lampHalos: Phaser.GameObjects.Ellipse[] = [];
  private dustMotes: DustMote[] = [];
  private selectedAnimalId: string | null = null;
  private onAnimalSelected: (animal: Animal) => void;
  private elapsedClock = 0;

  constructor(onAnimalSelected: (animal: Animal) => void) {
    super('TinyLibMainLibrary');
    this.onAnimalSelected = onAnimalSelected;
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#241913');
    this.animals = createAnimals();

    this.drawRoomShell();
    this.drawRug();
    this.drawFurniture();
    this.createSunbeamsAndMotes();
    this.createAnimalSprites();

    this.fitCamera(this.scale.width, this.scale.height);
    this.scale.on('resize', (gameSize: Phaser.Structs.Size) => {
      this.fitCamera(gameSize.width, gameSize.height);
    });
  }

  update(_time: number, delta: number): void {
    const clampedDelta = Math.min(Math.max(delta, 0), 250);
    this.elapsedClock += clampedDelta;

    const previousPositions = new Map(
      this.animals.map((animal) => [animal.id, { ...animal.position }]),
    );
    this.animals = advanceAnimals(this.animals, clampedDelta);

    for (const animal of this.animals) {
      const visual = this.visuals.get(animal.id);
      if (!visual) continue;

      const prev = previousPositions.get(animal.id);
      const dx = prev ? animal.position.x - prev.x : 0;
      const dy = prev ? animal.position.y - prev.y : 0;
      const moving = Math.hypot(dx, dy) > 0.0005;

      const screenPos = iso(animal.position.x, animal.position.y);
      visual.container.setPosition(screenPos.x, screenPos.y);
      visual.container.setDepth(100 + screenPos.y);

      if (moving) {
        const screenDx = dx - dy;
        if (Math.abs(screenDx) > 0.0002) {
          visual.body.setScale(screenDx >= 0 ? 1 : -1, 1);
        }
        const bob = Math.abs(Math.sin(this.elapsedClock * 0.01 + animal.name.length)) * 3.2;
        visual.body.setY(-bob);
        visual.shadow.setScale(1 - bob * 0.03, 1 - bob * 0.03);
      } else {
        visual.body.setY(0);
        visual.shadow.setScale(1, 1);
      }
    }

    for (let i = 0; i < this.lampHalos.length; i += 1) {
      const halo = this.lampHalos[i];
      halo.setAlpha(0.2 + Math.sin(this.elapsedClock * 0.0022 + i * 1.4) * 0.05);
    }

    for (const mote of this.dustMotes) {
      const t = this.elapsedClock * mote.speed + mote.phase;
      mote.sprite.setPosition(
        mote.baseX + Math.sin(t * 0.8) * 9,
        mote.baseY + Math.cos(t) * 6,
      );
      mote.sprite.setAlpha(0.18 + (Math.sin(t * 1.3) + 1) * 0.14);
    }
  }

  private fitCamera(viewportWidth: number, viewportHeight: number): void {
    const safeWidth = Math.max(viewportWidth, 280);
    const safeHeight = Math.max(viewportHeight, 280);
    const isNarrow = safeWidth < 640;

    const paddingX = isNarrow ? 28 : 80;
    const paddingY = isNarrow ? 120 : 110;

    const zoomX = (safeWidth - paddingX) / ROOM_CAMERA_BOUNDS.width;
    const zoomY = (safeHeight - paddingY) / ROOM_CAMERA_BOUNDS.height;
    const zoom = Phaser.Math.Clamp(Math.min(zoomX, zoomY), 0.42, 1.38);

    const camera = this.cameras.main;
    camera.setZoom(zoom);
    camera.centerOn(ROOM_CAMERA_BOUNDS.centerX, ROOM_CAMERA_BOUNDS.centerY);
  }

  private drawRoomShell(): void {
    const g = this.add.graphics();
    g.setDepth(1);

    // Subtle soft ambient halo under the room
    const underCenter = iso(GRID_COLS / 2, GRID_ROWS / 2);
    g.fillStyle(0x140d09, 0.55);
    g.fillEllipse(underCenter.x, underCenter.y + 34, 680, 350);

    // Warm honey-oak floor planks
    for (let gx = 0; gx < GRID_COLS; gx += 1) {
      for (let gy = 0; gy < GRID_ROWS; gy += 1) {
        const p0 = iso(gx, gy);
        const p1 = iso(gx + 1, gy);
        const p2 = iso(gx + 1, gy + 1);
        const p3 = iso(gx, gy + 1);

        const toneIndex = (gx + gy) % 3;
        const fill = toneIndex === 0 ? 0xd7ab74 : toneIndex === 1 ? 0xcfa168 : 0xc8985f;
        g.fillStyle(fill, 1);
        g.beginPath();
        g.moveTo(p0.x, p0.y);
        g.lineTo(p1.x, p1.y);
        g.lineTo(p2.x, p2.y);
        g.lineTo(p3.x, p3.y);
        g.closePath();
        g.fillPath();

        g.lineStyle(1, 0xa87a49, 0.45);
        g.strokePoints([p0, p1, p2, p3], true);
      }
    }

    // Thick 3D timber plinth on front-left and front-right edges
    const plinthDepth = 20;
    const fl0 = iso(0, GRID_ROWS);
    const fl1 = iso(GRID_COLS, GRID_ROWS);
    g.fillStyle(0x7d5431, 1);
    g.beginPath();
    g.moveTo(fl0.x, fl0.y);
    g.lineTo(fl1.x, fl1.y);
    g.lineTo(fl1.x, fl1.y + plinthDepth);
    g.lineTo(fl0.x, fl0.y + plinthDepth);
    g.closePath();
    g.fillPath();

    const fr0 = iso(GRID_COLS, GRID_ROWS);
    const fr1 = iso(GRID_COLS, 0);
    g.fillStyle(0x5e3d21, 1);
    g.beginPath();
    g.moveTo(fr0.x, fr0.y);
    g.lineTo(fr1.x, fr1.y);
    g.lineTo(fr1.x, fr1.y + plinthDepth);
    g.lineTo(fr0.x, fr0.y + plinthDepth);
    g.closePath();
    g.fillPath();

    // Back walls with cream plaster + warm oak wainscoting
    const wallHeight = 112;
    const wainscotHeight = 36;

    // North-west wall (along x = 0)
    const nw0 = iso(0, GRID_ROWS, 0);
    const nw1 = iso(0, 0, 0);
    const nw1Top = iso(0, 0, wallHeight);
    const nw0Top = iso(0, GRID_ROWS, wallHeight);
    const nw0Wain = iso(0, GRID_ROWS, wainscotHeight);
    const nw1Wain = iso(0, 0, wainscotHeight);

    g.fillStyle(0xe8d9be, 1);
    g.beginPath();
    g.moveTo(nw0.x, nw0.y);
    g.lineTo(nw1.x, nw1.y);
    g.lineTo(nw1Top.x, nw1Top.y);
    g.lineTo(nw0Top.x, nw0Top.y);
    g.closePath();
    g.fillPath();

    g.fillStyle(0x885834, 1);
    g.beginPath();
    g.moveTo(nw0.x, nw0.y);
    g.lineTo(nw1.x, nw1.y);
    g.lineTo(nw1Wain.x, nw1Wain.y);
    g.lineTo(nw0Wain.x, nw0Wain.y);
    g.closePath();
    g.fillPath();

    // North-east wall (along y = 0)
    const ne0 = iso(0, 0, 0);
    const ne1 = iso(GRID_COLS, 0, 0);
    const ne1Top = iso(GRID_COLS, 0, wallHeight);
    const ne0Top = iso(0, 0, wallHeight);
    const ne0Wain = iso(0, 0, wainscotHeight);
    const ne1Wain = iso(GRID_COLS, 0, wainscotHeight);

    g.fillStyle(0xf2e5ce, 1);
    g.beginPath();
    g.moveTo(ne0.x, ne0.y);
    g.lineTo(ne1.x, ne1.y);
    g.lineTo(ne1Top.x, ne1Top.y);
    g.lineTo(ne0Top.x, ne0Top.y);
    g.closePath();
    g.fillPath();

    g.fillStyle(0x9a663d, 1);
    g.beginPath();
    g.moveTo(ne0.x, ne0.y);
    g.lineTo(ne1.x, ne1.y);
    g.lineTo(ne1Wain.x, ne1Wain.y);
    g.lineTo(ne0Wain.x, ne0Wain.y);
    g.closePath();
    g.fillPath();

    // Wall trim rails
    g.lineStyle(3, 0x623f24, 1);
    g.lineBetween(nw0Top.x, nw0Top.y, nw1Top.x, nw1Top.y);
    g.lineBetween(ne0Top.x, ne0Top.y, ne1Top.x, ne1Top.y);
    g.lineBetween(nw0Wain.x, nw0Wain.y, nw1Wain.x, nw1Wain.y);
    g.lineBetween(ne0Wain.x, ne0Wain.y, ne1Wain.x, ne1Wain.y);
    g.lineBetween(nw1.x, nw1.y, nw1Top.x, nw1Top.y);

    // Sunlit window on the north-west wall
    const wBottomA = iso(0, 4.9, 44);
    const wBottomB = iso(0, 3.3, 44);
    const wTopB = iso(0, 3.3, 94);
    const wTopA = iso(0, 4.9, 94);
    g.fillStyle(0xfff0be, 0.92);
    g.beginPath();
    g.moveTo(wBottomA.x, wBottomA.y);
    g.lineTo(wBottomB.x, wBottomB.y);
    g.lineTo(wTopB.x, wTopB.y);
    g.lineTo(wTopA.x, wTopA.y);
    g.closePath();
    g.fillPath();
    g.lineStyle(3, 0x6b4426, 1);
    g.strokePoints([wBottomA, wBottomB, wTopB, wTopA], true);
    const wMidTop = { x: (wTopA.x + wTopB.x) / 2, y: (wTopA.y + wTopB.y) / 2 };
    const wMidBot = { x: (wBottomA.x + wBottomB.x) / 2, y: (wBottomA.y + wBottomB.y) / 2 };
    g.lineBetween(wMidTop.x, wMidTop.y, wMidBot.x, wMidBot.y);

    // Second sunlit window on the north-east wall
    const eBottomA = iso(6.9, 0, 46);
    const eBottomB = iso(8.2, 0, 46);
    const eTopB = iso(8.2, 0, 94);
    const eTopA = iso(6.9, 0, 94);
    g.fillStyle(0xfff0be, 0.92);
    g.beginPath();
    g.moveTo(eBottomA.x, eBottomA.y);
    g.lineTo(eBottomB.x, eBottomB.y);
    g.lineTo(eTopB.x, eTopB.y);
    g.lineTo(eTopA.x, eTopA.y);
    g.closePath();
    g.fillPath();
    g.lineStyle(3, 0x6b4426, 1);
    g.strokePoints([eBottomA, eBottomB, eTopB, eTopA], true);
  }

  private drawRug(): void {
    const g = this.add.graphics();
    g.setDepth(5);

    const drawIsoQuad = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      color: number,
      alpha = 1,
    ) => {
      const a = iso(x0, y0);
      const b = iso(x1, y0);
      const c = iso(x1, y1);
      const d = iso(x0, y1);
      g.fillStyle(color, alpha);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.lineTo(c.x, c.y);
      g.lineTo(d.x, d.y);
      g.closePath();
      g.fillPath();
    };

    drawIsoQuad(2.8, 2.7, 5.7, 5.2, 0xb14c3b, 0.95);
    drawIsoQuad(3.05, 2.95, 5.45, 4.95, 0xddaa61, 0.95);
    drawIsoQuad(3.3, 3.2, 5.2, 4.7, 0xe8d9be, 0.96);
    drawIsoQuad(3.85, 3.65, 4.65, 4.25, 0x688367, 0.85);
  }

  private drawFurniture(): void {
    // Bookshelves along back walls
    this.drawBookshelf(1.1, 0.25, 1.8, 0.65, 76);
    this.drawBookshelf(3.2, 0.25, 1.8, 0.65, 76);
    this.drawBookshelf(5.25, 0.25, 1.4, 0.65, 76);
    this.drawBookshelf(0.25, 1.0, 0.65, 1.7, 72);

    // Central timber reading table + chairs + open book + table lamp
    const tablePos = iso(4.1, 3.3);
    const tableG = this.add.graphics();
    tableG.setDepth(100 + tablePos.y - 6);
    drawIsoBox(tableG, 3.3, 2.8, 1.5, 0.95, 20, 0x9b663b, 0x7a4c28, 0x623b1d);
    // Open book on table
    drawIsoBox(tableG, 3.7, 3.15, 0.42, 0.3, 4, 0xf7efe1, 0xd8c8af, 0xc9b597, 0x7c5b3e);
    // Tiny brass table lamp
    const lampBase = iso(4.45, 3.1, 20);
    tableG.fillStyle(0xc89a45, 1);
    tableG.fillEllipse(lampBase.x, lampBase.y, 12, 7);
    tableG.fillStyle(0xf8dfa0, 1);
    tableG.fillTriangle(
      lampBase.x - 9,
      lampBase.y - 10,
      lampBase.x + 9,
      lampBase.y - 10,
      lampBase.x,
      lampBase.y - 22,
    );
    const tableHalo = this.add.ellipse(lampBase.x, lampBase.y - 10, 68, 42, 0xffdc88, 0.2);
    tableHalo.setDepth(100 + tablePos.y - 5);
    this.lampHalos.push(tableHalo);

    // Circulation desk (bottom-right area)
    const deskPos = iso(6.9, 5.1);
    const deskG = this.add.graphics();
    deskG.setDepth(100 + deskPos.y);
    drawIsoBox(deskG, 6.2, 4.65, 1.45, 0.85, 24, 0x8d5b34, 0x6f4423, 0x563218);
    drawIsoBox(deskG, 6.45, 4.9, 0.4, 0.28, 8, 0x5c7c66, 0x45604d, 0x384e3e);
    const deskLamp = iso(7.35, 4.9, 24);
    deskG.fillStyle(0x4b775a, 1);
    deskG.fillEllipse(deskLamp.x, deskLamp.y - 12, 16, 9);
    const deskHalo = this.add.ellipse(deskLamp.x, deskLamp.y - 10, 74, 46, 0xffdf94, 0.22);
    deskHalo.setDepth(100 + deskPos.y + 1);
    this.lampHalos.push(deskHalo);

    // Cozy cushions & book stack near window corner
    const cushionPos = iso(2.3, 5.1);
    const cushionG = this.add.graphics();
    cushionG.setDepth(100 + cushionPos.y - 8);
    const c1 = iso(2.05, 4.85);
    cushionG.fillStyle(0xba5b45, 1);
    cushionG.fillEllipse(c1.x, c1.y, 30, 17);
    const c2 = iso(2.55, 5.35);
    cushionG.fillStyle(0x648269, 1);
    cushionG.fillEllipse(c2.x, c2.y, 28, 16);
    drawIsoBox(cushionG, 1.75, 5.2, 0.35, 0.3, 10, 0x8b4c3d, 0x6f392c, 0x5a2d22);

    // Standing brass reading lamp
    const standPos = iso(1.55, 4.35);
    const standG = this.add.graphics();
    standG.setDepth(100 + standPos.y);
    standG.fillStyle(0x7c5a32, 1);
    standG.fillEllipse(standPos.x, standPos.y, 16, 9);
    standG.lineStyle(3, 0xb88b44, 1);
    standG.lineBetween(standPos.x, standPos.y, standPos.x, standPos.y - 46);
    standG.fillStyle(0xf5d48a, 1);
    standG.fillEllipse(standPos.x, standPos.y - 48, 22, 14);
    const standHalo = this.add.ellipse(standPos.x, standPos.y - 46, 84, 54, 0xffe092, 0.22);
    standHalo.setDepth(100 + standPos.y + 1);
    this.lampHalos.push(standHalo);

    // Potted ferns
    this.drawPottedPlant(7.6, 2.2);
    this.drawPottedPlant(0.85, 5.65);
    this.drawPottedPlant(7.8, 0.9);
  }

  private drawBookshelf(
    gridX: number,
    gridY: number,
    sizeX: number,
    sizeY: number,
    height: number,
  ): void {
    const anchor = iso(gridX + sizeX, gridY + sizeY);
    const g = this.add.graphics();
    g.setDepth(100 + anchor.y);

    drawIsoBox(g, gridX, gridY, sizeX, sizeY, height, 0x9b683e, 0x764b29, 0x5b381d);

    // Draw miniature colorful book rows on the front-facing plane
    const bookColors = [0xb34f3f, 0x5f8064, 0xd8a348, 0x4f6d88, 0x9c6b4b, 0x7b5670];
    const shelves = [16, 36, 56];

    if (sizeX >= sizeY) {
      for (let row = 0; row < shelves.length; row += 1) {
        const h = shelves[row];
        const left = iso(gridX + 0.12, gridY + sizeY, h);
        const right = iso(gridX + sizeX - 0.12, gridY + sizeY, h);
        g.lineStyle(2, 0x472c16, 0.9);
        g.lineBetween(left.x, left.y, right.x, right.y);

        const count = Math.floor(sizeX * 5);
        for (let i = 0; i < count; i += 1) {
          const t = (i + 0.5) / count;
          const bx = Phaser.Math.Linear(left.x, right.x, t);
          const by = Phaser.Math.Linear(left.y, right.y, t);
          const color = bookColors[(i + row * 2) % bookColors.length];
          g.fillStyle(color, 1);
          g.fillRect(bx - 3, by - 13, 6, 12);
        }
      }
    } else {
      for (let row = 0; row < shelves.length; row += 1) {
        const h = shelves[row];
        const front = iso(gridX + sizeX, gridY + sizeY - 0.12, h);
        const back = iso(gridX + sizeX, gridY + 0.12, h);
        g.lineStyle(2, 0x472c16, 0.9);
        g.lineBetween(front.x, front.y, back.x, back.y);

        const count = Math.floor(sizeY * 5);
        for (let i = 0; i < count; i += 1) {
          const t = (i + 0.5) / count;
          const bx = Phaser.Math.Linear(front.x, back.x, t);
          const by = Phaser.Math.Linear(front.y, back.y, t);
          const color = bookColors[(i + row * 3) % bookColors.length];
          g.fillStyle(color, 1);
          g.fillRect(bx - 3, by - 13, 6, 12);
        }
      }
    }
  }

  private drawPottedPlant(gridX: number, gridY: number): void {
    const pos = iso(gridX, gridY);
    const g = this.add.graphics();
    g.setDepth(100 + pos.y);

    // Terracotta pot
    g.fillStyle(0xb65e3b, 1);
    g.fillRect(pos.x - 9, pos.y - 14, 18, 14);
    g.fillStyle(0xcf724d, 1);
    g.fillEllipse(pos.x, pos.y - 14, 20, 9);
    g.fillStyle(0x70422b, 1);
    g.fillEllipse(pos.x, pos.y - 14, 14, 6);

    // Layered leaves
    const leaves = [
      { dx: -10, dy: -24, r: 9, color: 0x4f7d53 },
      { dx: 10, dy: -22, r: 9, color: 0x5c8c5e },
      { dx: -4, dy: -32, r: 10, color: 0x6ca06b },
      { dx: 6, dy: -30, r: 8, color: 0x56865a },
      { dx: 0, dy: -25, r: 9, color: 0x79ae75 },
    ];
    for (const leaf of leaves) {
      g.fillStyle(leaf.color, 1);
      g.fillCircle(pos.x + leaf.dx, pos.y + leaf.dy, leaf.r);
    }
  }

  private createSunbeamsAndMotes(): void {
    const beam = this.add.graphics();
    beam.setDepth(12);

    const a = iso(0.1, 3.2, 60);
    const b = iso(0.1, 4.9, 60);
    const c = iso(3.8, 5.4, 0);
    const d = iso(3.4, 3.3, 0);

    beam.fillStyle(0xffe8a6, 0.13);
    beam.beginPath();
    beam.moveTo(a.x, a.y);
    beam.lineTo(b.x, b.y);
    beam.lineTo(c.x, c.y);
    beam.lineTo(d.x, d.y);
    beam.closePath();
    beam.fillPath();

    const moteAnchors = [
      iso(1.2, 3.8, 28),
      iso(2.0, 4.2, 38),
      iso(2.6, 3.9, 22),
      iso(1.6, 4.5, 44),
      iso(3.0, 4.4, 30),
    ];

    for (let i = 0; i < moteAnchors.length; i += 1) {
      const anchor = moteAnchors[i];
      const sprite = this.add.circle(anchor.x, anchor.y, 2.2, 0xfff3c4, 0.35);
      sprite.setDepth(600);
      this.dustMotes.push({
        sprite,
        baseX: anchor.x,
        baseY: anchor.y,
        phase: i * 1.3,
        speed: 0.0011 + i * 0.0002,
      });
    }
  }

  private createAnimalSprites(): void {
    for (const animal of this.animals) {
      const screenPos = iso(animal.position.x, animal.position.y);
      const container = this.add.container(screenPos.x, screenPos.y);
      container.setDepth(100 + screenPos.y);

      const shadow = this.add.ellipse(0, 1, 24, 11, 0x26170c, 0.28);
      const selectionRing = this.add.ellipse(0, 1, 32, 16);
      selectionRing.setStrokeStyle(2.5, 0xf7d070, 0.95);
      selectionRing.setVisible(false);

      const body = this.drawAnimalBody(animal.species);

      const label = this.add
        .text(0, -40, animal.name, {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '12px',
          color: '#fdf5e6',
          backgroundColor: '#3a2618cc',
          padding: { left: 6, right: 6, top: 2, bottom: 2 },
        })
        .setOrigin(0.5, 1)
        .setVisible(false);

      container.add([shadow, selectionRing, body, label]);
      container.setSize(42, 46);
      container.setInteractive({
        hitArea: new Phaser.Geom.Circle(0, -14, 24),
        hitAreaCallback: Phaser.Geom.Circle.Contains,
        useHandCursor: true,
      });

      container.on('pointerover', () => {
        label.setVisible(true);
        if (this.selectedAnimalId !== animal.id) {
          selectionRing.setStrokeStyle(2, 0xf7e3a8, 0.65);
          selectionRing.setVisible(true);
        }
      });

      container.on('pointerout', () => {
        if (this.selectedAnimalId !== animal.id) {
          label.setVisible(false);
          selectionRing.setVisible(false);
        }
      });

      container.on('pointerdown', () => {
        this.selectAnimal(animal.id);
      });

      this.visuals.set(animal.id, {
        id: animal.id,
        container,
        body,
        selectionRing,
        shadow,
        label,
      });
    }
  }

  private selectAnimal(animalId: string): void {
    this.selectedAnimalId = animalId;
    for (const [id, visual] of this.visuals) {
      const selected = id === animalId;
      visual.selectionRing.setStrokeStyle(2.5, 0xf7d070, 0.95);
      visual.selectionRing.setVisible(selected);
      visual.label.setVisible(selected);
    }

    const latest = this.animals.find((item) => item.id === animalId);
    if (latest) {
      this.onAnimalSelected(latest);
    }
  }

  private drawAnimalBody(species: AnimalSpecies): Phaser.GameObjects.Container {
    const palette = SPECIES_PALETTES[species];
    const bodyContainer = this.add.container(0, 0);
    const g = this.add.graphics();

    // Tail behind body
    g.fillStyle(palette.coat, 1);
    if (species === 'Fox' || species === 'Raccoon') {
      g.fillEllipse(-11, -9, 14, 8);
      g.fillStyle(palette.secondary, 1);
      g.fillCircle(-16, -10, 3.5);
    } else if (species === 'Cat') {
      g.lineStyle(3.5, palette.coat, 1);
      g.beginPath();
      g.moveTo(-7, -7);
      g.lineTo(-14, -14);
      g.lineTo(-12, -20);
      g.strokePath();
    } else if (species === 'Rabbit' || species === 'Deer') {
      g.fillStyle(palette.secondary, 1);
      g.fillCircle(-9, -7, 3.5);
    }

    // Torso
    g.fillStyle(palette.coat, 1);
    g.fillEllipse(0, -10, 20, 17);
    g.fillStyle(palette.secondary, 0.95);
    g.fillEllipse(1, -9, 11, 11);

    // Tiny cozy held book
    g.fillStyle(0x6d8e70, 1);
    g.fillRoundedRect(4, -13, 8, 9, 1.5);
    g.fillStyle(0xf8efe0, 1);
    g.fillRect(5, -12, 6, 7);

    // Head
    g.fillStyle(palette.coat, 1);
    g.fillCircle(0, -23, 9.5);

    // Species ears / antlers / spikes
    if (species === 'Rabbit') {
      g.fillStyle(palette.coat, 1);
      g.fillEllipse(-4, -36, 5, 13);
      g.fillEllipse(4, -36, 5, 13);
      g.fillStyle(palette.earInner, 1);
      g.fillEllipse(-4, -36, 2.5, 9);
      g.fillEllipse(4, -36, 2.5, 9);
    } else if (species === 'Cat' || species === 'Fox') {
      g.fillStyle(palette.coat, 1);
      g.fillTriangle(-8, -28, -4, -37, 0, -30);
      g.fillTriangle(0, -30, 4, -37, 8, -28);
      g.fillStyle(palette.earInner, 1);
      g.fillTriangle(-7, -29, -4, -34, -1.5, -30);
      g.fillTriangle(1.5, -30, 4, -34, 7, -29);
    } else if (species === 'Bear' || species === 'Raccoon') {
      g.fillStyle(palette.coat, 1);
      g.fillCircle(-7, -31, 4);
      g.fillCircle(7, -31, 4);
      g.fillStyle(palette.earInner, 1);
      g.fillCircle(-7, -31, 2);
      g.fillCircle(7, -31, 2);
    } else if (species === 'Owl') {
      g.fillStyle(palette.coat, 1);
      g.fillTriangle(-9, -28, -7, -34, -3, -30);
      g.fillTriangle(3, -30, 7, -34, 9, -28);
      g.fillStyle(palette.secondary, 1);
      g.fillCircle(-3.5, -23, 4);
      g.fillCircle(3.5, -23, 4);
    } else if (species === 'Hedgehog') {
      g.fillStyle(0x4b382c, 1);
      g.fillCircle(-5, -28, 4.5);
      g.fillCircle(0, -31, 4.5);
      g.fillCircle(5, -28, 4.5);
    } else if (species === 'Deer') {
      g.fillStyle(palette.coat, 1);
      g.fillEllipse(-7, -29, 6, 3.5);
      g.fillEllipse(7, -29, 6, 3.5);
      g.lineStyle(2, 0x6b472d, 1);
      g.lineBetween(-3, -31, -6, -38);
      g.lineBetween(3, -31, 6, -38);
    }

    // Muzzle / face mask
    if (species === 'Raccoon') {
      g.fillStyle(0x37393f, 1);
      g.fillRoundedRect(-7, -26, 14, 5, 2.5);
    } else {
      g.fillStyle(palette.secondary, 0.95);
      g.fillEllipse(0, -20.5, 9, 6);
    }

    // Eyes and tiny nose
    g.fillStyle(0x231710, 1);
    g.fillCircle(-3.2, -23.5, 1.4);
    g.fillCircle(3.2, -23.5, 1.4);
    g.fillCircle(0, -20.5, 1.3);

    bodyContainer.add(g);
    return bodyContainer;
  }
}

/**
 * Mounts the Phaser 3 isometric library view into `parent` and forwards animal selections.
 */
export function createLibraryGame(
  parent: HTMLElement,
  onAnimalSelected: (animal: Animal) => void,
): Phaser.Game {
  const scene = new LibraryScene(onAnimalSelected);

  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: parent.clientWidth || window.innerWidth,
    height: parent.clientHeight || window.innerHeight,
    backgroundColor: '#241913',
    antialias: true,
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [scene],
  });
}
