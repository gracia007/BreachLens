/**
 * A tiny "web crawler" bug that keeps patrolling along the bottom of every page,
 * chased by a padlock. Pure decoration so the site never feels frozen.
 */
import PixelSprite, { CRAWLER, PADLOCK } from "./PixelArt.jsx";

export default function Patrol() {
  return (
    <div className="pointer-events-none relative h-10 overflow-hidden" aria-hidden="true">
      <div className="patrol absolute bottom-1 flex items-end gap-10">
        {/* moving left to right: the padlock (behind) chases the bug (in front) */}
        <PixelSprite rows={PADLOCK} scale={2} className="walk [animation-delay:0.2s]" />
        <PixelSprite rows={CRAWLER} scale={2} className="walk" />
      </div>
      {/* the ground they walk on */}
      <div className="absolute bottom-0 h-0.5 w-full border-t-2 border-dashed border-line" />
    </div>
  );
}
