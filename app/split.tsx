import { useRouter } from 'expo-router';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bed,
  Car,
  Check,
  CheckCircle2,
  Plus,
  Receipt,
  Share2,
  ShoppingBag,
  Sparkles,
  Ticket,
  Trash2,
  UserPlus,
  Users,
  Utensils,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SoftCard } from '@/components/ui/SoftCard';
import { TactileButton } from '@/components/ui/TactileButton';
import {
  SPLIT_CURRENCIES,
  computeTripBalances,
  formatTripShareSummary,
  roundMoney,
  type ExpenseCategory,
  type ExpenseShare,
  type SplitTrip,
} from '@/domain/split';
import { useTheme } from '@/store/FocusCatContext';
import { useLife } from '@/store/LifeContext';
import { fonts, radii, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';

type SubTab = 'expenses' | 'balances' | 'members';

const CATEGORY_OPTIONS: readonly {
  id: ExpenseCategory;
  label: string;
}[] = [
  { id: 'food', label: 'Food' },
  { id: 'stay', label: 'Stay' },
  { id: 'travel', label: 'Travel' },
  { id: 'shopping', label: 'Shop' },
  { id: 'activity', label: 'Fun' },
  { id: 'other', label: 'Other' },
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatMoney(symbol: string, amount: number): string {
  const abs = Math.abs(roundMoney(amount));
  const formatted = Number.isInteger(abs) ? String(abs) : abs.toFixed(2);
  const sep = symbol.length > 1 ? ' ' : '';
  return `${symbol}${sep}${formatted}`;
}

function formatDayLabel(dayKey: string, todayDayKey: string): string {
  if (dayKey === todayDayKey) return 'Today';
  const parts = dayKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dayKey;
  const [y, m, d] = parts;
  const todayParts = todayDayKey.split('-').map(Number);
  if (todayParts.length === 3) {
    const dt = new Date(y, m - 1, d);
    const tDt = new Date(todayParts[0], todayParts[1] - 1, todayParts[2]);
    const diffDays = Math.round((tDt.getTime() - dt.getTime()) / 86_400_000);
    if (diffDays === 1) return 'Yesterday';
  }
  const monthLabel = SHORT_MONTHS[m - 1] ?? String(m);
  return `${monthLabel} ${d}`;
}

function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '?';
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

function sanitizeAmountInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const dotIdx = cleaned.indexOf('.');
  if (dotIdx === -1) return cleaned;
  const head = cleaned.slice(0, dotIdx + 1);
  const tail = cleaned.slice(dotIdx + 1).replace(/\./g, '').slice(0, 2);
  return `${head}${tail}`;
}

function parseAmountInput(raw: string): number {
  const num = Number.parseFloat(raw);
  return Number.isFinite(num) ? num : 0;
}

function CategoryIcon({
  category,
  size = 18,
  color,
}: {
  category: ExpenseCategory;
  size?: number;
  color: string;
}) {
  switch (category) {
    case 'food':
      return <Utensils size={size} color={color} strokeWidth={2.2} />;
    case 'stay':
      return <Bed size={size} color={color} strokeWidth={2.2} />;
    case 'travel':
      return <Car size={size} color={color} strokeWidth={2.2} />;
    case 'shopping':
      return <ShoppingBag size={size} color={color} strokeWidth={2.2} />;
    case 'activity':
      return <Ticket size={size} color={color} strokeWidth={2.2} />;
    default:
      return <Receipt size={size} color={color} strokeWidth={2.2} />;
  }
}

export default function SplitExpensesScreen() {
  const router = useRouter();
  const { colors, isNight } = useTheme();
  const {
    trips,
    todayDayKey,
    createTrip,
    deleteTrip,
    addTripMember,
    removeTripMember,
    addTripExpense,
    deleteTripExpense,
    recordTripSettlement,
  } = useLife();

  const [selectedTripId, setSelectedTripId] = useState<string | null>(
    () => trips[0]?.id ?? null,
  );
  const [subTab, setSubTab] = useState<SubTab>('expenses');
  const [feedbackBanner, setFeedbackBanner] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Members sub-tab inline input
  const [newMemberName, setNewMemberName] = useState('');
  const [memberError, setMemberError] = useState<string | null>(null);
  const memberInputRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);

  // Create Trip modal
  const [showCreateTrip, setShowCreateTrip] = useState(false);
  const [tripNameInput, setTripNameInput] = useState('');
  const [tripCurrency, setTripCurrency] = useState('₹');
  const [tripFriendsRaw, setTripFriendsRaw] = useState('');
  const [tripFriendChips, setTripFriendChips] = useState<string[]>([]);
  const [createTripError, setCreateTripError] = useState<string | null>(null);

  // Add Expense modal
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('food');
  const [expPaidById, setExpPaidById] = useState('');
  const [expSplitMode, setExpSplitMode] = useState<'equal' | 'exact'>('equal');
  const [expParticipantIds, setExpParticipantIds] = useState<string[]>([]);
  const [expExactMap, setExpExactMap] = useState<Record<string, string>>({});
  const [expNote, setExpNote] = useState('');
  const [expError, setExpError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const showToast = (kind: 'success' | 'error', message: string) => {
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    setFeedbackBanner({ kind, message });
    feedbackTimerRef.current = setTimeout(() => {
      setFeedbackBanner(null);
    }, 3400);
  };

  // Resolve active trip safely even if trips are added/deleted
  const activeTrip: SplitTrip | null = useMemo(() => {
    if (trips.length === 0) return null;
    if (selectedTripId) {
      const found = trips.find((t) => t.id === selectedTripId);
      if (found) return found;
    }
    return trips[0];
  }, [trips, selectedTripId]);

  useEffect(() => {
    if (activeTrip && activeTrip.id !== selectedTripId) {
      setSelectedTripId(activeTrip.id);
    } else if (!activeTrip && selectedTripId !== null) {
      setSelectedTripId(null);
    }
  }, [activeTrip, selectedTripId]);

  // Clear member inline error when switching trips
  useEffect(() => {
    setMemberError(null);
  }, [activeTrip?.id]);

  const report = useMemo(
    () => (activeTrip ? computeTripBalances(activeTrip) : null),
    [activeTrip],
  );

  const memberById = useMemo(() => {
    const map = new Map<string, SplitTrip['members'][number]>();
    if (activeTrip) {
      for (const m of activeTrip.members) map.set(m.id, m);
    }
    return map;
  }, [activeTrip]);

  const categoryPalette = useMemo(
    () =>
      ({
        food: {
          bg: colors.peachSoft,
          fg: isNight ? colors.peach : colors.peachDark,
          border: colors.peach,
        },
        stay: {
          bg: colors.lavenderSoft,
          fg: isNight ? colors.lavender : colors.lavenderDark,
          border: colors.lavender,
        },
        travel: {
          bg: colors.skySoft,
          fg: isNight ? colors.sky : colors.skyDark,
          border: colors.sky,
        },
        shopping: {
          bg: colors.blushSoft,
          fg: isNight ? colors.blush : colors.blushDark,
          border: colors.blush,
        },
        activity: {
          bg: colors.honeySoft,
          fg: isNight ? colors.honey : colors.honeyDark,
          border: colors.honey,
        },
        other: {
          bg: colors.sageSoft,
          fg: isNight ? colors.sage : colors.sageDark,
          border: colors.sage,
        },
      }) satisfies Record<ExpenseCategory, { bg: string; fg: string; border: string }>,
    [colors, isNight],
  );

  // High-contrast ink helper for Day/Night semantic chips
  const sageInk = isNight ? colors.sage : colors.sageDark;
  const blushInk = isNight ? colors.blush : colors.blushDark;
  const peachInk = isNight ? colors.peach : colors.peachDark;
  const skyInk = isNight ? colors.sky : colors.skyDark;
  const dangerInk = isNight ? colors.danger : colors.dangerDark;

  // --- Handlers: Create / Delete / Share Trip ---
  const openCreateTripModal = () => {
    haptics.tap();
    setTripNameInput('');
    setTripCurrency('₹');
    setTripFriendsRaw('');
    setTripFriendChips([]);
    setCreateTripError(null);
    setShowCreateTrip(true);
  };

  const addPendingFriendChips = () => {
    const pieces = tripFriendsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (pieces.length === 0) return;
    setTripFriendChips((prev) => {
      const next = [...prev];
      for (const p of pieces) {
        if (!next.some((existing) => existing.toLowerCase() === p.toLowerCase())) {
          next.push(p);
        }
      }
      return next;
    });
    setTripFriendsRaw('');
    haptics.select();
  };

  const handleCreateTripSubmit = () => {
    const name = tripNameInput.trim();
    if (!name) {
      setCreateTripError('Please enter a trip or group name.');
      haptics.warning();
      return;
    }

    const fromInput = tripFriendsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const mergedFriends: string[] = [...tripFriendChips];
    for (const f of fromInput) {
      if (!mergedFriends.some((existing) => existing.toLowerCase() === f.toLowerCase())) {
        mergedFriends.push(f);
      }
    }

    const created = createTrip(name, tripCurrency, mergedFriends);
    setSelectedTripId(created.id);
    setSubTab('expenses');
    setShowCreateTrip(false);
    haptics.success();
    showToast('success', `Created "${created.name}"`);
  };

  const handleShareTrip = async () => {
    if (!activeTrip) return;
    haptics.tap();
    try {
      await Share.share({
        message: formatTripShareSummary(activeTrip),
        title: `${activeTrip.name} — Split Summary`,
      });
    } catch {
      // User dismissed or platform share unavailable
    }
  };

  const handleDeleteTrip = () => {
    if (!activeTrip) return;
    haptics.warning();
    Alert.alert(
      'Delete Trip?',
      `Remove "${activeTrip.name}" and all its expenses and settlements? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const deletedName = activeTrip.name;
            deleteTrip(activeTrip.id);
            haptics.tap();
            showToast('success', `Deleted "${deletedName}"`);
          },
        },
      ],
    );
  };

  // --- Handlers: Members ---
  const handleQuickAddFriend = () => {
    haptics.select();
    setSubTab('members');
    setTimeout(() => {
      memberInputRef.current?.focus();
    }, 120);
  };

  const handleAddMember = () => {
    if (!activeTrip) return;
    const trimmed = newMemberName.trim();
    if (!trimmed) {
      setMemberError('Enter a friend name first.');
      haptics.warning();
      return;
    }
    const res = addTripMember(activeTrip.id, trimmed);
    if (!res.ok) {
      setMemberError(res.error ?? 'Could not add friend.');
      haptics.warning();
      return;
    }
    setMemberError(null);
    setNewMemberName('');
    haptics.success();
    showToast('success', `${trimmed} joined ${activeTrip.name}`);
  };

  const handleRemoveMember = (memberId: string, memberName: string) => {
    if (!activeTrip) return;
    const res = removeTripMember(activeTrip.id, memberId);
    if (!res.ok) {
      const msg = res.error ?? `Cannot remove ${memberName}.`;
      setMemberError(msg);
      haptics.warning();
      Alert.alert('Cannot Remove Member', msg);
      return;
    }
    setMemberError(null);
    haptics.tap();
    showToast('success', `Removed ${memberName}`);
  };

  // --- Handlers: Add / Delete Expense ---
  const openAddExpenseModal = () => {
    if (!activeTrip) return;
    haptics.tap();
    const me = activeTrip.members.find((m) => m.isMe) ?? activeTrip.members[0];
    setExpTitle('');
    setExpAmount('');
    setExpCategory('food');
    setExpPaidById(me?.id ?? '');
    setExpSplitMode('equal');
    setExpParticipantIds(activeTrip.members.map((m) => m.id));
    setExpExactMap({});
    setExpNote('');
    setExpError(null);
    setShowAddExpense(true);
  };

  const toggleParticipant = (memberId: string) => {
    haptics.select();
    setExpError(null);
    setExpParticipantIds((prev) => {
      if (prev.includes(memberId)) {
        return prev.filter((id) => id !== memberId);
      }
      return [...prev, memberId];
    });
  };

  const selectAllParticipants = () => {
    if (!activeTrip) return;
    haptics.select();
    setExpError(null);
    setExpParticipantIds(activeTrip.members.map((m) => m.id));
  };

  const prefillExactEvenly = () => {
    if (!activeTrip) return;
    const total = roundMoney(parseAmountInput(expAmount));
    const targets =
      expParticipantIds.length > 0
        ? expParticipantIds
        : activeTrip.members.map((m) => m.id);
    if (total <= 0 || targets.length === 0) return;

    const totalCents = Math.round(total * 100);
    const base = Math.floor(totalCents / targets.length);
    const remainder = totalCents - base * targets.length;
    const nextMap: Record<string, string> = {};
    targets.forEach((id, idx) => {
      const cents = base + (idx < remainder ? 1 : 0);
      nextMap[id] = (cents / 100).toFixed(2).replace(/\.00$/, '');
    });
    setExpParticipantIds(targets);
    setExpExactMap(nextMap);
    setExpError(null);
    haptics.select();
  };

  const expTotalNumber = useMemo(() => roundMoney(parseAmountInput(expAmount)), [expAmount]);

  const exactSumInfo = useMemo(() => {
    const sum = expParticipantIds.reduce(
      (acc, id) => acc + roundMoney(parseAmountInput(expExactMap[id] ?? '')),
      0,
    );
    const roundedSum = roundMoney(sum);
    const remaining = roundMoney(expTotalNumber - roundedSum);
    return { sum: roundedSum, remaining };
  }, [expParticipantIds, expExactMap, expTotalNumber]);

  const handleSaveExpense = () => {
    if (!activeTrip) return;
    const title = expTitle.trim();
    const amount = roundMoney(parseAmountInput(expAmount));

    let exactShares: ExpenseShare[] | undefined;
    if (expSplitMode === 'exact') {
      exactShares = expParticipantIds.map((memberId) => ({
        memberId,
        amount: roundMoney(parseAmountInput(expExactMap[memberId] ?? '')),
      }));
    }

    const res = addTripExpense(activeTrip.id, {
      title,
      amount,
      category: expCategory,
      paidById: expPaidById,
      splitMode: expSplitMode,
      participantIds: expParticipantIds,
      ...(exactShares ? { exactShares } : {}),
      dayKey: todayDayKey,
      note: expNote,
    });

    if (!res.ok) {
      setExpError(res.error ?? 'Could not save expense.');
      haptics.warning();
      return;
    }

    setShowAddExpense(false);
    setSubTab('expenses');
    haptics.success();
    showToast('success', `Added "${title}"`);
  };

  const handleDeleteExpense = (expenseId: string, expenseTitle: string) => {
    if (!activeTrip) return;
    haptics.warning();
    Alert.alert('Delete Expense?', `Remove "${expenseTitle}" from ${activeTrip.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteTripExpense(activeTrip.id, expenseId);
          haptics.tap();
          showToast('success', `Deleted "${expenseTitle}"`);
        },
      },
    ]);
  };

  // --- Handlers: Settle Up ---
  const handleSettleUp = (
    fromId: string,
    fromName: string,
    toId: string,
    toName: string,
    amount: number,
  ) => {
    if (!activeTrip) return;
    const formatted = formatMoney(activeTrip.currencySymbol, amount);
    haptics.tap();
    Alert.alert(
      'Record Settlement',
      `Mark that ${fromName} paid ${toName} ${formatted}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Settle Up',
          onPress: () => {
            const res = recordTripSettlement(
              activeTrip.id,
              fromId,
              toId,
              amount,
              todayDayKey,
            );
            if (!res.ok) {
              haptics.warning();
              showToast('error', res.error ?? 'Could not record settlement.');
              return;
            }
            haptics.success();
            showToast('success', `Settled! ${fromName} paid ${toName} ${formatted}`);
          },
        },
      ],
    );
  };

  // Sorted expenses newest first
  const sortedExpenses = useMemo(() => {
    if (!activeTrip) return [];
    return [...activeTrip.expenses].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
  }, [activeTrip]);

  const sortedSettlements = useMemo(() => {
    if (!activeTrip) return [];
    return [...activeTrip.settlements].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
  }, [activeTrip]);

  const renderMyNetDisplay = () => {
    if (!activeTrip || !report) return null;
    if (Math.abs(report.myNet) < 0.01) {
      return {
        label: 'Your Net',
        value: 'All settled!',
        color: skyInk,
        bg: colors.skySoft,
      };
    }
    const amt = formatMoney(activeTrip.currencySymbol, Math.abs(report.myNet));
    if (report.myNet > 0) {
      return {
        label: 'You get back',
        value: `+${amt}`,
        color: sageInk,
        bg: colors.sageSoft,
      };
    }
    return {
      label: 'You owe',
      value: amt,
      color: blushInk,
      bg: colors.blushSoft,
    };
  };

  const myNetMeta = renderMyNetDisplay();

  const equalPerPersonPreview = useMemo(() => {
    if (expSplitMode !== 'equal' || expParticipantIds.length === 0 || expTotalNumber <= 0) {
      return null;
    }
    return roundMoney(expTotalNumber / expParticipantIds.length);
  }, [expSplitMode, expParticipantIds.length, expTotalNumber]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.cream }]} edges={['top']}>
      {/* Top Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => {
            haptics.tap();
            router.back();
          }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={[
            styles.backBtn,
            {
              backgroundColor: colors.creamCard,
              borderColor: colors.border,
            },
          ]}
        >
          <ArrowLeft size={20} color={colors.ink} strokeWidth={2.4} />
        </Pressable>

        <View style={styles.headerTextWrap}>
          <Text style={[styles.headerTitle, { color: colors.ink }]} numberOfLines={1}>
            Split Expenses
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.inkMuted }]} numberOfLines={1}>
            Trips, who paid & who owes whom
          </Text>
        </View>

        <TactileButton
          label="New Trip"
          size="sm"
          variant="peach"
          icon={<Plus size={14} color={colors.inkInverse} strokeWidth={2.8} />}
          onPress={openCreateTripModal}
        />
      </View>

      {/* Feedback Banner */}
      {feedbackBanner ? (
        <View style={styles.bannerWrap}>
          <View
            style={[
              styles.banner,
              {
                backgroundColor:
                  feedbackBanner.kind === 'success' ? colors.sageSoft : colors.dangerSoft,
                borderColor:
                  feedbackBanner.kind === 'success' ? colors.sage : colors.danger,
              },
            ]}
          >
            {feedbackBanner.kind === 'success' ? (
              <CheckCircle2 size={16} color={sageInk} strokeWidth={2.4} />
            ) : (
              <AlertCircle size={16} color={dangerInk} strokeWidth={2.4} />
            )}
            <Text
              style={[
                styles.bannerText,
                { color: feedbackBanner.kind === 'success' ? sageInk : dangerInk },
              ]}
              numberOfLines={2}
            >
              {feedbackBanner.message}
            </Text>
            <Pressable
              onPress={() => setFeedbackBanner(null)}
              hitSlop={8}
              accessibilityLabel="Dismiss message"
            >
              <X size={15} color={feedbackBanner.kind === 'success' ? sageInk : dangerInk} />
            </Pressable>
          </View>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Empty State */}
        {!activeTrip || !report ? (
          <View style={styles.emptyWrap}>
            <SoftCard contentStyle={styles.emptyCard} lipHeight={5}>
              <View
                style={[
                  styles.emptyIconCircle,
                  {
                    backgroundColor: colors.peachSoft,
                    borderColor: colors.peach,
                  },
                ]}
              >
                <Users size={40} color={peachInk} strokeWidth={2} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.ink }]}>
                No trips yet
              </Text>
              <Text style={[styles.emptyBody, { color: colors.inkSoft }]}>
                Track trip costs, meals, stays & settle up with zero confusion.
              </Text>
              <TactileButton
                label="Create First Trip"
                variant="peach"
                size="lg"
                fullWidth
                icon={<Sparkles size={18} color={colors.inkInverse} strokeWidth={2.3} />}
                onPress={openCreateTripModal}
              />
            </SoftCard>
          </View>
        ) : (
          <>
            {/* Trip Selector Pills + Quick Share / Delete */}
            <View style={styles.selectorRow}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.tripPillsContent}
                style={styles.flex}
              >
                {trips.map((t) => {
                  const selected = t.id === activeTrip.id;
                  return (
                    <Pressable
                      key={t.id}
                      onPress={() => {
                        haptics.select();
                        setSelectedTripId(t.id);
                      }}
                      style={[
                        styles.tripPill,
                        {
                          backgroundColor: selected ? colors.peach : colors.creamCard,
                          borderColor: selected ? colors.peachDark : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.tripPillText,
                          { color: selected ? colors.inkInverse : colors.inkSoft },
                        ]}
                        numberOfLines={1}
                      >
                        {t.name}
                      </Text>
                      <View
                        style={[
                          styles.tripPillCurr,
                          {
                            backgroundColor: selected
                              ? 'rgba(255,255,255,0.24)'
                              : colors.creamMuted,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.tripPillCurrText,
                            { color: selected ? colors.inkInverse : colors.inkMuted },
                          ]}
                        >
                          {t.currencySymbol}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={styles.selectorActions}>
                <Pressable
                  onPress={handleShareTrip}
                  accessibilityRole="button"
                  accessibilityLabel="Share trip summary"
                  style={[
                    styles.iconActionBtn,
                    {
                      backgroundColor: colors.skySoft,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Share2 size={16} color={skyInk} strokeWidth={2.3} />
                </Pressable>
                <Pressable
                  onPress={handleDeleteTrip}
                  accessibilityRole="button"
                  accessibilityLabel="Delete trip"
                  style={[
                    styles.iconActionBtn,
                    {
                      backgroundColor: colors.dangerSoft,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Trash2 size={16} color={dangerInk} strokeWidth={2.3} />
                </Pressable>
              </View>
            </View>

            {/* Active Trip Overview Card */}
            <SoftCard
              tint={colors.peachTint}
              borderColor={colors.peach}
              lipColor={colors.peachDark}
              lipHeight={5}
              contentStyle={styles.overviewCard}
            >
              <View style={styles.overviewHeader}>
                <View style={styles.flex}>
                  <Text style={[styles.overviewTitle, { color: colors.ink }]} numberOfLines={2}>
                    {activeTrip.name}
                  </Text>
                  <Text style={[styles.overviewMeta, { color: colors.inkSoft }]}>
                    {activeTrip.members.length}{' '}
                    {activeTrip.members.length === 1 ? 'member' : 'members'} •{' '}
                    {activeTrip.expenses.length}{' '}
                    {activeTrip.expenses.length === 1 ? 'expense' : 'expenses'}
                  </Text>
                </View>
                <View
                  style={[
                    styles.currencyBadge,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                    },
                  ]}
                >
                  <Text style={[styles.currencyBadgeText, { color: peachInk }]}>
                    {activeTrip.currencySymbol}
                  </Text>
                </View>
              </View>

              {/* Stats Row */}
              <View style={styles.statsRow}>
                <View
                  style={[
                    styles.statBox,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.statLabel, { color: colors.inkMuted }]}>
                    TOTAL SPENT
                  </Text>
                  <Text
                    style={[styles.statValue, { color: colors.ink }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {formatMoney(activeTrip.currencySymbol, report.totalSpent)}
                  </Text>
                </View>

                {myNetMeta ? (
                  <View
                    style={[
                      styles.statBox,
                      {
                        backgroundColor: myNetMeta.bg,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.statLabel, { color: myNetMeta.color }]}>
                      {myNetMeta.label.toUpperCase()}
                    </Text>
                    <Text
                      style={[styles.statValue, { color: myNetMeta.color }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {myNetMeta.value}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Member Avatars Row */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.avatarsRow}
              >
                {activeTrip.members.map((m) => (
                  <View
                    key={m.id}
                    style={[
                      styles.avatarChip,
                      {
                        backgroundColor: colors.creamCard,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={[styles.avatarCircle, { backgroundColor: m.colorHex }]}>
                      <Text style={styles.avatarInitials}>{getInitials(m.name)}</Text>
                    </View>
                    <Text style={[styles.avatarName, { color: colors.ink }]} numberOfLines={1}>
                      {m.name}
                    </Text>
                  </View>
                ))}
                <Pressable
                  onPress={handleQuickAddFriend}
                  style={[
                    styles.addFriendChip,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.peach,
                    },
                  ]}
                >
                  <UserPlus size={14} color={peachInk} strokeWidth={2.5} />
                  <Text style={[styles.addFriendChipText, { color: peachInk }]}>
                    + Friend
                  </Text>
                </Pressable>
              </ScrollView>
            </SoftCard>

            {/* 3-Way Segmented Pill Switcher */}
            <View
              style={[
                styles.segmentBar,
                {
                  backgroundColor: colors.creamMuted,
                  borderColor: colors.border,
                },
              ]}
            >
              {(
                [
                  { id: 'expenses', label: 'Expenses', count: activeTrip.expenses.length },
                  { id: 'balances', label: 'Balances', count: report.transfers.length },
                  { id: 'members', label: 'Members', count: activeTrip.members.length },
                ] as const
              ).map((tab) => {
                const active = subTab === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    onPress={() => {
                      haptics.select();
                      setSubTab(tab.id);
                    }}
                    style={[
                      styles.segmentItem,
                      active && {
                        backgroundColor: colors.creamCard,
                        borderColor: colors.borderStrong,
                        borderWidth: 1.5,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentLabel,
                        { color: active ? colors.ink : colors.inkMuted },
                      ]}
                      numberOfLines={1}
                    >
                      {tab.label}
                    </Text>
                    {tab.count > 0 ? (
                      <View
                        style={[
                          styles.segmentCount,
                          {
                            backgroundColor: active ? colors.peachSoft : colors.creamDeep,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.segmentCountText,
                            { color: active ? peachInk : colors.inkMuted },
                          ]}
                        >
                          {tab.count}
                        </Text>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>

            {/* SUB-TAB 1: EXPENSES */}
            {subTab === 'expenses' ? (
              <View style={styles.section}>
                <TactileButton
                  label="Add Expense"
                  variant="peach"
                  size="md"
                  fullWidth
                  icon={<Plus size={18} color={colors.inkInverse} strokeWidth={2.8} />}
                  onPress={openAddExpenseModal}
                />

                {sortedExpenses.length === 0 ? (
                  <SoftCard contentStyle={styles.subEmptyCard} lipHeight={4}>
                    <Receipt size={30} color={colors.inkMuted} strokeWidth={2} />
                    <Text style={[styles.subEmptyTitle, { color: colors.ink }]}>
                      No expenses recorded yet
                    </Text>
                    <Text style={[styles.subEmptyBody, { color: colors.inkMuted }]}>
                      Tap &quot;Add Expense&quot; to log dinner, cab rides, stays or tickets.
                    </Text>
                  </SoftCard>
                ) : (
                  <View style={styles.listGap}>
                    {sortedExpenses.map((exp) => {
                      const cat = categoryPalette[exp.category] ?? categoryPalette.other;
                      const payer = memberById.get(exp.paidById)?.name ?? 'Unknown';
                      const splitCount = exp.participantIds.length;
                      const splitLabel = exp.splitMode === 'exact' ? 'exact' : 'equal';
                      return (
                        <SoftCard
                          key={exp.id}
                          contentStyle={styles.expenseCard}
                          lipHeight={4}
                        >
                          <View
                            style={[
                              styles.expenseIcon,
                              {
                                backgroundColor: cat.bg,
                                borderColor: colors.border,
                              },
                            ]}
                          >
                            <CategoryIcon category={exp.category} size={20} color={cat.fg} />
                          </View>

                          <View style={styles.flex}>
                            <Text
                              style={[styles.expenseTitle, { color: colors.ink }]}
                              numberOfLines={1}
                            >
                              {exp.title}
                            </Text>
                            <Text
                              style={[styles.expenseMeta, { color: colors.inkSoft }]}
                              numberOfLines={1}
                            >
                              Paid by {payer} • Split {splitCount} {splitCount === 1 ? 'way' : 'ways'} ({splitLabel})
                            </Text>
                            <Text style={[styles.expenseDate, { color: colors.inkMuted }]}>
                              {formatDayLabel(exp.dayKey, todayDayKey)}
                              {exp.note ? ` • ${exp.note}` : ''}
                            </Text>
                          </View>

                          <View style={styles.expenseRight}>
                            <Text style={[styles.expenseAmount, { color: colors.ink }]}>
                              {formatMoney(activeTrip.currencySymbol, exp.amount)}
                            </Text>
                            <Pressable
                              onPress={() => handleDeleteExpense(exp.id, exp.title)}
                              hitSlop={8}
                              accessibilityRole="button"
                              accessibilityLabel={`Delete ${exp.title}`}
                              style={[
                                styles.expenseDeleteBtn,
                                { backgroundColor: colors.dangerSoft },
                              ]}
                            >
                              <Trash2 size={13} color={dangerInk} strokeWidth={2.3} />
                            </Pressable>
                          </View>
                        </SoftCard>
                      );
                    })}
                  </View>
                )}

                {/* Recorded Settlements (compact section) */}
                {sortedSettlements.length > 0 ? (
                  <View style={styles.settlementsWrap}>
                    <Text style={[styles.miniSectionHeading, { color: colors.inkMuted }]}>
                      RECORDED SETTLEMENTS
                    </Text>
                    <View style={styles.settlementList}>
                      {sortedSettlements.map((s) => {
                        const fromName = memberById.get(s.fromId)?.name ?? 'Someone';
                        const toName = memberById.get(s.toId)?.name ?? 'Someone';
                        return (
                          <View
                            key={s.id}
                            style={[
                              styles.settlementRow,
                              {
                                backgroundColor: colors.sageSoft,
                                borderColor: colors.border,
                              },
                            ]}
                          >
                            <CheckCircle2 size={15} color={sageInk} strokeWidth={2.4} />
                            <Text
                              style={[styles.settlementText, { color: colors.ink }]}
                              numberOfLines={1}
                            >
                              {fromName} paid {toName}{' '}
                              <Text style={{ fontFamily: fonts.black, color: sageInk }}>
                                {formatMoney(activeTrip.currencySymbol, s.amount)}
                              </Text>{' '}
                              • Settled
                            </Text>
                            <Text style={[styles.settlementDate, { color: colors.inkMuted }]}>
                              {formatDayLabel(s.dayKey, todayDayKey)}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* SUB-TAB 2: BALANCES ("Who owes whom") */}
            {subTab === 'balances' ? (
              <View style={styles.section}>
                <Text style={[styles.miniSectionHeading, { color: colors.inkMuted }]}>
                  WHO OWES WHOM
                </Text>

                {report.transfers.length === 0 ? (
                  <SoftCard
                    tint={colors.sageSoft}
                    borderColor={colors.sage}
                    lipColor={colors.sageDark}
                    contentStyle={styles.settledCard}
                  >
                    <View
                      style={[
                        styles.settledIconCircle,
                        { backgroundColor: colors.creamCard },
                      ]}
                    >
                      <CheckCircle2 size={32} color={sageInk} strokeWidth={2.4} />
                    </View>
                    <Text style={[styles.settledTitle, { color: colors.ink }]}>
                      All settled up!
                    </Text>
                    <Text style={[styles.settledBody, { color: colors.inkSoft }]}>
                      Everyone is square on {activeTrip.name}. Zero transfers needed.
                    </Text>
                  </SoftCard>
                ) : (
                  <View style={styles.listGap}>
                    {report.transfers.map((tr) => (
                      <SoftCard
                        key={`${tr.fromId}-${tr.toId}`}
                        contentStyle={styles.transferCard}
                        lipHeight={4}
                      >
                        <View style={styles.transferTop}>
                          <View style={[styles.transferPill, { backgroundColor: colors.blushSoft }]}>
                            <Text style={[styles.transferName, { color: blushInk }]} numberOfLines={1}>
                              {tr.fromName}
                            </Text>
                          </View>
                          <View style={styles.transferArrowWrap}>
                            <Text style={[styles.owesLabel, { color: colors.inkMuted }]}>
                              owes
                            </Text>
                            <ArrowRight size={14} color={colors.inkMuted} strokeWidth={2.5} />
                          </View>
                          <View style={[styles.transferPill, { backgroundColor: colors.sageSoft }]}>
                            <Text style={[styles.transferName, { color: sageInk }]} numberOfLines={1}>
                              {tr.toName}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.transferBottom}>
                          <Text style={[styles.transferAmount, { color: colors.ink }]}>
                            {formatMoney(activeTrip.currencySymbol, tr.amount)}
                          </Text>
                          <TactileButton
                            label="Settle Up"
                            variant="sage"
                            size="sm"
                            icon={<Check size={14} color={colors.inkInverse} strokeWidth={2.8} />}
                            onPress={() =>
                              handleSettleUp(
                                tr.fromId,
                                tr.fromName,
                                tr.toId,
                                tr.toName,
                                tr.amount,
                              )
                            }
                          />
                        </View>
                      </SoftCard>
                    ))}
                  </View>
                )}

                {/* Member Breakdown Card */}
                <Text
                  style={[
                    styles.miniSectionHeading,
                    { color: colors.inkMuted, marginTop: 6 },
                  ]}
                >
                  MEMBER BREAKDOWN
                </Text>
                <SoftCard contentStyle={styles.breakdownCard} lipHeight={4}>
                  {report.memberSummaries.map((m, idx) => {
                    const isPositive = m.net > 0.009;
                    const isNegative = m.net < -0.009;
                    const netColor = isPositive
                      ? sageInk
                      : isNegative
                        ? blushInk
                        : colors.inkMuted;
                    const netLabel = isPositive
                      ? `+${formatMoney(activeTrip.currencySymbol, m.net)}`
                      : isNegative
                        ? `-${formatMoney(activeTrip.currencySymbol, m.net)}`
                        : 'Settled';

                    return (
                      <View
                        key={m.memberId}
                        style={[
                          styles.breakdownRow,
                          idx > 0 && {
                            borderTopWidth: 1,
                            borderTopColor: colors.border,
                            paddingTop: 12,
                          },
                        ]}
                      >
                        <View style={[styles.avatarCircleLg, { backgroundColor: m.colorHex }]}>
                          <Text style={styles.avatarInitialsLg}>{getInitials(m.name)}</Text>
                        </View>
                        <View style={styles.flex}>
                          <View style={styles.nameBadgeRow}>
                            <Text style={[styles.breakdownName, { color: colors.ink }]} numberOfLines={1}>
                              {m.name}
                            </Text>
                            {m.isMe ? (
                              <View style={[styles.youBadge, { backgroundColor: colors.peachSoft }]}>
                                <Text style={[styles.youBadgeText, { color: peachInk }]}>You</Text>
                              </View>
                            ) : null}
                          </View>
                          <Text style={[styles.breakdownMeta, { color: colors.inkMuted }]}>
                            Paid {formatMoney(activeTrip.currencySymbol, m.paid)} • Share{' '}
                            {formatMoney(activeTrip.currencySymbol, m.share)}
                          </Text>
                        </View>
                        <Text style={[styles.breakdownNet, { color: netColor }]}>
                          {netLabel}
                        </Text>
                      </View>
                    );
                  })}
                </SoftCard>

                <TactileButton
                  label="Share Summary"
                  variant="sky"
                  size="md"
                  fullWidth
                  icon={<Share2 size={17} color={colors.inkInverse} strokeWidth={2.4} />}
                  onPress={handleShareTrip}
                />
              </View>
            ) : null}

            {/* SUB-TAB 3: MEMBERS */}
            {subTab === 'members' ? (
              <View style={styles.section}>
                <SoftCard contentStyle={styles.addMemberCard} lipHeight={4}>
                  <Text style={[styles.miniSectionHeading, { color: colors.inkMuted }]}>
                    ADD A FRIEND
                  </Text>
                  <View style={styles.inlineInputRow}>
                    <TextInput
                      ref={memberInputRef}
                      value={newMemberName}
                      onChangeText={(txt) => {
                        setNewMemberName(txt);
                        if (memberError) setMemberError(null);
                      }}
                      placeholder="Friend name..."
                      placeholderTextColor={colors.inkMuted}
                      returnKeyType="done"
                      onSubmitEditing={handleAddMember}
                      style={[
                        styles.input,
                        styles.flex,
                        {
                          backgroundColor: colors.cream,
                          borderColor: colors.borderStrong,
                          color: colors.ink,
                        },
                      ]}
                    />
                    <TactileButton
                      label="Add"
                      variant="peach"
                      size="sm"
                      icon={<Plus size={15} color={colors.inkInverse} strokeWidth={2.8} />}
                      onPress={handleAddMember}
                    />
                  </View>
                  {memberError ? (
                    <View
                      style={[
                        styles.inlineError,
                        { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                      ]}
                    >
                      <AlertCircle size={14} color={dangerInk} strokeWidth={2.4} />
                      <Text style={[styles.inlineErrorText, { color: dangerInk }]}>
                        {memberError}
                      </Text>
                    </View>
                  ) : null}
                </SoftCard>

                <Text style={[styles.miniSectionHeading, { color: colors.inkMuted }]}>
                  TRIP MEMBERS ({activeTrip.members.length})
                </Text>

                <View style={styles.listGap}>
                  {report.memberSummaries.map((m) => {
                    const isPositive = m.net > 0.009;
                    const isNegative = m.net < -0.009;
                    const netColor = isPositive
                      ? sageInk
                      : isNegative
                        ? blushInk
                        : colors.inkMuted;
                    const netLabel = isPositive
                      ? `+${formatMoney(activeTrip.currencySymbol, m.net)}`
                      : isNegative
                        ? `-${formatMoney(activeTrip.currencySymbol, m.net)}`
                        : 'Settled';

                    return (
                      <SoftCard
                        key={m.memberId}
                        contentStyle={styles.memberCard}
                        lipHeight={4}
                      >
                        <View style={[styles.avatarCircleLg, { backgroundColor: m.colorHex }]}>
                          <Text style={styles.avatarInitialsLg}>{getInitials(m.name)}</Text>
                        </View>
                        <View style={styles.flex}>
                          <View style={styles.nameBadgeRow}>
                            <Text style={[styles.memberName, { color: colors.ink }]} numberOfLines={1}>
                              {m.name}
                            </Text>
                            {m.isMe ? (
                              <View style={[styles.youBadge, { backgroundColor: colors.peachSoft }]}>
                                <Text style={[styles.youBadgeText, { color: peachInk }]}>You</Text>
                              </View>
                            ) : null}
                          </View>
                          <Text style={[styles.breakdownMeta, { color: colors.inkMuted }]}>
                            Paid {formatMoney(activeTrip.currencySymbol, m.paid)} • Share{' '}
                            {formatMoney(activeTrip.currencySymbol, m.share)}
                          </Text>
                          <Text style={[styles.memberNetSmall, { color: netColor }]}>
                            Net: {netLabel}
                          </Text>
                        </View>
                        {!m.isMe ? (
                          <Pressable
                            onPress={() => handleRemoveMember(m.memberId, m.name)}
                            accessibilityRole="button"
                            accessibilityLabel={`Remove ${m.name}`}
                            style={[
                              styles.removeMemberBtn,
                              {
                                backgroundColor: colors.dangerSoft,
                                borderColor: colors.border,
                              },
                            ]}
                          >
                            <Trash2 size={15} color={dangerInk} strokeWidth={2.3} />
                          </Pressable>
                        ) : null}
                      </SoftCard>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      {/* CREATE TRIP MODAL */}
      <Modal
        visible={showCreateTrip}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCreateTrip(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <Pressable
            style={styles.modalDismissLayer}
            onPress={() => setShowCreateTrip(false)}
          />
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.cream,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>New Trip or Group</Text>
              <Pressable
                onPress={() => setShowCreateTrip(false)}
                accessibilityLabel="Close modal"
                style={[styles.modalCloseBtn, { backgroundColor: colors.creamMuted }]}
              >
                <X size={18} color={colors.inkSoft} strokeWidth={2.5} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalBody}
            >
              {createTripError ? (
                <View
                  style={[
                    styles.inlineError,
                    { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                  ]}
                >
                  <AlertCircle size={15} color={dangerInk} strokeWidth={2.4} />
                  <Text style={[styles.inlineErrorText, { color: dangerInk }]}>
                    {createTripError}
                  </Text>
                </View>
              ) : null}

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Trip Name</Text>
                <TextInput
                  value={tripNameInput}
                  onChangeText={(txt) => {
                    setTripNameInput(txt);
                    if (createTripError) setCreateTripError(null);
                  }}
                  placeholder="e.g. Goa Weekend"
                  placeholderTextColor={colors.inkMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.creamCard,
                      borderColor: colors.borderStrong,
                      color: colors.ink,
                    },
                  ]}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Currency</Text>
                <View style={styles.wrapRow}>
                  {SPLIT_CURRENCIES.map((cur) => {
                    const active = tripCurrency === cur.symbol;
                    return (
                      <Pressable
                        key={cur.code}
                        onPress={() => {
                          haptics.select();
                          setTripCurrency(cur.symbol);
                        }}
                        style={[
                          styles.chipPill,
                          {
                            backgroundColor: active ? colors.peach : colors.creamCard,
                            borderColor: active ? colors.peachDark : colors.borderStrong,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipPillText,
                            { color: active ? colors.inkInverse : colors.ink },
                          ]}
                        >
                          {cur.symbol}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                  Friends (optional — comma separated or add chips)
                </Text>
                <View style={styles.inlineInputRow}>
                  <TextInput
                    value={tripFriendsRaw}
                    onChangeText={setTripFriendsRaw}
                    placeholder="e.g. Ali, Sara, Sam"
                    placeholderTextColor={colors.inkMuted}
                    returnKeyType="done"
                    onSubmitEditing={addPendingFriendChips}
                    style={[
                      styles.input,
                      styles.flex,
                      {
                        backgroundColor: colors.creamCard,
                        borderColor: colors.borderStrong,
                        color: colors.ink,
                      },
                    ]}
                  />
                  <TactileButton
                    label="Add"
                    size="sm"
                    variant="cream"
                    onPress={addPendingFriendChips}
                  />
                </View>
                {tripFriendChips.length > 0 ? (
                  <View style={styles.wrapRow}>
                    <View
                      style={[
                        styles.friendTag,
                        { backgroundColor: colors.peachSoft, borderColor: colors.peach },
                      ]}
                    >
                      <Text style={[styles.friendTagText, { color: peachInk }]}>You</Text>
                    </View>
                    {tripFriendChips.map((friend) => (
                      <Pressable
                        key={friend}
                        onPress={() => {
                          haptics.select();
                          setTripFriendChips((prev) => prev.filter((f) => f !== friend));
                        }}
                        style={[
                          styles.friendTag,
                          { backgroundColor: colors.creamCard, borderColor: colors.borderStrong },
                        ]}
                      >
                        <Text style={[styles.friendTagText, { color: colors.ink }]}>
                          {friend}
                        </Text>
                        <X size={12} color={colors.inkMuted} strokeWidth={2.6} />
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>

              <TactileButton
                label="Create Trip"
                variant="peach"
                size="lg"
                fullWidth
                onPress={handleCreateTripSubmit}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ADD EXPENSE MODAL */}
      <Modal
        visible={showAddExpense}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAddExpense(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <Pressable
            style={styles.modalDismissLayer}
            onPress={() => setShowAddExpense(false)}
          />
          <View
            style={[
              styles.modalSheet,
              styles.modalSheetTall,
              {
                backgroundColor: colors.cream,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>
                Add Expense{activeTrip ? ` (${activeTrip.currencySymbol})` : ''}
              </Text>
              <Pressable
                onPress={() => setShowAddExpense(false)}
                accessibilityLabel="Close modal"
                style={[styles.modalCloseBtn, { backgroundColor: colors.creamMuted }]}
              >
                <X size={18} color={colors.inkSoft} strokeWidth={2.5} />
              </Pressable>
            </View>

            {activeTrip ? (
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.modalBody}
              >
                {expError ? (
                  <View
                    style={[
                      styles.inlineError,
                      { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
                    ]}
                  >
                    <AlertCircle size={15} color={dangerInk} strokeWidth={2.4} />
                    <Text style={[styles.inlineErrorText, { color: dangerInk }]}>
                      {expError}
                    </Text>
                  </View>
                ) : null}

                {/* Title & Amount */}
                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>What was it?</Text>
                  <TextInput
                    value={expTitle}
                    onChangeText={(txt) => {
                      setExpTitle(txt);
                      if (expError) setExpError(null);
                    }}
                    placeholder="e.g. Beachside Dinner"
                    placeholderTextColor={colors.inkMuted}
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.creamCard,
                        borderColor: colors.borderStrong,
                        color: colors.ink,
                      },
                    ]}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                    Amount ({activeTrip.currencySymbol})
                  </Text>
                  <TextInput
                    value={expAmount}
                    onChangeText={(txt) => {
                      setExpAmount(sanitizeAmountInput(txt));
                      if (expError) setExpError(null);
                    }}
                    placeholder="0.00"
                    placeholderTextColor={colors.inkMuted}
                    keyboardType="decimal-pad"
                    style={[
                      styles.input,
                      styles.amountInput,
                      {
                        backgroundColor: colors.creamCard,
                        borderColor: colors.borderStrong,
                        color: colors.ink,
                      },
                    ]}
                  />
                </View>

                {/* Category Icon Pills */}
                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Category</Text>
                  <View style={styles.wrapRow}>
                    {CATEGORY_OPTIONS.map((opt) => {
                      const active = expCategory === opt.id;
                      const cat = categoryPalette[opt.id];
                      return (
                        <Pressable
                          key={opt.id}
                          onPress={() => {
                            haptics.select();
                            setExpCategory(opt.id);
                          }}
                          style={[
                            styles.catPill,
                            {
                              backgroundColor: active ? cat.bg : colors.creamCard,
                              borderColor: active ? cat.border : colors.borderStrong,
                            },
                          ]}
                        >
                          <CategoryIcon
                            category={opt.id}
                            size={15}
                            color={active ? cat.fg : colors.inkMuted}
                          />
                          <Text
                            style={[
                              styles.catPillText,
                              { color: active ? cat.fg : colors.inkSoft },
                            ]}
                          >
                            {opt.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* Paid By */}
                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Paid by</Text>
                  <View style={styles.wrapRow}>
                    {activeTrip.members.map((m) => {
                      const active = expPaidById === m.id;
                      return (
                        <Pressable
                          key={m.id}
                          onPress={() => {
                            haptics.select();
                            setExpPaidById(m.id);
                          }}
                          style={[
                            styles.memberSelectChip,
                            {
                              backgroundColor: active ? colors.sage : colors.creamCard,
                              borderColor: active ? colors.sageDark : colors.borderStrong,
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.avatarMini,
                              { backgroundColor: active ? colors.creamCard : m.colorHex },
                            ]}
                          >
                            <Text style={styles.avatarMiniText}>{getInitials(m.name)}</Text>
                          </View>
                          <Text
                            style={[
                              styles.memberSelectText,
                              { color: active ? colors.inkInverse : colors.ink },
                            ]}
                          >
                            {m.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* Split Mode Toggle */}
                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>Split mode</Text>
                  <View
                    style={[
                      styles.splitToggle,
                      {
                        backgroundColor: colors.creamMuted,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    {(['equal', 'exact'] as const).map((mode) => {
                      const active = expSplitMode === mode;
                      return (
                        <Pressable
                          key={mode}
                          onPress={() => {
                            haptics.select();
                            setExpSplitMode(mode);
                            setExpError(null);
                          }}
                          style={[
                            styles.splitToggleBtn,
                            active && {
                              backgroundColor: colors.creamCard,
                              borderColor: colors.borderStrong,
                              borderWidth: 1.5,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.splitToggleText,
                              { color: active ? colors.ink : colors.inkMuted },
                            ]}
                          >
                            {mode === 'equal' ? 'Equal' : 'Exact'}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* Split Between Multi-Select */}
                <View style={styles.fieldGroup}>
                  <View style={styles.labelRowBetween}>
                    <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                      Split between ({expParticipantIds.length})
                    </Text>
                    <Pressable onPress={selectAllParticipants} hitSlop={8}>
                      <Text style={[styles.shortcutText, { color: peachInk }]}>Select All</Text>
                    </Pressable>
                  </View>
                  <View style={styles.wrapRow}>
                    {activeTrip.members.map((m) => {
                      const selected = expParticipantIds.includes(m.id);
                      return (
                        <Pressable
                          key={m.id}
                          onPress={() => toggleParticipant(m.id)}
                          style={[
                            styles.memberSelectChip,
                            {
                              backgroundColor: selected ? colors.peachSoft : colors.creamCard,
                              borderColor: selected ? colors.peach : colors.borderStrong,
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.checkDot,
                              {
                                backgroundColor: selected ? colors.peach : 'transparent',
                                borderColor: selected ? colors.peachDark : colors.borderStrong,
                              },
                            ]}
                          >
                            {selected ? (
                              <Check size={10} color={colors.inkInverse} strokeWidth={3.2} />
                            ) : null}
                          </View>
                          <Text
                            style={[
                              styles.memberSelectText,
                              { color: selected ? colors.ink : colors.inkMuted },
                            ]}
                          >
                            {m.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  {/* Equal Live Preview */}
                  {expSplitMode === 'equal' && equalPerPersonPreview !== null ? (
                    <View
                      style={[
                        styles.previewBox,
                        { backgroundColor: colors.skySoft, borderColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.previewText, { color: skyInk }]}>
                        Each person pays{' '}
                        <Text style={{ fontFamily: fonts.black }}>
                          {formatMoney(activeTrip.currencySymbol, equalPerPersonPreview)}
                        </Text>{' '}
                        ({expParticipantIds.length}{' '}
                        {expParticipantIds.length === 1 ? 'way' : 'ways'})
                      </Text>
                    </View>
                  ) : null}

                  {/* Exact Inputs + Remaining Validator */}
                  {expSplitMode === 'exact' ? (
                    <View
                      style={[
                        styles.exactBox,
                        {
                          backgroundColor: colors.creamCard,
                          borderColor: colors.borderStrong,
                        },
                      ]}
                    >
                      <View style={styles.labelRowBetween}>
                        <View
                          style={[
                            styles.remainingBadge,
                            {
                              backgroundColor:
                                Math.abs(exactSumInfo.remaining) <= 0.02 && expTotalNumber > 0
                                  ? colors.sageSoft
                                  : colors.blushSoft,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.remainingText,
                              {
                                color:
                                  Math.abs(exactSumInfo.remaining) <= 0.02 && expTotalNumber > 0
                                    ? sageInk
                                    : blushInk,
                              },
                            ]}
                          >
                            Remaining:{' '}
                            {exactSumInfo.remaining < 0 ? '-' : ''}
                            {activeTrip.currencySymbol}
                            {activeTrip.currencySymbol.length > 1 ? ' ' : ''}
                            {Math.abs(exactSumInfo.remaining).toFixed(2)}
                          </Text>
                        </View>
                        <Pressable onPress={prefillExactEvenly} hitSlop={8}>
                          <Text style={[styles.shortcutText, { color: skyInk }]}>
                            Split evenly
                          </Text>
                        </Pressable>
                      </View>

                      {expParticipantIds.length === 0 ? (
                        <Text style={[styles.hintText, { color: colors.inkMuted }]}>
                          Select participants above to enter exact shares.
                        </Text>
                      ) : (
                        expParticipantIds.map((pid) => {
                          const mem = memberById.get(pid);
                          if (!mem) return null;
                          return (
                            <View key={pid} style={styles.exactRow}>
                              <View
                                style={[
                                  styles.avatarCircle,
                                  { backgroundColor: mem.colorHex },
                                ]}
                              >
                                <Text style={styles.avatarInitials}>
                                  {getInitials(mem.name)}
                                </Text>
                              </View>
                              <Text
                                style={[styles.exactName, { color: colors.ink }]}
                                numberOfLines={1}
                              >
                                {mem.name}
                              </Text>
                              <TextInput
                                value={expExactMap[pid] ?? ''}
                                onChangeText={(txt) => {
                                  const clean = sanitizeAmountInput(txt);
                                  setExpExactMap((prev) => ({ ...prev, [pid]: clean }));
                                  if (expError) setExpError(null);
                                }}
                                placeholder="0.00"
                                placeholderTextColor={colors.inkMuted}
                                keyboardType="decimal-pad"
                                style={[
                                  styles.exactInput,
                                  {
                                    backgroundColor: colors.cream,
                                    borderColor: colors.borderStrong,
                                    color: colors.ink,
                                  },
                                ]}
                              />
                            </View>
                          );
                        })
                      )}
                    </View>
                  ) : null}
                </View>

                {/* Optional Note */}
                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.inkSoft }]}>
                    Note (optional)
                  </Text>
                  <TextInput
                    value={expNote}
                    onChangeText={setExpNote}
                    placeholder="e.g. Paid via UPI, included tip"
                    placeholderTextColor={colors.inkMuted}
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.creamCard,
                        borderColor: colors.borderStrong,
                        color: colors.ink,
                      },
                    ]}
                  />
                </View>

                <TactileButton
                  label="Save Expense"
                  variant="peach"
                  size="lg"
                  fullWidth
                  onPress={handleSaveExpense}
                />
              </ScrollView>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    fontFamily: fonts.black,
    fontSize: 21,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    marginTop: 1,
  },
  bannerWrap: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 6,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1.5,
  },
  bannerText: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xxxl,
    gap: 14,
  },
  emptyWrap: {
    paddingTop: spacing.xl,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 22,
    gap: 12,
  },
  emptyIconCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: fonts.black,
    fontSize: 22,
  },
  emptyBody: {
    fontFamily: fonts.semiBold,
    fontSize: 14.5,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 6,
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tripPillsContent: {
    gap: 8,
    paddingVertical: 2,
    paddingRight: 4,
  },
  tripPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    maxWidth: 190,
  },
  tripPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 13.5,
  },
  tripPillCurr: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  tripPillCurrText: {
    fontFamily: fonts.black,
    fontSize: 10.5,
  },
  selectorActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overviewCard: {
    gap: 14,
    padding: 16,
  },
  overviewHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  overviewTitle: {
    fontFamily: fonts.black,
    fontSize: 22,
    letterSpacing: -0.3,
  },
  overviewMeta: {
    fontFamily: fonts.bold,
    fontSize: 12.5,
    marginTop: 2,
  },
  currencyBadge: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  currencyBadgeText: {
    fontFamily: fonts.black,
    fontSize: 13,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1.5,
    paddingVertical: 12,
    paddingHorizontal: 13,
    gap: 3,
  },
  statLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 10.5,
    letterSpacing: 0.6,
  },
  statValue: {
    fontFamily: fonts.black,
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  avatarsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  avatarChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 5,
    paddingRight: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  avatarCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontFamily: fonts.black,
    fontSize: 10.5,
    color: '#2A1F1A',
  },
  avatarCircleLg: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitialsLg: {
    fontFamily: fonts.black,
    fontSize: 13,
    color: '#2A1F1A',
  },
  avatarMini: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarMiniText: {
    fontFamily: fonts.black,
    fontSize: 8.5,
    color: '#2A1F1A',
  },
  avatarName: {
    fontFamily: fonts.bold,
    fontSize: 12.5,
    maxWidth: 90,
  },
  addFriendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  addFriendChipText: {
    fontFamily: fonts.extraBold,
    fontSize: 12.5,
  },
  segmentBar: {
    flexDirection: 'row',
    borderRadius: radii.pill,
    borderWidth: 1.5,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: radii.pill,
  },
  segmentLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 13,
  },
  segmentCount: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radii.pill,
  },
  segmentCountText: {
    fontFamily: fonts.black,
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  section: {
    gap: 12,
  },
  listGap: {
    gap: 10,
  },
  miniSectionHeading: {
    fontFamily: fonts.extraBold,
    fontSize: 11,
    letterSpacing: 0.7,
    paddingHorizontal: 2,
  },
  subEmptyCard: {
    alignItems: 'center',
    paddingVertical: 26,
    paddingHorizontal: 18,
    gap: 8,
  },
  subEmptyTitle: {
    fontFamily: fonts.black,
    fontSize: 16.5,
  },
  subEmptyBody: {
    fontFamily: fonts.semiBold,
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 19,
  },
  expenseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
  },
  expenseIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseTitle: {
    fontFamily: fonts.black,
    fontSize: 15.5,
  },
  expenseMeta: {
    fontFamily: fonts.bold,
    fontSize: 12,
    marginTop: 2,
  },
  expenseDate: {
    fontFamily: fonts.semiBold,
    fontSize: 11.5,
    marginTop: 2,
  },
  expenseRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  expenseAmount: {
    fontFamily: fonts.black,
    fontSize: 15.5,
    fontVariant: ['tabular-nums'],
  },
  expenseDeleteBtn: {
    width: 26,
    height: 26,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settlementsWrap: {
    marginTop: 6,
    gap: 8,
  },
  settlementList: {
    gap: 7,
  },
  settlementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1.5,
  },
  settlementText: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 12.5,
  },
  settlementDate: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
  },
  settledCard: {
    alignItems: 'center',
    paddingVertical: 26,
    paddingHorizontal: 20,
    gap: 8,
  },
  settledIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  settledTitle: {
    fontFamily: fonts.black,
    fontSize: 20,
  },
  settledBody: {
    fontFamily: fonts.semiBold,
    fontSize: 13.5,
    textAlign: 'center',
  },
  transferCard: {
    gap: 12,
    padding: 14,
  },
  transferTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  transferPill: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    alignItems: 'center',
  },
  transferName: {
    fontFamily: fonts.extraBold,
    fontSize: 13.5,
  },
  transferArrowWrap: {
    alignItems: 'center',
    gap: 1,
  },
  owesLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  transferBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  transferAmount: {
    fontFamily: fonts.black,
    fontSize: 21,
    fontVariant: ['tabular-nums'],
  },
  breakdownCard: {
    gap: 12,
    padding: 15,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  breakdownName: {
    fontFamily: fonts.black,
    fontSize: 15,
  },
  youBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  youBadgeText: {
    fontFamily: fonts.extraBold,
    fontSize: 10,
  },
  breakdownMeta: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    marginTop: 2,
  },
  breakdownNet: {
    fontFamily: fonts.black,
    fontSize: 14.5,
    fontVariant: ['tabular-nums'],
  },
  addMemberCard: {
    gap: 10,
    padding: 14,
  },
  inlineInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    borderWidth: 1.5,
    borderRadius: radii.md,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontFamily: fonts.bold,
    fontSize: 14.5,
  },
  amountInput: {
    fontFamily: fonts.black,
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  inlineError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: radii.sm,
    borderWidth: 1.5,
  },
  inlineErrorText: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 12.5,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
  },
  memberName: {
    fontFamily: fonts.black,
    fontSize: 15.5,
  },
  memberNetSmall: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },
  removeMemberBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(18, 13, 10, 0.55)',
  },
  modalDismissLayer: {
    flex: 1,
  },
  modalSheet: {
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    maxHeight: '86%',
    paddingBottom: Platform.OS === 'ios' ? 28 : 18,
  },
  modalSheetTall: {
    maxHeight: '92%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  modalTitle: {
    fontFamily: fonts.black,
    fontSize: 20,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xs,
    paddingBottom: spacing.lg,
    gap: 14,
  },
  fieldGroup: {
    gap: 7,
  },
  fieldLabel: {
    fontFamily: fonts.extraBold,
    fontSize: 12.5,
  },
  labelRowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  shortcutText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chipPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    minWidth: 48,
    alignItems: 'center',
  },
  chipPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 13.5,
  },
  friendTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  friendTagText: {
    fontFamily: fonts.bold,
    fontSize: 12.5,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  catPillText: {
    fontFamily: fonts.extraBold,
    fontSize: 12.5,
  },
  memberSelectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 7,
    paddingRight: 11,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  memberSelectText: {
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  checkDot: {
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splitToggle: {
    flexDirection: 'row',
    borderRadius: radii.pill,
    borderWidth: 1.5,
    padding: 4,
    gap: 4,
  },
  splitToggleBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: radii.pill,
  },
  splitToggleText: {
    fontFamily: fonts.extraBold,
    fontSize: 13.5,
  },
  previewBox: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    paddingHorizontal: 13,
    paddingVertical: 10,
    marginTop: 2,
  },
  previewText: {
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  exactBox: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    padding: 12,
    gap: 10,
    marginTop: 2,
  },
  remainingBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  remainingText: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  hintText: {
    fontFamily: fonts.semiBold,
    fontSize: 12.5,
  },
  exactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  exactName: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 14,
  },
  exactInput: {
    width: 96,
    borderWidth: 1.5,
    borderRadius: radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontFamily: fonts.extraBold,
    fontSize: 14,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
});
