import { useEffect, useState } from "react";
import {
  LABEL_DIMENSIONS, LABEL_OPTIONS, parseLabelFile, type LabelDimension, type LabelledReview,
} from "../../scripts/lib/evaluate";

type Item = LabelledReview & { done: boolean };

const STORAGE_KEY = "curated-labels";

const QUESTIONS: Record<LabelDimension, string> = {
  wifi_speed: "WiFi",
  plugs: "Power outlets",
  noise: "Noise",
  seating_capacity: "Space",
  prayer_room: "Prayer room",
  time_limit: "Time limit",
  food: "Food",
  parking: "Parking",
};
const ANSWERS: Record<string, string> = { true: "Yes", false: "No" };

function load(): Item[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as Item[];
  } catch {
    return [];
  }
}

/**
 * Hand-label reviews to measure the extractor against. It deliberately never
 * shows what the extractor heard: seeing the answer would bias the labels.
 */
export function LabelPage() {
  const [items, setItems] = useState(load);
  const [currentId, setCurrentId] = useState(() => load().find((i) => !i.done)?.id);
  const [paste, setPaste] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(items)), [items]);

  const index = items.findIndex((i) => i.id === currentId);
  const current = items[index];
  const done = items.filter((i) => i.done);

  function update(change: Partial<Item>) {
    setItems(items.map((i) => (i.id === currentId ? { ...i, ...change } : i)));
  }

  function saveAndNext() {
    update({ done: true });
    const rest = [...items.slice(index + 1), ...items.slice(0, index)];
    setCurrentId(rest.find((i) => !i.done)?.id);
    window.scrollTo({ top: 0 });
  }

  function add(newItems: Item[]) {
    const known = new Set(items.flatMap((i) => [i.id, i.text]));
    const fresh = newItems.filter((i) => !known.has(i.id) && !known.has(i.text));
    setItems([...items, ...fresh]);
    setCurrentId(currentId ?? fresh.find((i) => !i.done)?.id);
    setMessage(`${fresh.length} added${fresh.length < newItems.length ? `, ${newItems.length - fresh.length} already here` : ""}.`);
  }

  function addPasted() {
    const texts = [...new Set(paste.split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean))];
    add(texts.map((text) => ({ id: crypto.randomUUID(), text, labels: {}, done: false })));
    setPaste("");
  }

  async function restore(file: File | undefined) {
    if (!file) return;
    try {
      add(parseLabelFile(await file.text()).map((r) => ({ ...r, done: true })));
    } catch (err) {
      setMessage(`Could not read that file. ${(err as Error).message}`);
    }
  }

  function download() {
    const reviews: LabelledReview[] = done.map(({ id, text, labels }) => ({ id, text, labels }));
    const url = URL.createObjectURL(new Blob([JSON.stringify(reviews, null, 2)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: "labels.json" }).click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="bg-background min-h-screen">
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Label reviews</h1>
          <p className="text-muted-foreground">
            {items.length === 0
              ? "Add some reviews below, then say what each one tells you. Your answers are the truth the extractor is measured against."
              : `${done.length} of ${items.length} labelled. Saved in this browser only, so download a copy when you stop.`}
          </p>
        </div>

        {current && (
          <section className="space-y-5">
            <blockquote className="text-xl leading-relaxed border border-border p-4 whitespace-pre-wrap">{current.text}</blockquote>
            <p className="text-sm text-muted-foreground">Answer only what the review says. Leave the rest on "Not said".</p>

            {LABEL_DIMENSIONS.map((dimension) => (
              <fieldset key={`${current.id}-${dimension}`}>
                <legend className="text-sm font-semibold mb-1.5">{QUESTIONS[dimension]}</legend>
                <div className="flex flex-wrap gap-2">
                  {[undefined, ...LABEL_OPTIONS[dimension]].map((option) => (
                    <label key={option ?? "none"} className="cursor-pointer">
                      <input
                        type="radio"
                        name={dimension}
                        className="peer sr-only"
                        checked={current.labels[dimension] === option}
                        onChange={() => update({ labels: { ...current.labels, [dimension]: option } })}
                      />
                      <span className="flex items-center min-h-11 px-4 border border-border text-sm font-medium capitalize peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foreground">
                        {option === undefined ? "Not said" : ANSWERS[option] ?? option}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}

            <div className="flex gap-2">
              <button type="button" onClick={saveAndNext} className="flex-1 min-h-12 bg-foreground text-background font-semibold">
                Save and next
              </button>
              {index > 0 && (
                <button type="button" onClick={() => setCurrentId(items[index - 1].id)} className="min-h-12 px-5 border border-border font-semibold">
                  Back
                </button>
              )}
            </div>
          </section>
        )}

        {items.length > 0 && !current && <p className="font-medium">All labelled. Download the file, or add more reviews.</p>}

        {done.length > 0 && (
          <button type="button" onClick={download} className="min-h-11 px-4 border border-border font-semibold">
            Download labels.json ({done.length})
          </button>
        )}

        <section className="space-y-3 border-t border-border pt-6">
          <label htmlFor="paste" className="block font-semibold">Add reviews</label>
          <p className="text-sm text-muted-foreground">
            Separate them with a blank line. Use only text you may keep: Google's terms don't allow saving reviews
            from Maps. Leave out names and phone numbers.
          </p>
          <textarea id="paste" rows={5} value={paste} onChange={(e) => setPaste(e.target.value)} className="w-full border border-border p-3" />
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={addPasted} disabled={!paste.trim()} className="min-h-11 px-4 bg-foreground text-background font-semibold disabled:opacity-40">
              Add
            </button>
            <label className="text-sm">
              Restore a download:{" "}
              <input type="file" accept="application/json" onChange={(e) => restore(e.target.files?.[0])} className="text-sm" />
            </label>
          </div>
          <p role="status" className="text-sm">{message}</p>
        </section>
      </main>
    </div>
  );
}
