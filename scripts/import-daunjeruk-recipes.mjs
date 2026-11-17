import { randomUUID } from 'node:crypto';
import { createDatabase } from '../packages/database/dist/index.js';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required');

function automaticSku(label) {
  const prefix = label
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 18)
    .toUpperCase();
  return `${prefix || 'ITEM'}-${randomUUID().replaceAll('-', '').slice(0, 6).toUpperCase()}`;
}

const daunJerukRecipes = [
  // 1. Nasi Daun Jeruk Bakar Rujak
  {
    category: 'DAUN JERUK',
    productName: 'Nasi Daun Jeruk Bakar Rujak',
    matchNames: ['Nasi Daun Jeruk Bakar Rujak', 'Daun Jeruk Bakar Rujak'],
    defaultPrice: 35000.0,
    items: [
      { ingredientName: 'Ayam Besar', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Cabe Ayam Bakar', quantity: 20, unitInRecipe: '20gr', dbUnit: 'g' },
      { ingredientName: 'Masako', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 1.5, unitInRecipe: '1,5gr', dbUnit: 'g' },
      { ingredientName: 'Kecap', quantity: 15, unitInRecipe: '15ml', dbUnit: 'g' },
      { ingredientName: 'Tahu', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Sambal Merah', quantity: 20, unitInRecipe: '20gr', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Daun Jeruk', quantity: 2, unitInRecipe: '2 pcs (2g)', dbUnit: 'g' },
      { ingredientName: 'Kaldu Jamur', quantity: 5, unitInRecipe: '5gr (~0.5 pcs)', dbUnit: 'pcs' },
    ],
  },
  // 2. Nasi Daun Jeruk Ayam Bakar Manis
  {
    category: 'DAUN JERUK',
    productName: 'Nasi Daun Jeruk Ayam Bakar Manis',
    matchNames: ['Nasi Daun Jeruk Ayam Bakar Manis', 'Daun Jeruk Ayam Bakar Manis'],
    defaultPrice: 35000.0,
    items: [
      { ingredientName: 'Ayam Besar', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Minyak Wijen', quantity: 5, unitInRecipe: '5ml', dbUnit: 'ml' },
      { ingredientName: 'Masako', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Kecap', quantity: 15, unitInRecipe: '15ml', dbUnit: 'g' },
      { ingredientName: 'Galon Cleo', quantity: 15, unitInRecipe: '15ml (Air)', dbUnit: 'ml' },
      { ingredientName: 'Tahu', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Sambal Merah', quantity: 20, unitInRecipe: '20gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Wijen', quantity: 1, unitInRecipe: '1g', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Daun Jeruk', quantity: 2, unitInRecipe: '2 pcs (2g)', dbUnit: 'g' },
      { ingredientName: 'Kaldu Jamur', quantity: 5, unitInRecipe: '5gr (~0.5 pcs)', dbUnit: 'pcs' },
    ],
  },
  // 3. Nasi Daun Jeruk Ayam Serundeng
  {
    category: 'DAUN JERUK',
    productName: 'Nasi Daun Jeruk Ayam Serundeng',
    matchNames: ['Nasi Daun Jeruk Ayam Serundeng', 'Daun Jeruk Ayam Serundeng'],
    defaultPrice: 35000.0,
    items: [
      { ingredientName: 'Ayam Besar', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Serundeng', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Tahu', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Sambal Merah', quantity: 20, unitInRecipe: '20gr', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Daun Jeruk', quantity: 2, unitInRecipe: '2 pcs (2g)', dbUnit: 'g' },
      { ingredientName: 'Kaldu Jamur', quantity: 5, unitInRecipe: '5gr (~0.5 pcs)', dbUnit: 'pcs' },
    ],
  },
  // 4. Nasi Daun Jeruk Ayam Cabe Ijo
  {
    category: 'DAUN JERUK',
    productName: 'Nasi Daun Jeruk Ayam Cabe Ijo',
    matchNames: ['Nasi Daun Jeruk Ayam Cabe Ijo', 'Daun Jeruk Ayam Cabe Ijo'],
    defaultPrice: 35000.0,
    items: [
      { ingredientName: 'Ayam Besar', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Sambel Ijo', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g' },
      { ingredientName: 'Tahu', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Daun Jeruk', quantity: 2, unitInRecipe: '2 pcs (2g)', dbUnit: 'g' },
      { ingredientName: 'Kaldu Jamur', quantity: 5, unitInRecipe: '5gr (~0.5 pcs)', dbUnit: 'pcs' },
    ],
  },
  // 5. Nasi Daun Jeruk Ayam Geprek
  {
    category: 'DAUN JERUK',
    productName: 'Nasi Daun Jeruk Ayam Geprek',
    matchNames: ['Nasi Daun Jeruk Ayam Geprek', 'Daun Jeruk Ayam Geprek'],
    defaultPrice: 35000.0,
    items: [
      { ingredientName: 'Ayam Geprek', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'g' },
      { ingredientName: 'Sambal Geprek', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g' },
      { ingredientName: 'Tahu', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Daun Jeruk', quantity: 2, unitInRecipe: '2 pcs (2g)', dbUnit: 'g' },
      { ingredientName: 'Kaldu Jamur', quantity: 5, unitInRecipe: '5gr (~0.5 pcs)', dbUnit: 'pcs' },
    ],
  },
  // 6. Nasi Daun Jeruk Ayam Teriyaki
  {
    category: 'DAUN JERUK',
    productName: 'Nasi Daun Jeruk Ayam Teriyaki',
    matchNames: ['Nasi Daun Jeruk Ayam Teriyaki', 'Daun Jeruk Ayam Teriyaki'],
    defaultPrice: 35000.0,
    items: [
      { ingredientName: 'Ayam Kecil', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Minyak Wijen', quantity: 2.5, unitInRecipe: '2,5 ml', dbUnit: 'ml' },
      { ingredientName: 'Base NG', quantity: 15, unitInRecipe: '15 gr', dbUnit: 'ml' },
      { ingredientName: 'Saos Teriyaki', quantity: 20, unitInRecipe: '20 ml', dbUnit: 'ml' },
      { ingredientName: 'Kecap', quantity: 15, unitInRecipe: '15 ml', dbUnit: 'g' },
      { ingredientName: 'Masako', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Micin', quantity: 1, unitInRecipe: '1gr', dbUnit: 'g' },
      { ingredientName: 'Ladaku', quantity: 0.1, unitInRecipe: '0,5gr', dbUnit: 'pcs' },
      { ingredientName: 'Gula Pasir', quantity: 1, unitInRecipe: '1gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Sambal Merah', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Daun Jeruk', quantity: 2, unitInRecipe: '2 pcs (2g)', dbUnit: 'g' },
      { ingredientName: 'Kaldu Jamur', quantity: 5, unitInRecipe: '5gr (~0.5 pcs)', dbUnit: 'pcs' },
    ],
  },
  // 7. Nasi Daun Jeruk Beef Teriyaki
  {
    category: 'DAUN JERUK',
    productName: 'Nasi Daun Jeruk Beef Teriyaki',
    matchNames: ['Nasi Daun Jeruk Beef Teriyaki', 'Daun Jeruk Beef Teriyaki'],
    defaultPrice: 39000.0,
    items: [
      { ingredientName: 'Beef Slice', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Base NG', quantity: 15, unitInRecipe: '15gr', dbUnit: 'ml' },
      { ingredientName: 'Saos Teriyaki', quantity: 20, unitInRecipe: '20ml', dbUnit: 'ml' },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Ladaku', quantity: 0.1, unitInRecipe: '0,5gr', dbUnit: 'pcs' },
      { ingredientName: 'Micin', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Kecap', quantity: 10, unitInRecipe: '10ml', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Wijen', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Sambal Merah', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Daun Jeruk', quantity: 2, unitInRecipe: '2 pcs (2g)', dbUnit: 'g' },
      { ingredientName: 'Kaldu Jamur', quantity: 5, unitInRecipe: '5gr (~0.5 pcs)', dbUnit: 'pcs' },
    ],
  },
  // 8. Daun Jeruk Beef Sambal Matah
  {
    category: 'DAUN JERUK',
    productName: 'Daun Jeruk Beef Sambal Matah',
    matchNames: ['Daun Jeruk Beef Sambal Matah', 'Nasi Daun Jeruk Beef Matah'],
    defaultPrice: 42000.0,
    items: [
      { ingredientName: 'Beef Slice', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Sambal Matah', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g' },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Daun Jeruk', quantity: 2, unitInRecipe: '2 pcs (2g)', dbUnit: 'g' },
      { ingredientName: 'Kaldu Jamur', quantity: 5, unitInRecipe: '5gr (~0.5 pcs)', dbUnit: 'pcs' },
    ],
  },
  // 9. Daun Jeruk Ayam Sambal Matah
  {
    category: 'DAUN JERUK',
    productName: 'Daun Jeruk Ayam Sambal Matah',
    matchNames: ['Daun Jeruk Ayam Sambal Matah', 'Nasi Daun Jeruk Ayam Matah'],
    defaultPrice: 35000.0,
    items: [
      { ingredientName: 'Ayam Kecil', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Sambal Matah', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Daun Jeruk', quantity: 2, unitInRecipe: '2 pcs (2g)', dbUnit: 'g' },
      { ingredientName: 'Kaldu Jamur', quantity: 5, unitInRecipe: '5gr (~0.5 pcs)', dbUnit: 'pcs' },
    ],
  },
  // 10. Daun Jeruk Cumi Saos Padang
  {
    category: 'DAUN JERUK',
    productName: 'Daun Jeruk Cumi Saos Padang',
    matchNames: ['Daun Jeruk Cumi Saos Padang', 'Nasi Daun Jeruk Cumi Saos Padang'],
    defaultPrice: 36000.0,
    items: [
      { ingredientName: 'Sereh', quantity: 2, unitInRecipe: '1 slice (2g)', dbUnit: 'g' },
      { ingredientName: 'Lengkuas (Laja)', quantity: 2, unitInRecipe: '1 slice (2g Lengkuas)', dbUnit: 'g' },
      { ingredientName: 'Daun Jeruk', quantity: 3, unitInRecipe: '3 pcs (3g, saos + nasi)', dbUnit: 'g' },
      { ingredientName: 'Cumi', quantity: 60, unitInRecipe: '60gr', dbUnit: 'g' },
      { ingredientName: 'Bawang Bombay', quantity: 10, unitInRecipe: '1 slice (10g)', dbUnit: 'g' },
      { ingredientName: 'Cabe Merah Besar', quantity: 20, unitInRecipe: '2 pcs (20g)', dbUnit: 'g' },
      { ingredientName: 'Saos Cabe', quantity: 50, unitInRecipe: '50ml', dbUnit: 'ml' },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Micin', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 2, unitInRecipe: '2gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Kaldu Jamur', quantity: 5, unitInRecipe: '5gr (~0.5 pcs)', dbUnit: 'pcs' },
    ],
  },
  // 11. Daun Jeruk Udang Saos Padang
  {
    category: 'DAUN JERUK',
    productName: 'Daun Jeruk Udang Saos Padang',
    matchNames: ['Daun Jeruk Udang Saos Padang', 'Nasi Daun Jeruk Udang Saos Padang'],
    defaultPrice: 36000.0,
    items: [
      { ingredientName: 'Sereh', quantity: 2, unitInRecipe: '1 slice (2g)', dbUnit: 'g' },
      { ingredientName: 'Lengkuas (Laja)', quantity: 2, unitInRecipe: '1 slice (2g Lengkuas)', dbUnit: 'g' },
      { ingredientName: 'Daun Jeruk', quantity: 3, unitInRecipe: '3 pcs (3g, saos + nasi)', dbUnit: 'g' },
      { ingredientName: 'Udang', quantity: 60, unitInRecipe: '60gr', dbUnit: 'g' },
      { ingredientName: 'Bawang Bombay', quantity: 10, unitInRecipe: '1 slice (10g)', dbUnit: 'g' },
      { ingredientName: 'Cabe Merah Besar', quantity: 20, unitInRecipe: '2 pcs (20g)', dbUnit: 'g' },
      { ingredientName: 'Saos Cabe', quantity: 50, unitInRecipe: '50ml', dbUnit: 'ml' },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Micin', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Kaldu Jamur', quantity: 5, unitInRecipe: '5gr (~0.5 pcs)', dbUnit: 'pcs' },
    ],
  },
  // 12. Daun Jeruk Cumi Cabe Garam
  {
    category: 'DAUN JERUK',
    productName: 'Daun Jeruk Cumi Cabe Garam',
    matchNames: ['Daun Jeruk Cumi Cabe Garam', 'Nasi Daun Jeruk Cumi Cabe Garam'],
    defaultPrice: 39000.0,
    items: [
      { ingredientName: 'Cumi', quantity: 60, unitInRecipe: '60gr', dbUnit: 'g' },
      { ingredientName: 'Mix Flour', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g' },
      { ingredientName: 'Chop Garlic', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Saos Tiram', quantity: 20, unitInRecipe: '20ml', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Cabe Rawit', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Bawang Daun', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Cabe Ijo Keriting', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Daun Jeruk', quantity: 2, unitInRecipe: '2 pcs (2g)', dbUnit: 'g' },
      { ingredientName: 'Kaldu Jamur', quantity: 5, unitInRecipe: '5gr (~0.5 pcs)', dbUnit: 'pcs' },
    ],
  },
  // 13. Daun Jeruk Udang Cabe Garam
  {
    category: 'DAUN JERUK',
    productName: 'Daun Jeruk Udang Cabe Garam',
    matchNames: ['Daun Jeruk Udang Cabe Garam', 'Nasi Daun Jeruk Udang Cabe Garam'],
    defaultPrice: 39000.0,
    items: [
      { ingredientName: 'Udang', quantity: 60, unitInRecipe: '60gr', dbUnit: 'g' },
      { ingredientName: 'Mix Flour', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g' },
      { ingredientName: 'Chop Garlic', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Saos Tiram', quantity: 20, unitInRecipe: '20ml', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Cabe Rawit', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Bawang Daun', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Cabe Ijo Keriting', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Daun Jeruk', quantity: 2, unitInRecipe: '2 pcs (2g)', dbUnit: 'g' },
      { ingredientName: 'Kaldu Jamur', quantity: 5, unitInRecipe: '5gr (~0.5 pcs)', dbUnit: 'pcs' },
    ],
  },
  // 14. Daun Jeruk Dori Sambal Matah
  {
    category: 'DAUN JERUK',
    productName: 'Daun Jeruk Dori Sambal Matah',
    matchNames: ['Daun Jeruk Dori Sambal Matah', 'Nasi Daun Jeruk Dori Matah'],
    defaultPrice: 39000.0,
    items: [
      { ingredientName: 'Dori', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Mix Flour', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g' },
      { ingredientName: 'Sambal Matah', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Daun Jeruk', quantity: 2, unitInRecipe: '2 pcs (2g)', dbUnit: 'g' },
      { ingredientName: 'Kaldu Jamur', quantity: 5, unitInRecipe: '5gr (~0.5 pcs)', dbUnit: 'pcs' },
    ],
  },
  // 15. Nasi Dori Sambal Matah (MAIN COURSE)
  {
    category: 'MAIN COURSE',
    productName: 'Nasi Dori Sambal Matah',
    matchNames: ['Nasi Dori Sambal Matah', 'Dori Sambal Matah'],
    defaultPrice: 35000.0,
    items: [
      { ingredientName: 'Dori', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Mix Flour', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g' },
      { ingredientName: 'Sambal Matah', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
    ],
  },
];

async function main() {
  console.log(`Connecting to: ${databaseUrl.replace(/:[^:@]+@/, ':***@')}`);
  const { client: sql, close } = createDatabase(databaseUrl);

  try {
    const [org] = await sql`select id, name from organizations limit 1`;
    if (!org) throw new Error('Organisasi tidak ditemukan.');
    console.log(`Organisasi: ${org.name} (${org.id})`);

    const [outlet] = await sql`select id, name from outlets where organization_id=${org.id} limit 1`;
    if (!outlet) throw new Error('Outlet tidak ditemukan.');
    console.log(`Outlet: ${outlet.name} (${outlet.id})`);

    // Ambil atau buat Kategori DAUN JERUK
    let [djCat] = await sql`
      select id, name from categories 
      where organization_id=${org.id} and (upper(name) = 'DAUN JERUK' or upper(name) like '%JERUK%')
      limit 1
    `;
    if (!djCat) {
      const [newCat] = await sql`
        insert into categories (organization_id, name, sort_order, active)
        values (${org.id}, 'DAUN JERUK', 6, true)
        returning id, name
      `;
      djCat = newCat;
    }
    console.log(`Kategori DAUN JERUK: ${djCat.name} (${djCat.id})`);

    // Ambil Kategori MAIN COURSE
    let [mainCat] = await sql`
      select id, name from categories 
      where organization_id=${org.id} and (upper(name) = 'MAIN COURSE' or upper(name) like '%MAIN%')
      order by sort_order asc limit 1
    `;
    console.log(`Kategori MAIN COURSE: ${mainCat?.name} (${mainCat?.id})`);

    // 1. Ambil peta seluruh ingredients
    const allIngredients = await sql`select id, name, sku, base_unit from ingredients where organization_id=${org.id}`;
    const ingMap = new Map();
    for (const ing of allIngredients) {
      ingMap.set(ing.name.toLowerCase(), ing);
    }

    const findIng = (name) => {
      const lower = name.toLowerCase().trim();
      if (ingMap.has(lower)) return ingMap.get(lower);
      if ((lower === 'slada' || lower === 'selada') && ingMap.has('selada')) return ingMap.get('selada');
      if ((lower === 'slada' || lower === 'selada') && ingMap.has('slada')) return ingMap.get('slada');
      if ((lower === 'lengkuas' || lower === 'laja') && ingMap.has('lengkuas (laja)')) return ingMap.get('lengkuas (laja)');
      if ((lower === 'bombai' || lower === 'bawang bombai' || lower === 'bawang bombay') && ingMap.has('bombai')) return ingMap.get('bombai');
      if ((lower === 'bombai' || lower === 'bawang bombai' || lower === 'bawang bombay') && ingMap.has('bawang bombay')) return ingMap.get('bawang bombay');
      if (lower === 'saos' && ingMap.has('saos cabe')) return ingMap.get('saos cabe');
      if (lower === 'saos cabe' && ingMap.has('saus cabe')) return ingMap.get('saus cabe');
      if (lower === 'saus cabe' && ingMap.has('saos cabe')) return ingMap.get('saos cabe');
      if ((lower === 'saus tiram' || lower === 'saos tiram' || lower === 'tiram') && ingMap.has('saos tiram')) return ingMap.get('saos tiram');
      if (lower === 'kecap ikan' && ingMap.has('minyak ikan')) return ingMap.get('minyak ikan');
      if (lower === 'kecap wijen' && ingMap.has('minyak wijen')) return ingMap.get('minyak wijen');
      if ((lower === 'kol/sawi' || lower === 'koll' || lower === 'kol') && ingMap.has('kol')) return ingMap.get('kol');
      if ((lower === 'kol/sawi' || lower === 'koll' || lower === 'kol') && ingMap.has('koll')) return ingMap.get('koll');
      if ((lower === 'ayam gede' || lower === 'ayam besar') && ingMap.has('ayam besar')) return ingMap.get('ayam besar');
      if (lower === 'ayam kecil' && ingMap.has('ayam kecil')) return ingMap.get('ayam kecil');
      if (lower === 'ayam gerpek' && ingMap.has('ayam geprek')) return ingMap.get('ayam geprek');
      if (lower === 'ayam geprek' && ingMap.has('ayam gerpek')) return ingMap.get('ayam gerpek');
      if ((lower === 'baso slice' || lower === 'bakso slice' || lower === 'baso') && ingMap.has('baso')) return ingMap.get('baso');
      if ((lower === 'mie' || lower === 'mie burung dara') && ingMap.has('mie burung dara')) return ingMap.get('mie burung dara');
      if ((lower === 'cabe keriting' || lower === 'cabe ijo keriting') && ingMap.has('cabe ijo keriting')) return ingMap.get('cabe ijo keriting');
      if ((lower === 'cabe keriting' || lower === 'cabe merah keriting') && ingMap.has('cabe merah')) return ingMap.get('cabe merah');
      if ((lower === 'chop garlic' || lower === 'garlic chop') && ingMap.has('chop garlic')) return ingMap.get('chop garlic');
      if ((lower === 'sambal merah' || lower === 'sambel merah') && ingMap.has('sambal merah')) return ingMap.get('sambal merah');
      if ((lower === 'sambal merah' || lower === 'sambel merah') && ingMap.has('sambel merah')) return ingMap.get('sambel merah');
      if ((lower === 'cabe ayam bakar' || lower === 'cabe bakar') && ingMap.has('cabe ayam bakar')) return ingMap.get('cabe ayam bakar');
      if (lower === 'galon cleo' && ingMap.has('galon cleo')) return ingMap.get('galon cleo');
      if (lower === 'air' && ingMap.has('galon cleo')) return ingMap.get('galon cleo');
      return null;
    };

    // 2. Hubungkan ke produk DAUN JERUK & MAIN COURSE
    console.log('\n--- 2. Memeriksa & Menghubungkan Produk Menu DAUN JERUK ---');
    const allProducts = await sql`select id, name, sku, category_id, price from products where organization_id=${org.id}`;
    const prodMap = new Map();
    for (const p of allProducts) {
      prodMap.set(p.name.toLowerCase(), p);
    }

    const processedRecipes = [];

    await sql.begin(async (tx) => {
      for (const recipeDef of daunJerukRecipes) {
        let product = null;
        const candidates = [recipeDef.productName, ...(recipeDef.matchNames || [])];
        for (const c of candidates) {
          if (prodMap.has(c.toLowerCase())) {
            product = prodMap.get(c.toLowerCase());
            break;
          }
        }

        const targetCatId = recipeDef.category === 'DAUN JERUK' ? djCat.id : (mainCat ? mainCat.id : djCat.id);

        if (!product) {
          const sku = automaticSku(recipeDef.productName);
          const price = recipeDef.defaultPrice || 35000.0;
          const [created] = await tx`
            insert into products (
              organization_id, category_id, sku, name, image_url, price, active
            ) values (
              ${org.id}, ${targetCatId}, ${sku}, ${recipeDef.productName}, '', ${price}, true
            ) returning id, name, sku, category_id, price
          `;
          product = created;
          prodMap.set(product.name.toLowerCase(), product);
          console.log(`+ Menu baru didaftarkan ke POS: ${product.name} (SKU: ${product.sku}, Harga: Rp ${Number(price).toLocaleString('id-ID')})`);
        } else {
          console.log(`= Menu terdeteksi: ${product.name} (${product.id})`);
        }

        // Deaktivasi resep lama jika ada
        await tx`update recipes set active=false where product_id=${product.id}`;

        // Hitung versi resep berikutnya
        const [vRow] = await tx`select coalesce(max(version), 0) + 1 as next from recipes where product_id=${product.id}`;
        const nextVersion = Number(vRow?.next || 1);

        // Buat resep aktif baru
        const [newRecipe] = await tx`
          insert into recipes (product_id, version, yield_quantity, active)
          values (${product.id}, ${nextVersion}, 1, true)
          returning id, version
        `;

        // Masukkan item resep
        const lineSummaries = [];
        for (const item of recipeDef.items) {
          const ing = findIng(item.ingredientName);
          if (!ing) {
            throw new Error(`Bahan '${item.ingredientName}' tidak ditemukan dalam katalog ingredients!`);
          }

          await tx`
            insert into recipe_items (recipe_id, ingredient_id, quantity)
            values (${newRecipe.id}, ${ing.id}, ${item.quantity})
          `;

          lineSummaries.push(`${ing.name} ${item.unitInRecipe}`);
        }

        processedRecipes.push({
          category: recipeDef.category,
          menuName: product.name,
          recipeSummary: lineSummaries.join(', '),
          itemsCount: lineSummaries.length,
          version: nextVersion,
        });
      }
    });

    console.log(`\n🎉 SUKSES! ${processedRecipes.length} resep DAUN JERUK berhasil diinput ke database POS!`);
    console.table(
      processedRecipes.map((r, i) => ({
        index: i + 1,
        Kategori: r.category,
        'Nama Menu': r.menuName,
        'Jumlah Bahan': r.itemsCount,
        Resep: r.recipeSummary,
      }))
    );
  } catch (error) {
    console.error('❌ GAGAL:', error);
    process.exit(1);
  } finally {
    await close();
    process.exit(0);
  }
}

main();
