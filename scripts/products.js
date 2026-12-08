/* qorvena — product catalogue
   Naya product add karna ho to bas yahan ek entry add kar do (image images/ folder me rakho).
   Prices rupees me (number). `mrp` = cut price (optional). */
window.QORVENA_PRODUCTS = [
  { id: 'noor-arc-floor-lamp', name: 'Noor Arc Floor Lamp', price: 6499, mrp: 8999, cat: 'floor', rooms: ['living', 'study'], img: 'noor.webp', tag: 'Matte black · Ivory dome', badge: 'Best seller',
    desc: 'An elegant arc silhouette that reaches over a sofa or reading chair and puts the light exactly where you need it. The ivory dome keeps the glow soft and easy on the eyes.' },
  { id: 'zoya-glass-globe-lamp', name: 'Zoya Glass Globe Lamp', price: 2999, mrp: 3999, cat: 'table', rooms: ['bedroom', 'living'], img: 'zoya.webp', tag: 'Amber glass · Brushed brass', badge: 'Best seller',
    desc: 'A sculptural amber glass globe on a brushed brass base. Switch it on and the filament bulb throws a gentle, honey-coloured glow across the room.' },
  { id: 'aurelia-brass-table-lamp', name: 'Aurelia Brass Table Lamp', price: 3499, mrp: 4999, cat: 'table', rooms: ['bedroom', 'living', 'study'], img: 'aurelia.webp', tag: 'Brass · Linen shade', badge: 'Best seller',
    desc: 'A warm brass accent for bedside tables, consoles and reading corners. The linen shade diffuses the light into a calm, welcoming pool.' },
  { id: 'sunbeam-floor-lamp', name: 'Sunbeam Floor Lamp', price: 4299, mrp: 5999, cat: 'floor', rooms: ['living', 'bedroom'], img: 'sunbeam.webp', tag: 'Mustard · Textured fabric', badge: 'Best seller',
    desc: 'A slim cylinder of textured mustard fabric that glows like a sunbeam. A graceful way to bring a soft statement to a living room corner.' },
  { id: 'serene-pleated-table-lamp', name: 'Serene Pleated Table Lamp', price: 2799, mrp: 3999, cat: 'table', rooms: ['bedroom', 'study'], img: 'serene.webp', tag: 'Ivory · Matte black base', badge: 'Best seller',
    desc: 'A softly pleated ivory shade on a slim matte black base. Calm, tactile and quietly sculptural — made for slow evenings.' },
  { id: 'meher-ceramic-table-lamp', name: 'Meher Ceramic Table Lamp', price: 2499, mrp: 3299, cat: 'table', rooms: ['bedroom', 'dining', 'study'], img: 'meher.webp', tag: 'Sage ceramic · Linen shade', badge: 'Best seller',
    desc: 'A sage ceramic base with a warm, welcoming presence, topped with a natural linen shade. Sits happily on a console, desk or bedside.' },
  { id: 'diya-mushroom-lamp', name: 'Diya Mushroom Lamp', price: 1999, mrp: 2799, cat: 'table', rooms: ['bedroom', 'study'], img: 'diya.webp', tag: 'Terracotta · Matte finish', badge: 'New',
    desc: 'A playful, modern mushroom profile in a matte terracotta finish — a little everyday magic for desks and bedside tables.' },
  { id: 'tara-tripod-floor-lamp', name: 'Tara Tripod Floor Lamp', price: 5499, cat: 'floor', rooms: ['living', 'dining'], img: 'tara.webp', tag: 'Wood tripod · Linen shade', badge: '',
    desc: 'A tripod floor lamp with a light, airy stance. It gives an empty corner a purpose and a gentle, layered glow.' },
  { id: 'kiran-rattan-pendant', name: 'Kiran Rattan Pendant', price: 1899, cat: 'pendant', rooms: ['dining', 'living'], img: 'kiran.webp', tag: 'Woven rattan', badge: '',
    desc: 'Hand-woven rattan that throws warm, patterned light overhead. Hang one above a dining table or a group of three over a counter.' },
  { id: 'ira-brass-wall-light', name: 'Ira Brass Wall Light', price: 1599, cat: 'wall', rooms: ['bedroom', 'living'], img: 'ira.webp', tag: 'Brass · Opal glass globe', badge: '',
    desc: 'A brass wall light with an opal glass globe and a lot of character. Perfect for framing a bed, a mirror or a hallway with a soft accent.' },
  { id: 'zoya-emerald-globe-lamp', name: 'Zoya Emerald Glass Globe', price: 3199, cat: 'table', rooms: ['bedroom', 'living'], img: 'zoya-emerald.webp', tag: 'Emerald glass · Brushed brass', badge: 'New colour',
    desc: 'The Zoya globe in a deep emerald glass. A jewel-toned accent that adds colour without shouting.' },
  { id: 'diya-sage-mushroom-lamp', name: 'Diya Sage Mushroom Lamp', price: 2099, cat: 'table', rooms: ['bedroom', 'study'], img: 'diya-sage.webp', tag: 'Sage green · Matte finish', badge: 'New colour',
    desc: 'The playful Diya mushroom in a calming sage green. Soft on the eyes and easy to place anywhere.' },
  { id: 'sunbeam-rose-floor-lamp', name: 'Sunbeam Rose Floor Lamp', price: 4499, cat: 'floor', rooms: ['living', 'bedroom'], img: 'sunbeam-rose.webp', tag: 'Dusty rose · Textured fabric', badge: 'New colour',
    desc: 'Our Sunbeam cylinder in a warm dusty rose. A soft, romantic glow for bedrooms and reading corners.' },
  { id: 'kiran-smoke-rattan-pendant', name: 'Kiran Smoke Rattan Pendant', price: 1999, cat: 'pendant', rooms: ['dining', 'living'], img: 'kiran-smoke.webp', tag: 'Smoke-blue woven rattan', badge: 'New colour',
    desc: 'The woven Kiran pendant in a cool smoke-blue wash — a quiet, contemporary take on rattan.' }
];

window.QORVENA_CONFIG = {
  whatsapp: '918130976147',          // orders yahin aate hain
  upiId: '',                         // apna UPI ID daalo (jaise name@okhdfcbank) — tab UPI QR/app-pay chalega
  razorpayKey: '',                   // Razorpay key_id daalo to card/netbanking/UPI real payment chalega
  freeShippingAbove: 0,
  shippingFee: 0
};
