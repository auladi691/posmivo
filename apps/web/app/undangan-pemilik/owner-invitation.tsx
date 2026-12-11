'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Button, SurfaceCard, ThemeSwitcher } from '@/components/design-system';
import { Field, PasswordField } from '../components';
import { api } from '../lib';
import { Form } from '../page';

export function OwnerInvitation() {
  const [token, setToken] = useState<string>();
  const [existing, setExisting] = useState(false);

  useEffect(() => { setToken(location.hash.slice(1)); }, []);

  return (
    <main className="mx-auto grid w-full max-w-lg gap-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Image src="/images/brand/posmivo-symbol.svg" alt="" width={36} height={36} className="dark:hidden" />
          <Image src="/images/brand/posmivo-symbol-inverse.svg" alt="" width={36} height={36} className="hidden dark:block" />
          <span className="font-semibold">Posmivo</span>
        </div>
        <ThemeSwitcher compact />
      </header>
      <div className="grid gap-1">
        <h1 className="v8-type-page-title">Undangan pemilik</h1>
        <p className="text-[var(--vd-ink-2)]">Aktifkan akses pemilik organisasi Posmivo.</p>
      </div>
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
