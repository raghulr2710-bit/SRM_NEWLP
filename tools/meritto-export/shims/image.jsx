// Stand-in for next/image in the static export: a plain <img>.
// "fill" images cover their (positioned) parent, like next/image does.
export default function Image({ src, alt = "", fill, width, height, className, style, priority, preload, loading, sizes, quality, placeholder, blurDataURL, unoptimized, onLoad, ...rest }) {
  const s = typeof src === "object" && src ? src.src : src;
  const eager = priority || preload;
  const fillStyle = fill ? { position: "absolute", height: "100%", width: "100%", inset: 0, color: "transparent" } : { color: "transparent" };
  return (
    <img
      src={s}
      alt={alt}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      loading={eager ? "eager" : loading ?? "lazy"}
      decoding="async"
      className={className}
      style={{ ...fillStyle, ...style }}
      onLoad={onLoad}
      {...rest}
    />
  );
}
