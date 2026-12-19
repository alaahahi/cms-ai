import AppLayout from '@/Layouts/app-layout';
import BookingForm from '@/Components/hc/booking-form';
import { Modal, ModalFooter } from '@/Components/hc/modal';
import { Badge, Field, Flash, PageHeader, SelectField, ToolbarButton } from '@/Components/hc/ui';
import { Card } from '@/Components/hc/ui';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';

type Member = { id?: number; name?: string; relation?: string };
type Sub = {
    id: number;
    status?: string;
    phone_number?: string;
    address?: string;
    source?: string;
    subscription_number?: string;
    members?: Member[];
    legacy_profile?: { name?: string; phone_number?: string; card_number?: string; address?: string; family_name?: string };
    subscriber?: { name?: string };
};

type Doctor = { name: string; specialty?: string };

const statusLabel = (status?: string) =>
    ({ pending: 'معلق', active: 'نشط', expired: 'منتهي', cancelled: 'ملغي' } as Record<string, string>)[String(status || '')] ||
    status ||
    '—';

const statusTone = (status?: string): 'ok' | 'warn' | 'danger' | 'default' => {
    const s = String(status || '').toLowerCase();
    if (s === 'active' || status === 'نشط') return 'ok';
    if (s === 'pending' || status === 'معلق') return 'warn';
    if (s === 'cancelled' || s === 'expired' || status === 'ملغي') return 'danger';
    return 'default';
};

const subscriberNameOf = (item: Sub) => {
    const self = (item.members || []).find((m) => m.relation === 'self');
    return self?.name || item.legacy_profile?.name || item.subscriber?.name || 'بدون اسم';
};

const cardNumberOf = (item: Sub) => item.legacy_profile?.card_number || item.subscription_number || '';
const phoneOf = (item: Sub) => item.phone_number || item.legacy_profile?.phone_number || '';

const familyMembersForForm = (item: Sub) => {
    const fromMembers = (item.members || [])
        .filter((m) => m.relation !== 'self')
        .map((m) => m.name)
        .filter(Boolean);
    if (fromMembers.length) return fromMembers.join('، ');
    return item.legacy_profile?.family_name?.trim() || '';
};

const familyList = (item: Sub) => (item.members || []).filter((m) => m.relation !== 'self' && m.name);

export default function SubscriptionsIndex({
    subscriptions = [],
    statusOptions = ['pending', 'active', 'expired', 'cancelled'],
    bookingDoctors = [],
    bookingSlots = [],
    filters = {},
}: {
    subscriptions?: Sub[];
    statusOptions?: string[];
    bookingDoctors?: Doctor[];
    bookingSlots?: string[];
    filters?: { status?: string | null; q?: string | null; trashed?: boolean };
}) {
    const { url: pageUrl, props } = usePage();
    const flash = (props as { flash?: { success?: string } }).flash;
    const viewingTrash = !!filters.trashed;
    const [search, setSearch] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [showDetails, setShowDetails] = useState(false);
    const [showBooking, setShowBooking] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [activeItem, setActiveItem] = useState<Sub | null>(null);
    const [cardCheckLoading, setCardCheckLoading] = useState(false);
    const [cardCheckError, setCardCheckError] = useState('');
    const [busyId, setBusyId] = useState<number | null>(null);

    const form = useForm({
        name: '',
        phone_number: '',
        card_number: '',
        address: '',
        family_name: '',
        status: 'active',
        source: 'erp',
    });

    const isEditing = editingId != null;

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return subscriptions;
        return subscriptions.filter((item) =>
            [subscriberNameOf(item), cardNumberOf(item), phoneOf(item), item.subscription_number, item.status, ...(item.members || []).map((m) => m.name)]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()
                .includes(q),
        );
    }, [subscriptions, search]);

    const resetForm = () => {
        form.reset();
        form.setData({ name: '', phone_number: '', card_number: '', address: '', family_name: '', status: 'active', source: 'erp' });
        form.clearErrors();
        setCardCheckError('');
        setEditingId(null);
    };

    const openCreate = () => {
        resetForm();
        setShowForm(true);
    };

    const openEdit = (item: Sub) => {
        setEditingId(item.id);
        form.setData({
            name: subscriberNameOf(item) === 'بدون اسم' ? '' : subscriberNameOf(item),
            phone_number: item.phone_number || item.legacy_profile?.phone_number || '',
            card_number: cardNumberOf(item),
            address: item.address || item.legacy_profile?.address || '',
            family_name: familyMembersForForm(item),
            status: item.status || 'active',
            source: item.source || 'erp',
        });
        form.clearErrors();
        setCardCheckError('');
        setShowDetails(false);
        setShowForm(true);
    };

    const openBooking = (item: Sub) => {
        setActiveItem(item);
        setShowDetails(false);
        setShowBooking(true);
    };

    // "إدخال بطاقة" from anywhere lands here with ?new=1.
    useEffect(() => {
        if (new URLSearchParams(window.location.search).get('new')) openCreate();
    }, [pageUrl]);

    const checkCardNumberUnique = async () => {
        const cardNumber = String(form.data.card_number || '').trim();
        setCardCheckError('');
        if (!cardNumber) {
            setCardCheckError('رقم البطاقة مطلوب');
            return false;
        }
        setCardCheckLoading(true);
        try {
            const params: Record<string, string | number> = { card_number: cardNumber };
            if (editingId) params.exclude_id = editingId;
            const response = await fetch(route('erp.subscriptions.check-card-number', params), {
                headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                credentials: 'same-origin',
            });
            const data = await response.json();
            if (!data.available) {
                setCardCheckError(data.message || 'رقم البطاقة مستخدم مسبقاً');
                return false;
            }
            return true;
        } catch {
            setCardCheckError('تعذر التحقق من رقم البطاقة');
            return false;
        } finally {
            setCardCheckLoading(false);
        }
    };

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (form.processing || cardCheckLoading) return;
        const ok = await checkCardNumberUnique();
        if (!ok) return;
        const cardNumber = String(form.data.card_number).trim();
        const creating = !isEditing;
        const opts = {
            onSuccess: (page: { props: unknown }) => {
                setShowForm(false);
                resetForm();
                if (!creating) return;
                // Offer the next step straight away: book an appointment for the new card.
                const created = (page.props as { subscriptions?: Sub[] }).subscriptions?.find((s) => cardNumberOf(s) === cardNumber);
                if (created) {
                    setActiveItem(created);
                    setShowDetails(true);
                }
            },
        };
        if (isEditing && editingId) form.put(route('erp.subscriptions.update', editingId), opts);
        else form.post(route('erp.subscriptions.store'), opts);
    };

    const toggleTrash = () => {
        router.get(
            route('erp.subscriptions.index'),
            viewingTrash ? {} : { trashed: 1 },
            { preserveState: false, preserveScroll: true },
        );
    };

    const confirmDelete = (item: Sub) => {
        if (!window.confirm('تأكيد الحذف')) return;
        setBusyId(item.id);
        router.delete(route('erp.subscriptions.destroy', item.id), {
            preserveScroll: true,
            onFinish: () => setBusyId(null),
        });
    };

    const restoreItem = (item: Sub) => {
        setBusyId(item.id);
        router.post(
            route('erp.subscriptions.restore', item.id),
            {},
            {
                preserveScroll: true,
                onFinish: () => setBusyId(null),
            },
        );
    };

    return (
        <AppLayout title="البطاقات">
            <Head title="البطاقات" />
            <PageHeader
                title={viewingTrash ? 'المحذوفات' : 'البطاقات'}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <ToolbarButton onClick={toggleTrash} danger={!viewingTrash}>
                            {viewingTrash ? 'البطاقات' : 'المحذوفات'}
                        </ToolbarButton>
                        {!viewingTrash && (
                            <ToolbarButton primary onClick={openCreate}>
                                + جديد
                            </ToolbarButton>
                        )}
                    </div>
                }
            />
            <Flash message={flash?.success} />

            {filters.q && (
                <p className="text-muted mb-3 text-sm">
                    نتائج البحث عن «{filters.q}» —{' '}
                    <button type="button" className="text-teal font-semibold" onClick={() => router.get(route('erp.subscriptions.index'))}>
                        عرض الكل
                    </button>
                </p>
            )}

            <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        type="search"
                        className="control min-w-[220px] flex-1"
                        placeholder="بحث بالاسم أو الهاتف أو رقم البطاقة"
                    />
                    <div className="text-muted text-sm">
                        <span className="text-ink font-bold">{filtered.length}</span> نتيجة
                    </div>
                </div>

                {!subscriptions.length ? (
                    <div className="px-4 py-10 text-center">
                        <p className="font-semibold">{viewingTrash ? 'لا توجد محذوفات' : 'لا يوجد أحد بعد'}</p>
                        {!viewingTrash && (
                            <ToolbarButton primary className="mt-4" onClick={openCreate}>
                                + جديد
                            </ToolbarButton>
                        )}
                    </div>
                ) : !filtered.length ? (
                    <div className="px-4 py-10 text-center font-semibold">لا توجد نتائج للبحث</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[720px] text-sm">
                            <thead>
                                <tr className="bg-shell text-muted border-b text-center text-xs">
                                    <th className="px-3 py-2.5">الاسم</th>
                                    <th className="px-3 py-2.5">الهاتف</th>
                                    <th className="px-3 py-2.5">رقم البطاقة</th>
                                    <th className="px-3 py-2.5">الحالة</th>
                                    <th className="px-3 py-2.5">إجراءات</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((item) => (
                                    <tr key={item.id} className="border-b text-center last:border-0 hover:bg-shell">
                                        <td className="px-3 py-2.5 font-semibold">{subscriberNameOf(item)}</td>
                                        <td className="px-3 py-2.5" dir="ltr">
                                            {phoneOf(item) || '—'}
                                        </td>
                                        <td className="px-3 py-2.5 font-mono" dir="ltr">
                                            {cardNumberOf(item) || item.subscription_number || '—'}
                                        </td>
                                        <td className="px-3 py-2.5">
                                            <Badge tone={statusTone(item.status)}>{statusLabel(item.status)}</Badge>
                                        </td>
                                        <td className="px-3 py-2.5">
                                            <div className="flex flex-wrap justify-center gap-2">
                                                {viewingTrash ? (
                                                    <ToolbarButton
                                                        small
                                                        primary
                                                        disabled={busyId === item.id}
                                                        onClick={() => restoreItem(item)}
                                                    >
                                                        استعادة
                                                    </ToolbarButton>
                                                ) : (
                                                    <>
                                                        <ToolbarButton small onClick={() => { setActiveItem(item); setShowDetails(true); }}>
                                                            عرض
                                                        </ToolbarButton>
                                                        <ToolbarButton small onClick={() => openEdit(item)}>
                                                            تعديل
                                                        </ToolbarButton>
                                                        <ToolbarButton small primary onClick={() => openBooking(item)}>
                                                            حجز موعد
                                                        </ToolbarButton>
                                                        <ToolbarButton
                                                            small
                                                            danger
                                                            disabled={busyId === item.id}
                                                            onClick={() => confirmDelete(item)}
                                                        >
                                                            حذف
                                                        </ToolbarButton>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>

            <Modal
                show={showForm}
                title={isEditing ? 'تعديل بطاقة' : 'إدخال بطاقة'}
                busy={form.processing || cardCheckLoading}
                onClose={() => {
                    if (!form.processing && !cardCheckLoading) {
                        setShowForm(false);
                        resetForm();
                    }
                }}
                wide
            >
                <form className="space-y-3" onSubmit={submit}>
                    <Field label="الاسم" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required />
                    <Field label="الهاتف" dir="ltr" value={form.data.phone_number} onChange={(e) => form.setData('phone_number', e.target.value)} required />
                    <Field
                        label="رقم البطاقة"
                        dir="ltr"
                        value={form.data.card_number}
                        onChange={(e) => {
                            form.setData('card_number', e.target.value);
                            setCardCheckError('');
                        }}
                        onBlur={() => void checkCardNumberUnique()}
                        error={cardCheckError || form.errors.card_number}
                        required
                    />
                    {isEditing && (
                        <SelectField label="الحالة" value={form.data.status} onChange={(e) => form.setData('status', e.target.value)}>
                            {statusOptions.map((st) => (
                                <option key={st} value={st}>
                                    {statusLabel(st)}
                                </option>
                            ))}
                        </SelectField>
                    )}
                    <Field
                        label="أفراد العائلة"
                        value={form.data.family_name}
                        onChange={(e) => form.setData('family_name', e.target.value)}
                        placeholder="أحمد، فاطمة"
                    />
                    <Field label="العنوان" value={form.data.address} onChange={(e) => form.setData('address', e.target.value)} />
                    <ModalFooter>
                        <ToolbarButton type="button" onClick={() => { setShowForm(false); resetForm(); }}>
                            إلغاء
                        </ToolbarButton>
                        <ToolbarButton type="submit" primary disabled={form.processing || !!cardCheckError}>
                            حفظ
                        </ToolbarButton>
                    </ModalFooter>
                </form>
            </Modal>

            <Modal show={showDetails} title="التفاصيل" onClose={() => setShowDetails(false)} wide>
                {activeItem && (
                    <div className="space-y-5 text-center">
                        <div>
                            <p className="text-2xl font-bold">{subscriberNameOf(activeItem)}</p>
                            <p className="mt-2">
                                <Badge tone={statusTone(activeItem.status)}>{statusLabel(activeItem.status)}</Badge>
                            </p>
                        </div>
                        {familyList(activeItem).length > 0 && (
                            <div className="space-y-1 text-muted text-lg">
                                {familyList(activeItem).map((m) => (
                                    <p key={m.id || m.name}>{m.name}</p>
                                ))}
                            </div>
                        )}
                        <div className="flex flex-col gap-2">
                            <ToolbarButton primary className="h-10 w-full justify-center" onClick={() => openBooking(activeItem)}>
                                حجز موعد
                            </ToolbarButton>
                            <ToolbarButton className="h-10 w-full justify-center" onClick={() => openEdit(activeItem)}>
                                تعديل
                            </ToolbarButton>
                            <ToolbarButton className="h-10 w-full justify-center" onClick={() => setShowDetails(false)}>
                                إغلاق
                            </ToolbarButton>
                        </div>
                    </div>
                )}
            </Modal>
            <Modal show={showBooking} title="حجز موعد" subtitle={activeItem ? subscriberNameOf(activeItem) : ''} onClose={() => setShowBooking(false)} wide>
                {activeItem && (
                    <BookingForm
                        doctors={bookingDoctors}
                        slots={bookingSlots}
                        cardNumber={cardNumberOf(activeItem)}
                        subscriptionId={activeItem.id}
                        onDone={() => setShowBooking(false)}
                        onCancel={() => setShowBooking(false)}
                    />
                )}
            </Modal>
        </AppLayout>
    );
}
