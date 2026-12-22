<?php

namespace App\Services\Subscription;

use App\Models\Document;
use App\Models\Subscription;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

/** عقد البطاقة: ملف واحد لكل بطاقة، محفوظ في مجلد خاص وغير متاح للعامة */
class ContractService
{
    public const TYPE = 'contract';
    public const DISK = 'local';
    public const MAX_KB = 10240;
    public const MIMES = 'pdf,jpg,jpeg,png';

    /** يحفظ الملف ويستبدل العقد السابق إن وُجد */
    public function attach(Subscription $subscription, UploadedFile $file, ?int $userId): Document
    {
        $this->remove($subscription);

        $path = $file->storeAs('contracts', bin2hex(random_bytes(16)).'.'.strtolower($file->extension() ?: 'bin'), self::DISK);

        return $subscription->documents()->create([
            'type' => self::TYPE,
            'path' => $path,
            'original_name' => mb_substr($file->getClientOriginalName(), 0, 200),
            'mime' => $file->getMimeType(),
            'size' => $file->getSize(),
            'uploaded_by' => $userId,
        ]);
    }

    /** يحذف الملف من التخزين وسجله */
    public function remove(Subscription $subscription): bool
    {
        $documents = $subscription->documents()->where('type', self::TYPE)->get();
        foreach ($documents as $document) {
            Storage::disk(self::DISK)->delete($document->path);
            $document->delete();
        }

        return $documents->isNotEmpty();
    }
}
