/** Shown when a request failed. */
export function ErrorCard({ message }: { message: string }) {
  return (
    <article className="plate failed" role="alert">
      <div className="state">
        <span className="lamp" />
        {message}
      </div>
    </article>
  );
}
