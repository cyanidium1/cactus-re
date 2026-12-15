import { Logo } from "@/components/ui/Logo";

/**
 * The old loader (big cactus shrinking + logo), now shown once per browser and only
 * on the home page. The inline script in <head> decides before first paint, so
 * nothing flashes for returning visitors.
 */
export const SPLASH_SCRIPT = `(function(){try{var p=location.pathname;if((p==="/"||p==="/en"||p==="/en/")&&!localStorage.getItem("cactus-splash")){localStorage.setItem("cactus-splash","1");var d=document.documentElement;d.classList.add("show-splash");setTimeout(function(){d.classList.remove("show-splash")},2000)}}catch(e){}})();`;

export function Splash() {
  return (
    <div className="splash" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/cactusSvg.svg" alt="" className="splash-cactus absolute -right-[10%] -bottom-[10%] w-2/3 opacity-25 sm:w-1/2" />
      <div className="splash-logo relative text-[#11693d] dark:text-white">
        <Logo className="h-10 w-auto sm:h-14" />
      </div>
    </div>
  );
}
