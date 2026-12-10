import { useQuery, useQueryClient } from '@tanstack/react-query';
import { clear } from 'idb-keyval';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Page } from '../components/Chrome';
import { hu } from '../i18n/hu';
import { deauthorize, getMe } from '../lib/api';

const A = hu.app;

export function Privacy() {
  const me = useQuery({ queryKey: ['me'], queryFn: getMe, staleTime: 5 * 60_000, retry: false });
  const qc = useQueryClient();
  const nav = useNavigate();
  const [msg, setMsg] = useState<string | null>(null);

  const revoke = async () => {
    if (!confirm(A.revokeConfirm)) return;
    await deauthorize().catch(() => {});
    await clear().catch(() => {});
    qc.clear();
    nav('/');
  };

  return (
    <Page>
      <div className="wrap">
        <article className="prose">
          <h1>{A.privacyTitle}</h1>
          {A.privacyBody.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <div className="actions">
            <button
              className="btn"
              onClick={async () => {
                await clear().catch(() => {});
                qc.removeQueries({ queryKey: ['year'] });
                setMsg(A.cacheCleared);
              }}
            >
              {A.clearCache}
            </button>
            {me.data && (
              <button className="btn" onClick={revoke}>
                {A.revoke}
              </button>
            )}
          </div>
          {msg && (
            <p role="status" className="mono">
              {msg}
            </p>
          )}
        </article>
      </div>
    </Page>
  );
}
