import { useState, useEffect } from "react";
import { db } from "./firebase";
import { ref, onValue, set, update } from "firebase/database";

const COLORS = ["#FF6B6B", "#4ECDC4", "#FFE66D", "#A8E6CF", "#DDA0DD", "#87CEEB"];

const DEFAULT_DATA = {
  tripName: "Our Holiday",
  people: {},
  expenses: {},
  itinerary: {},
};

export default function App() {
  const [data, setData] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("people");
  const [editingName, setEditingName] = useState(false);
  const [tempName, setTempName] = useState("");
  const [newPerson, setNewPerson] = useState("");
  const [expForm, setExpForm] = useState({ desc: "", amount: "", paidBy: "" });
  const [itinForm, setItinForm] = useState({ title: "", date: "", time: "", notes: "" });
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const tripRef = ref(db, "trip");
    const unsub = onValue(tripRef, (snapshot) => {
      const val = snapshot.val();
      setData(val || DEFAULT_DATA);
      setLoaded(true);
      setOnline(true);
    }, () => {
      setOnline(false);
      setLoaded(true);
    });
    return () => unsub();
  }, []);

  const saveField = (path, value) => {
    const r = ref(db, `trip/${path}`);
    set(r, value);
  };

  const people = data ? Object.entries(data.people || {}).map(([id, v]) => ({ id, ...v })) : [];
  const expenses = data ? Object.entries(data.expenses || {}).map(([id, v]) => ({ id, ...v })).sort((a, b) => b.ts - a.ts) : [];
  const itinerary = data ? Object.entries(data.itinerary || {}).map(([id, v]) => ({ id, ...v })).sort((a, b) => {
    if (!a.date) return 1; if (!b.date) return -1;
    return new Date(a.date + "T" + (a.time || "00:00")) - new Date(b.date + "T" + (b.time || "00:00"));
  }) : [];

  // Compute balances
  const balances = {};
  people.forEach((p) => (balances[p.id] = 0));
  expenses.forEach((e) => {
    if (!e.paidBy || people.length === 0) return;
    const share = e.amount / people.length;
    people.forEach((p) => {
      if (p.id === e.paidBy) balances[p.id] += e.amount - share;
      else balances[p.id] -= share;
    });
  });

  // Settle up
  const settlements = [];
  const pos = people.filter((p) => balances[p.id] > 0.01).map((p) => ({ id: p.id, v: balances[p.id] })).sort((a, b) => b.v - a.v);
  const neg = people.filter((p) => balances[p.id] < -0.01).map((p) => ({ id: p.id, v: -balances[p.id] })).sort((a, b) => b.v - a.v);
  let pi = 0, ni = 0;
  while (pi < pos.length && ni < neg.length) {
    const amt = Math.min(pos[pi].v, neg[ni].v);
    if (amt > 0.01) {
      const from = people.find((p) => p.id === neg[ni].id);
      const to = people.find((p) => p.id === pos[pi].id);
      if (from && to) settlements.push({ from: from.name, to: to.name, amt });
    }
    pos[pi].v -= amt; neg[ni].v -= amt;
    if (pos[pi].v < 0.01) pi++;
    if (neg[ni].v < 0.01) ni++;
  }

  const addPerson = () => {
    if (!newPerson.trim()) return;
    const id = Date.now().toString();
    saveField(`people/${id}`, { name: newPerson.trim(), color: COLORS[people.length % COLORS.length] });
    setNewPerson("");
  };

  const addExpense = () => {
    if (!expForm.desc || !expForm.amount || !expForm.paidBy) return;
    const id = Date.now().toString();
    saveField(`expenses/${id}`, { desc: expForm.desc, amount: parseFloat(expForm.amount), paidBy: expForm.paidBy, date: new Date().toLocaleDateString("en-GB"), ts: Date.now() });
    setExpForm({ desc: "", amount: "", paidBy: "" });
  };

  const addItin = () => {
    if (!itinForm.title) return;
    const id = Date.now().toString();
    saveField(`itinerary/${id}`, { ...itinForm, ts: Date.now() });
    setItinForm({ title: "", date: "", time: "", notes: "" });
  };

  const totalSpent = expenses.reduce((s, e) => s + (e.amount || 0), 0);
  const perPerson = people.length ? totalSpent / people.length : 0;
  const personById = (id) => people.find((p) => p.id === id);

  const tabs = [
    { id: "people", label: "👥 Group" },
    { id: "expenses", label: "💸 Expenses" },
    { id: "balances", label: "⚖️ Balances" },
    { id: "itinerary", label: "🗺️ Itinerary" },
  ];

  if (!loaded) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "#0f1117", color: "#fff", fontFamily: "'Syne', sans-serif" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>✈️</div>
        <div style={{ fontSize: 16, color: "#7a8099" }}>Connecting to your shared trip...</div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "#0f1117", fontFamily: "'Syne', sans-serif", color: "#f0f0f0" }}>
      <link href="https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={{ background: "linear-gradient(135deg, #1a1f2e 0%, #16213e 100%)", borderBottom: "1px solid #2a2f45", padding: "24px 20px 0" }}>
        <div style={{ maxWidth: 640, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
            <span style={{ fontSize: 28 }}>✈️</span>
            {editingName ? (
              <input autoFocus value={tempName}
                onChange={(e) => setTempName(e.target.value)}
                onBlur={() => { saveField("tripName", tempName); setEditingName(false); }}
                onKeyDown={(e) => { if (e.key === "Enter") { saveField("tripName", tempName); setEditingName(false); } }}
                style={{ background: "transparent", border: "none", borderBottom: "2px solid #4ECDC4", color: "#fff", fontSize: 24, fontWeight: 800, fontFamily: "'Syne', sans-serif", outline: "none", width: "100%" }}
              />
            ) : (
              <h1 onClick={() => { setTempName(data?.tripName || "Our Holiday"); setEditingName(true); }}
                style={{ margin: 0, fontSize: 24, fontWeight: 800, cursor: "pointer", color: "#fff", letterSpacing: "-0.5px" }}>
                {data?.tripName || "Our Holiday"} ✏️
              </h1>
            )}
          </div>

          {/* Live status */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, background: "rgba(78,205,196,0.08)", border: "1px solid rgba(78,205,196,0.2)", borderRadius: 20, padding: "4px 12px" }}>
              <div style={{ width: 7, height: 7, borderRadius: "50%", background: online ? "#4ECDC4" : "#FF6B6B", boxShadow: online ? "0 0 6px #4ECDC4" : "none" }} />
              <span style={{ fontSize: 11, color: online ? "#4ECDC4" : "#FF6B6B", fontFamily: "'DM Sans', sans-serif", fontWeight: 600 }}>
                {online ? "Live · changes sync instantly" : "Offline · reconnecting..."}
              </span>
            </div>
          </div>

          <p style={{ margin: "0 0 16px", color: "#7a8099", fontSize: 13, fontFamily: "'DM Sans', sans-serif" }}>
            {people.length} traveller{people.length !== 1 ? "s" : ""} · £{totalSpent.toFixed(2)} total · £{perPerson.toFixed(2)} each
          </p>

          <div style={{ display: "flex", gap: 2 }}>
            {tabs.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} style={{
                padding: "10px 14px", border: "none", borderRadius: "10px 10px 0 0", cursor: "pointer",
                fontFamily: "'Syne', sans-serif", fontWeight: tab === t.id ? 700 : 500, fontSize: 13,
                background: tab === t.id ? "#0f1117" : "transparent",
                color: tab === t.id ? "#4ECDC4" : "#7a8099", transition: "all 0.2s",
              }}>{t.label}</button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 640, margin: "0 auto", padding: "24px 20px" }}>

        {/* PEOPLE */}
        {tab === "people" && (
          <div>
            <h2 style={{ margin: "0 0 8px", fontSize: 20, fontWeight: 700 }}>Your Travel Group</h2>
            <div style={{ background: "rgba(78,205,196,0.08)", border: "1px solid rgba(78,205,196,0.15)", borderRadius: 12, padding: "12px 16px", marginBottom: 20 }}>
              <p style={{ margin: 0, fontSize: 13, color: "#4ECDC4", fontFamily: "'DM Sans', sans-serif", lineHeight: 1.5 }}>
                🌐 <strong>Fully shared.</strong> Share the app URL with your friends — everyone sees the same data, updated instantly in real time.
              </p>
            </div>
            <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
              <input placeholder="Add a traveller..." value={newPerson} onChange={(e) => setNewPerson(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addPerson()} style={inputStyle} />
              <button onClick={addPerson} style={btnStyle}>Add</button>
            </div>
            {people.length === 0 && <Empty>Add your group members to get started</Empty>}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {people.map((p) => {
                const b = balances[p.id] || 0;
                return (
                  <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 12, background: "#1a1f2e", borderRadius: 12, padding: "14px 16px" }}>
                    <div style={{ width: 38, height: 38, borderRadius: "50%", background: p.color, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 16, color: "#0f1117" }}>
                      {p.name[0].toUpperCase()}
                    </div>
                    <span style={{ flex: 1, fontWeight: 600 }}>{p.name}</span>
                    <span style={{ fontSize: 13, fontFamily: "'DM Sans', sans-serif", color: b >= 0 ? "#4ECDC4" : "#FF6B6B", fontWeight: 600 }}>
                      {b >= 0 ? "+" : "-"}£{Math.abs(b).toFixed(2)}
                    </span>
                    <button onClick={() => saveField(`people/${p.id}`, null)} style={removeBtn}>✕</button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* EXPENSES */}
        {tab === "expenses" && (
          <div>
            <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 700 }}>Expenses</h2>
            <p style={{ margin: "0 0 20px", color: "#7a8099", fontSize: 13, fontFamily: "'DM Sans', sans-serif" }}>Split equally · £{perPerson.toFixed(2)} per person</p>
            {people.length === 0 && <Empty>Add group members first</Empty>}
            {people.length > 0 && (
              <div style={{ background: "#1a1f2e", borderRadius: 16, padding: 20, marginBottom: 20 }}>
                <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 700, color: "#4ECDC4" }}>Log New Expense</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <input placeholder="Description (e.g. Dinner)" value={expForm.desc} onChange={(e) => setExpForm({ ...expForm, desc: e.target.value })} style={inputStyle} />
                  <input placeholder="Amount (£)" type="number" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} style={inputStyle} />
                  <select value={expForm.paidBy} onChange={(e) => setExpForm({ ...expForm, paidBy: e.target.value })} style={{ ...inputStyle, color: expForm.paidBy ? "#f0f0f0" : "#7a8099" }}>
                    <option value="">Who paid?</option>
                    {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <button onClick={addExpense} style={{ ...btnStyle, width: "100%", padding: "12px" }}>Add Expense</button>
                </div>
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {expenses.length === 0 && people.length > 0 && <Empty>No expenses yet</Empty>}
              {expenses.map((e) => {
                const payer = personById(e.paidBy);
                return (
                  <div key={e.id} style={{ background: "#1a1f2e", borderRadius: 12, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 10, background: "#252b3b", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>💳</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, marginBottom: 2 }}>{e.desc}</div>
                      <div style={{ fontSize: 12, color: "#7a8099", fontFamily: "'DM Sans', sans-serif" }}>
                        Paid by <span style={{ color: payer?.color || "#4ECDC4" }}>{payer?.name || "Unknown"}</span> · {e.date}
                      </div>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 16, color: "#FFE66D" }}>£{e.amount?.toFixed(2)}</div>
                    <button onClick={() => saveField(`expenses/${e.id}`, null)} style={removeBtn}>✕</button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* BALANCES */}
        {tab === "balances" && (
          <div>
            <h2 style={{ margin: "0 0 20px", fontSize: 20, fontWeight: 700 }}>Who Owes Who</h2>
            {people.length === 0 && <Empty>Add group members first</Empty>}
            {people.length > 0 && expenses.length === 0 && <Empty>No expenses logged yet</Empty>}
            {people.length > 0 && expenses.length > 0 && (
              <>
                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24 }}>
                  {people.map((p) => {
                    const b = balances[p.id] || 0;
                    return (
                      <div key={p.id} style={{ background: "#1a1f2e", borderRadius: 12, padding: "16px", display: "flex", alignItems: "center", gap: 14 }}>
                        <div style={{ width: 38, height: 38, borderRadius: "50%", background: p.color, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, color: "#0f1117" }}>
                          {p.name[0].toUpperCase()}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600 }}>{p.name}</div>
                          <div style={{ fontSize: 13, color: "#7a8099", fontFamily: "'DM Sans', sans-serif" }}>{b >= 0 ? "gets back" : "owes"}</div>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: 18, color: b >= 0 ? "#4ECDC4" : "#FF6B6B" }}>
                          {b >= 0 ? "+" : "-"}£{Math.abs(b).toFixed(2)}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <h3 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700 }}>Settle Up</h3>
                {settlements.length === 0 ? (
                  <div style={{ background: "#1a1f2e", borderRadius: 12, padding: 20, textAlign: "center", color: "#4ECDC4", fontWeight: 600 }}>🎉 All settled up!</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {settlements.map((s, i) => (
                      <div key={i} style={{ background: "#1a1f2e", borderRadius: 12, padding: "14px 16px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <span style={{ fontWeight: 600, color: "#FF6B6B" }}>{s.from}</span>
                        <span style={{ color: "#7a8099", fontSize: 13 }}>pays</span>
                        <span style={{ fontWeight: 600, color: "#4ECDC4" }}>{s.to}</span>
                        <span style={{ marginLeft: "auto", fontWeight: 700, color: "#FFE66D" }}>£{s.amt.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ITINERARY */}
        {tab === "itinerary" && (
          <div>
            <h2 style={{ margin: "0 0 20px", fontSize: 20, fontWeight: 700 }}>Itinerary</h2>
            <div style={{ background: "#1a1f2e", borderRadius: 16, padding: 20, marginBottom: 20 }}>
              <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 700, color: "#4ECDC4" }}>Add Activity</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <input placeholder="Activity title" value={itinForm.title} onChange={(e) => setItinForm({ ...itinForm, title: e.target.value })} style={inputStyle} />
                <div style={{ display: "flex", gap: 10 }}>
                  <input type="date" value={itinForm.date} onChange={(e) => setItinForm({ ...itinForm, date: e.target.value })} style={{ ...inputStyle, flex: 1 }} />
                  <input type="time" value={itinForm.time} onChange={(e) => setItinForm({ ...itinForm, time: e.target.value })} style={{ ...inputStyle, flex: 1 }} />
                </div>
                <input placeholder="Notes (optional)" value={itinForm.notes} onChange={(e) => setItinForm({ ...itinForm, notes: e.target.value })} style={inputStyle} />
                <button onClick={addItin} style={{ ...btnStyle, width: "100%", padding: "12px" }}>Add to Itinerary</button>
              </div>
            </div>
            {itinerary.length === 0 && <Empty>No activities planned yet</Empty>}
            {itinerary.length > 0 && (() => {
              const grouped = {};
              itinerary.forEach((item) => {
                const key = item.date || "No date";
                if (!grouped[key]) grouped[key] = [];
                grouped[key].push(item);
              });
              return Object.entries(grouped).map(([date, items]) => (
                <div key={date} style={{ marginBottom: 24 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#4ECDC4", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 10, fontFamily: "'DM Sans', sans-serif" }}>
                    {date === "No date" ? "📌 No Date Set" : new Date(date + "T00:00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {items.map((item) => (
                      <div key={item.id} style={{ background: "#1a1f2e", borderRadius: 12, padding: "14px 16px", display: "flex", gap: 14, alignItems: "flex-start" }}>
                        <div style={{ background: "#252b3b", borderRadius: 8, padding: "6px 10px", fontSize: 12, fontWeight: 600, color: "#FFE66D", whiteSpace: "nowrap", fontFamily: "'DM Sans', sans-serif" }}>
                          {item.time || "—"}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, marginBottom: 2 }}>{item.title}</div>
                          {item.notes && <div style={{ fontSize: 13, color: "#7a8099", fontFamily: "'DM Sans', sans-serif" }}>{item.notes}</div>}
                        </div>
                        <button onClick={() => saveField(`itinerary/${item.id}`, null)} style={removeBtn}>✕</button>
                      </div>
                    ))}
                  </div>
                </div>
              ));
            })()}
          </div>
        )}
      </div>
    </div>
  );
}

const inputStyle = {
  background: "#252b3b", border: "1px solid #2a3045", borderRadius: 10,
  padding: "12px 14px", color: "#f0f0f0", fontFamily: "'DM Sans', sans-serif",
  fontSize: 14, outline: "none", width: "100%", boxSizing: "border-box",
};
const btnStyle = {
  background: "linear-gradient(135deg, #4ECDC4, #44a8a1)", border: "none", borderRadius: 10,
  padding: "12px 20px", color: "#0f1117", fontFamily: "'Syne', sans-serif",
  fontWeight: 700, fontSize: 14, cursor: "pointer", whiteSpace: "nowrap",
};
const removeBtn = {
  background: "transparent", border: "none", color: "#4a5068",
  cursor: "pointer", fontSize: 14, padding: "4px", lineHeight: 1,
};
function Empty({ children }) {
  return <div style={{ textAlign: "center", padding: "40px 20px", color: "#4a5068", fontFamily: "'DM Sans', sans-serif", fontSize: 14 }}>{children}</div>;
}
