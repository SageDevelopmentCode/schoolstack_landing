import Image from "next/image";
import { Tape } from "@/components/garden/ui";

/**
 * A real app screenshot in a dark iPhone-style bezel, taped up like the Garden phone cards.
 * The walkthrough's phone steps use it for screenshots captured from the iOS simulator.
 */
export default function DevicePhoneCard({
  src,
  alt,
  tilt = 0,
  tape = null,
  sizes = "320px",
  priority = false,
  loading,
}: {
  src: string;
  alt: string;
  tilt?: number;
  tape?: string | null;
  sizes?: string;
  priority?: boolean;
  loading?: "eager" | "lazy";
}) {
  return (
    <figure
      className="relative rounded-[34px] bg-[#17191c] p-[6px] shadow-[0_0_0_2px_var(--sf-ink),0_1px_2px_rgba(43,36,29,0.08),0_28px_56px_-24px_rgba(43,36,29,0.55)] transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:!rotate-0 hover:-translate-y-1"
      style={{ rotate: `${tilt}deg` }}
    >
      {tape ? <Tape color={tape} className="-top-3 left-1/2 z-10 -translate-x-1/2 rotate-2" /> : null}
      <div className="relative aspect-[1206/2622] overflow-hidden rounded-[28px] bg-white">
        <Image
          src={src}
          alt={alt}
          fill
          className="object-cover object-top"
          sizes={sizes}
          priority={priority}
          loading={priority ? undefined : loading}
        />
      </div>
    </figure>
  );
}
