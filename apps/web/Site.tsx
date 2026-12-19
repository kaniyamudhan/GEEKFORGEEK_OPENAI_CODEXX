import { useState, useEffect } from "react";
import { type Project, request, inr } from "./model";
type Ledger = {
  spent: number;
  paid: number;
  remaining: number;
  stock: Record<string, string>;
  entries: {
    id: string;
    day: string;
    kind: string;
    label: string;
    quantity: string;
    amount: number;
    note: string;
    revision: number;
  }[];
};
export default function Site({ project: p }: { project: Project }) {
  const [data, set] = useState<Ledger>(),
    [error, warn] = useState(""),
    [kind, pick] = useState("Daily report"),
    [busy, wait] = useState(false);
  const path = "/projects/" + p.id + "/site";
  const cost = ["Receipt", "Labour", "Expense", "Client payment"].includes(
    kind,
  );
  const stock = ["Receipt", "Consumption", "Waste"].includes(kind);
  const read = () => request<Ledger>(path).then(set);
  useEffect(() => {
    read().catch((e) => warn(e.message));
  }, []);
  const now = new Date();
  return (
    <>
      <h3>Site journal</h3>
      <p>Records attach to saved R{p.revision}. Entries are permanent.</p>
      {error && <p className="error">{error}</p>}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          wait(true);
          warn("");
          try {
            await request(path, {
              revision: p.revision,
              kind,
              ...Object.fromEntries(new FormData(form)),
            });
            form.reset();
            pick("Daily report");
            await read();
          } catch (e) {
            warn(String(e));
          } finally {
            wait(false);
          }
        }}
      >
        <label>
          Entry type
          <select value={kind} onChange={(e) => pick(e.target.value)}>
            {[
              "Daily report",
              "Issue",
              "Inspection",
              "Maintenance",
              "Labour",
              "Receipt",
              "Consumption",
              "Waste",
              "Expense",
              "Client payment",
            ].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          Date
          <input
            name="day"
            type="date"
            required
            defaultValue={new Date(+now - now.getTimezoneOffset() * 60000)
              .toISOString()
              .slice(0, 10)}
          />
        </label>
        <label>
          {stock
            ? "Material and unit · match exact stock name"
            : kind === "Labour"
              ? "Worker or crew"
              : "Title"}
          <input required name="label" list="stock" />
        </label>
        <datalist id="stock">
          {Object.keys(data?.stock || {}).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </datalist>
        {(cost || stock) && (
          <label>
            {kind === "Labour" ? "Hours" : "Quantity"}
            <input
              name="quantity"
              type="number"
              step=".001"
              min=".001"
              defaultValue="1"
              required
            />
          </label>
        )}
        {cost && (
          <label>
            Rate · INR
            <input name="rate" type="number" min="0" step=".01" required />
          </label>
        )}
        <label>
          Notes
          <input name="note" />
        </label>
        <button className="primary" disabled={busy}>
          Record entry
        </button>
      </form>
      {data && (
        <>
          <h3>Recorded amounts</h3>
          <p>
            Costs {inr(data.spent / 100)}
            <br />
            Budget left {inr(data.remaining / 100)}
            <br />
            Client paid {inr(data.paid / 100)}
          </p>
          {Object.entries(data.stock).map(([k, v]) => (
            <div className={+v < 0 ? "error" : "row"} key={k}>
              {k} · {v}
            </div>
          ))}
          {data.entries.map((e) => (
            <article key={e.id}>
              <h3>{e.label}</h3>
              <small>
                {e.day} · R{e.revision} · {e.kind}
              </small>
              <p>
                {e.note} · {e.quantity} units · {inr(e.amount / 100)}
              </p>
            </article>
          ))}
        </>
      )}
    </>
  );
}
