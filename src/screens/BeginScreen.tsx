// src/screens/BeginScreen.tsx
// The very first screen: one button, "CLICK TO BEGIN". Browsers only allow
// sound after the player clicks or presses a key, so this click turns the
// sound on, and then the TV intro plays from the start with its music.
// Enter or Space works too, wherever the keyboard focus is.
import { useEffect } from "react";

type BeginScreenProps = {
  onBegin: () => void;
};

function BeginScreen({ onBegin }: BeginScreenProps) {
  // Enter or Space anywhere begins. A focused button presses itself (the
  // BEGIN button, or the sound buttons in the corner), so it's left alone.
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.repeat || (event.key !== "Enter" && event.key !== " ")) return;
      if (event.target instanceof HTMLButtonElement) return;
      event.preventDefault(); // stops Space scrolling the page
      onBegin();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onBegin]);

  return (
    <div className="begin-screen">
      <div className="begin-panel">
        <p className="begin-episode">THE LAST COMMIT · EPISODE 1</p>
        {/* autoFocus: Enter or Space presses it straight away. */}
        <button className="begin-button" onClick={onBegin} autoFocus>
          CLICK TO BEGIN
        </button>
        <p className="begin-note">Sound on · or press Enter or Space</p>
      </div>
    </div>
  );
}

export default BeginScreen;
