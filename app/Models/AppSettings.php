<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AppSettings extends Model
{
    use HasFactory;

    protected $table = 'app_settings';
    protected $fillable = ['key', 'value', 'description', 'type'];

    public const KEY_CARD_PRICE = 'card_price';

    public static function cardPrice(): float
    {
        $value = static::query()->where('key', self::KEY_CARD_PRICE)->value('value');

        return (float) ($value ?? 75);
    }
}
