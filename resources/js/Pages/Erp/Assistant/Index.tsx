import AppLayout from '@/Layouts/app-layout';
import { Modal, ModalFooter } from '@/Components/hc/modal';
import { DataTable, type Column } from '@/Components/hc/table';
import { Badge, Card, Field, Flash, PageHeader, SelectField, TextAreaField, ToolbarButton } from '@/Components/hc/ui';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';

type Node = {
    id: number;
    parent_id: number | null;
    kind: string;
    label: string;
    body: string | null;
    url: string | null;
    sort_order: number;
    is_active: boolean;
};

const KINDS: Record<string, string> = {
    answer: 'سؤال وجواب',
    category: 'قائمة فرعية',
    link: 'رابط',
    doctors: 'قائمة الأطباء',
    request_card: 'فورم طلب بطاقة',
    booking: 'طلب حجز موعد',
    card_check: 'فحص رقم البطاقة',
};

/** ترتيب شجري: كل قائمة وتحتها عناصرها */
function flatten(nodes: Node[], parent: number | null = null, depth = 0): (Node & { depth: number })[] {
    return nodes.filter((n) => n.parent_id === parent).flatMap((n) => [{ ...n, depth }, ...flatten(nodes, n.id, depth + 1)]);
}

export default function AssistantIndex({ nodes = [] }: { nodes?: Node[] }) {
    const flash = (usePage().props as { flash?: { success?: string } }).flash;
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const form = useForm({ label: '', kind: 'answer', parent_id: '' as string | number, body: '', url: '', sort_order: 0, is_active: true });

    const openForm = (node?: Node) => {
        form.clearErrors();
        setEditingId(node?.id ?? null);
        form.setData({
            label: node?.label || '',
            kind: node?.kind || 'answer',
            parent_id: node?.parent_id ?? '',
            body: node?.body || '',
            url: node?.url || '',
            sort_order: node?.sort_order ?? nodes.length + 1,
            is_active: node ? node.is_active : true,
        });
        setShowModal(true);
    };

    const rows = flatten(nodes);
    const columns: Column<Node & { depth: number }>[] = [
        { key: 'label', label: 'العنوان', render: (r) => <span style={{ paddingInlineStart: r.depth * 20 }}>{r.depth ? '↳ ' : ''}{r.label}</span> },
        { key: 'kind', label: 'النوع', render: (r) => KINDS[r.kind] || r.kind },
        { key: 'order', label: 'الترتيب', render: (r) => r.sort_order },
        { key: 'status', label: 'الحالة', render: (r) => <Badge tone={r.is_active ? 'ok' : 'warn'}>{r.is_active ? 'ظاهر' : 'مخفي'}</Badge> },
        {
            key: 'actions',
            label: 'إجراءات',
            render: (r) => (
                <div className="flex justify-center gap-2">
                    <ToolbarButton small onClick={() => openForm(r)}>
                        تعديل
                    </ToolbarButton>
                    <ToolbarButton
                        small
                        danger
                        onClick={() => confirm(`حذف «${r.label}»${r.kind === 'category' ? ' وكل ما تحتها' : ''}؟`) && router.delete(route('erp.assistant.destroy', r.id), { preserveScroll: true })}
                    >
                        حذف
                    </ToolbarButton>
                </div>
            ),
        },
    ];

    return (
        <AppLayout title="أسئلة المساعد">
            <Head title="أسئلة المساعد" />
            <PageHeader
                title="أسئلة المساعد"
                subtitle="الأزرار والأسئلة التي تظهر للزائر في الموقع"
                actions={
                    <ToolbarButton primary onClick={() => openForm()}>
                        إضافة
                    </ToolbarButton>
                }
            />
            <Flash message={flash?.success} />
            <Card className="overflow-hidden">
                <DataTable columns={columns} rows={rows} emptyTitle="لا توجد عناصر" />
            </Card>

            <Modal show={showModal} title={editingId ? 'تعديل' : 'إضافة'} busy={form.processing} onClose={() => setShowModal(false)}>
                <form
                    className="space-y-3"
                    onSubmit={(e) => {
                        e.preventDefault();
                        const options = { preserveScroll: true, onSuccess: () => setShowModal(false) };
                        if (editingId) form.put(route('erp.assistant.update', editingId), options);
                        else form.post(route('erp.assistant.store'), options);
                    }}
                >
                    <SelectField label="النوع" value={form.data.kind} onChange={(e) => form.setData('kind', e.target.value)} error={form.errors.kind}>
                        {Object.entries(KINDS).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                        ))}
                    </SelectField>
                    <Field label={form.data.kind === 'answer' ? 'السؤال' : 'العنوان'} value={form.data.label} onChange={(e) => form.setData('label', e.target.value)} error={form.errors.label} required />
                    {form.data.kind !== 'link' && form.data.kind !== 'category' && (
                        <TextAreaField label={form.data.kind === 'answer' ? 'الجواب' : 'نص تمهيدي (اختياري)'} rows={4} value={form.data.body} onChange={(e) => form.setData('body', e.target.value)} error={form.errors.body} required={form.data.kind === 'answer'} />
                    )}
                    {form.data.kind === 'link' && (
                        <Field label="الرابط" dir="ltr" value={form.data.url} onChange={(e) => form.setData('url', e.target.value)} error={form.errors.url} placeholder="https://  أو  tel:07..." required />
                    )}
                    <SelectField label="داخل قائمة" value={form.data.parent_id} onChange={(e) => form.setData('parent_id', e.target.value)} error={form.errors.parent_id}>
                        <option value="">القائمة الرئيسية</option>
                        {nodes.filter((n) => n.kind === 'category' && n.id !== editingId).map((n) => (
                            <option key={n.id} value={n.id}>{n.label}</option>
                        ))}
                    </SelectField>
                    <Field label="الترتيب" type="number" min={0} value={form.data.sort_order} onChange={(e) => form.setData('sort_order', Number(e.target.value))} error={form.errors.sort_order} />
                    <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={form.data.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} />
                        ظاهر للزوار
                    </label>
                    <ModalFooter>
                        <ToolbarButton type="button" onClick={() => setShowModal(false)}>
                            إلغاء
                        </ToolbarButton>
                        <ToolbarButton type="submit" primary disabled={form.processing}>
                            حفظ
                        </ToolbarButton>
                    </ModalFooter>
                </form>
            </Modal>
        </AppLayout>
    );
}
