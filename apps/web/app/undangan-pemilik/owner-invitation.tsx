'use client';

import { useEffect, useState } from 'react';
import { Button, SurfaceCard } from '@/components/design-system';
import { Field, PasswordField } from '../components';
import { api } from '../lib';
import { Form } from '../page';

export function OwnerInvitation() {
  const [token, setToken] = useState<string>();
  const [existing, setExisting] = useState(false);

  useEffect(() => { setToken(location.hash.slice(1)); }, []);

  return (
    <main className="mx-auto grid w-full max-w-lg gap-4 p-4 sm:p-6">
      <h1 className="v8-type-page-title">Undangan pemilik</h1>
      <SurfaceCard material="form">
        {token === undefined ? <p role="status">Memuat undangan…</p> : !/^[a-f0-9-]{36}\.[a-f0-9]{64}$/.test(token) ? (
          <p>Tautan undangan tidak lengkap. Minta Admin Platform mengirim tautan baru.</p>
        ) : (
          <>
            <p className="mb-4 text-[var(--vd-ink-2)]">Gunakan alamat email yang dituju undangan ini.</p>
            <Form label="Terima undangan" busyLabel="Menerima undangan…" successMessage={null}
              submit={(data) => api('/auth/owner-invitation', 'POST', { ...data, token })}
              onDone={() => { location.replace('/'); }}>
              <Field label="Alamat email" name="email" type="email" autoComplete="username" />
              {!existing && <Field label="Nama kamu" name="displayName" maxLength={120} />}
              <PasswordField key={String(existing)} setup={!existing} />
            </Form>
            <Button variant="secondary" onClick={() => setExisting((value) => !value)}>
              {existing ? 'Buat akun baru' : 'Gunakan akun yang sudah ada'}
            </Button>
          </>
        )}
      </SurfaceCard>
    </main>
  );
}
