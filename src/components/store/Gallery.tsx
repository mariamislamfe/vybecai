"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useOption } from "./ProductOptions";

type Img = { id: string; url: string; width: number; height: number; optionValue: string | null };

/* Swipeable on phones (scroll-snap), thumbnails on desktop. Only the first image loads eagerly. */
export default function Gallery(props: { images: Img[]; alt: string }) {
  // photos of the chosen colour (or size), plus the ones that show every option
  const { option1, preview } = useOption();
  const shown = option1 ?? preview;
  const own = props.images.filter((i) => i.optionValue && i.optionValue === shown);
  const images = shown && own.length ? [...own, ...props.images.filter((i) => !i.optionValue)] : props.images.filter((i) => !i.optionValue || !shown);
  // a new set of photos starts again from the first one
  return <GalleryView key={shown ?? "all"} images={images.length ? images : props.images} alt={props.alt} eager={!option1} />;
}

function GalleryView({ images, alt, eager }: { images: Img[]; alt: string; eager: boolean }) {
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  if (!images.length) {
    return <div className="grid aspect-[4/5] place-items-center rounded-3xl bg-paper text-sm text-muted">No photos yet</div>;
  }

  const go = (i: number) => {
    setActive(i);
    const el = track.current;
    if (el) el.scrollTo({ left: el.clientWidth * i * (document.dir === "rtl" ? -1 : 1), behavior: "smooth" });
  };

  return (
    <div className="lg:grid lg:grid-cols-[84px_minmax(0,1fr)] lg:gap-4">
      {images.length > 1 && (
        <ul className="hidden flex-col gap-3 lg:flex" aria-label="Photos">
          {images.map((img, i) => (
            <li key={img.id}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-label={`Photo ${i + 1}`}
                aria-current={i === active}
                className={`relative block aspect-[4/5] w-full overflow-hidden rounded-xl bg-paper ring-offset-2 transition ${i === active ? "ring-2 ring-ink" : "opacity-70 hover:opacity-100"}`}
              >
                <Image src={img.url} alt="" fill sizes="84px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="relative">
        <div
          ref={track}
          className="flex snap-x snap-mandatory overflow-x-auto rounded-3xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onScroll={(e) => {
            const el = e.currentTarget;
            const i = Math.round(Math.abs(el.scrollLeft) / el.clientWidth);
            if (i !== active) setActive(i);
          }}
        >
          {images.map((img, i) => (
            <div key={img.id} className="relative aspect-[4/5] w-full shrink-0 snap-center bg-paper">
              {/* first image is the LCP; the next one loads lazily, others only when swiped near */}
              <Image
                src={img.url}
                alt={i === 0 ? alt : `${alt}, photo ${i + 1}`}
                fill
                priority={eager && i === 0}
                loading={i === 0 ? undefined : "lazy"}
                sizes="(min-width: 1024px) 46vw, 100vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5 lg:hidden" aria-hidden="true">
            {images.map((img, i) => (
              <span key={img.id} className={`h-1.5 rounded-full transition-all ${i === active ? "w-6 bg-ink" : "w-1.5 bg-ink/30"}`} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
