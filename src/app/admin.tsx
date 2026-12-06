// The owner's page: orders to make and ship, and ideas visitors sent in.
// The server only answers these requests for an admin account; for anyone
// else this page shows nothing.
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { api, ApiError } from '@/lib/api';
import { money } from '@/lib/prices';
import { useAccount } from '@/state/account';
import { useTheme } from '@/state/look';
import { Button, Card, Field, H1, H2, Note, P, Row, Seg } from '@/ui/kit';
import { Screen, Wrap } from '@/ui/Screen';

type Status = 'paid' | 'shipped' | 'pending';
type Tab = Status | 'ideas';
type Order = {
  id: string;
  status: Status;
  email: string;
  ship_to: { name: string; address1: string; address2: string; city: string; state: string; zip: string };
  items: { name: string; qty: number; cents: number; lines: string[] }[];
  total_cents: number;
  created_at: string;
  paid_at: string | null;
  shipped_at: string | null;
  tracking: string;
};
type Idea = { id: number; text: string; created_at: string; status: 'new' | 'done' | 'rejected'; email: string };
type Counts = Record<Status, number>;

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '');

function OrderCard({ order, onChanged }: { order: Order; onChanged: () => void }) {
  const t = useTheme();
  const [tracking, setTracking] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const s = order.ship_to;

  const send = async (path: string, body?: object) => {
    setBusy(true);
    setProblem('');
    try {
      await api(`/api/admin/orders/${encodeURIComponent(order.id)}/${path}`, { method: 'POST', body });
      onChanged();
    } catch (e) {
      setProblem(e instanceof ApiError ? e.message : 'That did not work. Please try again.');
      setBusy(false);
    }
  };

  return (
    <Card>
      <Row>
        <H2>{s.name}</H2>
        <P strong>{money(order.total_cents)}</P>
      </Row>
      <Note>
        {order.status === 'pending' ? `Started ${when(order.created_at)}, not paid` : `Paid ${when(order.paid_at)}`}
        {order.shipped_at ? ` · Shipped ${when(order.shipped_at)}` : ''}
      </Note>

      <View style={{ gap: 10 }}>
        {order.items.map((item, n) => (
          <View key={n} style={{ gap: 2 }}>
            <P strong>
              {item.qty} × {item.name}
            </P>
            {item.lines.map((line) => (
              <Note key={line}>{line}</Note>
            ))}
          </View>
        ))}
      </View>

      <View style={{ gap: 2, paddingTop: 12, borderTopWidth: 1, borderTopColor: t.c.line }}>
        <P strong>Ship to</P>
        <P>{s.name}</P>
        <P>{s.address2 ? `${s.address1}, ${s.address2}` : s.address1}</P>
        <P>
          {s.city}, {s.state} {s.zip}
        </P>
        <P color={t.c.muted}>
          {order.email}
        </P>
        {order.tracking ? <P>Tracking: {order.tracking}</P> : null}
      </View>

      {order.status === 'paid' ? (
        <View style={{ gap: 12 }}>
          <Field label="Tracking number" optional value={tracking} onChangeText={setTracking} autoCapitalize="characters" />
          <Button label={busy ? 'One moment…' : 'Mark as shipped'} onPress={() => send('ship', { tracking })} disabled={busy} />
          <Note>This emails the customer that their order shipped, with the tracking number if you entered one.</Note>
        </View>
      ) : null}
      {order.status === 'shipped' ? (
        <Button kind="plain" label="Undo: not shipped yet" onPress={() => send('unship')} disabled={busy} style={{ alignSelf: 'flex-start' }} />
      ) : null}
      <View accessibilityLiveRegion="polite">
        {problem ? (
          <P strong color={t.c.error}>
            {problem}
          </P>
        ) : null}
      </View>
    </Card>
  );
}

function IdeaCard({ idea, onChanged }: { idea: Idea; onChanged: () => void }) {
  const t = useTheme();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [sure, setSure] = useState(false); // delete asks twice

  const send = async (work: () => Promise<unknown>) => {
    setBusy(true);
    setProblem('');
    try {
      await work();
      onChanged();
    } catch (e) {
      setProblem(e instanceof ApiError ? e.message : 'That did not work. Please try again.');
    }
    setBusy(false);
  };
  const path = `/api/admin/ideas/${idea.id}`;
  const setStatus = (status: Idea['status'], tell = false) => send(() => api(path, { body: { status, tell } }));
  const label = { new: 'New', done: 'Made', rejected: 'Not doing' }[idea.status];

  return (
    <Card>
      <Row>
        <P strong color={idea.status === 'new' ? t.c.ink : t.c.muted}>
          {label}
        </P>
        <Note>{when(idea.created_at)}</Note>
      </Row>
      <P>{idea.text}</P>
      <Note>{idea.email ? `From ${idea.email}` : 'No email given, so they cannot be told.'}</Note>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {idea.status === 'new' ? (
          <>
            {idea.email ? <Button label="We made it, email them" onPress={() => setStatus('done', true)} disabled={busy} /> : null}
            <Button kind={idea.email ? 'plain' : 'cta'} label={idea.email ? 'Made it, no email' : 'We made it'} onPress={() => setStatus('done')} disabled={busy} />
            <Button kind="plain" label="Not doing" onPress={() => setStatus('rejected')} disabled={busy} />
          </>
        ) : (
          <Button kind="plain" label="Move back to new" onPress={() => setStatus('new')} disabled={busy} />
        )}
        {sure ? (
          <>
            <Button kind="plain" label="Yes, delete for good" onPress={() => send(() => api(path, { method: 'DELETE' }))} disabled={busy} />
            <Button kind="plain" label="Keep it" onPress={() => setSure(false)} disabled={busy} />
          </>
        ) : (
          <Button kind="plain" label="Delete" onPress={() => setSure(true)} disabled={busy} />
        )}
      </View>
      {idea.status === 'new' ? <Note>“Not doing” does not email them. It just moves the idea out of your way.</Note> : null}
      <View accessibilityLiveRegion="polite">
        {problem ? (
          <P strong color={t.c.error}>
            {problem}
          </P>
        ) : null}
      </View>
    </Card>
  );
}

export default function AdminPage() {
  const t = useTheme();
  const account = useAccount();
  const isAdmin = !!account.user?.admin;
  const [tab, setTab] = useState<Tab>('paid');
  const [reload, setReload] = useState(0);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [newIdeas, setNewIdeas] = useState<number | null>(null); // ideas nobody has looked at yet
  const [shown, setShown] = useState<{ tab: Tab; orders: Order[]; ideas: Idea[] } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    const load =
      tab === 'ideas'
        ? api<{ ideas: Idea[]; new_ideas: number }>('/api/admin/ideas').then((r) => {
            if (!cancelled) setNewIdeas(r.new_ideas);
            return { tab, orders: [], ideas: r.ideas };
          })
        : api<{ orders: Order[]; counts: Counts; new_ideas: number }>(`/api/admin/orders?status=${tab}`).then((r) => {
            if (!cancelled) {
              setCounts(r.counts);
              setNewIdeas(r.new_ideas);
            }
            return { tab, orders: r.orders, ideas: [] };
          });
    load
      .then((r) => {
        if (cancelled) return;
        setShown(r);
        setFailed(false);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [isAdmin, tab, reload]);

  if (!account.ready) return <Screen>{null}</Screen>;
  if (!isAdmin) {
    return (
      <Screen>
        <Wrap max={640} style={{ paddingVertical: 40, gap: 20 }}>
          <H1>Page not found</H1>
          <Button label="Go to the home page" href="/" style={{ alignSelf: 'flex-start' }} />
        </Wrap>
      </Screen>
    );
  }

  const n = (s: Status) => (counts ? ` (${counts[s]})` : '');
  const current = shown?.tab === tab ? shown : null;
  let body;
  if (failed) {
    body = (
      <>
        <P color={t.c.error}>This did not load.</P>
        <Button label="Try again" onPress={() => setReload((x) => x + 1)} style={{ alignSelf: 'flex-start' }} />
      </>
    );
  } else if (!current) {
    body = <P>Loading…</P>;
  } else if (tab === 'ideas') {
    body = current.ideas.length ? (
      current.ideas.map((idea) => <IdeaCard key={idea.id + idea.status} idea={idea} onChanged={() => setReload((x) => x + 1)} />)
    ) : (
      <P color={t.c.muted}>No ideas yet.</P>
    );
  } else {
    const empty = { paid: 'Nothing to make right now.', shipped: 'Nothing shipped yet.', pending: 'No unpaid orders.' }[tab];
    body = current.orders.length ? (
      current.orders.map((o) => <OrderCard key={o.id + o.status} order={o} onChanged={() => setReload((x) => x + 1)} />)
    ) : (
      <P color={t.c.muted}>{empty}</P>
    );
  }

  return (
    <Screen>
      <Wrap max={760} style={{ paddingVertical: 40, gap: 20 }}>
        <H1>Admin dashboard</H1>
        <Seg
          wide
          label="What to show"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'paid' as Tab, label: `To make${n('paid')}` },
            { value: 'shipped' as Tab, label: `Shipped${n('shipped')}` },
            { value: 'pending' as Tab, label: `Not paid${n('pending')}` },
            { value: 'ideas' as Tab, label: `Ideas${newIdeas === null ? '' : ` (${newIdeas})`}` },
          ]}
        />
        {tab === 'pending' ? <Note>These people started checkout but did not finish paying. Do not make these.</Note> : null}
        <View accessibilityLiveRegion="polite" style={{ gap: 20 }}>
          {body}
        </View>
      </Wrap>
    </Screen>
  );
}
