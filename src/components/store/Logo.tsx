import Image from "next/image";

/* Wordmark: Anton block letters with the pink brush "CAI" over them, like the supplied logo. */
export default function Logo({ className = "", size = 26 }: { className?: string; size?: number }) {
  return (
    <span className={`relative inline-flex items-center leading-none ${className}`} style={{ fontSize: size }}>
      <span className="font-display tracking-[0.005em] text-ink">VYBECAI</span>
      <Image
        src="/brand/cai-script.webp"
        alt=""
        width={311}
        height={222}
        className="pointer-events-none absolute start-[52%] top-[6%] h-auto w-[55%] [filter:drop-shadow(1px_0_0_#fff)_drop-shadow(-1px_0_0_#fff)_drop-shadow(0_1px_0_#fff)_drop-shadow(0_-1px_0_#fff)]"
        sizes="80px"
        loading="eager"
      />
    </span>
  );
}
