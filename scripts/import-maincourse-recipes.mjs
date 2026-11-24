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

const mainCourseRecipes = [
  // 1. Ayam Bakar Rujak
  {
    category: 'MAIN COURSE',
    productName: 'Nasi Ayam Bakar Rujak',
    matchNames: ['Nasi Ayam Bakar Rujak', 'Ayam Bakar Rujak'],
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
    ],
  },
  // 2. Ayam Bakar Manis
  {
    category: 'MAIN COURSE',
    productName: 'Nasi Ayam Bakar Manis',
    matchNames: ['Nasi Ayam Bakar Manis', 'Ayam Bakar Manis'],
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
    ],
  },
  // 3. Ayam Serundeng
  {
    category: 'MAIN COURSE',
    productName: 'Nasi Ayam Serundeng',
    matchNames: ['Nasi Ayam Serundeng', 'Ayam Serundeng'],
    items: [
      { ingredientName: 'Ayam Besar', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Serundeng', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Tahu', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Sambal Merah', quantity: 20, unitInRecipe: '20gr', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
    ],
  },
  // 4. Ayam Cabe Ijo
  {
    category: 'MAIN COURSE',
    productName: 'Nasi Ayam Cabe Ijo',
    matchNames: ['Nasi Ayam Cabe Ijo', 'Ayam Cabe Ijo'],
    items: [
      { ingredientName: 'Ayam Besar', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Sambel Ijo', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Tahu', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
    ],
  },
  // 5. Nasi Ayam Geprek
  {
    category: 'MAIN COURSE',
    productName: 'Nasi Ayam Geprek',
    matchNames: ['Nasi Ayam Geprek', 'Ayam Geprek'],
    items: [
      { ingredientName: 'Ayam Geprek', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'g' },
      { ingredientName: 'Sambal Geprek', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Tahu', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
    ],
  },
  // 6. Ayam Teriyaki
  {
    category: 'MAIN COURSE',
    productName: 'Nasi Ayam Teriyaki',
    matchNames: ['Nasi Ayam Teriyaki', 'Ayam Teriyaki'],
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
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Sambal Merah', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g' },
    ],
  },
  // 7. Beef Teriyaki
  {
    category: 'MAIN COURSE',
    productName: 'Nasi Beef teriyaki',
    matchNames: ['Nasi Beef teriyaki', 'Beef Teriyaki'],
    items: [
      { ingredientName: 'Beef Slice', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs', isNew: true },
      { ingredientName: 'Base NG', quantity: 15, unitInRecipe: '15gr', dbUnit: 'ml' },
      { ingredientName: 'Saos Teriyaki', quantity: 20, unitInRecipe: '20ml', dbUnit: 'ml' },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Ladaku', quantity: 0.1, unitInRecipe: '0,5gr', dbUnit: 'pcs' },
      { ingredientName: 'Micin', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Kecap', quantity: 10, unitInRecipe: '10ml', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Wijen', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Sambal Merah', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g' },
    ],
  },
  // 8. Nasi Beef Matah
  {
    category: 'MAIN COURSE',
    productName: 'Nasi Beef Sambal Matah',
    matchNames: ['Nasi Beef Sambal Matah', 'Nasi Beef Matah', 'Beef Matah'],
    items: [
      { ingredientName: 'Beef Slice', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs', isNew: true },
      { ingredientName: 'Sambal Matah', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
    ],
  },
  // 9. Nasgor Spesial
  {
    category: 'MAIN COURSE',
    productName: 'Nasi Goreng Spesial',
    matchNames: ['Nasi Goreng Spesial', 'Nasgor Spesial'],
    items: [
      { ingredientName: 'Base NG', quantity: 15, unitInRecipe: '15gr', dbUnit: 'ml' },
      { ingredientName: 'Cabe Ayam Bakar', quantity: 20, unitInRecipe: '20gr', dbUnit: 'g' },
      { ingredientName: 'Ayam Suir', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Baso', quantity: 10, unitInRecipe: '10gr (Baso Slice)', dbUnit: 'pcs' },
      { ingredientName: 'Koll', quantity: 40, unitInRecipe: '40gr (Kol/Sawi)', dbUnit: 'g' },
      { ingredientName: 'Minyak Wijen', quantity: 5, unitInRecipe: '5ml', dbUnit: 'ml' },
      { ingredientName: 'Kecap', quantity: 20, unitInRecipe: '20ml', dbUnit: 'g' },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Micin', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Bawang Daun', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Telor', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Acar', quantity: 15, unitInRecipe: '15gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Kerupuk', quantity: 10, unitInRecipe: '10g', dbUnit: 'g' },
    ],
  },
  // 10. Nasgor Seafood
  {
    category: 'MAIN COURSE',
    productName: 'Nasi Goreng Seafood',
    matchNames: ['Nasi Goreng Seafood', 'Nasgor Seafood'],
    items: [
      { ingredientName: 'Base NG', quantity: 30, unitInRecipe: '30gr', dbUnit: 'ml' },
      { ingredientName: 'Cabe Ayam Bakar', quantity: 20, unitInRecipe: '20gr', dbUnit: 'g' },
      { ingredientName: 'Seafood', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Koll', quantity: 40, unitInRecipe: '40gr (Kol/Sawi)', dbUnit: 'g' },
      { ingredientName: 'Minyak Wijen', quantity: 5, unitInRecipe: '5gr', dbUnit: 'ml' },
      { ingredientName: 'Kecap', quantity: 20, unitInRecipe: '20ml', dbUnit: 'g' },
      { ingredientName: 'Micin', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Bawang Daun', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Acar', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Kerupuk', quantity: 10, unitInRecipe: '10g', dbUnit: 'g' },
    ],
  },
  // 11. Cumi Saos Padang
  {
    category: 'MAIN COURSE',
    productName: 'Nasi Cumi Saos Padang',
    matchNames: ['Nasi Cumi Saos Padang', 'Cumi Saos Padang'],
    items: [
      { ingredientName: 'Sereh', quantity: 2, unitInRecipe: '1 slice (2g)', dbUnit: 'g' },
      { ingredientName: 'Laja', quantity: 2, unitInRecipe: '1 slice (2g Lengkuas)', dbUnit: 'g' },
      { ingredientName: 'Daun Jeruk', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'g' },
      { ingredientName: 'Cumi', quantity: 60, unitInRecipe: '60gr', dbUnit: 'g' },
      { ingredientName: 'Bombai', quantity: 10, unitInRecipe: '1 slice (10g)', dbUnit: 'g' },
      { ingredientName: 'Cabe Merah Besar', quantity: 20, unitInRecipe: '2 pcs (20g)', dbUnit: 'g' },
      { ingredientName: 'Saos Cabe', quantity: 50, unitInRecipe: '50ml', dbUnit: 'ml' },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Micin', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 2, unitInRecipe: '2gr', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
    ],
  },
  // 12. Udang Saos Padang
  {
    category: 'MAIN COURSE',
    productName: 'Nasi Udang Saos Padang',
    matchNames: ['Nasi Udang Saos Padang', 'Udang Saos Padang'],
    items: [
      { ingredientName: 'Sereh', quantity: 2, unitInRecipe: '1 slice (2g)', dbUnit: 'g' },
      { ingredientName: 'Laja', quantity: 2, unitInRecipe: '1 slice (2g Lengkuas)', dbUnit: 'g' },
      { ingredientName: 'Daun Jeruk', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'g' },
      { ingredientName: 'Udang', quantity: 60, unitInRecipe: '60gr', dbUnit: 'g' },
      { ingredientName: 'Bombai', quantity: 10, unitInRecipe: '1 slice (10g)', dbUnit: 'g' },
      { ingredientName: 'Cabe Merah Besar', quantity: 20, unitInRecipe: '2 pcs (20g)', dbUnit: 'g' },
      { ingredientName: 'Saos Cabe', quantity: 50, unitInRecipe: '50ml', dbUnit: 'ml' },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Micin', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
    ],
  },
  // 13. Cumi Cabe Garam
  {
    category: 'MAIN COURSE',
    productName: 'Nasi Cumi Cabe Garam',
    matchNames: ['Nasi Cumi Cabe Garam', 'Cumi Cabe Garam'],
    items: [
      { ingredientName: 'Cumi', quantity: 60, unitInRecipe: '60gr', dbUnit: 'g' },
      { ingredientName: 'Mix Flour', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Chop Garlic', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Saos Tiram', quantity: 20, unitInRecipe: '20ml', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Cabe Rawit', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Bawang Daun', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Cabe Ijo Keriting', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
    ],
  },
  // 14. Udang Cabe Garam
  {
    category: 'MAIN COURSE',
    productName: 'Nasi udang Cabe Garam',
    matchNames: ['Nasi udang Cabe Garam', 'Udang Cabe Garam'],
    items: [
      { ingredientName: 'Udang', quantity: 60, unitInRecipe: '60gr', dbUnit: 'g' },
      { ingredientName: 'Mix Flour', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Chop Garlic', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Saos Tiram', quantity: 20, unitInRecipe: '20ml', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Cabe Rawit', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Bawang Daun', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Cabe Ijo Keriting', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
    ],
  },
  // 15. Kwetiaw Seafood
  {
    category: 'MAIN COURSE',
    productName: 'Kwetiau Goreng Seafood',
    matchNames: ['Kwetiau Goreng Seafood', 'Kwetiaw Seafood'],
    items: [
      { ingredientName: 'Seafood', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Kwetiaw', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Telor', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Micin', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Minyak Ikan', quantity: 5, unitInRecipe: '5ml (Kecap Ikan)', dbUnit: 'ml' },
      { ingredientName: 'Koll', quantity: 40, unitInRecipe: '40gr (Kol/Sawi)', dbUnit: 'g' },
      { ingredientName: 'Kecap', quantity: 20, unitInRecipe: '20ml', dbUnit: 'g' },
      { ingredientName: 'Acar', quantity: 15, unitInRecipe: '15gr', dbUnit: 'g', isNew: true },
    ],
  },
  // 16. Kwetiaw Ayam
  {
    category: 'MAIN COURSE',
    productName: 'Kwetiau Goreng Ayam',
    matchNames: ['Kwetiau Goreng Ayam', 'Kwetiaw Ayam'],
    items: [
      { ingredientName: 'Ayam Suir', quantity: 20, unitInRecipe: '20gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Baso', quantity: 20, unitInRecipe: '20gr', dbUnit: 'pcs' },
      { ingredientName: 'Kwetiaw', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Telor', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Micin', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Minyak Wijen', quantity: 5, unitInRecipe: '5ml (Kecap Wijen)', dbUnit: 'ml' },
      { ingredientName: 'Koll', quantity: 40, unitInRecipe: '40gr (Kol/Sawi)', dbUnit: 'g' },
      { ingredientName: 'Kecap', quantity: 20, unitInRecipe: '20ml', dbUnit: 'g' },
      { ingredientName: 'Acar', quantity: 15, unitInRecipe: '15gr', dbUnit: 'g', isNew: true },
    ],
  },
  // 17. Nasi Goreng Sambal Matah
  {
    category: 'MAIN COURSE',
    productName: 'Nasi Goreng Sambal Matah',
    matchNames: ['Nasi Goreng Sambal Matah'],
    items: [
      { ingredientName: 'Ayam Pop', quantity: 70, unitInRecipe: '70gr', dbUnit: 'g' },
      { ingredientName: 'Mix Flour', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Base NG', quantity: 30, unitInRecipe: '30gr', dbUnit: 'ml' },
      { ingredientName: 'Telor', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Kaldu Jamur', quantity: 5, unitInRecipe: '5gr (~0.5 pcs)', dbUnit: 'pcs' },
      { ingredientName: 'Sambal Matah', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Acar', quantity: 15, unitInRecipe: '15gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Kerupuk', quantity: 10, unitInRecipe: '10g', dbUnit: 'g' },
    ],
  },
  // 18. Ayam Sambal Matah
  {
    category: 'MAIN COURSE',
    productName: 'Nasi Ayam Sambal Matah',
    matchNames: ['Nasi Ayam Sambal Matah', 'Ayam Sambal Matah'],
    items: [
      { ingredientName: 'Ayam Kecil', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Sambal Matah', quantity: 30, unitInRecipe: '30gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Slada', quantity: 5, unitInRecipe: '5g', dbUnit: 'g' },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
    ],
  },
  // 19. Mie Godog Posmivo
  {
    category: 'MAIN COURSE',
    productName: 'Mie Godog Posmivo',
    matchNames: ['Mie Godog Posmivo'],
    items: [
      { ingredientName: 'Bumbu Kuning', quantity: 20, unitInRecipe: '20gr', dbUnit: 'g' },
      { ingredientName: 'Cabe Ayam Bakar', quantity: 15, unitInRecipe: '15gr', dbUnit: 'g' },
      { ingredientName: 'Base NG', quantity: 30, unitInRecipe: '30gr', dbUnit: 'ml' },
      { ingredientName: 'Baso', quantity: 20, unitInRecipe: '20gr (Baso Slice)', dbUnit: 'pcs' },
      { ingredientName: 'Ayam Suir', quantity: 20, unitInRecipe: '20gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Telor', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Saos Cabe', quantity: 10, unitInRecipe: '10ml', dbUnit: 'ml' },
      { ingredientName: 'Kecap', quantity: 15, unitInRecipe: '15ml', dbUnit: 'g' },
      { ingredientName: 'Ladaku', quantity: 0.5, unitInRecipe: '2,5gr', dbUnit: 'pcs' },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 2.5, unitInRecipe: '2,5 gr', dbUnit: 'g' },
      { ingredientName: 'Micin', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Koll', quantity: 40, unitInRecipe: '40gr (Kol/Sawi)', dbUnit: 'g' },
      { ingredientName: 'Mie Burung Dara', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
    ],
  },
  // 20. Mie Goreng
  {
    category: 'MAIN COURSE',
    productName: 'Mie Goreng Posmivo',
    matchNames: ['Mie Goreng Posmivo', 'Mie Goreng'],
    items: [
      { ingredientName: 'Mie Burung Dara', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Ayam Suir', quantity: 20, unitInRecipe: '20gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Baso', quantity: 20, unitInRecipe: '20gr', dbUnit: 'pcs' },
      { ingredientName: 'Koll', quantity: 40, unitInRecipe: '40gr (Kol/Sawi)', dbUnit: 'g' },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Micin', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Minyak Wijen', quantity: 10, unitInRecipe: '10gr', dbUnit: 'ml' },
      { ingredientName: 'Telor', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Saos Cabe', quantity: 10, unitInRecipe: '10ml', dbUnit: 'ml' },
      { ingredientName: 'Kecap', quantity: 15, unitInRecipe: '15ml', dbUnit: 'g' },
      { ingredientName: 'Base NG', quantity: 15, unitInRecipe: '15gr', dbUnit: 'ml' },
    ],
  },
  // 21. Nasi Goreng Kambing
  {
    category: 'MAIN COURSE',
    productName: 'Nasi Goreng Kambing',
    matchNames: ['Nasi Goreng Kambing'],
    defaultPrice: 38000.0,
    items: [
      { ingredientName: 'Telor', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Base NG', quantity: 25, unitInRecipe: '25gr', dbUnit: 'ml' },
      { ingredientName: 'Base Kambing', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs', isNew: true },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
      { ingredientName: 'Kecap', quantity: 15, unitInRecipe: '15ml', dbUnit: 'g' },
      { ingredientName: 'Bubuk Kari', quantity: 15, unitInRecipe: '15gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Masako', quantity: 20, unitInRecipe: '20gr', dbUnit: 'g' },
      { ingredientName: 'Bawang Daun', quantity: 15, unitInRecipe: '15gr', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Micin', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
    ],
  },
  // 22. Kwetiaw Siram Ayam
  {
    category: 'MAIN COURSE',
    productName: 'Kwetiaw Siram Ayam',
    matchNames: ['Kwetiaw Siram Ayam'],
    defaultPrice: 32000.0,
    items: [
      { ingredientName: 'Kwetiaw', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Telor', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Ayam Suir', quantity: 20, unitInRecipe: '20gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Baso', quantity: 20, unitInRecipe: '20gr (Bakso Slice)', dbUnit: 'pcs' },
      { ingredientName: 'Maizena', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Koll', quantity: 40, unitInRecipe: '40gr (Kol/Sawi)', dbUnit: 'g' },
      { ingredientName: 'Minyak Wijen', quantity: 5, unitInRecipe: '5ml', dbUnit: 'ml' },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Micin', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Kerupuk', quantity: 10, unitInRecipe: '10g', dbUnit: 'g' },
    ],
  },
  // 23. Kwetiaw Siram Seafood
  {
    category: 'MAIN COURSE',
    productName: 'Kwetiaw Siram Seafood',
    matchNames: ['Kwetiaw Siram Seafood'],
    defaultPrice: 35000.0,
    items: [
      { ingredientName: 'Kwetiaw', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Telor', quantity: 1, unitInRecipe: '1 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Seafood', quantity: 1, unitInRecipe: '1 pack', dbUnit: 'pcs' },
      { ingredientName: 'Saos Tiram', quantity: 5, unitInRecipe: '5ml', dbUnit: 'g' },
      { ingredientName: 'Maizena', quantity: 10, unitInRecipe: '10gr', dbUnit: 'g' },
      { ingredientName: 'Koll', quantity: 40, unitInRecipe: '40gr (Kol/Sawi)', dbUnit: 'g' },
      { ingredientName: 'Minyak Ikan', quantity: 5, unitInRecipe: '5ml', dbUnit: 'ml' },
      { ingredientName: 'Masako', quantity: 5, unitInRecipe: '5gr', dbUnit: 'g' },
      { ingredientName: 'Micin', quantity: 2.5, unitInRecipe: '2,5 gr', dbUnit: 'g' },
      { ingredientName: 'Gula Pasir', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Kerupuk', quantity: 10, unitInRecipe: '10g', dbUnit: 'g' },
    ],
  },
  // 24. Omurice Chicken Katsu
  {
    category: 'MAIN COURSE',
    productName: 'Omurice Chicken Katsu',
    matchNames: ['Omurice Chicken Katsu'],
    defaultPrice: 35000.0,
    items: [
      { ingredientName: 'Dada Slice', quantity: 60, unitInRecipe: '60gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Telor', quantity: 2, unitInRecipe: '2 pcs', dbUnit: 'pcs' },
      { ingredientName: 'Masako', quantity: 2.5, unitInRecipe: '2,5gr', dbUnit: 'g' },
      { ingredientName: 'Baby Romain', quantity: 10, unitInRecipe: '10g (Baby Romain)', dbUnit: 'g', isNew: true },
      { ingredientName: 'Timun', quantity: 15, unitInRecipe: '2 slice (15g)', dbUnit: 'g' },
      { ingredientName: 'Tepung Roti', quantity: 20, unitInRecipe: '20gr', dbUnit: 'g', isNew: true },
      { ingredientName: 'Nasi', quantity: 200, unitInRecipe: '200gr', dbUnit: 'g' },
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

    // Ambil Kategori MAIN COURSE
    let [mainCat] = await sql`
      select id, name from categories 
      where organization_id=${org.id} and (upper(name) = 'MAIN COURSE' or upper(name) like '%MAIN%')
      order by sort_order asc limit 1
    `;
    if (!mainCat) {
      throw new Error('Kategori MAIN COURSE tidak ditemukan.');
    }
    console.log(`Kategori MAIN COURSE: ${mainCat.name} (${mainCat.id})`);

    // 1. Pastikan bahan baru terdaftar di tabel ingredients
    const newIngredientsToEnsure = [
      { name: 'Sambel Ijo', unit: 'g', area: 'kitchen' },
      { name: 'Sambal Geprek', unit: 'g', area: 'kitchen' },
      { name: 'Beef Slice', unit: 'pcs', area: 'kitchen' },
      { name: 'Sambal Matah', unit: 'g', area: 'kitchen' },
      { name: 'Ayam Suir', unit: 'g', area: 'kitchen' },
      { name: 'Acar', unit: 'g', area: 'kitchen' },
      { name: 'Mix Flour', unit: 'g', area: 'kitchen' },
      { name: 'Base Kambing', unit: 'pcs', area: 'kitchen' },
      { name: 'Bubuk Kari', unit: 'g', area: 'kitchen' },
      { name: 'Dada Slice', unit: 'g', area: 'kitchen' },
      { name: 'Baby Romain', unit: 'g', area: 'kitchen' },
      { name: 'Tepung Roti', unit: 'g', area: 'kitchen' },
    ];

    console.log('\n--- 1. Memeriksa & Mendaftarkan Bahan Baru ke Persediaan ---');
    for (const ni of newIngredientsToEnsure) {
      const [existing] = await sql`
        select id, name, sku from ingredients 
        where organization_id=${org.id} and lower(name) = lower(${ni.name})
      `;
      if (!existing) {
        const sku = automaticSku(ni.name);
        const [inserted] = await sql`
          insert into ingredients (
            organization_id, name, sku, base_unit, unit_cost, reorder_point, preparation_area, active
          ) values (
            ${org.id}, ${ni.name}, ${sku}, ${ni.unit}, 0, 0, ${ni.area}, true
          ) returning id, name, sku, base_unit
        `;
        console.log(`+ Bahan baru terdaftar: ${inserted.name} (SKU: ${inserted.sku}, Satuan: ${inserted.base_unit}) - Stok: 0`);
      } else {
        console.log(`= Bahan sudah terdaftar: ${existing.name} (SKU: ${existing.sku})`);
      }
    }

    // 2. Ambil peta seluruh ingredients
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
      if ((lower === 'kwetiaw' || lower === 'kwetiau') && ingMap.has('kwetiau')) return ingMap.get('kwetiau');
      if ((lower === 'kwetiaw' || lower === 'kwetiau') && ingMap.has('kwetiaw')) return ingMap.get('kwetiaw');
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
      if ((lower === 'chop garlic' || lower === 'garlic chop') && ingMap.has('garlic chop')) return ingMap.get('garlic chop');
      if ((lower === 'sambal merah' || lower === 'sambel merah') && ingMap.has('sambal merah')) return ingMap.get('sambal merah');
      if ((lower === 'sambal merah' || lower === 'sambel merah') && ingMap.has('sambel merah')) return ingMap.get('sambel merah');
      if ((lower === 'cabe ayam bakar' || lower === 'cabe bakar') && ingMap.has('cabe ayam bakar')) return ingMap.get('cabe ayam bakar');
      if (lower === 'galon cleo' && ingMap.has('galon cleo')) return ingMap.get('galon cleo');
      if (lower === 'air' && ingMap.has('galon cleo')) return ingMap.get('galon cleo');
      return null;
    };

    // 3. Hubungkan ke produk MAIN COURSE
    console.log('\n--- 2. Memeriksa & Menghubungkan Produk Menu MAIN COURSE ---');
    const allProducts = await sql`select id, name, sku, category_id, price from products where organization_id=${org.id}`;
    const prodMap = new Map();
    for (const p of allProducts) {
      prodMap.set(p.name.toLowerCase(), p);
    }

    const processedRecipes = [];

    await sql.begin(async (tx) => {
      for (const recipeDef of mainCourseRecipes) {
        let product = null;
        const candidates = [recipeDef.productName, ...(recipeDef.matchNames || [])];
        for (const c of candidates) {
          if (prodMap.has(c.toLowerCase())) {
            product = prodMap.get(c.toLowerCase());
            break;
          }
        }

        if (!product) {
          const sku = automaticSku(recipeDef.productName);
          const price = recipeDef.defaultPrice || 32000.0;
          const [created] = await tx`
            insert into products (
              organization_id, category_id, sku, name, image_url, price, active
            ) values (
              ${org.id}, ${mainCat.id}, ${sku}, ${recipeDef.productName}, '', ${price}, true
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

    console.log(`\n🎉 SUKSES! ${processedRecipes.length} resep MAIN COURSE berhasil diinput ke database POS!`);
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
