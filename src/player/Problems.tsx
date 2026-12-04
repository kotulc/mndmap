/** A deck that does not read, shown in the player's place: each problem by where it is, so a page
 *  holding a broken deck still renders and says what to fix. */


export function Problems({ problems }: { problems: string[] }) {
  return (
    <div className="mm-player mm-problems" role="alert">
      <h2 className="mm-title">This deck does not read</h2>
      <ul>{problems.map((p) => <li key={p}>{p}</li>)}</ul>
    </div>
  );
}
