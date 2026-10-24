if (process.env.VERCEL_ENV === 'production') {
  await import('./migrate.js');
} else {
  console.log('Skipping production database migration.');
}

export {};
