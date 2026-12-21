// src/screens/PanelsPage.tsx
// Developer page at /panels: every panel in the episode, its image file, and
// whether that file exists yet. Only works in `npm run dev` (see main.tsx).
import { useState } from "react";
import { panelImagePath } from "../engine/panelImage";
import episode1 from "../content/episode1.json";
import "../App.css";
import "../styles/comic.css";

type Row = { id: string; image?: string; description?: string };

// Every scene's panels as one flat list, remembering which scene they're from.
const rows = episode1.steps.flatMap((step) => {
  const panels: Row[] = step.panels ?? []; // challenges have no panels
  return panels.map((panel) => ({ ...panel, scene: step.id }));
});

// Each image file once, because several panels can share one.
const files = [...new Set(rows.flatMap((row) => (row.image ? [panelImagePath(row.image)] : [])))];

type FileStatus = "checking" | "ready" | "missing";
const LABELS: Record<FileStatus, string> = {
  checking: "Checking...",
  ready: "✔ Ready",
  missing: "✘ Missing",
};

function PanelsPage() {
  // file address -> what we found. A file that isn't in here yet is "checking".
  const [found, setFound] = useState<Record<string, FileStatus>>({});
  const [onlyMissing, setOnlyMissing] = useState(false);

  // The thumbnails do the checking: the browser fires onLoad or onError.
  const report = (file: string, status: FileStatus) =>
    setFound((old) => ({ ...old, [file]: status }));

  const ready = files.filter((file) => found[file] === "ready").length;

  return (
    <main className="app panels-page">
      <h1 className="panels-title">Episode 1 panels</h1>
      <p className="panels-summary">
        {ready} of {files.length} image files ready, {rows.length} panels in total.
        <br />
        Save new images in public/assets/panels, then refresh this page.
      </p>
      <label>
        <input
          type="checkbox"
          checked={onlyMissing}
          onChange={(event) => setOnlyMissing(event.target.checked)}
        />{" "}
        Show only missing images
      </label>

      <table>
        <thead>
          <tr>
            <th>Panel</th>
            <th>Scene</th>
            <th>Image</th>
            <th>File and shot</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const file = row.image && panelImagePath(row.image);
            const status = file ? (found[file] ?? "checking") : undefined;
            return (
              // `hidden` keeps the row's thumbnail alive, so it can still report.
              <tr key={row.id} hidden={onlyMissing && status !== "missing"}>
                <td>{row.id}</td>
                <td>{row.scene}</td>
                <td>
                  {file && (
                    <img
                      src={file}
                      alt=""
                      onLoad={() => report(file, "ready")}
                      onError={() => report(file, "missing")}
                    />
                  )}
                </td>
                <td>
                  <code>{file ? `public${file}` : "(none)"}</code>
                  <br />
                  {row.description}
                </td>
                <td className={`panels-${status ?? "card"}`}>
                  {status ? LABELS[status] : "Text card, no image needed"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </main>
  );
}

export default PanelsPage;
