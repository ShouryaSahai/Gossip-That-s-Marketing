export interface JammieLockupProps {
  height?: number;
  className?: string;
}

/**
 * Official Jammie O1 lockup (45:64 intrinsic ratio), adapting between
 * light (#D7192F) and dark (#FFF4E2) assets under [data-theme="dark"].
 */
export function JammieLockup({ height = 28, className = '' }: JammieLockupProps) {
  const width = Math.round((height * 45) / 64);

  return (
    <span className={`inline-flex shrink-0 items-center ${className}`}>
      <img
        src="/jammie/lockup-o1.svg"
        alt="jammie"
        width={width}
        height={height}
        style={{ height: `${height}px`, width: `${width}px` }}
        className="jammie-logo-light"
      />
      <img
        src="/jammie/lockup-o1-dark.svg"
        alt="jammie"
        width={width}
        height={height}
        style={{ height: `${height}px`, width: `${width}px` }}
        className="jammie-logo-dark"
      />
    </span>
  );
}
