/** hello's own mark, in its own colours. */
export function HelloMark() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className="size-5">
      <rect width="64" height="64" rx="15" fill="#141416" />
      <path
        fill="#f4f4f5"
        d="M15 13h7.4v15.2c2.1-2.9 5.3-4.4 9.4-4.4 6.8 0 10.5 4.3 10.5 11.6V51h-7.4V37.2c0-4.3-1.9-6.6-5.8-6.6-4.2 0-6.7 2.8-6.7 7.4V51H15z"
      />
      <rect
        x="46.6"
        y="43.6"
        width="7.4"
        height="7.4"
        rx="1.2"
        fill="#f4f4f5"
      />
    </svg>
  );
}
