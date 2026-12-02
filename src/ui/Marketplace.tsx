// Attachments and charms in the builder.
//  - AttachmentsSection: the card in the side panel. It lists what is on the cup
//    and has the button that opens the shop.
//  - Shop: the full-screen shop that opens over the builder, with search,
//    product cards, and a box for sending in ideas.
import { useState } from 'react';
import { Image, Modal, ScrollView, Text, View } from 'react-native';

import { attachment, charmCount, CHARM_NAMES, freeHole, placeFor, type Build } from '@/lib/build';
import { searchCatalog, type CatalogItem, type CatalogKind } from '@/lib/catalog';
import { saveIdea } from '@/lib/ideas';
import { useAccount } from '@/state/account';
import { money } from '@/lib/prices';
import { useTheme } from '@/state/look';
import { attachmentImage, charmImage } from '@/three/charms';

import { Button, Card, Field, H1, H2, Note, P, Row, Seg, Stepper, useWide, webBackground } from './kit';

type Change = (patch: Partial<Build>) => void;

function countOf(build: Build, charmId: string): number {
  return Object.values(build.charms).filter((id) => id === charmId).length;
}
function pictureOf(item: CatalogItem, colorHex: string): string {
  return item.kind === 'charm' ? charmImage(item.id) : attachmentImage(item.id, colorHex);
}

// ---------------------------------------------------------------------------
// Side panel card
// ---------------------------------------------------------------------------
export function AttachmentsSection({
  build,
  colorHex,
  change,
  onOpenShop,
}: {
  build: Build;
  colorHex: string;
  change: Change;
  onOpenShop: () => void;
}) {
  const t = useTheme();
  const charms = charmCount(build);
  const used = Object.keys(CHARM_NAMES).filter((id) => countOf(build, id) > 0);
  const onCup = Object.keys(build.parts);
  const without = (id: string) => {
    const parts = { ...build.parts };
    delete parts[id];
    return parts;
  };
  const nothing = !onCup.length && !charms;
  const divider = { gap: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: t.c.line } as const;
  const thumb = (uri: string) => (uri ? <Image source={{ uri }} style={{ width: 40, height: 40 }} accessibilityIgnoresInvertColors /> : null);

  return (
    <Card>
      <H2>2. Attachments and charms</H2>
      <Button label="Browse the shop" onPress={onOpenShop} />
      {nothing ? (
        <Note>Nothing on your cup yet. Open the shop to add attachments and charms.</Note>
      ) : (
        <Note>On your cup now. Drag anything on the cup to move it, or drag it off the cup to remove it.</Note>
      )}

      {onCup.map((id) => {
        const a = attachment(id);
        if (!a) return null;
        const spot = build.parts[id].spot;
        return (
          <View key={id} style={divider}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {thumb(attachmentImage(id, colorHex))}
              <P strong style={{ flex: 1 }}>
                {a.name}
              </P>
              <Button kind="plain" label="Remove" onPress={() => change({ parts: without(id) })} />
            </View>
            {a.mounts.length > 1 ? (
              <Seg
                wide
                label={`Where the ${a.name.toLowerCase()} goes`}
                value={spot}
                onChange={(v) => {
                  const place = placeFor(build, id, v);
                  if (place && v !== spot) change({ parts: { ...build.parts, [id]: place } });
                }}
                options={a.mounts.map((m) => ({ value: m.type, label: m.type === 'base' ? 'Under the base' : 'On the side' }))}
              />
            ) : null}
          </View>
        );
      })}

      {charms ? (
        <View style={divider}>
          <Row>
            <P strong>{charms === 1 ? '1 charm' : `${charms} charms`}</P>
            <Button kind="plain" label="Remove all charms" onPress={() => change({ charms: {} })} />
          </Row>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {used.map((id) => (
              <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {thumb(charmImage(id))}
                <Text style={{ fontFamily: t.font.body, fontSize: 14, color: t.c.ink }}>
                  {CHARM_NAMES[id]} × {countOf(build, id)}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// The shop
// ---------------------------------------------------------------------------
function ProductCard({ item, build, colorHex, change }: { item: CatalogItem; build: Build; colorHex: string; change: Change }) {
  const t = useTheme();
  const wide = useWide(700);
  const picture = pictureOf(item, colorHex);

  let action;
  if (item.kind === 'attachment') {
    const on = !!build.parts[item.id];
    const toggle = () => {
      const parts = { ...build.parts };
      const place = placeFor(build, item.id);
      if (on) delete parts[item.id];
      else if (place) parts[item.id] = place;
      change({ parts });
    };
    action = on ? (
      <Button kind="plain" label={`Remove ${item.name.toLowerCase()}`} onPress={toggle} />
    ) : (
      <Button label="Add to cup" onPress={toggle} />
    );
  } else {
    const n = countOf(build, item.id);
    const hole = freeHole(build);
    const add = () => {
      if (hole) change({ charms: { ...build.charms, [hole]: item.id } });
    };
    const takeOne = () => {
      const keys = Object.keys(build.charms).filter((k) => build.charms[k] === item.id);
      const next = { ...build.charms };
      delete next[keys[keys.length - 1]];
      change({ charms: next });
    };
    action =
      n === 0 ? (
        <Button label={hole ? 'Add to cup' : 'No free holes'} disabled={!hole} onPress={add} />
      ) : (
        <View style={{ alignItems: 'center' }}>
          <Stepper
            text={`${n} on cup`}
            minText={76}
            lessLabel={`One fewer ${item.name} charm`}
            moreLabel={`One more ${item.name} charm`}
            onLess={takeOne}
            onMore={add}
          />
        </View>
      );
  }

  return (
    <Card style={{ flexGrow: 1, flexBasis: wide ? 260 : 150, maxWidth: wide ? 330 : '48.5%', padding: wide ? 18 : 12 }}>
      <View
        style={[
          { height: wide ? 130 : 100, borderRadius: Math.min(t.r.card, 14), alignItems: 'center', justifyContent: 'center', backgroundColor: t.c.stage, overflow: 'hidden' },
          webBackground(t.stageImage),
        ]}>
        {picture ? <Image source={{ uri: picture }} style={{ width: wide ? 96 : 76, height: wide ? 96 : 76 }} accessibilityIgnoresInvertColors /> : null}
      </View>
      <View style={{ gap: 2, flexGrow: 1 }}>
        <H2>{item.kind === 'charm' ? `${item.name} charm` : item.name}</H2>
        <P strong>{money(item.cents)}</P>
        {item.about ? <Note>{item.about}</Note> : null}
      </View>
      {action}
    </Card>
  );
}

export function Shop({
  open,
  onClose,
  build,
  colorHex,
  change,
}: {
  open: boolean;
  onClose: () => void;
  build: Build;
  colorHex: string;
  change: Change;
}) {
  const t = useTheme();
  const wide = useWide(900);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<CatalogKind | 'all'>('all');
  const [idea, setIdea] = useState('');
  const [ideaState, setIdeaState] = useState<'idle' | 'sent' | 'empty' | 'bademail' | 'failed'>('idle');
  // null until typed in: starts as the signed-in account's email
  const [typedEmail, setTypedEmail] = useState<string | null>(null);
  const account = useAccount();
  const ideaEmail = typedEmail ?? account.user?.email ?? '';

  const found = searchCatalog(query, kind);

  const sendIdea = () => {
    const text = idea.trim();
    if (!text) return setIdeaState('empty');
    const email = ideaEmail.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setIdeaState('bademail');
    saveIdea(text, email || undefined)
      .then(() => {
        setIdea('');
        setIdeaState('sent');
      })
      .catch(() => setIdeaState('failed'));
  };

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(10, 14, 18, 0.6)', padding: wide ? 32 : 0, alignItems: 'center' }}>
        <View
          accessibilityViewIsModal
          accessibilityLabel="Shop"
          style={[
            {
              flex: 1, width: '100%', maxWidth: 1080, backgroundColor: t.c.ground, overflow: 'hidden',
              borderRadius: wide ? t.r.card : 0, borderWidth: wide ? t.cardBorder : 0, borderColor: t.c.line,
            },
            webBackground(t.groundImage),
          ]}>
          <View
            style={{
              flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12,
              paddingHorizontal: wide ? 24 : 16, paddingVertical: 12, backgroundColor: t.c.card,
              borderBottomWidth: t.id === 'pop' ? 3 : 1, borderBottomColor: t.c.line,
            }}>
            <H1 size={26}>Shop</H1>
            <Button label="Done" onPress={onClose} style={{ minHeight: 44 }} />
          </View>

          <ScrollView contentContainerStyle={{ padding: wide ? 24 : 16, gap: 16 }} keyboardShouldPersistTaps="handled">
            <View style={{ gap: 12 }}>
              <Field
                label="Search attachments and charms"
                value={query}
                onChangeText={setQuery}
                placeholder="Try snack, tin, star…"
                autoCapitalize="none"
                autoCorrect={false}
                inputMode="search"
              />
              <Seg
                label="Show"
                value={kind}
                onChange={setKind}
                options={[
                  { value: 'all' as const, label: 'All' },
                  { value: 'attachment' as const, label: 'Attachments' },
                  { value: 'charm' as const, label: 'Charms' },
                ]}
              />
              <Note>Everything you add shows up on your cup. Press Done to go back and move things around.</Note>
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: wide ? 16 : 10 }}>
              {found.map((item) => (
                <ProductCard key={item.id} item={item} build={build} colorHex={colorHex} change={change} />
              ))}
            </View>

            <View accessibilityLiveRegion="polite">
              {found.length === 0 ? <P>Nothing in the shop matches “{query.trim()}” yet. Tell us about it below and we may make it.</P> : null}
            </View>

            <Card>
              <H2>Can’t find what you want?</H2>
              <Field
                label="Describe the attachment or charm you would like"
                value={idea}
                onChangeText={(v) => {
                  setIdea(v);
                  if (ideaState !== 'idle') setIdeaState('idle');
                }}
                placeholder="For example: a holder for sunglasses"
                error={ideaState === 'empty' ? 'Type your idea first.' : ideaState === 'failed' ? 'That did not save. Please try again.' : undefined}
                maxLength={300}
                multiline
              />
              <Field
                label="Your email"
                optional
                value={ideaEmail}
                onChangeText={(v) => {
                  setTypedEmail(v);
                  if (ideaState !== 'idle') setIdeaState('idle');
                }}
                error={ideaState === 'bademail' ? 'Enter an email address, like name@example.com, or leave this empty.' : undefined}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                inputMode="email"
              />
              <Note>Add your email if you would like us to tell you when we make it. We will not use it for anything else.</Note>
              <Button kind="plain" label="Send idea" onPress={sendIdea} style={{ alignSelf: 'flex-start' }} />
              <View accessibilityLiveRegion="polite">{ideaState === 'sent' ? <P>Thanks. We have your idea.</P> : null}</View>
            </Card>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
