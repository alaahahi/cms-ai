import AppLayout from '@/Layouts/app-layout';
import CardForm, { type Holder } from '@/Components/hc/card-form';
import BookingForm from '@/Components/hc/booking-form';
import { ContractPreview, fileSize, contractProblem, type Contract } from '@/Components/hc/contract-field';
import { LifeCard } from '@/Components/hc/life-card';
import { Modal } from '@/Components/hc/modal';
import { Badge, Flash, PageHeader, ToolbarButton } from '@/Components/hc/ui';
import { Card } from '@/Components/hc/ui';
import { today } from '@/lib/utils';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';

type Member = { id?: number; name?: string; relation?: string };
type Sub = {
    id: number;
    status?: string;
    phone_number?: string;
    address?: string;
    source?: string;
    subscription_number?: string;
    start_date?: string;
    purchase_date?: string;
    end_date?: string;
    members?: Member[];
    legacy_profile?: { name?: string; phone_number?: string; card_number?: string; address?: string; family_name?: string };
    subscriber?: { name?: string };
    contract?: Contract | null;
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
    recentAddresses = [],
    cardExpiry = null,
}: {
    subscriptions?: Sub[];
    statusOptions?: string[];
    bookingDoctors?: Doctor[];
    bookingSlots?: string[];
    recentAddresses?: string[];
    cardExpiry?: string | null;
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
    const [holder, setHolder] = useState<Holder | null>(null);
    const [verified, setVerified] = useState('');
    const [busyId, setBusyId] = useState<number | null>(null);
    const [view, setView] = useState(() => localStorage.getItem('cards-view') || 'cards');
    const [flippedId, setFlippedId] = useState<number | null>(null);
    const pickView = (next: string) => {
        setView(next);
        localStorage.setItem('cards-view', next);
    };

    const form = useForm({
        name: '',
        phone_number: '',
        card_number: '',
        card_date: today(),
        address: '',
        family_name: '',
        status: 'active',
        source: 'erp',
        send_wa: false,
        wa_message: '',
        contract: null as File | null,
    });
    const [showContract, setShowContract] = useState(false);
    const [deletingContract, setDeletingContract] = useState(false);
    const [contractUpload, setContractUpload] = useState<number | null>(null);
    const [contractNote, setContractNote] = useState('');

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
        form.setData({ name: '', phone_number: '', card_number: '', card_date: today(), address: '', family_name: '', status: 'active', source: 'erp', send_wa: false, wa_message: '', contract: null });
        form.clearErrors();
        setCardCheckError('');
        setHolder(null);
        setVerified('');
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
            card_date: item.start_date || '',
            address: item.address || item.legacy_profile?.address || '',
            family_name: familyMembersForForm(item),
            status: item.status || 'active',
            source: item.source || 'erp',
            send_wa: false,
            wa_message: '',
            contract: null,
        });
        form.clearErrors();
        setCardCheckError('');
        setHolder(null);
        setVerified(cardNumberOf(item));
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
        const params = new URLSearchParams(window.location.search);
        if (!params.get('new')) return;
        openCreate();
        // من «طلبات البطاقات»: تعبئة بيانات مقدم الطلب
        if (params.get('name')) {
            form.setData((data) => ({
                ...data,
                name: params.get('name') || '',
                phone_number: params.get('phone') || '',
                address: params.get('address') || '',
            }));
        }
    }, [pageUrl]);

    const latestCard = useRef('');

    const checkCardNumberUnique = async () => {
        const cardNumber = String(form.data.card_number || '').trim();
        latestCard.current = cardNumber;
        setCardCheckError('');
        setHolder(null);
        if (!cardNumber) return false;
        setCardCheckLoading(true);
        try {
            const params: Record<string, string | number> = { card_number: cardNumber };
            if (editingId) params.exclude_id = editingId;
            const response = await fetch(route('erp.subscriptions.check-card-number', params), {
                headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                credentials: 'same-origin',
            });
            const data = await response.json();
            if (latestCard.current !== cardNumber) return false; // تغيّر الرقم أثناء الفحص
            if (!data.available) {
                setCardCheckError(data.message || 'رقم البطاقة مستخدم مسبقاً');
                setHolder(data.holder || null);
                return false;
            }
            setVerified(cardNumber);
            return true;
        } catch {
            setCardCheckError('تعذر التحقق من رقم البطاقة');
            return false;
        } finally {
            setCardCheckLoading(false);
        }
    };

    // فحص الرقم بعد توقف الكتابة
    useEffect(() => {
        if (!showForm || !form.data.card_number || form.data.card_number === verified) return;
        const timer = setTimeout(() => void checkCardNumberUnique(), 500);
        return () => clearTimeout(timer);
    }, [form.data.card_number, showForm]);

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
        // الملف يحتاج multipart؛ التعديل يُرسل POST مع _method=put، ولا يُرسل الحقل إن لم يُختر ملف
        form.transform(({ contract, ...rest }) => ({ ...rest, ...(contract ? { contract } : {}), ...(isEditing ? { _method: 'put' } : {}) }));
        if (isEditing && editingId) form.post(route('erp.subscriptions.update', editingId), { ...opts, forceFormData: true });
        else form.post(route('erp.subscriptions.store'), opts);
    };

    // بعد الرفع أو الحذف تتغير القائمة، فنحدّث البطاقة المفتوحة
    useEffect(() => {
        setActiveItem((current) => (current ? subscriptions.find((s) => s.id === current.id) ?? current : current));
    }, [subscriptions]);

    const openContract = (item: Sub) => {
        setActiveItem(item);
        setShowContract(true);
    };

    const deleteContract = () => {
        if (!activeItem || !window.confirm('حذف عقد البطاقة نهائياً؟')) return;
        router.delete(route('erp.subscriptions.contract.destroy', activeItem.id), {
            preserveScroll: true,
            onStart: () => setDeletingContract(true),
            onSuccess: () => setShowContract(false),
            onFinish: () => setDeletingContract(false),
        });
    };

    // رفع عقد لبطاقة موجودة من نافذة التفاصيل
    const uploadContract = (item: Sub, file?: File | null) => {
        if (!file) return;
        const problem = contractProblem(file);
        setContractNote(problem);
        if (problem) return;
        router.post(route('erp.subscriptions.contract.store', item.id), { contract: file }, {
            forceFormData: true,
            preserveScroll: true,
            onProgress: (event) => setContractUpload(event?.percentage ?? 0),
            onStart: () => setContractUpload(0),
            onError: (errors) => setContractNote(errors.contract || 'تعذر رفع العقد'),
            onFinish: () => setContractUpload(null),
        });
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

    const actionsFor = (item: Sub) =>
        viewingTrash ? (
            <ToolbarButton small primary disabled={busyId === item.id} onClick={() => restoreItem(item)}>
                استعادة
            </ToolbarButton>
        ) : (
            <>
                <ToolbarButton small onClick={() => { setActiveItem(item); setShowDetails(true); }}>
                    عرض
                </ToolbarButton>
                {item.contract && (
                    <ToolbarButton small onClick={() => openContract(item)}>
                        📎 العقد
                    </ToolbarButton>
                )}
                <ToolbarButton small onClick={() => openEdit(item)}>
                    تعديل
                </ToolbarButton>
                <ToolbarButton small primary onClick={() => openBooking(item)}>
                    حجز موعد
                </ToolbarButton>
                <ToolbarButton small danger disabled={busyId === item.id} onClick={() => confirmDelete(item)}>
                    حذف
                </ToolbarButton>
            </>
        );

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
                    <div className="bg-ink/5 flex rounded-xl p-1">
                        {[
                            ['cards', 'بطاقات'],
                            ['table', 'جدول'],
                        ].map(([value, label]) => (
                            <button key={value} type="button" aria-pressed={view === value} onClick={() => pickView(value)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${view === value ? 'bg-surface shadow-sm' : 'text-muted'}`}>
                                {label}
                            </button>
                        ))}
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
                ) : view === 'cards' ? (
                    <div className="grid gap-5 p-4 sm:grid-cols-2 2xl:grid-cols-3">
                        {filtered.map((item) => (
                            <div key={item.id} className="space-y-2.5">
                                <LifeCard
                                    className="mx-auto max-w-sm"
                                    flipped={flippedId === item.id}
                                    onClick={() => setFlippedId((id) => (id === item.id ? null : item.id))}
                                    card={{
                                        number: cardNumberOf(item),
                                        name: subscriberNameOf(item),
                                        phone: phoneOf(item),
                                        address: item.address || item.legacy_profile?.address,
                                        validUntil: item.end_date,
                                        status: item.status,
                                        family: familyList(item).map((m) => m.name as string),
                                    }}
                                />
                                <div className="flex flex-wrap items-center justify-center gap-1.5">
                                    <Badge tone={statusTone(item.status)}>{statusLabel(item.status)}</Badge>
                                    {actionsFor(item)}
                                </div>
                            </div>
                        ))}
                    </div>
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
                                                {actionsFor(item)}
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
                <CardForm
                    data={form.data}
                    errors={form.errors}
                    set={(field, value) => {
                        form.setData((data) => ({ ...data, [field]: value }));
                        if (field === 'card_number') {
                            latestCard.current = value;
                            setCardCheckError('');
                            setHolder(null);
                        }
                    }}
                    checking={cardCheckLoading}
                    cardOk={!!form.data.card_number && form.data.card_number === verified && !cardCheckError}
                    cardError={cardCheckError}
                    holder={holder}
                    saving={form.processing}
                    onSendWa={(send) => form.setData((data) => ({ ...data, send_wa: send }))}
                    contract={form.data.contract}
                    onContract={(file) => form.setData((data) => ({ ...data, contract: file }))}
                    contractError={form.errors.contract}
                    progress={form.processing && form.data.contract ? form.progress?.percentage ?? 0 : null}
                    existingContract={isEditing ? subscriptions.find((x) => x.id === editingId)?.contract : null}
                    onViewContract={() => {
                        const current = subscriptions.find((x) => x.id === editingId);
                        if (current) openContract(current);
                    }}
                    recentAddresses={recentAddresses}
                    expiry={isEditing ? subscriptions.find((x) => x.id === editingId)?.end_date : cardExpiry}
                    statusOptions={isEditing ? statusOptions.map((value) => ({ value, label: statusLabel(value) })) : undefined}
                    onSubmit={submit}
                    onCancel={() => {
                        setShowForm(false);
                        resetForm();
                    }}
                />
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
                        <div className="space-y-2 rounded-2xl border p-3 text-start">
                            <p className="text-sm font-semibold">عقد البطاقة</p>
                            {activeItem.contract ? (
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-muted min-w-0 truncate text-xs" dir="auto">
                                        {[activeItem.contract.original_name, fileSize(activeItem.contract.size)].filter(Boolean).join(' · ')}
                                    </p>
                                    <ToolbarButton small primary onClick={() => openContract(activeItem)}>
                                        عرض العقد
                                    </ToolbarButton>
                                </div>
                            ) : (
                                <label className="hover:bg-ink/5 flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed px-3 py-2 text-sm">
                                    <span className="text-muted">لا يوجد عقد، ارفع ملف PDF أو صورة</span>
                                    <span className="text-teal font-semibold">{contractUpload !== null ? `${contractUpload}%` : 'رفع عقد'}</span>
                                    <input type="file" hidden disabled={contractUpload !== null} accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => { uploadContract(activeItem, e.target.files?.[0]); e.target.value = ''; }} />
                                </label>
                            )}
                            {contractUpload !== null && (
                                <div className="bg-ink/10 h-2 overflow-hidden rounded-full" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={contractUpload}>
                                    <div className="bg-teal h-full rounded-full transition-all" style={{ width: `${contractUpload}%` }} />
                                </div>
                            )}
                            {contractNote && <p role="alert" className="text-xs font-semibold text-red-600">{contractNote}</p>}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <ToolbarButton primary className="h-10 w-full" onClick={() => openBooking(activeItem)}>
                                حجز موعد
                            </ToolbarButton>
                            <ToolbarButton className="h-10 w-full" onClick={() => openEdit(activeItem)}>
                                تعديل
                            </ToolbarButton>
                            <ToolbarButton className="h-10 w-full" onClick={() => setShowDetails(false)}>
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
            <ContractPreview
                show={showContract}
                title={activeItem ? subscriberNameOf(activeItem) : ''}
                contract={activeItem?.contract}
                url={activeItem ? route('erp.subscriptions.contract.show', activeItem.id) : ''}
                deleting={deletingContract}
                onDelete={deleteContract}
                onClose={() => setShowContract(false)}
            />
        </AppLayout>
    );
}
