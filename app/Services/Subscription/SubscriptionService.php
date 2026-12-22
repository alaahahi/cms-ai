<?php

namespace App\Services\Subscription;

use App\Events\Subscription\ProfileRegistered;
use App\Models\Profile;
use App\Models\Subscription;
use App\Models\SubscriptionType;
use App\Services\BaseService;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

/**
 * Subscription facade with parallel run:
 * - dual-write to Profile (legacy) + Subscription (new)
 * - read prefers new tables, falls back to legacy mapping
 */
class SubscriptionService extends BaseService
{
    public function __construct(private LegacySubscriptionSyncService $sync)
    {
    }

    public function createFromLegacyPayload(array $data): Profile
    {
        return $this->transaction(function () use ($data) {
            $profile = Profile::create($data);
            $this->sync->syncProfile($profile->load('card'));

            event(new ProfileRegistered($profile));

            return $profile->fresh(['card', 'user']);
        });
    }

    public function findByCardNumber(string $cardNumber): ?Subscription
    {
        $subscription = Subscription::with(['members', 'type', 'subscriber'])
            ->where('subscription_number', $cardNumber)
            ->first();

        if ($subscription) {
            return $subscription;
        }

        $profile = Profile::with('card')->where('card_number', $cardNumber)->first();

        return $profile ? $this->sync->syncProfile($profile) : null;
    }

    public function find($id): ?Subscription
    {
        $subscription = Subscription::with(['members', 'type', 'subscriber', 'documents'])->find($id);
        if ($subscription) {
            return $subscription;
        }

        $profile = Profile::with('card')->find($id);

        return $profile ? $this->sync->syncProfile($profile) : null;
    }

    public function listActiveTypes(): Collection
    {
        $types = SubscriptionType::active()->orderBy('id')->get();
        if ($types->isNotEmpty()) {
            return $types;
        }

        // Fallback + sync from legacy cards
        return \App\Models\Card::active()->get()->map(fn ($card) => $this->sync->syncCard($card));
    }

    public function defaultFamilyCardId(): ?int
    {
        $type = SubscriptionType::query()
            ->where(function ($q) {
                $q->where('name_ar', 'عائلي')->orWhere('name_en', 'Family');
            })
            ->orderBy('id')
            ->first();

        if ($type?->legacy_card_id) {
            return (int) $type->legacy_card_id;
        }

        $card = \App\Models\Card::query()
            ->where('name_ar', 'عائلي')
            ->orWhere('name_en', 'Family')
            ->orderBy('id')
            ->first();

        if ($card) {
            $this->sync->syncCard($card);

            return (int) $card->id;
        }

        return null;
    }

    public function listForSubscriber(int $userId): Collection
    {
        $items = Subscription::with(['members', 'type'])
            ->where('subscriber_id', $userId)
            ->orderByDesc('id')
            ->get();

        if ($items->isNotEmpty()) {
            return $items;
        }

        return Profile::with('card')
            ->where('user_id', $userId)
            ->get()
            ->map(fn (Profile $profile) => $this->sync->syncProfile($profile));
    }

    public function listAll(?string $status = null, ?string $q = null, int $limit = 200, bool $trashed = false): Collection
    {
        $query = Subscription::with(['members', 'type', 'subscriber', 'legacyProfile', 'contract'])->orderByDesc('id');

        if ($trashed) {
            $query->onlyTrashed();
        }

        if ($status) {
            $query->where('status', $status);
        }

        if ($q) {
            $term = '%'.trim($q).'%';
            $query->where(function ($inner) use ($term) {
                $inner->where('subscription_number', 'like', $term)
                    ->orWhere('phone_number', 'like', $term)
                    ->orWhere('address', 'like', $term)
                    ->orWhereHas('legacyProfile', function ($p) use ($term) {
                        $p->where('card_number', 'like', $term)
                            ->orWhere('name', 'like', $term)
                            ->orWhere('family_name', 'like', $term);
                    })
                    ->orWhereHas('members', function ($m) use ($term) {
                        $m->where('name', 'like', $term);
                    });
            });
        }

        return $query->limit($limit)->get();
    }

    /** آخر العناوين المختلفة المستخدمة، لاختيارها بكبسة */
    public function recentAddresses(int $limit = 3): array
    {
        return Subscription::query()
            ->whereNotNull('address')
            ->where('address', '!=', '')
            ->groupBy('address')
            ->orderByRaw('MAX(id) DESC')
            ->limit($limit)
            ->pluck('address')
            ->all();
    }

    public function softDelete(Subscription $subscription, ?int $deletedBy = null): void
    {
        $this->transaction(function () use ($subscription, $deletedBy) {
            $profile = $subscription->legacyProfile
                ?: ($subscription->legacy_profile_id ? Profile::find($subscription->legacy_profile_id) : null);

            if ($profile) {
                // Free card_number so DB unique on profile.card_number allows reuse.
                $profile->update([
                    'card_number' => null,
                    'results' => 2,
                ]);
            }

            $subscription->delete();

            Log::info('Subscription soft-deleted', [
                'subscription_id' => $subscription->id,
                'subscription_number' => $subscription->subscription_number,
                'legacy_profile_id' => $subscription->legacy_profile_id,
                'deleted_by' => $deletedBy,
            ]);
        });
    }

    public function restore(Subscription $subscription): Subscription
    {
        return $this->transaction(function () use ($subscription) {
            if (! $subscription->trashed()) {
                return $subscription->fresh(['members', 'type', 'subscriber', 'legacyProfile']);
            }

            $number = trim((string) $subscription->subscription_number);
            if ($number !== '' && $this->cardNumberTaken($number, $subscription)) {
                throw ValidationException::withMessages([
                    'card_number' => 'رقم البطاقة مستخدم مسبقاً ولا يمكن الاستعادة',
                ]);
            }

            $subscription->restore();

            $profile = $subscription->legacy_profile_id
                ? Profile::find($subscription->legacy_profile_id)
                : null;

            if ($profile && $number !== '') {
                $profile->update([
                    'card_number' => $number,
                    'results' => match ($subscription->status) {
                        Subscription::STATUS_ACTIVE => 1,
                        Subscription::STATUS_PENDING => 0,
                        default => 2,
                    },
                ]);
            }

            return $subscription->fresh(['members', 'type', 'subscriber', 'legacyProfile']);
        });
    }

    private function cardNumberTaken(string $cardNumber, Subscription $except): bool
    {
        $takenBySub = Subscription::query()
            ->where('subscription_number', $cardNumber)
            ->where('id', '!=', $except->id)
            ->where('status', '!=', Subscription::STATUS_CANCELLED)
            ->exists();

        if ($takenBySub) {
            return true;
        }

        $profileQuery = Profile::query()
            ->where('card_number', $cardNumber)
            ->where(function ($q) {
                $q->whereNull('results')->orWhere('results', '!=', 2);
            });

        if ($except->legacy_profile_id) {
            $profileQuery->where('id', '!=', $except->legacy_profile_id);
        }

        return $profileQuery->exists();
    }

    public function updateFromPayload(Subscription $subscription, array $data): Subscription
    {
        return $this->transaction(function () use ($subscription, $data) {
            $profile = $subscription->legacyProfile
                ?: ($subscription->legacy_profile_id ? Profile::find($subscription->legacy_profile_id) : null);

            if ($profile) {
                $cardNumber = trim((string) ($data['card_number'] ?? $profile->card_number));
                $duplicate = Profile::query()
                    ->where('card_number', $cardNumber)
                    ->where('id', '!=', $profile->id)
                    ->exists();

                if ($duplicate) {
                    throw \Illuminate\Validation\ValidationException::withMessages([
                        'card_number' => 'رقم البطاقة مستخدم مسبقاً',
                    ]);
                }

                $profile->update([
                    'name' => $data['name'],
                    'phone_number' => $data['phone_number'],
                    'card_number' => $cardNumber,
                    'created' => $data['card_date'] ?? $profile->created,
                    'address' => $data['address'] ?? $profile->address,
                    'family_name' => $data['family_name'] ?? $profile->family_name,
                ]);

                if (! empty($data['status'])) {
                    $profile->update([
                        'results' => match ($data['status']) {
                            Subscription::STATUS_ACTIVE => 1,
                            Subscription::STATUS_PENDING => 0,
                            default => 2,
                        },
                    ]);
                }

                return $this->sync->syncProfile($profile->fresh('card'));
            }

            $subscription->update([
                'phone_number' => $data['phone_number'],
                'address' => $data['address'] ?? $subscription->address,
                'subscription_number' => $data['card_number'] ?? $subscription->subscription_number,
                'start_date' => $data['card_date'] ?? $subscription->start_date,
                'status' => $data['status'] ?? $subscription->status,
            ]);

            $self = $subscription->members()->where('relation', 'self')->first();
            if ($self) {
                $self->update(['name' => $data['name']]);
            }

            $subscription->members()->where('relation', 'family')->delete();
            if (! empty($data['family_name'])) {
                foreach (explode(',', $data['family_name']) as $memberName) {
                    $name = trim($memberName);
                    if ($name === '') {
                        continue;
                    }
                    $subscription->members()->create([
                        'name' => $name,
                        'relation' => 'family',
                    ]);
                }
            }

            return $subscription->fresh(['members', 'type', 'subscriber', 'legacyProfile']);
        });
    }
}
