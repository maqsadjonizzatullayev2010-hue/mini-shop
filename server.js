const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const app = express();
const PORT = process.env.PORT || 3000;
const DB = path.join(__dirname, 'data.json'); // demo ma’lumotlari, public ichida emas

const U = id => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=75`;
const products = [
  [1,'Erkaklar qishki puxovigi','kiyim',649000,790000,4.8,12,['1769689387719-f11faac08cbe','1769689388217-c3c8fec7099d','1769689387681-42b8a41fa2de'],'Yengil va issiq, kundalik kiyish uchun qora puxovik.',['O‘lcham: M–XXL','Kapyushon va yon cho‘ntaklar']],
  [2,'Ayollar qishki kurtkasi','kiyim',589000,0,4.7,8,['1614079290101-0c2181ac8ea3','1636529109797-0749811c4916','1678884399113-0a2b079a31f5'],'Qorli kunlar uchun qulay va zamonaviy kurtka.',['O‘lcham: S–XL','Shamoldan himoya']],
  [3,'Shahar kolleksiyasi puxovigi','kiyim',520000,650000,4.5,4,['1706765779494-2705542ebe74','1706765779533-6c0210fab380','1771605884393-056bd7a70a12'],'Har kuni kiyish uchun universal model.',['O‘lcham: M–XL','Bir necha rangda']],
  [4,'Po‘lat termos 1 l','uy',189000,230000,4.9,25,['1650211578742-5f601b39b2cc','1767525804740-e141f0be2614','1486381950565-e3ada9f1a370'],'Choyni uzoq vaqt issiq saqlaydi.',['Hajm: 1 litr','Zanglamas po‘lat']],
  [5,'Termokrujka 450 ml','uy',99000,0,4.6,30,['1777500301273-b73640dc490e','1711891391276-e0ad71a0ca0a','1629920666764-8f202e0a9597'],'Yo‘lda va ishda issiq ichimlik uchun.',['Hajm: 450 ml','Qopqoqli']],
  [6,'Simsiz quloqchin','elektronika',459000,540000,4.7,10,['1552585140-bdeefd6b9d6a','1578517581165-61ec5ab27a19','1622473776277-c57c423daf63'],'Tiniq ovozli, qulay simsiz quloqchin.',['Bluetooth','Buklanadigan korpus']],
  [7,'Aqlli soat','elektronika',799000,950000,4.6,6,['1553545204-4f7d339aa06a','1722153105551-cfea928e80de','1680113727062-8a118574b782'],'Qadam va bildirishnomalarni kuzatuvchi soat.',['Sensorli ekran','Telefonga ulanadi']],
  [8,'Katta quloqchin Studio','elektronika',690000,0,4.8,0,['1583373351761-fa9e3a19c99d','1596628319258-c6f3f387a1ed','1715645970186-7a9d6d816b49'],'Quloqni to‘liq yopadigan yumshoq yostiqchali model.',['Simsiz','Yumshoq yostiqcha']]
].map(([id,name,category,price,oldPrice,rating,stock,imgs,description,specs]) =>
  ({ id,name,category,price,oldPrice,rating,stock,images:imgs.map(U),description,specs }));

let db = { users: [], orders: [] };
if (fs.existsSync(DB)) db = JSON.parse(fs.readFileSync(DB, 'utf8'));
const save = () => fs.writeFileSync(DB, JSON.stringify(db, null, 2));
// Buyurtmalardan keyingi qoldiqni tiklash
db.orders.forEach(o => o.items.forEach(i => { const p = products.find(x => x.id === i.id); if (p) p.stock = Math.max(0, p.stock - i.qty); }));

const text = v => (typeof v === 'string' ? v.trim().slice(0, 200) : '');
const phoneOf = v => { const d = text(v).replace(/\D/g, ''); return /^998\d{9}$/.test(d) ? '+' + d : null; };
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
const fail = (res, msg, code = 400) => res.status(code).json({ error: msg });

app.use(cors());
app.use(express.json({ limit: '50kb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/products', (req, res) => res.json(products));

app.post('/api/register', (req, res) => {
  const b = req.body || {}, name = text(b.name), phone = phoneOf(b.phone), pw = text(b.password);
  if (name.length < 2 || !phone || pw.length < 6) return fail(res, 'Ism, telefon yoki parol noto‘g‘ri.');
  if (db.users.some(u => u.phone === phone)) return fail(res, 'Bu raqam ro‘yxatdan o‘tgan.', 409);
  const salt = crypto.randomBytes(16).toString('hex');
  db.users.push({ name, phone, salt, hash: hash(pw, salt) });
  save();
  res.status(201).json({ name, phone });
});

app.post('/api/login', (req, res) => {
  const b = req.body || {}, phone = phoneOf(b.phone);
  const u = db.users.find(x => x.phone === phone);
  if (!u || hash(text(b.password), u.salt) !== u.hash) return fail(res, 'Telefon yoki parol noto‘g‘ri.', 401);
  res.json({ name: u.name, phone: u.phone });
});

app.post('/api/orders', (req, res) => {
  const b = req.body || {}, name = text(b.name), phone = phoneOf(b.phone), address = text(b.address);
  if (name.length < 2 || !phone || address.length < 5) return fail(res, 'Ism, telefon va to‘liq manzilni kiriting.');
  if (!Array.isArray(b.items) || !b.items.length) return fail(res, 'Savat bo‘sh.');
  const seen = new Set(), items = [];
  for (const i of b.items) {
    const p = products.find(x => x.id === i?.id);
    if (!p || seen.has(p.id) || !Number.isInteger(i.qty) || i.qty < 1) return fail(res, 'Savatda xatolik bor.');
    if (i.qty > p.stock) return fail(res, `${p.name}: omborda ${p.stock} dona qoldi.`, 409);
    seen.add(p.id);
    items.push({ id: p.id, name: p.name, qty: i.qty, price: p.price });
  }
  // Narx faqat serverda hisoblanadi
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const order = { number: 1001 + db.orders.length, name, phone, address, items, total, createdAt: new Date().toISOString() };
  db.orders.push(order);
  items.forEach(i => { products.find(p => p.id === i.id).stock -= i.qty; });
  save();
  res.status(201).json({ number: order.number, total });
});

app.listen(PORT, () => console.log(`Qishki Do'kon: http://localhost:${PORT}`));
