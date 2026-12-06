import './styles.css';
import { createLibraryGame } from './game/library-scene';
import { createOverlay } from './ui/overlay';

const stage = document.getElementById('library-stage');
const hudRoot = document.getElementById('hud-root');

if (stage && hudRoot) {
  const overlay = createOverlay(hudRoot);
  createLibraryGame(stage, (animal) => {
    overlay.selectAnimal(animal);
  });
}
