import { useEffect, useState } from "react";
import { call, getToken, logout } from "./api.js";
import { applyTheme } from "./theme.js";

const fieldStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  marginBottom: 10,
};

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function ShopSettings({ shop, onSaved }) {
  const [name, setName] = useState(shop.name);
  const [tagline, setTagline] = useState(shop.tagline || "");
  const [themeColor, setThemeColor] = useState(shop.themeColor || "#ea580c");
  const [message, setMessage] = useState("");

  function changeColor(value) {
    setThemeColor(value);
    applyTheme(value);
  }

  async function save() {
    setMessage("");
    try {
      const updated = await call(`/shops/${shop.slug}`, "PUT", {
        name,
        tagline,
        themeColor,
      });
      onSaved(updated);
      setMessage("Saved");
    } catch (e) {
      setMessage(e.message);
    }
  }

  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Shop details</h2>
      <input
        style={fieldStyle}
        placeholder="Shop name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <input
        style={fieldStyle}
        placeholder="Tagline"
        value={tagline}
        onChange={(e) => setTagline(e.target.value)}
      />
      <div style={{ marginBottom: 12 }}>
        Theme colour{" "}
        <input
          type="color"
          value={themeColor}
          onChange={(e) => changeColor(e.target.value)}
          style={{ verticalAlign: "middle", padding: 2, height: 36 }}
        />
      </div>
      <button onClick={save}>Save changes</button>
      {message && <span style={{ marginLeft: 10 }}>{message}</span>}
    </div>
  );
}

export default function Dashboard() {
  const [me, setMe] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [tagline, setTagline] = useState("");

  useEffect(() => {
    if (!getToken()) {
      window.location.href = "/login";
      return;
    }
    call("/me")
      .then((data) => {
        setMe(data);
        if (data.shop) {
          applyTheme(data.shop.themeColor);
        }
      })
      .catch((e) => setError(e.message));
  }, []);

  function changeName(value) {
    setName(value);
    if (!slugEdited) {
      setSlug(slugify(value));
    }
  }

  function changeSlug(value) {
    setSlugEdited(true);
    setSlug(value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
  }

  async function createShop() {
    setError("");
    try {
      const shop = await call("/shops", "POST", { name, slug, tagline });
      setMe({ ...me, shop });
      applyTheme(shop.themeColor);
    } catch (e) {
      setError(e.message);
    }
  }

  function copyLink(link) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(link).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    } else {
      window.prompt("Copy this link", link);
    }
  }

  if (!me) {
    return <h1>{error || "Loading..."}</h1>;
  }

  const shop = me.shop;
  const link = shop ? `${window.location.origin}/shop/${shop.slug}` : "";

  return (
    <div>
      <div className="topbar">
        <h1>Hello, {me.owner.name}</h1>
        <button className="ghost" onClick={logout}>Log out</button>
      </div>

      {!shop && (
        <div>
          <h2>Create your shop</h2>
          <div className="card">
            <input
              style={fieldStyle}
              placeholder="Shop name (e.g. Raju Vadapav)"
              value={name}
              onChange={(e) => changeName(e.target.value)}
            />
            <input
              style={fieldStyle}
              placeholder="Link name (e.g. raju-vadapav)"
              value={slug}
              onChange={(e) => changeSlug(e.target.value)}
            />
            <div className="muted" style={{ marginBottom: 10 }}>
              Your shop link: {window.location.origin}/shop/{slug || "..."}
            </div>
            <input
              style={fieldStyle}
              placeholder="Tagline (e.g. Hot and fresh since 1998)"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
            />
            <button onClick={createShop}>Create shop</button>
            {error && <div style={{ color: "#b91c1c", marginTop: 10 }}>{error}</div>}
          </div>
        </div>
      )}

      {shop && (
        <div>
          <div className="card">
            <h2 style={{ marginTop: 0 }}>{shop.name}</h2>
            {shop.tagline && <div className="muted">{shop.tagline}</div>}
            <div className="linkrow" style={{ marginTop: 12 }}>
              <span style={{ flex: 1 }}>{link}</span>
              <button className="ghost" onClick={() => copyLink(link)}>
                {copied ? "Copied" : "Copy link"}
              </button>
            </div>
          </div>

          <div className="tiles">
            <a className="tile" href={`/shop/${shop.slug}/owner`}>
              <strong>Orders and menu</strong>
              <span>See new orders and edit your items</span>
            </a>
            <a className="tile" href={`/shop/${shop.slug}/qr`}>
              <strong>QR poster</strong>
              <span>Download or print the code for your counter</span>
            </a>
            <a className="tile" href={`/shop/${shop.slug}`}>
              <strong>View my shop</strong>
              <span>See what your customers see</span>
            </a>
          </div>

          <ShopSettings
            shop={shop}
            onSaved={(updated) => setMe({ ...me, shop: updated })}
          />
        </div>
      )}
    </div>
  );
}