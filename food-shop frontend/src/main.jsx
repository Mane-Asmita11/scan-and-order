import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import Owner from './Owner.jsx'
import Qr from './Qr.jsx'
import Home from './Home.jsx'
import Dashboard from './Dashboard.jsx'
import { Signup, Login } from './Auth.jsx'

const parts = window.location.pathname.split("/").filter(Boolean);

let screen;
if (parts[0] === "shop" && parts[1]) {
  const shop = parts[1];
  if (parts[2] === "owner") {
    screen = <Owner shop={shop} />;
  } else if (parts[2] === "qr") {
    screen = <Qr shop={shop} />;
  } else {
    screen = <App shop={shop} />;
  }
} else if (parts[0] === "signup") {
  screen = <Signup />;
} else if (parts[0] === "login") {
  screen = <Login />;
} else if (parts[0] === "dashboard") {
  screen = <Dashboard />;
} else {
  screen = <Home />;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>{screen}</StrictMode>,
)