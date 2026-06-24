"use client";

import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_SIZE_BYTES } from "@/lib/constants";
import { Camera, ImagePlus, X } from "lucide-react";
import Image from "next/image";
import { useRef } from "react";

type ImageUploadProps = {
  image: string | null;
  onImageChange: (image: string | null) => void;
  onError: (message: string) => void;
};

export default function ImageUpload({ image, onImageChange, onError }: ImageUploadProps) {
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  function handleFile(file?: File) {
    if (!file) return;

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      onError("Please choose a JPG, PNG, or WebP image.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      onError("Images must be smaller than 4 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => onImageChange(String(reader.result));
    reader.onerror = () => onError("The image could not be read.");
    reader.readAsDataURL(file);
  }

  return (
    <div className="flex items-center gap-2">
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => handleFile(event.target.files?.[0])}
        onClick={(event) => {
          event.currentTarget.value = "";
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        onChange={(event) => handleFile(event.target.files?.[0])}
        onClick={(event) => {
          event.currentTarget.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => galleryInputRef.current?.click()}
        aria-label="Attach image"
        title="Attach image"
        className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 dark:border-white/10 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
      >
        <ImagePlus size={19} />
      </button>
      <button
        type="button"
        onClick={() => cameraInputRef.current?.click()}
        aria-label="Open camera"
        title="Open camera"
        className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 dark:border-white/10 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
      >
        <Camera size={19} />
      </button>

      {image ? (
        <div className="relative h-10 w-10 overflow-hidden rounded-xl border border-slate-200 dark:border-white/10">
          <Image src={image} alt="Selected upload preview" fill sizes="40px" className="object-cover" />
          <button
            type="button"
            onClick={() => onImageChange(null)}
            aria-label="Remove image"
            title="Remove image"
            className="absolute right-0.5 top-0.5 grid h-5 w-5 place-items-center rounded-full bg-black/70 text-white"
          >
            <X size={12} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
