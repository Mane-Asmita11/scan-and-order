import { useEffect, useRef, useState } from "react";
import { API, call, getToken, logout } from "./api.js";
import { resizeImage } from "./image.js";

const NEXT = {
  New: { to: "Preparing", label: "Start preparing" },
  Preparing: { to: "Ready", label: "Mark ready" },
  Ready: { to: "Done", label: "Mark collected" },
};
const PREVIOUS = { Preparing: "New", Ready: "Preparing" };
const COLUMNS = [
  { status: "New", title: "New" },
  { status: "Preparing", title: "Preparing" },
  { status: "Ready", title: "Ready to collect" },
];

export default function Owner({ shop }) {
  const [menu, setMenu] = useState([]);
  const [orders, setOrders] = useState([]);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [image, setImage] = useState("");
  const [fileKey, setFileKey] = useState(0);
  const [error, setError] = useState("");
  const [soundOn, setSoundOn] = useState(false);
  const [showDone, setShowDone] = useState(false);

  const audioRef = useRef(null);
  const lastCount = useRef(null);

  // use the full screen width on this page
  useEffect(() => {
    document.body.classList.add("wide");
    return () => document.body.classList.remove("wide");
  }, []);

  // two short beeps (browsers only allow sound after the person clicks a button)
  function beep() {
    const ctx = audioRef.current;
    if (!ctx) return;
    ctx.resume();
    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 880;
      gain.gain.value = 0.2;
      const start = ctx.currentTime + i * 0.5;
      osc.start(start);
      osc.stop(start + 0.3);
    }
  }

  function enableSound() {
    audioRef.current = new (window.AudioContext || window.webkitAudioContext)();
    setSoundOn(true);
    beep();
  }

  async function loadMenu() {
    try {
      const res = await fetch(`${API}/shops/${shop}/menu`);
      setMenu(await res.json());
    } catch (e) {
      console.log("Server not reachable");
    }
  }

  async function loadOrders() {
    try {
      const data = await call(`/shops/${shop}/orders`);
      if (lastCount.current !== null && data.length > lastCount.current) {
        beep();
      }
      lastCount.current = data.length;

      const newOnes = data.filter((o) => o.status === "New").length;
      document.title = newOnes > 0 ? `(${newOnes}) New orders` : "Orders";

      setOrders(data);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    if (!getToken()) {
      window.location.href = "/login";
      return;
    }
    loadMenu();
    loadOrders();
    const timer = setInterval(loadOrders, 3000);
    return () => clearInterval(timer);
  }, [shop]);

  // runs an action, shows any error, then refreshes the list
  async function run(action, after) {
    try {
      await action();
      after();
    } catch (e) {
      alert(e.message);
    }
  }

  function setStatus(order, status) {
    run(() => call(`/orders/${order._id}`, "PUT", { status }), loadOrders);
  }

  async function pickPhoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
      setImage(await resizeImage(file));
    } catch (err) {
      alert(err.message);
    }
  }

  function addItem() {
    if (!name || !price) {
      alert("Please enter a name and price");
      return;
    }
    run(
      () =>
        call(`/shops/${shop}/menu`, "POST", {
          name: name,
          price: Number(price),
          category: category,
          image: image,
        }),
      () => {
        setName("");
        setPrice("");
        setImage("");
        setFileKey(fileKey + 1);
        loadMenu();
      }
    );
  }

  function editPrice(item) {
    const value = window.prompt("New price for " + item.name, item.price);
    if (value === null || value.trim() === "" || isNaN(Number(value))) return;
    run(() => call(`/menu/${item._id}`, "PUT", { price: Number(value) }), loadMenu);
  }

  function removeItem(item) {
    if (!window.confirm(`Delete ${item.name} from the menu?`)) return;
    run(() => call(`/menu/${item._id}`, "DELETE"), loadMenu);
  }

  function renderOrder(order) {
    const counts = {};
    order.items.forEach((item) => {
      counts[item.name] = (counts[item.name] || 0) + 1;
    });
    const next = NEXT[order.status];
    const previous = PREVIOUS[order.status];

    return (
      <div className={order.status === "New" ? "order fresh" : "order"} key={order._id}>
        <div className="head">
          <div className="otoken">Token {order.token}</div>
          <div className="muted">
            {new Date(order.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
        </div>
        <div className="items">
          {Object.entries(counts).map(([itemName, qty]) => (
            <div key={itemName}>
              {qty} × {itemName}
            </div>
          ))}
        </div>
        <strong>₹{order.total}</strong>
        <div className="actions">
          {next && (
            <button className="main" onClick={() => setStatus(order, next.to)}>
              {next.label}
            </button>
          )}
          {previous && (
            <button className="ghost" onClick={() => setStatus(order, previous)}>
              Undo
            </button>
          )}
          {order.status === "Done" && (
            <button className="ghost" onClick={() => setStatus(order, "Ready")}>
              Reopen order
            </button>
          )}
        </div>
      </div>
    );
  }

  if (error === "Not your shop") {
    return (
      <div>
        <h1>Not your shop</h1>
        <a className="btn" href="/dashboard">Go to my dashboard</a>
      </div>
    );
  }

  const categories = [...new Set(menu.map((item) => item.category || "Others"))];
  const oldestFirst = [...orders].reverse();
  const doneOrders = orders.filter((o) => o.status === "Done");

  return (
    <div>
      <div className="topbar">
        <h1>{shop}</h1>
        {soundOn ? (
          <span className="muted">Order sound is on</span>
        ) : (
          <button className="ghost" onClick={enableSound}>Turn on order sound</button>
        )}
        <a className="btn" href="/dashboard">Dashboard</a>
        <button className="ghost" onClick={logout}>Log out</button>
      </div>

      <h2>Orders</h2>
      <div className="board">
        {COLUMNS.map((col) => {
          const list = oldestFirst.filter((o) => o.status === col.status);
          return (
            <div className="column" key={col.status}>
              <h3>
                {col.title} ({list.length})
              </h3>
              {list.length === 0 ? (
                <div className="empty">Nothing here</div>
              ) : (
                list.map(renderOrder)
              )}
            </div>
          );
        })}
      </div>

      {doneOrders.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <button className="ghost" onClick={() => setShowDone(!showDone)}>
            {showDone
              ? "Hide completed orders"
              : `Show completed orders (${doneOrders.length})`}
          </button>
          {showDone && (
            <div className="board" style={{ marginTop: 12 }}>
              {doneOrders.map(renderOrder)}
            </div>
          )}
        </div>
      )}

      <div style={{ maxWidth: 560 }}>
        <h2>Menu</h2>

        <details className="card add-item" open={menu.length === 0}>
          <summary>Add an item</summary>
          <div style={{ marginTop: 12 }}>
            <input
              placeholder="Item name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{ marginBottom: 8, width: "100%", boxSizing: "border-box" }}
            />
            <input
              placeholder="Price"
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              style={{ marginBottom: 8, width: "100%", boxSizing: "border-box" }}
            />
            <input
              placeholder="Category (e.g. Snacks, Drinks)"
              list="categories"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={{ marginBottom: 8, width: "100%", boxSizing: "border-box" }}
            />
            <datalist id="categories">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            <input
              key={fileKey}
              type="file"
              accept="image/*"
              onChange={pickPhoto}
              style={{ marginBottom: 8 }}
            />
            {image && (
              <div style={{ marginBottom: 8 }}>
                <img
                  src={image}
                  alt="preview"
                  style={{ width: 96, height: 96, borderRadius: 10, objectFit: "cover" }}
                />
              </div>
            )}
            <button onClick={addItem}>Add item</button>
          </div>
        </details>

        {menu.length === 0 && <div className="empty">No items yet. Add your first one above.</div>}

        {menu.map((item) => (
          <div className="menu-row" key={item._id}>
            {item.image ? <img src={item.image} alt="" /> : <div className="thumb" />}
            <div className="grow">
              <div style={{ fontWeight: 700 }}>{item.name}</div>
              <div className="muted">{item.category || "Others"}</div>
              <span className="price">₹{item.price}</span>
              <details className="more">
                <summary>Edit</summary>
                <div className="more-actions">
                  <button className="ghost" onClick={() => editPrice(item)}>
                    Change price
                  </button>
                  <button className="ghost" onClick={() => removeItem(item)}>
                    Delete
                  </button>
                </div>
              </details>
            </div>
            <div className="stock">
              <label className="switch">
                <input
                  type="checkbox"
                  checked={!item.soldOut}
                  aria-label={`${item.name} in stock`}
                  onChange={() =>
                    run(
                      () => call(`/menu/${item._id}`, "PUT", { soldOut: !item.soldOut }),
                      loadMenu
                    )
                  }
                />
                <span className="slider" />
              </label>
              <div className="muted">{item.soldOut ? "Sold out" : "In stock"}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}