"use client";
import Image from "next/image";
import { useState } from "react";

export function Portrait({ src, initials }: { src: string; initials: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="portrait" aria-hidden="true">
      {failed ? (
        initials
      ) : (
        <Image
          width={88}
          height={88}
          unoptimized
          src={src}
          onError={() => setFailed(true)}
          alt=""
        />
      )}
    </span>
  );
}
