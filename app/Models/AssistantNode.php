<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AssistantNode extends Model
{
    /** category: قائمة فرعية · answer: جواب · link: رابط · doctors: قائمة الأطباء · request_card: فورم طلب بطاقة · booking: طلب حجز موعد · card_check: فحص رقم البطاقة */
    public const KINDS = ['category', 'answer', 'link', 'doctors', 'request_card', 'booking', 'card_check'];

    protected $fillable = ['parent_id', 'kind', 'label', 'body', 'url', 'sort_order', 'is_active'];

    protected $casts = ['is_active' => 'boolean', 'parent_id' => 'integer', 'sort_order' => 'integer'];

    public function scopeOrdered($query)
    {
        return $query->orderBy('sort_order')->orderBy('id');
    }
}
