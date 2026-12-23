// The 3D pictures in public/art (Microsoft Fluent Emoji, MIT; see LICENSE.txt there).
export default function Art({ name, size = 32, className = '' }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/art/${name}.webp`} alt="" width={size} height={size} draggable={false} className={`select-none shrink-0 object-contain ${className}`} style={{ width: size, height: size }} />;
}
