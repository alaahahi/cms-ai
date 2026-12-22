import { Modal, ModalFooter } from '@/Components/hc/modal';
import { ToolbarButton } from '@/Components/hc/ui';
import { cn } from '@/lib/utils';
import { FileText, Image as ImageIcon, UploadCloud, X } from 'lucide-react';
import { useRef, useState, type DragEvent } from 'react';

export type Contract = { id: number; original_name?: string | null; mime?: string | null; size?: number | null };

export const CONTRACT_MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = ['application/pdf', 'image/jpeg', 'image/png'];

export const fileSize = (bytes?: number | null) => {
    if (!bytes) return '';
    return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

const isImage = (mime?: string | null) => !!mime && mime.startsWith('image/');

/** تحقق سريع قبل الرفع؛ الخادم يعيد التحقق */
export const contractProblem = (file: File) => {
    if (!ALLOWED.includes(file.type) && !/\.(pdf|jpe?g|png)$/i.test(file.name)) return 'العقد يجب أن يكون PDF أو صورة (JPG / PNG)';
    if (file.size > CONTRACT_MAX_BYTES) return 'حجم العقد أكبر من 10 ميغابايت';
    return '';
};

function FileChip({ name, meta, image, children, tone = 'default' }: { name: string; meta?: string; image?: boolean; children?: React.ReactNode; tone?: 'default' | 'ok' }) {
    const Icon = image ? ImageIcon : FileText;
    return (
        <div className={cn('flex items-center gap-3 rounded-2xl border p-3', tone === 'ok' ? 'border-teal/30 bg-teal/5' : 'bg-shell')}>
            <span className="bg-teal/10 text-teal grid size-10 shrink-0 place-items-center rounded-xl">
                <Icon className="size-5" />
            </span>
            <div className="min-w-0 flex-1 text-start">
                <p className="truncate text-sm font-semibold" dir="auto">
                    {name}
                </p>
                {meta && <p className="text-muted text-xs">{meta}</p>}
            </div>
            {children}
        </div>
    );
}

/** حقل عقد البطاقة في نموذج الإدخال: اختيار أو سحب، ثم تقدّم الرفع عند الحفظ */
export function ContractField({
    file,
    onFile,
    error,
    progress,
    existing,
    onViewExisting,
}: {
    file: File | null;
    onFile: (file: File | null) => void;
    error?: string;
    progress: number | null;
    existing?: Contract | null;
    onViewExisting?: () => void;
}) {
    const input = useRef<HTMLInputElement>(null);
    const [local, setLocal] = useState('');
    const [over, setOver] = useState(false);
    const uploading = progress !== null;

    const pick = (picked?: File | null) => {
        if (!picked) return;
        const problem = contractProblem(picked);
        setLocal(problem);
        if (!problem) onFile(picked);
        if (input.current) input.current.value = '';
    };
    const drop = (e: DragEvent) => {
        e.preventDefault();
        setOver(false);
        pick(e.dataTransfer.files?.[0]);
    };

    return (
        <div className="space-y-2">
            <p className="text-sm font-semibold">
                عقد البطاقة <span className="text-muted font-normal">(اختياري)</span>
            </p>
            <input ref={input} type="file" hidden accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={(e) => pick(e.target.files?.[0])} />

            {file ? (
                <div className="space-y-2">
                    <FileChip name={file.name} meta={fileSize(file.size)} image={file.type.startsWith('image/')} tone="ok">
                        {!uploading && (
                            <button type="button" aria-label="حذف الملف" title="حذف الملف" className="text-muted hover:bg-ink/5 rounded-lg p-1.5 hover:text-red-600" onClick={() => onFile(null)}>
                                <X className="size-4" />
                            </button>
                        )}
                    </FileChip>
                    {uploading ? (
                        <div className="space-y-1" role="status" aria-live="polite">
                            <div className="bg-ink/10 h-2 overflow-hidden rounded-full" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
                                <div className="bg-teal h-full rounded-full transition-all" style={{ width: `${progress}%` }} />
                            </div>
                            <p className="text-muted text-xs">{progress >= 100 ? 'تم الرفع، جارِ الحفظ…' : `جارِ رفع العقد ${progress}%`}</p>
                        </div>
                    ) : (
                        <p className="text-muted text-xs">يُرفع الملف عند الضغط على «حفظ». تقدر تحذفه قبل ذلك.</p>
                    )}
                </div>
            ) : (
                <>
                    {existing && (
                        <FileChip name={existing.original_name || 'عقد البطاقة'} meta={`عقد محفوظ${existing.size ? ' · ' + fileSize(existing.size) : ''}`} image={isImage(existing.mime)} tone="ok">
                            {onViewExisting && (
                                <ToolbarButton small onClick={onViewExisting}>
                                    عرض
                                </ToolbarButton>
                            )}
                        </FileChip>
                    )}
                    <button
                        type="button"
                        onClick={() => input.current?.click()}
                        onDragOver={(e) => {
                            e.preventDefault();
                            setOver(true);
                        }}
                        onDragLeave={() => setOver(false)}
                        onDrop={drop}
                        className={cn('flex w-full flex-col items-center gap-1 rounded-2xl border-2 border-dashed px-4 py-5 text-center transition', over ? 'border-teal bg-teal/5' : 'hover:bg-ink/5')}
                    >
                        <UploadCloud className="text-teal size-6" />
                        <span className="text-sm font-semibold">{existing ? 'استبدال العقد' : 'اسحب العقد هنا أو اضغط للاختيار'}</span>
                        <span className="text-muted text-xs">PDF أو صورة، حتى 10 ميغابايت</span>
                    </button>
                </>
            )}
            {(local || error) && (
                <p role="alert" className="text-xs font-semibold text-red-600">
                    {local || error}
                </p>
            )}
        </div>
    );
}

/** عرض العقد داخل نافذة: PDF أو صورة، مع فتح بتبويب جديد وحذف */
export function ContractPreview({
    show,
    title,
    contract,
    url,
    deleting,
    onDelete,
    onClose,
}: {
    show: boolean;
    title: string;
    contract?: Contract | null;
    url: string;
    deleting: boolean;
    onDelete: () => void;
    onClose: () => void;
}) {
    return (
        <Modal show={show && !!contract} title="عقد البطاقة" subtitle={title} busy={deleting} onClose={onClose} wide>
            {contract && (
                <div className="space-y-3">
                    <div className="bg-shell h-[60vh] overflow-hidden rounded-2xl border">
                        {isImage(contract.mime) ? <img src={url} alt="عقد البطاقة" className="mx-auto h-full w-full object-contain" /> : <iframe src={url} title="عقد البطاقة" className="h-full w-full" />}
                    </div>
                    <p className="text-muted text-center text-xs" dir="auto">
                        {[contract.original_name, fileSize(contract.size)].filter(Boolean).join(' · ')}
                    </p>
                    <ModalFooter>
                        <a href={url} target="_blank" rel="noreferrer" className="hover:bg-ink/5 inline-flex h-10 items-center justify-center rounded-xl border text-sm font-semibold">
                            فتح بتبويب جديد
                        </a>
                        <ToolbarButton danger disabled={deleting} onClick={onDelete}>
                            {deleting ? 'جارِ الحذف…' : 'حذف العقد'}
                        </ToolbarButton>
                        <ToolbarButton disabled={deleting} onClick={onClose}>
                            إغلاق
                        </ToolbarButton>
                    </ModalFooter>
                </div>
            )}
        </Modal>
    );
}
