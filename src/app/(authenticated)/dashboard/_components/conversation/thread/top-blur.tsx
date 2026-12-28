/**
 * Messages melt into the light under the header: the higher, the softer. Still
 * layers with more blur each, since a radius can't change along the way.
 */
export function TopBlur() {
  return (
    <div
      aria-hidden
      className="h-top-blur pointer-events-none absolute inset-x-0 top-0 z-10 mx-auto max-w-[46rem]"
    >
      <div className="top-blur [--blur:2px] [--from:55%] [--to:100%]" />
      <div className="top-blur [--blur:5px] [--from:30%] [--to:75%]" />
      <div className="top-blur [--blur:10px] [--from:5%] [--to:50%]" />
    </div>
  );
}
