// src/components/LoadingScreen.tsx
// Shown instead of a challenge or the boss fight while Python (Pyodide) is
// still loading. In the story, the Archive terminal is reconnecting. Python
// usually finishes loading during the opening scenes, so most players only see
// this if they CONTINUE straight onto a challenge, or on a slow connection.
// If loading fails (usually no internet: Python comes from a CDN), it says so
// and offers a reload. The save keeps their place.

type LoadingScreenProps = {
  failed: boolean;
};

function LoadingScreen({ failed }: LoadingScreenProps) {
  return (
    <div className="loading-screen">
      {/* role="status": screen readers announce the message, and its change if loading fails. */}
      <div className={`loading-panel${failed ? " loading-failed" : ""}`} role="status">
        <p className="loading-header">ARCHIVE // TERMINAL</p>
        {failed ? (
          <>
            <p className="loading-message">The Archive isn't answering.</p>
            <p className="loading-detail">
              Python couldn't load. Check your internet connection, then try again. Your progress is
              saved.
            </p>
            <button className="run-button" onClick={() => window.location.reload()} autoFocus>
              Try again
            </button>
          </>
        ) : (
          <>
            <p className="loading-message">Reconnecting to the Archive...</p>
            <p className="loading-detail">Loading Python. This takes a few seconds the first time.</p>
            <div className="loading-bar" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default LoadingScreen;
