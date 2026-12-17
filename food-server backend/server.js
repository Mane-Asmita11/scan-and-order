require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

mongoose
  .connect(process.env.MONGO_URL)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log("MongoDB error:", err.message));

const Owner = mongoose.model(
  "Owner",
  new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    passwordHash: String,
  })
);

const Shop = mongoose.model(
  "Shop",
  new mongoose.Schema({
    slug: { type: String, unique: true },
    name: String,
    tagline: String,
    themeColor: { type: String, default: "#ea580c" },
    owner: String,
  })
);

const MenuItem = mongoose.model(
  "MenuItem",
  new mongoose.Schema({
    shop: String,
    name: String,
    price: Number,
    category: { type: String, default: "Others" },
    image: String,
    soldOut: { type: Boolean, default: false },
  })
);

const Order = mongoose.model(
  "Order",
  new mongoose.Schema({
    shop: String,
    token: Number,
    items: Array,
    total: Number,
    status: { type: String, default: "New" },
    createdAt: { type: Date, default: Date.now },
  })
);

const STATUSES = ["New", "Preparing", "Ready", "Done"];

function makeToken(ownerId) {
  return jwt.sign({ ownerId: String(ownerId) }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

// the bouncer: checks the login pass, finds the owner and their shop
async function auth(req, res, next) {
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  try {
    const data = jwt.verify(token, process.env.JWT_SECRET);
    req.ownerId = data.ownerId;
    req.myShop = await Shop.findOne({ owner: data.ownerId });
    next();
  } catch (e) {
    res.status(401).json({ error: "Please log in" });
  }
}

// the second bouncer: the shop in the URL must be the owner's own shop
function ownsShop(req, res, next) {
  if (!req.myShop || (req.params.shop && req.params.shop !== req.myShop.slug)) {
    return res.status(403).json({ error: "Not your shop" });
  }
  next();
}

// ---- accounts ----
app.post("/auth/signup", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: "Please fill in all fields" });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: "Please enter a valid email" });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters" });
  }
  const cleanEmail = email.trim().toLowerCase();
  const existing = await Owner.findOne({ email: cleanEmail });
  if (existing) {
    return res.status(400).json({ error: "An account with this email already exists" });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const owner = await Owner.create({
    name: name.trim(),
    email: cleanEmail,
    passwordHash,
  });
  res.json({ token: makeToken(owner._id) });
});

app.post("/auth/login", async (req, res) => {
  const email = (req.body.email || "").trim().toLowerCase();
  const owner = await Owner.findOne({ email });
  const ok = owner && (await bcrypt.compare(req.body.password || "", owner.passwordHash));
  if (!ok) {
    return res.status(401).json({ error: "Wrong email or password" });
  }
  res.json({ token: makeToken(owner._id) });
});

app.get("/me", auth, async (req, res) => {
  const owner = await Owner.findById(req.ownerId);
  if (!owner) {
    return res.status(401).json({ error: "Please log in" });
  }
  res.json({ owner: { name: owner.name, email: owner.email }, shop: req.myShop });
});

// ---- shops ----
app.post("/shops", auth, async (req, res) => {
  if (req.myShop) {
    return res.status(400).json({ error: "You already have a shop" });
  }
  const name = (req.body.name || "").trim();
  const slug = (req.body.slug || "").trim().toLowerCase();
  const tagline = (req.body.tagline || "").trim();

  if (!name) {
    return res.status(400).json({ error: "Please enter a shop name" });
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length < 3 || slug.length > 30) {
    return res.status(400).json({
      error: "Link name must be 3 to 30 characters: small letters, numbers and single hyphens",
    });
  }
  if (await Shop.findOne({ slug })) {
    return res.status(400).json({ error: "That link name is already taken" });
  }
  const shop = await Shop.create({ slug, name, tagline, owner: req.ownerId });
  res.json(shop);
});

app.get("/shops/:shop", async (req, res) => {
  const shop = await Shop.findOne({ slug: req.params.shop });
  if (!shop) {
    return res.status(404).json({ error: "Shop not found" });
  }
  res.json({
    slug: shop.slug,
    name: shop.name,
    tagline: shop.tagline,
    themeColor: shop.themeColor,
  });
});

app.put("/shops/:shop", auth, ownsShop, async (req, res) => {
  const name = (req.body.name || "").trim();
  if (!name) {
    return res.status(400).json({ error: "Please enter a shop name" });
  }
  const colorOk = /^#[0-9a-fA-F]{6}$/.test(req.body.themeColor || "");
  req.myShop.name = name;
  req.myShop.tagline = (req.body.tagline || "").trim();
  if (colorOk) {
    req.myShop.themeColor = req.body.themeColor;
  }
  await req.myShop.save();
  res.json(req.myShop);
});

// ---- menu ----
function cleanImage(image) {
  const ok =
    typeof image === "string" &&
    image.startsWith("data:image/") &&
    image.length < 400000;
  return ok ? image : "";
}

app.get("/shops/:shop/menu", async (req, res) => {
  res.json(await MenuItem.find({ shop: req.params.shop }));
});

app.post("/shops/:shop/menu", auth, ownsShop, async (req, res) => {
  if (!req.body.name || !(Number(req.body.price) >= 0)) {
    return res.status(400).json({ error: "Please enter a name and price" });
  }
  const item = await MenuItem.create({
    shop: req.params.shop,
    name: req.body.name.trim(),
    price: Number(req.body.price),
    category: (req.body.category || "").trim() || "Others",
    image: cleanImage(req.body.image),
  });
  res.json(item);
});

app.put("/menu/:id", auth, ownsShop, async (req, res) => {
  const changes = {};
  if (typeof req.body.soldOut === "boolean") {
    changes.soldOut = req.body.soldOut;
  }
  if (req.body.price !== undefined && Number(req.body.price) >= 0) {
    changes.price = Number(req.body.price);
  }
  const item = await MenuItem.findOneAndUpdate(
    { _id: req.params.id, shop: req.myShop.slug },
    changes,
    { new: true }
  );
  res.json(item);
});

app.delete("/menu/:id", auth, ownsShop, async (req, res) => {
  await MenuItem.findOneAndDelete({ _id: req.params.id, shop: req.myShop.slug });
  res.json({ ok: true });
});

// ---- orders ----
app.get("/shops/:shop/orders", auth, ownsShop, async (req, res) => {
  res.json(await Order.find({ shop: req.params.shop }).sort({ createdAt: -1 }));
});

app.post("/shops/:shop/orders", async (req, res) => {
  const shop = await Shop.findOne({ slug: req.params.shop });
  if (!shop) {
    return res.status(404).json({ error: "Shop not found" });
  }
  if (!Array.isArray(req.body.items) || req.body.items.length === 0) {
    return res.status(400).json({ error: "No items" });
  }
  const count = await Order.countDocuments({ shop: req.params.shop });
  const order = await Order.create({
    shop: req.params.shop,
    token: count + 1,
    items: req.body.items,
    total: req.body.total,
  });
    res.json({ token: order.token, id: order._id });
});

app.put("/orders/:id", auth, ownsShop, async (req, res) => {
  if (!STATUSES.includes(req.body.status)) {
    return res.status(400).json({ error: "Bad status" });
  }
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, shop: req.myShop.slug },
    { status: req.body.status },
    { new: true }
  );
  res.json(order);
});

// the customer checks their order's progress (the id is a long random code)
app.get("/orders/:id/status", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ error: "Order not found" });
  }
  const order = await Order.findById(req.params.id);
  if (!order) {
    return res.status(404).json({ error: "Order not found" });
  }
  res.json({ token: order.token, status: order.status });
});

// ---- suggestions: "people also order" ----
app.get("/shops/:shop/suggestions", async (req, res) => {
  const inCart = (req.query.names || "").split(",").filter(Boolean);
  if (inCart.length === 0) {
    return res.json([]);
  }

  const orders = await Order.find({ shop: req.params.shop });

  const counts = {};
  for (const order of orders) {
    const names = [...new Set(order.items.map((i) => i.name))];
    const shareAnItem = names.some((n) => inCart.includes(n));
    if (!shareAnItem) continue;

    for (const n of names) {
      if (!inCart.includes(n)) {
        counts[n] = (counts[n] || 0) + 1;
      }
    }
  }

  const menu = await MenuItem.find({ shop: req.params.shop, soldOut: false });
  const suggestions = menu
    .filter((m) => counts[m.name])
    .sort((a, b) => counts[b.name] - counts[a.name])
    .slice(0, 3);

  res.json(suggestions);
});

app.listen(process.env.PORT || 5000, () => console.log("Server running"));