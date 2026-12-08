import { Link } from "react-router-dom";
import { PixelText } from "../components/PixelArt.jsx";
import PixelScene from "../components/PixelScene.jsx";

export default function Landing() {
  return (
    <div className="mx-auto w-full max-w-6xl px-3 pb-16 sm:px-5">
      {/* Hero: text on top of the pixel scene */}
      <section className="relative min-h-[560px] overflow-hidden border-2 border-line md:aspect-[16/9] md:min-h-0">
        <PixelScene className="absolute inset-0 h-full w-full" />

        <div className="relative flex h-full min-h-[560px] flex-col items-center px-5 pt-8 text-center md:min-h-0 md:pt-14">
          <p className="glow font-pixel text-sm uppercase">
            Can your password survive?<span className="blink">_</span>
          </p>
          <h1 className="mt-5 w-full max-w-[640px]">
            <PixelText text="BREACHLENS" accentFrom={6} className="h-auto w-full" />
          </h1>
          <p className="mt-5 hidden font-pixel text-sm uppercase text-muted sm:block">
            See your password the way an attacker does
          </p>
          <Link to="/analyzer" className="btn-primary mt-6 sm:mt-8">
            ▶ Press start
          </Link>
        </div>
      </section>
    </div>
  );
}
