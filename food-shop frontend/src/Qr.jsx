import { useEffect, useRef, useState } from "react";
import { applyTheme } from "./theme.js";
import { QRCodeCanvas } from "qrcode.react";
import { API } from "./api.js";

export default function Qr({ shop }) {
  const [info, setInfo] = useState(null);
  const boxRef = useRef(null);

  const shopLink = `${window.location.origin}/shop/${shop}`;
  const host = window.location.hostname;
  const isTemporary = /^(localhost|127\.|192\.168\.|10\.)/.test(host);

  useEffect(() => {
    fetch(`${API}/shops/${shop}`)
      .then((res) => {
        if (!res.ok) throw new Error("not found");
        return res.json();
      })
      .then((data) => {
        setInfo(data);
        document.title = data.name + " QR";
                applyTheme(data.themeColor);
      })
      .catch(() => setInfo(false));
  }, [shop]);

  function downloadQr() {
    const canvas = boxRef.current.querySelector("canvas");
    const link = document.createElement("a");
    link.download = `${shop}-qr.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  if (info === false) {
    return <h1>Shop not found</h1>;
  }
  if (!info) {
    return <h1>Loading...</h1>;
  }

  return (
    <div>
      {isTemporary && (
        <div className="card no-print" style={{ color: "#b91c1c" }}>
          This QR points to {host}, which only works on this computer or your own
          Wi-Fi. Put the site online before printing the QR for real customers.
        </div>
      )}

      <div className="poster">
        <h1>{info.name}</h1>
        {info.tagline && <div className="tagline">{info.tagline}</div>}
        <div className="scan-text">Scan to order</div>
        <div
          ref={boxRef}
          style={{ display: "flex", justifyContent: "center" }}
        >
          <QRCodeCanvas
            value={shopLink}
            size={600}
            includeMargin={true}
            style={{ width: 280, height: 280 }}
          />
        </div>
        <div className="tagline" style={{ wordBreak: "break-all", marginTop: 12 }}>
          {shopLink}
        </div>
      </div>

      <div className="no-print" style={{ textAlign: "center" }}>
        <button onClick={downloadQr}>Download QR image</button>{" "}
        <button onClick={() => window.print()}>Print poster</button>
        <div style={{ marginTop: 12 }}>
          <a href="/dashboard">Back to dashboard</a>
        </div>
      </div>
    </div>
  );
}