import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";

const emptyForm = {
  batch_no: "",
  original_birds: "",
  opening_stock: "",
  todays_production: "",
  eggs_supplied: "",
  mortality: "",
  number_of_birds: "",
  percentage_production: "",
};
const btnPrimary =
  "bg-green-600 text-white font-semibold px-4 py-2 rounded-lg shadow-lg hover:bg-green-700 hover:shadow-xl active:scale-95 transition";
const btnSecondary =
  "bg-white text-green-700 border-2 border-green-600 font-semibold px-4 py-2 rounded-lg shadow-lg hover:bg-green-50 hover:shadow-xl active:scale-95 transition";
const inputClass =
  "border-2 border-green-600 rounded-lg p-2 w-full focus:outline-none focus:ring-2 focus:ring-green-400";
const num = (v) => Number(v) || 0;

export default function Records() {
  const { setBatches } = useOutletContext();
  const [records, setRecords] = useState([]);
  const [selected, setSelected] = useState(null);
  const [mode, setMode] = useState(null); // null | "create" | "view" | "edit"
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/records", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => setRecords(Array.isArray(data) ? data : []))
      .catch(() => setError("Could not load records"))
      .finally(() => setLoading(false));
  }, []);

  // send each batch's original birds up to the header
  useEffect(() => {
    const map = {};
    records.forEach((r) => (map[r.batch_no] = r.original_birds));
    setBatches(
      Object.entries(map).map(([batch_no, original_birds]) => ({
        batch_no,
        original_birds,
      })),
    );
  }, [records, setBatches]);

  // latest earlier record of the same batch (yesterday's record)
  const findPrev = (batch_no, before) =>
    records
      .filter(
        (r) =>
          r.batch_no === batch_no.trim() &&
          (!before || new Date(r.createdAt) < before),
      )
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];

  const editBefore =
    mode === "edit" && selected ? new Date(selected.createdAt) : null;
  const prevRecord = findPrev(form.batch_no, editBefore);

  // works out the fields the user doesn't type
  const recalc = (f) => {
    const prev = findPrev(f.batch_no, editBefore);
    const original = prev ? prev.original_birds : num(f.original_birds);
    const birdsBefore = prev ? prev.number_of_birds : original;
    const opening = prev
      ? prev.opening_stock + prev.todays_production - prev.eggs_supplied
      : 0;

    const birds = birdsBefore - num(f.mortality);
    const showBirds = f.mortality !== "" && original > 0;

    const showPct = showBirds && f.todays_production !== "" && birds > 0;
    return {
      ...f,
      original_birds: prev ? prev.original_birds : f.original_birds,
      opening_stock: f.batch_no.trim() ? opening : "",
      number_of_birds: showBirds ? birds : "",
      percentage_production: showPct
        ? ((num(f.todays_production) / birds) * 100).toFixed(2)
        : "",
    };
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prevForm) => recalc({ ...prevForm, [name]: value }));
  };

  const closeModal = () => {
    setMode(null);
    setSelected(null);
    setForm(emptyForm);
    setError("");
  };

  const openCreate = () => {
    setForm(emptyForm);
    setMode("create");
  };

  const openCard = (record) => {
    setSelected(record);
    setMode("view");
  };

  const startEdit = () => {
    setForm({
      batch_no: selected.batch_no,
      original_birds: selected.original_birds,
      opening_stock: selected.opening_stock,
      todays_production: selected.todays_production,
      eggs_supplied: selected.eggs_supplied,
      mortality: selected.mortality,
      number_of_birds: selected.number_of_birds,
      percentage_production: Number(selected.percentage_production).toFixed(2),
    });
    setMode("edit");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // only the typed fields are sent; the server recalculates the rest
    const body = {
      batch_no: form.batch_no.trim(),
      original_birds: num(form.original_birds),
      todays_production: num(form.todays_production),
      eggs_supplied: num(form.eggs_supplied),
      mortality: num(form.mortality),
    };

    const isEdit = mode === "edit";
    const url = isEdit ? `/api/records/${selected._id}` : "/api/records";

    try {
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Something went wrong");
        return;
      }

      setRecords((prev) =>
        isEdit
          ? prev.map((r) => (r._id === data._id ? data : r))
          : [...prev, data],
      );
      closeModal();
    } catch {
      setError("Could not reach the server");
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this record?")) return;

    try {
      const res = await fetch(`/api/records/${selected._id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.message || "Delete failed");
        return;
      }
      setRecords((prev) => prev.filter((r) => r._id !== selected._id));
      closeModal();
    } catch {
      setError("Could not reach the server");
    }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      {error && !mode && <p>{error}</p>}

      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {records.map((record) => (
          <button
            key={record._id}
            onClick={() => openCard(record)}
            className="aspect-3/4 border-4 border-green-600 rounded-2xl shadow-lg bg-white p-4 text-left flex flex-col justify-between hover:shadow-2xl hover:-translate-y-1 transition"
          >
            <span className="text-xl font-bold text-green-700">
              Batch {record.batch_no}
            </span>
            <span className="text-gray-600">
              {new Date(record.createdAt).toLocaleDateString()}
            </span>
          </button>
        ))}
        <button
          onClick={openCreate}
          className="aspect-3/4 border-4 border-dashed border-green-600 rounded-2xl shadow-lg bg-white text-green-600 text-7xl flex items-center justify-center hover:bg-green-50 hover:shadow-2xl hover:-translate-y-1 transition"
          aria-label="Add record"
        >
          +
        </button>
      </div>

      {mode && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white border-4 border-green-600 rounded-2xl shadow-2xl w-full max-w-md p-6 flex flex-col gap-4 max-h-full overflow-auto">
            {mode === "view" && selected && (
              <>
                <p>{new Date(selected.createdAt).toLocaleString()}</p>
                <h2 className="text-2xl font-bold text-green-700">
                  Batch {selected.batch_no}
                </h2>
                <p>Original birds: {selected.original_birds}</p>
                <p>Opening stock: {selected.opening_stock}</p>
                <p>Today's production: {selected.todays_production}</p>
                <p>Eggs supplied: {selected.eggs_supplied}</p>
                <p>Mortality: {selected.mortality}</p>
                <p>Number of birds: {selected.number_of_birds}</p>
                <p>
                  Percentage production:{" "}
                  {Number(selected.percentage_production).toFixed(2)}%
                </p>
                {error && <p>{error}</p>}
                <div className="flex flex-wrap gap-2 justify-end">
                  <button onClick={startEdit} className={btnPrimary}>
                    Edit
                  </button>
                  <button onClick={handleDelete} className={btnSecondary}>
                    Delete
                  </button>
                  <button onClick={closeModal} className={btnSecondary}>
                    Close
                  </button>
                </div>
              </>
            )}

            {(mode === "create" || mode === "edit") && (
              <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                <h2 className="text-2xl font-bold text-green-700">
                  {mode === "create" ? "New record" : "Edit record"}
                </h2>

                <label className="flex flex-col gap-1 font-medium">
                  Batch no
                  <input
                    className={inputClass}
                    name="batch_no"
                    value={form.batch_no}
                    onChange={handleChange}
                    required
                  />
                </label>

                {/* typed once for a new batch, read-only afterwards */}
                {prevRecord ? (
                  <p>Original birds: {prevRecord.original_birds}</p>
                ) : (
                  <label className="flex flex-col gap-1 font-medium">
                    Original number of birds
                    <input
                      className={inputClass}
                      type="number"
                      min="1"
                      name="original_birds"
                      value={form.original_birds}
                      onChange={handleChange}
                      required
                    />
                  </label>
                )}

                <label className="flex flex-col gap-1 font-medium">
                  Opening stock
                  <input
                    className={`${inputClass} bg-green-50`}
                    value={form.opening_stock}
                    readOnly
                  />
                </label>

                <label className="flex flex-col gap-1 font-medium">
                  Today's production
                  <input
                    className={inputClass}
                    type="number"
                    min="0"
                    name="todays_production"
                    value={form.todays_production}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label className="flex flex-col gap-1 font-medium">
                  Eggs supplied
                  <input
                    className={inputClass}
                    type="number"
                    min="0"
                    name="eggs_supplied"
                    value={form.eggs_supplied}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label className="flex flex-col gap-1 font-medium">
                  Mortality
                  <input
                    className={inputClass}
                    type="number"
                    min="0"
                    name="mortality"
                    value={form.mortality}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label className="flex flex-col gap-1 font-medium">
                  Number of birds
                  <input
                    className={`${inputClass} bg-green-50`}
                    value={form.number_of_birds}
                    readOnly
                  />
                </label>

                <label className="flex flex-col gap-1 font-medium">
                  Percentage production %
                  <input
                    className={`${inputClass} bg-green-50`}
                    value={form.percentage_production}
                    readOnly
                  />
                </label>

                {error && <p>{error}</p>}

                <div className="flex flex-wrap gap-2 justify-end">
                  <button type="submit" className={btnPrimary}>
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={closeModal}
                    className={btnSecondary}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
