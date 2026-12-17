import { QRCodeSVG } from "qrcode.react";
import { getToken } from "./api.js";

export default function Home() {
  const loggedIn = !!getToken();

  return (
    <div className="home">
      <h1>Put your menu on a QR code</h1>
      <div className="lead">
        Add your items and photos, print your QR code, and customers order from
        their own phones. No app to install.
      </div>

      <div>
        {loggedIn ? (
          <a className="btn" href="/dashboard">Go to my dashboard</a>
        ) : (
          <>
            <a className="btn" href="/signup">Create your shop</a>
            <a className="btn" style={{ background: "white", color: "var(--ink)", border: "1px solid var(--line)" }} href="/login">
              Log in
            </a>
          </>
        )}
      </div>

      <div className="poster small">
        <h1>Raju Vadapav</h1>
        <div className="tagline">Hot and fresh since 1998</div>
        <div className="scan-text">Scan to order</div>
        <QRCodeSVG value={window.location.origin} size={160} />
      </div>

      <h2>How it works</h2>
      <ol className="steps">
        <li>
          <span className="n">1</span>
          <div>
            <strong>Create your account and shop</strong>
            <div className="muted">Pick a name and a link for your shop.</div>
          </div>
        </li>
        <li>
          <span className="n">2</span>
          <div>
            <strong>Add your menu</strong>
            <div className="muted">
              Photos, prices and categories. Mark an item sold out in one tap.
            </div>
          </div>
        </li>
        <li>
          <span className="n">3</span>
          <div>
            <strong>Print the QR poster</strong>
            <div className="muted">
              Stick it on your counter. Customers scan, order and get a token.
            </div>
          </div>
        </li>
      </ol>
    </div>
  );
}