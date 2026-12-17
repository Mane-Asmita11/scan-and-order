# QR Ordering App

A web app that lets small food sellers put their menu online and take orders through a QR code. A shop owner signs up, creates a shop, adds items with photos and prices, and prints a QR poster. Customers scan it, order from their own phones, and follow their order with a token number. No app to install.

**Live demo:** _add your link here after deploying_

![Customer menu page](screenshots/customer-menu.png)
![Owner order board](screenshots/owner-orders.png)

## Features

**For shop owners**

- Sign up and log in with email and password
- Create a shop with a name, a link name, a tagline and a theme colour
- Add menu items with a price, a category and a photo; change prices; mark items sold out with one switch
- Live order board with New, Preparing and Ready columns, a sound alert for new orders, and a hidden list of completed orders
- QR poster for the shop, with a PNG download and a print-friendly layout
- Each owner can only see and change their own shop

**For customers**

- Open a shop by scanning its QR code (`/shop/<link-name>`), no login needed
- Photo-first menu grouped by category, quantity buttons and a bottom cart bar
- Order token with a live progress bar (received, preparing, ready, collected)
- "Goes well with it" suggestions based on what other customers ordered together

## Tech stack

| Part | Tools |
| --- | --- |
| Frontend | React, Vite, plain CSS, qrcode.react |
| Backend | Node.js, Express |
| Database | MongoDB Atlas with Mongoose |
| Auth | JSON Web Tokens, bcryptjs |

## How the suggestions work

When items are in the cart, the server looks through the shop's past orders that contain any of them and counts which other items appear in those orders. The most frequent in-stock items are suggested. This is a simple form of association-rule mining (market basket analysis). It needs real order history to give useful results.

## Project structure

```
food-server/      Express API (server.js)
food-shop/        React app
  src/
    App.jsx       customer page
    Owner.jsx     order board and menu management
    Dashboard.jsx owner dashboard and shop settings
    Qr.jsx        QR poster
    Home.jsx, Auth.jsx, api.js, theme.js, image.js, index.css
```

## Run it locally

You need Node.js and a MongoDB Atlas database (the free tier is enough).

**1. Backend**

```
cd food-server
npm install
```

Create a file named `.env` in `food-server`:

```
MONGO_URL=your-mongodb-connection-string
JWT_SECRET=any-long-random-text
```

Start it:

```
node server.js
```

It runs on port 5000. You should see "MongoDB connected".

**2. Frontend**

```
cd food-shop
npm install
npm run dev -- --host
```

Open the Local link it prints. To try the QR code from your phone, open the Network link on your laptop (for example `http://192.168.0.103:5173/dashboard`) so the QR contains an address your phone can reach, and keep both devices on the same Wi-Fi.

To point the frontend at a deployed backend, set `VITE_API_URL` to the backend's address.

## API overview

| Method | Route | Who |
| --- | --- | --- |
| POST | `/auth/signup`, `/auth/login` | anyone |
| GET | `/me` | owner |
| POST, PUT | `/shops`, `/shops/:shop` | owner |
| GET | `/shops/:shop`, `/shops/:shop/menu`, `/shops/:shop/suggestions` | anyone |
| POST, PUT, DELETE | `/shops/:shop/menu`, `/menu/:id` | owner of that shop |
| POST | `/shops/:shop/orders` | customer |
| GET | `/shops/:shop/orders`, PUT `/orders/:id` | owner of that shop |
| GET | `/orders/:id/status` | customer |

## Known limitations

- No "forgot password" and no email verification yet
- No online payments; customers pay at the counter
- Photos are resized in the browser and stored in the database, which is fine for small menus but would move to an image storage service at scale
- Orders refresh by checking the server every few seconds instead of live push messages
- On free hosting tiers the backend can take a while to wake up after being idle

## Ideas for next steps

- Forgot-password emails
- Online payments (UPI)
- Daily sales summary for owners
- Marathi and Hindi menus
- Live updates with WebSockets

## Author

Built by Asmita Mane as a personal project to practise the MERN stack.
