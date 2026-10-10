import { createDatabase } from '@pos/database';

const organizationId = '2acebef7-5753-4c07-9cb4-8e8b49598759';
const outletId = '1d5dbbd5-ed35-44c2-8cef-cf2ca8cbb5d1';
const ownerEmail = 'aldi@admin.com';

// Representative photos found through web image search. They are deliberately
// kept as remote URLs so the owner can replace each one from the catalog later.
const images = [
  {
    name: 'Butterscoth Sea Salt',
    url: 'https://i.gojekapi.com/darkroom/gofood-indonesia/v2/images/uploads/c54eccd6-ad03-48a5-9fc5-168ac80bd6db_Go-Biz_20240823_231832.jpeg?auto=format&fit=crop&w=600&h=450',
    source: 'GoFood image search: iced butterscotch sea-salt latte',
  },
  {
    name: 'Kwetiaw Goreng Ayam',
    url: 'https://i.gojekapi.com/darkroom/gofood-indonesia/v2/images/uploads/ee077995-97c0-4919-b0ed-fc18eca0b375_6877d076-8308-4008-a033-c6800ef4cc18_Go-Biz_20200327_183708.jpeg?auto=format&fit=crop&w=600&h=450',
    source: 'GoFood image search: kwetiau goreng ayam',
  },
  {
    name: 'Kwetiaw Goreng Seafood',
    url: 'https://i.gojekapi.com/darkroom/gofood-indonesia/v2/images/uploads/4e1e80cb-b55c-49d8-9a97-fa712c3a8b5b_Go-Biz_20231101_152613.jpeg?auto=format&fit=crop&w=600&h=450',
    source: 'GoFood image search: kwetiau goreng seafood',
  },
  {
    name: 'Lychee Freeze',
    url: 'https://i.gojekapi.com/darkroom/gofood-indonesia/v2/images/uploads/faf1322b-49ca-4f1f-ae67-90a97a956754_1llw1OEX-Bpre3zxiUN2ceQMp3esbnQ1E.jpeg?auto=format&fit=crop&w=600&h=450',
    source: 'GoFood image search: lychee ice drink',
  },
  {
    name: 'Mint Latte Vanilla',
    url: 'https://i.gojekapi.com/darkroom/gofood-indonesia/v2/images/uploads/f25d0aaa-d076-482f-b586-7b3d5a515333_master-menu-item-image_1603528120283.jpg?auto=format&fit=crop&w=600&h=450',
    source: 'GoFood image search: iced mint coffee',
  },
  {
    name: 'Mojito Orgin',
    url: 'https://www.jagel.id/api/listimage/v/Virgin-Mojito-0-8535f9cef6b9959e.jpg',
    source: 'Web image search: virgin lemon mojito',
  },
  {
    name: 'Nasi Ayam Bakar Bumbu Rujak',
    url: 'https://i.gojekapi.com/darkroom/gofood-indonesia/v2/images/uploads/2737e5fd-4906-4f11-90c4-757e17250085_Go-Biz_20221026_060855.jpeg?auto=format&fit=crop&w=600&h=450',
    source: 'GoFood image search: nasi ayam bakar bumbu rujak',
  },
  {
    name: 'Nasi Cumi Saos Padang',
    url: 'https://i.gojekapi.com/darkroom/gofood-indonesia/v2/images/uploads/3f492216-f936-408d-9ed4-4f66da8574f0_Go-Biz_20220111_095854.jpeg?auto=format&fit=crop&w=600&h=450',
    source: 'GoFood image search: nasi cumi saus padang',
  },
  {
    name: 'Nasi Daun Jeruk Ayam Bakar',
    url: 'https://lelogama.go-jek.com/cache/95/2d/952d8390870573178c1b6d8c6bc2bf9f.jpg',
    source: 'GoFood image search: nasi daun jeruk ayam bakar',
  },
  {
    name: 'Nasi Dori Sambal Matah',
    url: 'https://i.gojekapi.com/darkroom/gofood-indonesia/v2/images/uploads/63538c21-22d2-4237-9fa9-5ad7ec41c1ce_a81c54f3-293e-43db-974b-84aec7c6244d_Go-Biz_20200419_094231.jpeg?auto=format&fit=crop&w=600&h=450',
    source: 'GoFood image search: nasi dori sambal matah',
  },
  {
    name: 'Nasi Udang Saos Padang',
    url: 'https://i.gojekapi.com/darkroom/gofood-indonesia/v2/images/uploads/4afcb0af-7765-46d2-b248-62a6ea05eec4_Go-Biz_20241109_140546.jpeg?auto=format&fit=crop&w=600&h=450',
    source: 'GoFood image search: nasi udang saus padang',
  },
] as const;

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL harus diatur.');
  const { client: sql, close } = createDatabase(databaseUrl);
  try {
    await sql.begin(async (tx) => {
      const [owner] = await tx`
        select id from users where lower(email)=${ownerEmail} and active
      `;
      if (!owner) throw new Error('Akun owner tidak ditemukan.');

      for (const image of images) {
        const rows = await tx`
          update products
          set image_url=${image.url}, updated_at=now()
          where organization_id=${organizationId}
            and name=${image.name}
            and image_url=''
          returning id
        `;
        if (rows.length !== 1)
          throw new Error(`Produk tanpa foto tidak ditemukan: ${image.name}`);
      }

      const [remaining] = await tx`
        select count(*)::int as count from products
        where organization_id=${organizationId} and image_url=''
      `;
      if (remaining!.count !== 0)
        throw new Error(
          `${remaining!.count} produk masih belum memiliki foto.`,
        );

      await tx`
        insert into audit_logs
          (organization_id,outlet_id,actor_user_id,action,entity_type,entity_id,metadata)
        values
          (${organizationId},${outletId},${owner.id},'catalog.missing_images_seeded','product',${outletId},${tx.json(
            {
              source: 'web-image-search',
              products: images,
              note: 'Foto representatif eksternal; ganti dengan foto milik bisnis bila tersedia.',
            },
          )})
      `;
    });
    console.log(JSON.stringify({ ok: true, images: images.length }));
  } finally {
    await close();
  }
}

void main();
