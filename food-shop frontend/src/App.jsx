import { useEffect, useState } from "react";
import { API } from "./api.js";
import { applyTheme } from "./theme.js";

const STEPS = ["New", "Preparing", "Ready", "Done"];
const STATUS_TEXT = {
  New: "Order received. Waiting for the shop to start.",
  Preparing: "Your order is being prepared.",
  Ready: "Your order is ready. Please collect it!",
  Done: "Collected. Thank you!",
};

function Item({ item, qty, onAdd, onRemove }) {
  return (
    <div className={item.soldOut ? "item soldout" : "item"}>
      {item.image ? (
        <img className="photo" src={item.image} alt={item.name} />
      ) : (
        <div className="noimg">🍽️</div>
      )}
      <div className="body">
        <div className="name">{item.name}</div>
        <div className="row">
          <span className="price">₹{item.price}</span>
          {item.soldOut ? (
            <span className="tag">Sold out</span>
          ) : qty === 0 ? (
            <button className="add" onClick={onAdd} aria-label={`Add ${item.name}`}>
              +
            </button>
          ) : (
            <div className="stepper">
              <button onClick={onRemove} aria-label={`Remove one ${item.name}`}>
                −
              </button>
              <span>{qty}</span>
              <button onClick={onAdd} aria-label={`Add one more ${item.name}`}>
                +
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App({ shop }) {
  const [info, setInfo] = useState(null);
  const [failed, setFailed] = useState(false);
  const [menu, setMenu] = useState([]);
  const [cart, setCart] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [myOrder, setMyOrder] = useState(null);
  const [open, setOpen] = useState(false);

  const orderKey = `order:${shop}`;
  const orderId = myOrder ? myOrder.id : null;

  useEffect(() => {
    fetch(`${API}/shops/${shop}`)
      .then((res) => {
        if (!res.ok) throw new Error("not found");
        return res.json();
      })
      .then((data) => {
        setInfo(data);
        document.title = data.name;
        applyTheme(data.themeColor);
      })
      .catch(() => setFailed(true));

    fetch(`${API}/shops/${shop}/menu`)
      .then((res) => res.json())
      .then((data) => setMenu(data))
      .catch(() => {});

    // bring back the customer's last order after a refresh
    const saved = localStorage.getItem(orderKey);
    if (saved) {
      setMyOrder({ ...JSON.parse(saved), status: "New" });
    }
  }, [shop]);

  // keep checking the order's progress
  useEffect(() => {
    if (!orderId) return;

    function check() {
      fetch(`${API}/orders/${orderId}/status`)
        .then((res) => {
          if (!res.ok) throw new Error("gone");
          return res.json();
        })
        .then((data) =>
          setMyOrder((old) => (old ? { ...old, status: data.status } : old))
        )
        .catch(() => {});
    }

    check();
    const timer = setInterval(check, 4000);
    return () => clearInterval(timer);
  }, [orderId]);

  // whenever the cart changes, ask the server what goes well with it
  useEffect(() => {
    const names = [...new Set(cart.map((item) => item.name))];
    if (names.length === 0) {
      setSuggestions([]);
      return;
    }
    fetch(
      `${API}/shops/${shop}/suggestions?names=${encodeURIComponent(names.join(","))}`
    )
      .then((res) => res.json())
      .then((data) => setSuggestions(data))
      .catch(() => setSuggestions([]));
  }, [cart, shop]);

  function qtyOf(item) {
    return cart.filter((c) => c._id === item._id).length;
  }

  function addToCart(item) {
    setCart([...cart, item]);
  }

  function removeFromCart(item) {
    const index = cart.findIndex((c) => c._id === item._id);
    if (index === -1) return;
    setCart(cart.filter((_, i) => i !== index));
  }

  function hideOrder() {
    localStorage.removeItem(orderKey);
    setMyOrder(null);
  }

  const total = cart.reduce((sum, item) => sum + item.price, 0);

  async function placeOrder() {
    if (cart.length === 0) return;
    try {
      // send only what the order needs (not the photos)
      const items = cart.map((c) => ({ _id: c._id, name: c.name, price: c.price }));
      const response = await fetch(`${API}/shops/${shop}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: items, total: total }),
      });
      const data = await response.json();
      if (!response.ok) {
        alert(data.error || "Could not place the order");
        return;
      }
      localStorage.setItem(orderKey, JSON.stringify({ id: data.id, token: data.token }));
      setMyOrder({ id: data.id, token: data.token, status: "New" });
      setCart([]);
      setOpen(false);
      window.scrollTo(0, 0);
    } catch (error) {
      alert("Could not reach the server. Check your connection and try again.");
    }
  }

  if (failed) {
    return <h1>We could not open this shop</h1>;
  }
  if (!info) {
    return <h1>Loading...</h1>;
  }

  const categories = [...new Set(menu.map((item) => item.category || "Others"))];
  const cartLines = menu.filter((item) => qtyOf(item) > 0);
  const stepIndex = myOrder ? STEPS.indexOf(myOrder.status) : -1;

  return (
    <div>
      <header className="hero">
        <h1>{info.name}</h1>
        {info.tagline && <div className="tagline">{info.tagline}</div>}
      </header>

      {myOrder && (
        <div className="token">
          <div className="muted">Your token</div>
          <div className="num">{myOrder.token}</div>
          <div>{STATUS_TEXT[myOrder.status] || myOrder.status}</div>
          <div className="progress">
            {STEPS.map((step, i) => (
              <div key={step} className={i <= stepIndex ? "on" : ""} />
            ))}
          </div>
          <button className="ghost" onClick={hideOrder}>
            {myOrder.status === "Done" ? "Close" : "Hide"}
          </button>
        </div>
      )}

      {categories.length > 1 && (
        <div className="chips">
          {categories.map((category, i) => (
            <button
              key={category}
              className="chip"
              onClick={() =>
                document.getElementById(`cat-${i}`).scrollIntoView({ block: "start" })
              }
            >
              {category}
            </button>
          ))}
        </div>
      )}

      {menu.length === 0 && <div className="tagline">No items yet.</div>}

      {categories.map((category, i) => (
        <section key={category} id={`cat-${i}`} className="section">
          <h2>{category}</h2>
          <div className="grid">
            {menu
              .filter((item) => (item.category || "Others") === category)
              .map((item) => (
                <Item
                  key={item._id}
                  item={item}
                  qty={qtyOf(item)}
                  onAdd={() => addToCart(item)}
                  onRemove={() => removeFromCart(item)}
                />
              ))}
          </div>
        </section>
      ))}

            {cart.length > 0 && (
        <div className="cartbar">
          {suggestions.length > 0 && (
            <div className="suggest">
              <span className="small">Goes well with it</span>
              {suggestions.map((item) => (
                <button
                  key={item._id}
                  className="sug"
                  onClick={() => addToCart(item)}
                >
                  + {item.name} ₹{item.price}
                </button>
              ))}
            </div>
          )}
          <div className="inner">
            <div>
              <div className="small">
                {cart.length} {cart.length === 1 ? "item" : "items"}
              </div>
              <div className="price">₹{total}</div>
            </div>
            <button onClick={() => setOpen(true)}>View cart</button>
          </div>
        </div>
      )}

      {open && (
        <div className="overlay" onClick={() => setOpen(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>Your order</h2>

            {cartLines.length === 0 && (
              <div className="tagline">Your cart is empty.</div>
            )}

            {cartLines.map((item) => (
              <div className="line" key={item._id}>
                {item.image ? (
                  <img src={item.image} alt="" />
                ) : (
                  <div className="thumb" />
                )}
                <div className="grow">
                  <div style={{ fontWeight: 700 }}>{item.name}</div>
                  <div className="muted">₹{item.price} each</div>
                </div>
                <div className="stepper">
                  <button onClick={() => removeFromCart(item)} aria-label={`Remove one ${item.name}`}>
                    −
                  </button>
                  <span>{qtyOf(item)}</span>
                  <button onClick={() => addToCart(item)} aria-label={`Add one more ${item.name}`}>
                    +
                  </button>
                </div>
                <div className="price" style={{ minWidth: 56, textAlign: "right" }}>
                  ₹{item.price * qtyOf(item)}
                </div>
              </div>
            ))}

            

            <div className="totalrow">
              <span>Total</span>
              <span className="price">₹{total}</span>
            </div>
            <button className="wide" onClick={placeOrder} disabled={cart.length === 0}>
              Place order
            </button>
            <button className="ghost wide" onClick={() => setOpen(false)}>
              Keep browsing
            </button>
          </div>
        </div>
      )}
    </div>
  );
}