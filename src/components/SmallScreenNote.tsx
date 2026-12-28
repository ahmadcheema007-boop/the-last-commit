// src/components/SmallScreenNote.tsx
// A friendly note above the code editor on phones and small windows: the game
// still works there, but typing code needs a keyboard and some room. comic.css
// only shows it on small windows and touchscreens. "Got it" hides it until the
// page is reloaded (on every challenge, not just this one).
import { useState } from "react";

// Outside the component, so it's remembered from one challenge to the next.
let dismissed = false;

function SmallScreenNote() {
  const [hidden, setHidden] = useState(dismissed);
  if (hidden) return null;

  return (
    <div className="small-screen-note">
      <p>
        <strong>Best played on a computer.</strong> Writing code is easier with a keyboard and a
        bigger screen, but you can keep going here.
      </p>
      <button
        onClick={() => {
          dismissed = true;
          setHidden(true);
        }}
      >
        Got it
      </button>
    </div>
  );
}

export default SmallScreenNote;
